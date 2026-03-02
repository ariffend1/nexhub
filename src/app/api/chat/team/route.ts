import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

// GET /api/chat/team - Get team room messages
export async function GET(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Only Technician, Manager, Admin can access team room
        if (session.user.role === 'EMPLOYEE') {
            return NextResponse.json({ error: 'Team room is for support staff only' }, { status: 403 })
        }

        const { searchParams } = new URL(request.url)
        const sinceParam = searchParams.get('since')
        const since = sinceParam ? new Date(sinceParam) : new Date(Date.now() - 24 * 60 * 60 * 1000) // Default 24 hours

        const messages = await prisma.teamMessage.findMany({
            where: {
                createdAt: { gte: since }
            },
            orderBy: { createdAt: 'asc' },
            take: 100
        })

        return NextResponse.json(messages)
    } catch (error) {
        console.error('Failed to fetch team messages:', error)
        return NextResponse.json({ error: 'Failed to fetch messages' }, { status: 500 })
    }
}

// POST /api/chat/team - Send message to team room
export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Only Technician, Manager, Admin can post to team room
        if (session.user.role === 'EMPLOYEE') {
            return NextResponse.json({ error: 'Team room is for support staff only' }, { status: 403 })
        }

        const { content } = await request.json()

        if (!content?.trim()) {
            return NextResponse.json({ error: 'Message content is required' }, { status: 400 })
        }

        const message = await prisma.teamMessage.create({
            data: {
                senderId: session.user.id,
                senderName: session.user.name || 'Unknown',
                senderRole: session.user.role,
                content: content.trim()
            }
        })

        // Broadcast to Pusher Team Channel
        const { pusherServer, PUSHER_CHANNELS } = await import('@/lib/pusher')

        await pusherServer.trigger(PUSHER_CHANNELS.CHAT, 'team-message', {
            message
        })

        return NextResponse.json(message)
    } catch (error) {
        console.error('Failed to send team message:', error)
        return NextResponse.json({ error: 'Failed to send message' }, { status: 500 })
    }
}
