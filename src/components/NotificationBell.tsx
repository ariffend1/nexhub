'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Bell, X, CheckCheck } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Pusher from 'pusher-js'
import { motion, AnimatePresence } from 'framer-motion'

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
    const [_isLoading, setIsLoading] = useState(false)
    const [isAnimating, setIsAnimating] = useState(false)
    const isFetchingRef = useRef(false)

    // Fetch notifications via polling (every 10 seconds)
    const fetchNotifications = useCallback(async () => {
        if (!session?.user || isFetchingRef.current) return

        isFetchingRef.current = true
        try {
            const res = await fetch('/api/notifications')
            if (res.ok) {
                const data = await res.json()
                if (Array.isArray(data.notifications)) {
                    setNotifications(data.notifications)
                    setUnreadCount(data.unreadCount || 0)
                }
            }
        } catch (error) {
            console.error('Failed to fetch notifications:', error)
        } finally {
            isFetchingRef.current = false
            setIsLoading(false)
        }
    }, [session?.user])

    // Initial fetch and Pusher Setup
    useEffect(() => {
        if (!session?.user?.id) return

        setIsLoading(true)
        fetchNotifications()

        // Setup Pusher
        const pusherKey = process.env.NEXT_PUBLIC_PUSHER_KEY
        const pusherCluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER

        if (pusherKey && pusherCluster) {
            const pusher = new Pusher(pusherKey, {
                cluster: pusherCluster,
            })

            const channel = pusher.subscribe(`user-notification-${session.user.id}`)

            channel.bind('new-notification', (data: Notification) => {
                setNotifications(prev => [data, ...prev])
                setUnreadCount(prev => prev + 1)
                setIsAnimating(true)
                setTimeout(() => setIsAnimating(false), 500)
            })

            return () => {
                channel.unbind_all()
                channel.unsubscribe()
                pusher.disconnect()
            }
        }
    }, [session?.user?.id, fetchNotifications])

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
            <motion.button
                onClick={() => setIsOpen(!isOpen)}
                animate={isAnimating ? {
                    rotate: [0, -15, 15, -15, 15, 0],
                    scale: [1, 1.2, 1.2, 1.2, 1.2, 1]
                } : {}}
                transition={{ duration: 0.5 }}
                className="relative p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                title="Notifications"
            >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                    <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-black rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center border-2 border-white dark:border-slate-800"
                    >
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </motion.span>
                )}
            </motion.button>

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
