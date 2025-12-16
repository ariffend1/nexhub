import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
        return new Response('Unauthorized', { status: 401 })
    }

    const userId = (session.user as { id?: string }).id
    if (!userId) {
        return new Response('User ID not found', { status: 400 })
    }

    const encoder = new TextEncoder()

    const stream = new ReadableStream({
        async start(controller) {
            // Send initial ping
            controller.enqueue(encoder.encode('event: ping\ndata: connected\n\n'))

            // Check for new notifications every 5 seconds
            const interval = setInterval(async () => {
                try {
                    const unreadCount = await prisma.notification.count({
                        where: {
                            userId,
                            isRead: false
                        }
                    })

                    // Get latest 5 unread notifications
                    const notifications = await prisma.notification.findMany({
                        where: {
                            userId,
                            isRead: false
                        },
                        orderBy: { createdAt: 'desc' },
                        take: 5
                    })

                    const data = JSON.stringify({
                        unreadCount,
                        notifications: notifications.map(n => ({
                            id: n.id,
                            title: n.title,
                            message: n.message,
                            type: n.type,
                            link: n.link,
                            createdAt: n.createdAt
                        }))
                    })

                    controller.enqueue(encoder.encode(`event: notifications\ndata: ${data}\n\n`))
                } catch {
                    console.error('SSE notification error:')
                }
            }, 5000)

            // Cleanup on close
            request.signal.addEventListener('abort', () => {
                clearInterval(interval)
                controller.close()
            })
        }
    })

    return new Response(stream, {
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache, no-transform',
            'Connection': 'keep-alive',
            'X-Accel-Buffering': 'no'
        }
    })
}
