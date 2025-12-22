import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/chat/management - Get all chat sessions for management page
export async function GET(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Only Manager, Admin, Super Admin can access
        const allowedRoles = ['MANAGER', 'ADMIN', 'SUPER_ADMIN']
        if (!allowedRoles.includes(session.user.role)) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        const { searchParams } = new URL(request.url)
        const status = searchParams.get('status') || 'ALL'
        const search = searchParams.get('search') || ''
        const page = parseInt(searchParams.get('page') || '1')
        const limit = parseInt(searchParams.get('limit') || '20')

        // Build where clause
        const where: Record<string, unknown> = {}

        if (status !== 'ALL') {
            where.status = status
        }

        if (search) {
            where.OR = [
                { employeeName: { contains: search, mode: 'insensitive' } },
                { handlerName: { contains: search, mode: 'insensitive' } }
            ]
        }

        // Get sessions with pagination
        const [sessions, total] = await Promise.all([
            prisma.chatSession.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
                include: {
                    _count: { select: { messages: true } }
                }
            }),
            prisma.chatSession.count({ where })
        ])

        // Calculate stats
        const stats = await calculateStats()

        return NextResponse.json({
            sessions: sessions.map(s => ({
                ...s,
                messageCount: s._count.messages,
                responseTime: s.firstResponseAt
                    ? Math.round((new Date(s.firstResponseAt).getTime() - new Date(s.createdAt).getTime()) / 60000)
                    : null,
                duration: s.closedAt
                    ? Math.round((new Date(s.closedAt).getTime() - new Date(s.createdAt).getTime()) / 60000)
                    : null,
                slaStatus: getSlaStatus(s.createdAt, s.firstResponseAt)
            })),
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            },
            stats
        })
    } catch (error) {
        console.error('Failed to fetch chat management data:', error)
        return NextResponse.json({ error: 'Failed to fetch data' }, { status: 500 })
    }
}

function getSlaStatus(createdAt: Date, firstResponseAt: Date | null): 'OK' | 'WARNING' | 'BREACHED' | 'PENDING' {
    const SLA_TARGET_MINUTES = 15
    const SLA_WARNING_MINUTES = 10

    if (!firstResponseAt) {
        // Not yet responded
        const waitingMinutes = (Date.now() - new Date(createdAt).getTime()) / 60000
        if (waitingMinutes > SLA_TARGET_MINUTES) return 'BREACHED'
        if (waitingMinutes > SLA_WARNING_MINUTES) return 'WARNING'
        return 'PENDING'
    }

    // Already responded
    const responseMinutes = (new Date(firstResponseAt).getTime() - new Date(createdAt).getTime()) / 60000
    if (responseMinutes > SLA_TARGET_MINUTES) return 'BREACHED'
    return 'OK'
}

async function calculateStats() {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const [
        totalChats,
        openChats,
        closedToday,
        allClosed
    ] = await Promise.all([
        prisma.chatSession.count(),
        prisma.chatSession.count({ where: { status: { not: 'CLOSED' } } }),
        prisma.chatSession.count({
            where: {
                status: 'CLOSED',
                closedAt: { gte: today }
            }
        }),
        prisma.chatSession.findMany({
            where: {
                status: 'CLOSED',
                firstResponseAt: { not: null }
            },
            select: { createdAt: true, firstResponseAt: true }
        })
    ])

    // Calculate average response time
    let avgResponseTime = 0
    if (allClosed.length > 0) {
        const totalMinutes = allClosed.reduce((sum, chat) => {
            if (chat.firstResponseAt) {
                return sum + (new Date(chat.firstResponseAt).getTime() - new Date(chat.createdAt).getTime()) / 60000
            }
            return sum
        }, 0)
        avgResponseTime = Math.round(totalMinutes / allClosed.length)
    }

    return {
        totalChats,
        openChats,
        closedToday,
        avgResponseTime, // in minutes
        slaTarget: 15 // minutes
    }
}
