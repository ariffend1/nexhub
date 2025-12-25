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

            // Heartbeat to keep connection alive (every 30 seconds)
            const heartbeatInterval = setInterval(() => {
                try {
                    controller.enqueue(encoder.encode(': heartbeat\n\n'))
                } catch (error) {
                    console.error('Heartbeat error:', error)
                    clearInterval(heartbeatInterval)
                }
            }, 30000)

            // Check for new notifications every 5 seconds
            const interval = setInterval(async () => {
                try {
                    // Use Promise.race to add timeout to Prisma queries (3 seconds)
                    const queryPromise = Promise.all([
                        prisma.notification.count({
                            where: {
                                userId,
                                isRead: false
                            }
                        }),
                        prisma.notification.findMany({
                            where: {
                                userId,
                                isRead: false
                            },
                            orderBy: { createdAt: 'desc' },
                            take: 5
                        })
                    ])

                    const timeoutPromise = new Promise<never>((_, reject) =>
                        setTimeout(() => reject(new Error('Query timeout')), 3000)
                    )

                    const [unreadCount, notifications] = await Promise.race([queryPromise, timeoutPromise])

                    // Validate and serialize data
                    const data = JSON.stringify({
                        unreadCount: typeof unreadCount === 'number' ? unreadCount : 0,
                        notifications: Array.isArray(notifications) ? notifications.map(n => ({
                            id: String(n.id),
                            title: String(n.title || ''),
                            message: String(n.message || ''),
                            type: String(n.type || 'SYSTEM'),
                            link: n.link ? String(n.link) : undefined,
                            createdAt: n.createdAt instanceof Date ? n.createdAt.toISOString() : new Date().toISOString()
                        })) : []
                    })

                    controller.enqueue(encoder.encode(`event: notifications\ndata: ${data}\n\n`))
                } catch (error) {
                    console.error('SSE notification error:', error instanceof Error ? error.message : error)
                    // Send empty data instead of crashing
                    const fallbackData = JSON.stringify({ unreadCount: 0, notifications: [] })
                    controller.enqueue(encoder.encode(`event: notifications\ndata: ${fallbackData}\n\n`))
                }
            }, 5000)

            // Cleanup on close
            request.signal.addEventListener('abort', () => {
                clearInterval(interval)
                clearInterval(heartbeatInterval)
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
