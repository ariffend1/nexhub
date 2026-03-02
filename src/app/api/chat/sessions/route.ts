import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

// GET /api/chat/sessions - List chat sessions
export async function GET() {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const userRole = session.user.role
        const userId = session.user.id

        let sessions

        if (userRole === 'EMPLOYEE') {
            // Employees can only see their own chats
            sessions = await prisma.chatSession.findMany({
                where: { employeeId: userId },
                orderBy: { updatedAt: 'desc' },
                include: {
                    messages: {
                        orderBy: { createdAt: 'desc' },
                        take: 1 // Last message preview
                    },
                    _count: { select: { messages: true } }
                }
            })
        } else {
            // Technicians, Managers, Admins can see all chats
            sessions = await prisma.chatSession.findMany({
                where: { status: { not: 'CLOSED' } }, // Only active chats for support
                orderBy: [
                    { status: 'asc' }, // OPEN first, then IN_PROGRESS
                    { updatedAt: 'desc' }
                ],
                include: {
                    messages: {
                        orderBy: { createdAt: 'desc' },
                        take: 1
                    },
                    _count: { select: { messages: true } }
                }
            })
        }

        // Get employee names for sessions
        const employeeIds = [...new Set(sessions.map(s => s.employeeId))]
        const employees = await prisma.user.findMany({
            where: { id: { in: employeeIds } },
            select: { id: true, name: true }
        })
        const employeeMap = Object.fromEntries(employees.map(e => [e.id, e.name]))

        // Get handler names
        const handlerIds = [...new Set(sessions.filter(s => s.handlerId).map(s => s.handlerId!))]
        const handlers = await prisma.user.findMany({
            where: { id: { in: handlerIds } },
            select: { id: true, name: true }
        })
        const handlerMap = Object.fromEntries(handlers.map(h => [h.id, h.name]))

        const enrichedSessions = sessions.map(s => ({
            ...s,
            employeeName: employeeMap[s.employeeId] || 'Unknown',
            handlerName: s.handlerId ? handlerMap[s.handlerId] || 'Unknown' : null,
            lastMessage: s.messages[0] || null,
            messageCount: s._count.messages
        }))

        return NextResponse.json(enrichedSessions)
    } catch (error) {
        console.error('Failed to fetch chat sessions:', error)
        return NextResponse.json({ error: 'Failed to fetch sessions' }, { status: 500 })
    }
}

// POST /api/chat/sessions - Create new chat session
export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { message } = await request.json()

        if (!message?.trim()) {
            return NextResponse.json({ error: 'Message is required' }, { status: 400 })
        }

        // Check if user already has an open chat
        const existingOpen = await prisma.chatSession.findFirst({
            where: {
                employeeId: session.user.id,
                status: { in: ['OPEN', 'IN_PROGRESS', 'CLOSE_REQUESTED'] }
            }
        })

        if (existingOpen) {
            return NextResponse.json({
                error: 'You already have an active chat session',
                sessionId: existingOpen.id
            }, { status: 400 })
        }

        // Create new session with initial message
        const chatSession = await prisma.chatSession.create({
            data: {
                employeeId: session.user.id,
                employeeName: session.user.name || 'Unknown',
                status: 'OPEN',
                messages: {
                    create: {
                        senderId: session.user.id,
                        senderName: session.user.name || 'Unknown',
                        senderRole: session.user.role,
                        content: message.trim()
                    }
                }
            },
            include: { messages: true }
        })

        return NextResponse.json(chatSession)
    } catch (error) {
        console.error('Failed to create chat session:', error)
        return NextResponse.json({ error: 'Failed to create session' }, { status: 500 })
    }
}
