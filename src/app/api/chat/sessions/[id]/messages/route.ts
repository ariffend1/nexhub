import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

interface RouteParams {
    params: Promise<{ id: string }>
}

// POST /api/chat/sessions/[id]/messages - Send a message
export async function POST(request: Request, { params }: RouteParams) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params
        const { content } = await request.json()

        if (!content?.trim()) {
            return NextResponse.json({ error: 'Message content is required' }, { status: 400 })
        }

        const chatSession = await prisma.chatSession.findUnique({ where: { id } })
        if (!chatSession) {
            return NextResponse.json({ error: 'Session not found' }, { status: 404 })
        }

        // Access control
        const userId = session.user.id
        const userRole = session.user.role

        if (userRole === 'EMPLOYEE' && chatSession.employeeId !== userId) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        // Can't send messages to closed chats
        if (chatSession.status === 'CLOSED') {
            return NextResponse.json({ error: 'Cannot send message to closed chat' }, { status: 400 })
        }

        // Create message
        const message = await prisma.chatMessage.create({
            data: {
                sessionId: id,
                senderId: userId,
                senderName: session.user.name || 'Unknown',
                senderRole: userRole,
                content: content.trim()
            }
        })

        // Broadcast to Pusher
        const { pusherServer, PUSHER_CHANNELS } = await import('@/lib/pusher')

        await pusherServer.trigger(PUSHER_CHANNELS.CHAT, 'new-message', {
            sessionId: id,
            message
        })

        // Update session timestamp
        await prisma.chatSession.update({
            where: { id },
            data: { updatedAt: new Date() }
        })

        return NextResponse.json(message)
    } catch (error) {
        console.error('Failed to send message:', error)
        return NextResponse.json({ error: 'Failed to send message' }, { status: 500 })
    }
}
