import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

// GET /api/chat - Get current active session for the user
export async function GET() {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const userId = session.user.id

        // Find active session
        const chatSession = await prisma.chatSession.findFirst({
            where: {
                employeeId: userId,
                status: { in: ['OPEN', 'IN_PROGRESS', 'CLOSE_REQUESTED'] }
            },
            include: {
                messages: {
                    orderBy: { createdAt: 'asc' }
                }
            }
        })

        if (!chatSession) {
            return NextResponse.json({ error: 'No active session' }, { status: 404 })
        }

        // Get names if needed
        let handlerName = undefined
        if (chatSession.handlerId) {
            const handler = await prisma.user.findUnique({
                where: { id: chatSession.handlerId },
                select: { name: true }
            })
            handlerName = handler?.name || 'Unknown'
        }

        return NextResponse.json({
            session: {
                id: chatSession.id,
                status: chatSession.status,
                handlerName
            },
            messages: chatSession.messages
        })

    } catch (error) {
        console.error('Failed to fetch chat:', error)
        return NextResponse.json({ error: 'Failed to fetch chat' }, { status: 500 })
    }
}

// POST /api/chat - Send message to current active session (or create new)
export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { content } = await request.json()
        if (!content?.trim()) {
            return NextResponse.json({ error: 'Message required' }, { status: 400 })
        }

        const userId = session.user.id

        // Find active session
        let chatSession = await prisma.chatSession.findFirst({
            where: {
                employeeId: userId,
                status: { in: ['OPEN', 'IN_PROGRESS', 'CLOSE_REQUESTED'] }
            }
        })

        if (!chatSession) {
            // Create new session
            chatSession = await prisma.chatSession.create({
                data: {
                    employeeId: userId,
                    employeeName: session.user.name || 'Unknown',
                    status: 'OPEN'
                }
            })
        }

        // Create message
        const message = await prisma.chatMessage.create({
            data: {
                sessionId: chatSession.id,
                senderId: userId,
                senderName: session.user.name || 'Unknown',
                senderRole: session.user.role,
                content: content.trim()
            }
        })

        // Broadcast to Pusher
        const { pusherServer, PUSHER_CHANNELS } = await import('@/lib/pusher')

        // Mem-broadcast ke channel global (sementara) dan event spesifik untuk sesi ini
        await pusherServer.trigger(PUSHER_CHANNELS.CHAT, 'new-message', {
            sessionId: chatSession.id,
            message
        })

        return NextResponse.json(message)

    } catch (error) {
        console.error('Failed to send message:', error)
        return NextResponse.json({ error: 'Failed to send message' }, { status: 500 })
    }
}
