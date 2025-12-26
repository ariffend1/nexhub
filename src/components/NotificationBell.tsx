'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Bell, X, CheckCheck } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'

interface Notification {
    id: string
    title: string
    message: string
    type: string
    link?: string
    createdAt: string
}

export default function NotificationBell() {
    const { data: session } = useSession()
    const router = useRouter()
    const [isOpen, setIsOpen] = useState(false)
    const [unreadCount, setUnreadCount] = useState(0)
    const [notifications, setNotifications] = useState<Notification[]>([])
    const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'error' | 'closed'>('connecting')
    const retryCountRef = useRef(0)
    const maxRetries = 3

    // Connect to SSE with retry logic
    useEffect(() => {
        // DISABLED: SSE causing React Error #185 (infinite loop)
        // TODO: Debug and re-enable after fixing the root cause
        const ENABLE_SSE = false

        if (!ENABLE_SSE || !session?.user) return

        const userId = (session.user as { id?: string }).id
        if (!userId) return

        let eventSource: EventSource | null = null
        let retryTimeout: NodeJS.Timeout | null = null
        let isMounted = true

        const connectSSE = () => {
            if (!isMounted || retryCountRef.current >= maxRetries) {
                setConnectionStatus('closed')
                return
            }

            try {
                setConnectionStatus('connecting')
                eventSource = new EventSource('/api/notifications/sse')

                eventSource.addEventListener('ping', () => {
                    if (isMounted) {
                        setConnectionStatus('connected')
                        retryCountRef.current = 0 // Reset retry count on successful connection
                    }
                })

                eventSource.addEventListener('notifications', (event) => {
                    if (!isMounted) return

                    try {
                        // Defensive data parsing
                        if (!event.data || typeof event.data !== 'string') {
                            console.warn('Invalid SSE data format')
                            return
                        }

                        const data = JSON.parse(event.data)

                        // Validate data structure
                        if (typeof data.unreadCount === 'number' && Array.isArray(data.notifications)) {
                            setUnreadCount(data.unreadCount)
                            setNotifications(data.notifications)
                        } else {
                            console.warn('Invalid notification data structure', data)
                        }
                    } catch (error) {
                        console.error('Failed to parse notification data:', error)
                    }
                })

                eventSource.addEventListener('error', () => {
                    if (!isMounted) return

                    setConnectionStatus('error')
                    eventSource?.close()

                    // Exponential backoff: 2s, 4s, 8s
                    const backoffDelay = Math.min(2000 * Math.pow(2, retryCountRef.current), 8000)

                    if (retryCountRef.current < maxRetries) {
                        console.log(`SSE connection failed. Retrying in ${backoffDelay}ms (attempt ${retryCountRef.current + 1}/${maxRetries})`)

                        retryTimeout = setTimeout(() => {
                            if (isMounted) {
                                retryCountRef.current += 1
                                connectSSE()
                            }
                        }, backoffDelay)
                    } else {
                        console.warn('SSE max retries reached. Notification updates disabled.')
                        setConnectionStatus('closed')
                    }
                })
            } catch (error) {
                console.error('Failed to create SSE connection:', error)
                setConnectionStatus('error')
            }
        }

        connectSSE()

        return () => {
            isMounted = false
            if (retryTimeout) clearTimeout(retryTimeout)
            if (eventSource) eventSource.close()
        }
    }, [session?.user?.id])

    const markAsRead = useCallback(async (id?: string) => {
        try {
            await fetch('/api/notifications', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id })
            })

            if (id) {
                setNotifications(prev => prev.filter(n => n.id !== id))
                setUnreadCount(prev => Math.max(0, prev - 1))
            } else {
                setNotifications([])
                setUnreadCount(0)
            }
        } catch {
            console.error('Failed to mark as read')
        }
    }, [])

    const handleNotificationClick = (notification: Notification) => {
        markAsRead(notification.id)
        if (notification.link) {
            router.push(notification.link)
        }
        setIsOpen(false)
    }

    const getTypeIcon = (type: string) => {
        switch (type) {
            case 'TICKET_NEW':
            case 'TICKET_ASSIGNED':
                return '🎫'
            case 'STATUS_CHANGE':
                return '🔄'
            case 'COMMENT_NEW':
                return '💬'
            case 'SLA_WARNING':
                return '⚠️'
            case 'USER_REGISTERED':
                return '👤'
            case 'STOCK_ALERT':
                return '📦'
            default:
                return '🔔'
        }
    }

    const formatTime = (dateString: string) => {
        const date = new Date(dateString)
        const now = new Date()
        const diff = now.getTime() - date.getTime()
        const minutes = Math.floor(diff / 60000)
        const hours = Math.floor(diff / 3600000)
        const days = Math.floor(diff / 86400000)

        if (minutes < 1) return 'Just now'
        if (minutes < 60) return `${minutes}m ago`
        if (hours < 24) return `${hours}h ago`
        return `${days}d ago`
    }

    if (!session?.user) return null

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="relative p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                title={`Notifications (${connectionStatus})`}
            >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                )}
                {/* Connection status indicator */}
                {connectionStatus === 'error' && (
                    <span className="absolute bottom-0 right-0 w-2 h-2 bg-yellow-500 rounded-full" title="Connection error - retrying..." />
                )}
                {connectionStatus === 'closed' && (
                    <span className="absolute bottom-0 right-0 w-2 h-2 bg-gray-400 rounded-full" title="Connection closed" />
                )}
            </button>

            {isOpen && (
                <>
                    <div
                        className="fixed inset-0 z-40"
                        onClick={() => setIsOpen(false)}
                    />
                    <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 z-50 overflow-hidden">
                        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                            <h3 className="font-bold text-slate-900">Notifications</h3>
                            {unreadCount > 0 && (
                                <button
                                    onClick={() => markAsRead()}
                                    className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1"
                                >
                                    <CheckCheck className="w-3 h-3" />
                                    Mark all read
                                </button>
                            )}
                        </div>

                        <div className="max-h-96 overflow-y-auto">
                            {notifications.length === 0 ? (
                                <div className="p-6 text-center text-slate-400">
                                    <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                    <p className="text-sm">No new notifications</p>
                                </div>
                            ) : (
                                notifications.map(notification => (
                                    <div
                                        key={notification.id}
                                        onClick={() => handleNotificationClick(notification)}
                                        className="px-4 py-3 hover:bg-slate-50 cursor-pointer border-b border-slate-50 last:border-0 flex items-start gap-3 group"
                                    >
                                        <span className="text-lg flex-shrink-0">
                                            {getTypeIcon(notification.type)}
                                        </span>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-slate-900 truncate">
                                                {notification.title}
                                            </p>
                                            <p className="text-xs text-slate-500 truncate">
                                                {notification.message}
                                            </p>
                                            <p className="text-xs text-slate-400 mt-1">
                                                {formatTime(notification.createdAt)}
                                            </p>
                                        </div>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                markAsRead(notification.id)
                                            }}
                                            className="opacity-0 group-hover:opacity-100 p-1 hover:bg-slate-200 rounded transition-opacity"
                                        >
                                            <X className="w-3 h-3 text-slate-400" />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="px-4 py-2 border-t border-slate-100 bg-slate-50">
                            <button
                                onClick={() => {
                                    router.push('/dashboard/notifications')
                                    setIsOpen(false)
                                }}
                                className="text-xs text-blue-600 hover:text-blue-700 w-full text-center"
                            >
                                View all notifications
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    )
}
