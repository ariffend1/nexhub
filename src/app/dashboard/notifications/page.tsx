'use client'

import { useState, useEffect, useCallback } from 'react'
import { Bell, CheckCheck, Trash2, Clock } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { HelpButton } from '@/components/HelpButton'

interface Notification {
    id: string
    title: string
    message: string
    type: string
    isRead: boolean
    link?: string
    createdAt: string
}

export default function NotificationsPage() {
    const [notifications, setNotifications] = useState<Notification[]>([])
    const [loading, setLoading] = useState(true)
    const [filter, setFilter] = useState<'all' | 'unread'>('all')
    const router = useRouter()

    const fetchNotifications = useCallback(async () => {
        setLoading(true)
        try {
            const url = filter === 'unread'
                ? '/api/notifications?filter=unread&limit=50'
                : '/api/notifications?limit=50'

            const res = await fetch(url)
            const data = await res.json()
            setNotifications(data)
        } catch {
            console.error('Failed to fetch notifications')
        } finally {
            setLoading(false)
        }
    }, [filter])

    useEffect(() => {
        fetchNotifications()
    }, [fetchNotifications])

    async function markAsRead(id?: string) {
        try {
            const res = await fetch('/api/notifications', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id })
            })

            if (res.ok) {
                if (id) {
                    setNotifications(notifications.map(n =>
                        n.id === id ? { ...n, isRead: true } : n
                    ))
                } else {
                    setNotifications(notifications.map(n => ({ ...n, isRead: true })))
                }
            }
        } catch {
            console.error('Failed to mark as read')
        }
    }

    async function deleteNotification(id?: string) {
        if (!id && !confirm('Are you sure you want to clear ALL notifications?')) return

        try {
            const url = id ? `/api/notifications?id=${id}` : '/api/notifications'
            const res = await fetch(url, { method: 'DELETE' })

            if (res.ok) {
                if (id) {
                    setNotifications(notifications.filter(n => n.id !== id))
                } else {
                    setNotifications([])
                }
            }
        } catch {
            console.error('Failed to delete notification')
        }
    }

    const getTypeIcon = (type: string) => {
        switch (type) {
            case 'TICKET_NEW': return '🎫'
            case 'TICKET_ASSIGNED': return '👤'
            case 'STATUS_CHANGE': return '🔄'
            case 'COMMENT_NEW': return '💬'
            case 'SLA_WARNING': return '⚠️'
            case 'STOCK_ALERT': return '📦'
            case 'USER_REGISTERED': return '👋'
            default: return '🔔'
        }
    }

    const getTypeColor = (type: string) => {
        switch (type) {
            case 'TICKET_NEW': return 'text-blue-600 bg-blue-100'
            case 'SLA_WARNING': return 'text-red-600 bg-red-100'
            case 'STOCK_ALERT': return 'text-orange-600 bg-orange-100'
            case 'STATUS_CHANGE': return 'text-purple-600 bg-purple-100'
            default: return 'text-slate-600 bg-slate-100'
        }
    }

    if (loading && notifications.length === 0) {
        return <div className="p-8 text-center text-slate-500">Loading notifications...</div>
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6 pb-12">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2">
                        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                            <Bell className="w-6 h-6 text-blue-600" />
                            Notifications
                        </h1>
                        <HelpButton pageKey="dashboard" />
                    </div>
                    <p className="text-slate-500">Stay updated with system activities.</p>
                </div>

                <div className="flex gap-2">
                    <div className="flex items-center bg-white border border-slate-200 rounded-lg p-1">
                        <button
                            onClick={() => setFilter('all')}
                            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${filter === 'all' ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-700'
                                }`}
                        >
                            All
                        </button>
                        <button
                            onClick={() => setFilter('unread')}
                            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${filter === 'unread' ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:text-slate-700'
                                }`}
                        >
                            Unread
                        </button>
                    </div>

                    <button
                        onClick={() => markAsRead()}
                        className="flex items-center px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors"
                    >
                        <CheckCheck className="w-4 h-4 mr-2" />
                        Mark All Read
                    </button>

                    <button
                        onClick={() => deleteNotification()}
                        className="flex items-center px-4 py-2 bg-white border border-slate-200 text-red-600 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors"
                    >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Clear All
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden min-h-[400px]">
                {notifications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-[400px] text-slate-400">
                        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                            <Bell className="w-8 h-8 opacity-50" />
                        </div>
                        <p className="text-lg font-medium text-slate-600">No notifications</p>
                        <p className="text-sm">You&apos;re all caught up!</p>
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {notifications.map((notification) => (
                            <div
                                key={notification.id}
                                className={`p-4 hover:bg-slate-50 transition-colors flex gap-4 group ${!notification.isRead ? 'bg-blue-50/30' : ''
                                    }`}
                            >
                                <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${getTypeColor(notification.type)}`}>
                                    {getTypeIcon(notification.type)}
                                </div>

                                <div className="flex-1 min-w-0 pt-0.5">
                                    <div className="flex justify-between items-start mb-1">
                                        <h3 className={`text-sm font-semibold  ${!notification.isRead ? 'text-slate-900' : 'text-slate-600'}`}>
                                            {notification.title}
                                            {!notification.isRead && (
                                                <span className="ml-2 inline-block w-2 h-2 rounded-full bg-blue-500 align-middle"></span>
                                            )}
                                        </h3>
                                        <span className="text-xs text-slate-400 flex items-center gap-1 whitespace-nowrap ml-2">
                                            <Clock className="w-3 h-3" />
                                            {new Date(notification.createdAt).toLocaleString()}
                                        </span>
                                    </div>

                                    <p className="text-sm text-slate-600 mb-2 leading-relaxed">
                                        {notification.message}
                                    </p>

                                    <div className="flex items-center gap-4 mt-2">
                                        {notification.link && (
                                            <button
                                                onClick={() => {
                                                    markAsRead(notification.id)
                                                    router.push(notification.link!)
                                                }}
                                                className="text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                                            >
                                                View Details
                                            </button>
                                        )}

                                        {!notification.isRead && (
                                            <button
                                                onClick={() => markAsRead(notification.id)}
                                                className="text-xs font-medium text-slate-500 hover:text-slate-700"
                                            >
                                                Mark as read
                                            </button>
                                        )}

                                        <button
                                            onClick={() => deleteNotification(notification.id)}
                                            className="text-xs font-medium text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity ml-auto"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
