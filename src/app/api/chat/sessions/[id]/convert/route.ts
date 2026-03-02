import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

interface RouteParams {
    params: Promise<{ id: string }>
}

// POST /api/chat/sessions/[id]/convert - Convert chat to ticket
export async function POST(request: Request, { params }: RouteParams) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Only support staff can convert to ticket
        const allowedRoles = ['TECHNICIAN', 'MANAGER', 'ADMIN', 'SUPER_ADMIN']
        if (!allowedRoles.includes(session.user.role)) {
            return NextResponse.json({ error: 'Only support staff can convert chat to ticket' }, { status: 403 })
        }

        const { id } = await params
        const body = await request.json()
        const { priority = 'MEDIUM', assignToSelf = true } = body

        // Get chat session with messages
        const chatSession = await prisma.chatSession.findUnique({
            where: { id },
            include: {
                messages: {
                    orderBy: { createdAt: 'asc' },
                    take: 10 // First 10 messages for description
                }
            }
        })

        if (!chatSession) {
            return NextResponse.json({ error: 'Chat session not found' }, { status: 404 })
        }

        // Build description from chat messages
        const chatSummary = chatSession.messages
            .filter(m => !m.isSystem)
            .map(m => `[${m.senderName}]: ${m.content}`)
            .join('\n')

        // Get first message as title (truncated)
        const firstMessage = chatSession.messages.find(m => !m.isSystem)
        const title = firstMessage
            ? `[Chat] ${firstMessage.content.substring(0, 100)}${firstMessage.content.length > 100 ? '...' : ''}`
            : `[Chat] From ${chatSession.employeeName}`

        // Create ticket
        const ticket = await prisma.ticket.create({
            data: {
                title,
                description: `--- Converted from Chat ---\n\nChat ID: ${chatSession.id}\nEmployee: ${chatSession.employeeName}\nHandler: ${chatSession.handlerName || 'N/A'}\n\n--- Chat History ---\n${chatSummary}`,
                status: 'IN_PROGRESS',
                priority: priority as 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL',
                reporterId: chatSession.employeeId,
                assigneeId: assignToSelf ? session.user.id : null
            }
        })

        // Add system message to chat
        await prisma.chatMessage.create({
            data: {
                sessionId: id,
                senderId: session.user.id,
                senderName: 'System',
                senderRole: 'SYSTEM',
                content: `This chat has been converted to Ticket #${ticket.id.slice(-6).toUpperCase()}`,
                isSystem: true
            }
        })

        // Optionally close the chat
        await prisma.chatSession.update({
            where: { id },
            data: {
                status: 'CLOSED',
                closedAt: new Date()
            }
        })

        // Log activity
        await prisma.auditLog.create({
            data: {
                userId: session.user.id,
                action: 'CHAT_TO_TICKET',
                details: `Converted chat session ${id} to ticket ${ticket.id}`
            }
        })

        return NextResponse.json({
            success: true,
            ticketId: ticket.id,
            ticketCode: ticket.id.slice(-6).toUpperCase(),
            message: 'Chat converted to ticket successfully'
        })
    } catch (error) {
        console.error('Failed to convert chat to ticket:', error)
        return NextResponse.json({ error: 'Failed to convert chat to ticket' }, { status: 500 })
    }
}
