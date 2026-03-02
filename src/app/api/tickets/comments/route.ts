import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url)
    const ticketId = searchParams.get('ticketId')

    if (!ticketId) {
        return NextResponse.json({ error: 'Ticket ID required' }, { status: 400 })
    }

    try {
        const comments = await prisma.comment.findMany({
            where: { ticketId },
            include: {
                user: { select: { name: true, role: true } }
            },
            orderBy: { createdAt: 'asc' }
        })
        return NextResponse.json(comments)
    } catch {
        return NextResponse.json({ error: 'Failed to fetch comments' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const json = await request.json()
        const { ticketId, content } = json

        if (!ticketId || !content) {
            return NextResponse.json({ error: 'Ticket ID and content required' }, { status: 400 })
        }

        const user = await prisma.user.findUnique({ where: { email: session.user.email } })
        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 })
        }

        const comment = await prisma.comment.create({
            data: {
                content,
                ticketId,
                userId: user.id
            },
            include: {
                user: { select: { name: true, role: true } }
            }
        })

        // Trigger Notification
        try {
            const ticket = await prisma.ticket.findUnique({ where: { id: ticketId }, select: { ticketNumber: true } })
            if (ticket) {
                const { sendCommentNotification } = await import('@/lib/notifications')
                await sendCommentNotification(
                    ticketId,
                    ticket.ticketNumber,
                    content,
                    user.name || 'User',
                    user.id
                )
            }
        } catch (error) {
            console.error('Failed to send comment notification:', error)
        }

        return NextResponse.json(comment)
    } catch (error) {
        console.error('Failed to create comment:', error)
        return NextResponse.json({ error: 'Failed to create comment' }, { status: 500 })
    }
}
