import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

interface RouteParams {
    params: Promise<{ id: string }>
}

// GET /api/chat/sessions/[id] - Get session with messages
export async function GET(request: Request, { params }: RouteParams) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params

        const chatSession = await prisma.chatSession.findUnique({
            where: { id },
            include: {
                messages: {
                    orderBy: { createdAt: 'asc' }
                }
            }
        })

        if (!chatSession) {
            return NextResponse.json({ error: 'Session not found' }, { status: 404 })
        }

        // Access control: Employee can only see own session
        if (session.user.role === 'EMPLOYEE' && chatSession.employeeId !== session.user.id) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        // Get names
        const employeeName = await prisma.user.findUnique({
            where: { id: chatSession.employeeId },
            select: { name: true }
        })

        let handlerName = null
        if (chatSession.handlerId) {
            const handler = await prisma.user.findUnique({
                where: { id: chatSession.handlerId },
                select: { name: true }
            })
            handlerName = handler?.name
        }

        return NextResponse.json({
            ...chatSession,
            employeeName: employeeName?.name || 'Unknown',
            handlerName
        })
    } catch (error) {
        console.error('Failed to fetch chat session:', error)
        return NextResponse.json({ error: 'Failed to fetch session' }, { status: 500 })
    }
}

// PATCH /api/chat/sessions/[id] - Update session (handle, request close, confirm close)
export async function PATCH(request: Request, { params }: RouteParams) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params
        const body = await request.json()
        const { action } = body

        const chatSession = await prisma.chatSession.findUnique({ where: { id } })
        if (!chatSession) {
            return NextResponse.json({ error: 'Session not found' }, { status: 404 })
        }

        const userId = session.user.id
        const userRole = session.user.role
        const userName = session.user.name || 'Unknown'

        // Access control for employees
        if (userRole === 'EMPLOYEE' && chatSession.employeeId !== userId) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        let updateData: Record<string, unknown> = {}
        let systemMessage = ''

        switch (action) {
            case 'handle':
                // Technician/Manager claims this chat
                if (userRole === 'EMPLOYEE') {
                    return NextResponse.json({ error: 'Only support staff can handle chats' }, { status: 403 })
                }
                if (chatSession.handlerId) {
                    return NextResponse.json({ error: 'Chat already has a handler' }, { status: 400 })
                }
                updateData = {
                    handlerId: userId,
                    status: 'IN_PROGRESS'
                }
                systemMessage = `${userName} is now handling this chat`
                break

            case 'request_close':
                // Request to close the chat
                if (chatSession.status === 'CLOSED') {
                    return NextResponse.json({ error: 'Chat is already closed' }, { status: 400 })
                }

                // Check if close is already requested and this is confirmation
                if (chatSession.closeRequestedBy && chatSession.closeRequestedBy !== userId) {
                    // Other party requested, this is confirmation - CLOSE IT
                    updateData = {
                        status: 'CLOSED',
                        closeRequestedBy: null,
                        closeRequestedAt: null
                    }
                    systemMessage = `Chat closed by mutual agreement`
                } else if (chatSession.closeRequestedBy === userId) {
                    // Same person requested again - do nothing
                    return NextResponse.json({ message: 'Close already requested by you' })
                } else {
                    // New close request
                    updateData = {
                        status: 'CLOSE_REQUESTED',
                        closeRequestedBy: userId,
                        closeRequestedAt: new Date()
                    }
                    systemMessage = `${userName} requested to close this chat. Waiting for confirmation.`
                }
                break

            case 'reject_close':
                // Reject close request - reopen
                if (chatSession.status !== 'CLOSE_REQUESTED') {
                    return NextResponse.json({ error: 'No close request pending' }, { status: 400 })
                }
                updateData = {
                    status: 'IN_PROGRESS',
                    closeRequestedBy: null,
                    closeRequestedAt: null
                }
                systemMessage = `${userName} rejected the close request. Chat continues.`
                break

            case 'force_close':
                // Force close after 6 hours timeout (only technician)
                if (userRole === 'EMPLOYEE') {
                    return NextResponse.json({ error: 'Only support staff can force close' }, { status: 403 })
                }
                if (chatSession.status !== 'CLOSE_REQUESTED' || !chatSession.closeRequestedAt) {
                    return NextResponse.json({ error: 'No pending close request' }, { status: 400 })
                }
                const hoursSinceRequest = (Date.now() - new Date(chatSession.closeRequestedAt).getTime()) / (1000 * 60 * 60)
                if (hoursSinceRequest < 6) {
                    return NextResponse.json({
                        error: `Cannot force close yet. Wait ${(6 - hoursSinceRequest).toFixed(1)} more hours.`
                    }, { status: 400 })
                }
                updateData = {
                    status: 'CLOSED',
                    closeRequestedBy: null,
                    closeRequestedAt: null
                }
                systemMessage = `Chat closed due to no response (6-hour timeout)`
                break

            default:
                return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
        }

        // Update session
        const updated = await prisma.chatSession.update({
            where: { id },
            data: updateData
        })

        // Broadcast to Pusher
        const { pusherServer, PUSHER_CHANNELS } = await import('@/lib/pusher')

        await pusherServer.trigger(PUSHER_CHANNELS.CHAT, 'session-updated', {
            sessionId: id,
            status: updated.status,
            handlerId: updated.handlerId,
            handlerName: userName // Only accurate if action was 'handle'
        })

        // Add system message if any
        if (systemMessage) {
            const msg = await prisma.chatMessage.create({
                data: {
                    sessionId: id,
                    senderId: userId,
                    senderName: 'System',
                    senderRole: 'SYSTEM',
                    content: systemMessage,
                    isSystem: true
                }
            })

            await pusherServer.trigger(PUSHER_CHANNELS.CHAT, 'new-message', {
                sessionId: id,
                message: msg
            })
        }

        return NextResponse.json(updated)
    } catch (error) {
        console.error('Failed to update chat session:', error)
        return NextResponse.json({ error: 'Failed to update session' }, { status: 500 })
    }
}
