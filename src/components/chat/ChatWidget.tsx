'use client'

import { useState, useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'
import Pusher from 'pusher-js'
import {
    MessageCircle,
    X,
    Send,
    Users,
    Inbox,
    Check,
    Clock,
    ArrowLeft,
    Loader2,
    AlertCircle,
    Ticket
} from 'lucide-react'

interface ChatMessage {
    id: string
    senderId: string
    senderName: string
    senderRole: string
    content: string
    isSystem: boolean
    createdAt: string
}

interface ChatSession {
    id: string
    employeeId: string
    employeeName: string
    handlerId: string | null
    handlerName: string | null
    status: 'OPEN' | 'IN_PROGRESS' | 'CLOSE_REQUESTED' | 'CLOSED'
    closeRequestedBy: string | null
    closeRequestedAt: string | null
    lastMessage: ChatMessage | null
    messageCount: number
    createdAt: string
    updatedAt: string
}

export function ChatWidget() {
    const { data: session } = useSession()
    const [isOpen, setIsOpen] = useState(false)
    const [activeTab, setActiveTab] = useState<'helpdesk' | 'team'>('helpdesk')
    const [sessions, setSessions] = useState<ChatSession[]>([])
    const [activeSession, setActiveSession] = useState<ChatSession | null>(null)
    const [messages, setMessages] = useState<ChatMessage[]>([])
    const [teamMessages, setTeamMessages] = useState<ChatMessage[]>([])
    const [newMessage, setNewMessage] = useState('')
    const [loading, setLoading] = useState(false)
    const [sending, setSending] = useState(false)
    const messagesEndRef = useRef<HTMLDivElement>(null)

    const userRole = session?.user?.role || 'EMPLOYEE'
    const userId = session?.user?.id
    const isSupport = ['TECHNICIAN', 'MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(userRole)

    // Setup Pusher connection
    useEffect(() => {
        if (!isOpen) return

        // Fetch initial data
        fetchSessions()
        if (activeTab === 'team' && isSupport) fetchTeamMessages()

        // Init Pusher
        const pusher = new Pusher(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
            cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
        })

        const channel = pusher.subscribe('nexhub-chat')

        // Listen for new messages globally
        channel.bind('new-message', (data: { sessionId: string; message: ChatMessage }) => {
            // Update active session messages if it matches
            setActiveSession(prev => {
                if (prev?.id === data.sessionId) {
                    setMessages(msgs => [...msgs, data.message])
                    return { ...prev, lastMessage: data.message }
                }
                return prev
            })
            // Update session list to show last message
            setSessions(prev => prev.map(s =>
                s.id === data.sessionId ? { ...s, lastMessage: data.message, updatedAt: new Date().toISOString() } : s
            ).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()))
        })

        // Listen for team messages
        if (isSupport) {
            channel.bind('team-message', (data: { message: ChatMessage }) => {
                setTeamMessages(prev => [...prev, data.message])
            })
        }

        return () => {
            channel.unbind_all()
            channel.unsubscribe()
            pusher.disconnect()
        }
    }, [isOpen, isSupport])

    // Fetch messages for active session when session changes
    useEffect(() => {
        if (activeSession) {
            fetchMessages(activeSession.id)
        }
    }, [activeSession?.id])

    // Fetch team messages when switching to team tab and if not yet fetched
    useEffect(() => {
        if (isOpen && activeTab === 'team' && isSupport && teamMessages.length === 0) {
            fetchTeamMessages()
        }
    }, [isOpen, activeTab, isSupport])

    // Scroll to bottom on new messages
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages, teamMessages])

    async function fetchSessions() {
        try {
            const res = await fetch('/api/chat/sessions')
            if (res.ok) {
                const data = await res.json()
                setSessions(data)
            }
        } catch (error) {
            console.error('Failed to fetch sessions:', error)
        }
    }

    async function fetchMessages(sessionId: string) {
        try {
            const res = await fetch(`/api/chat/sessions/${sessionId}`)
            if (res.ok) {
                const data = await res.json()
                setMessages(data.messages || [])
                setActiveSession(prev => prev ? { ...prev, ...data } : data)
            }
        } catch (error) {
            console.error('Failed to fetch messages:', error)
        }
    }

    async function fetchTeamMessages() {
        try {
            const res = await fetch('/api/chat/team')
            if (res.ok) {
                const data = await res.json()
                setTeamMessages(data)
            }
        } catch (error) {
            console.error('Failed to fetch team messages:', error)
        }
    }

    async function startNewChat() {
        if (!newMessage.trim()) return
        setLoading(true)
        try {
            const res = await fetch('/api/chat/sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: newMessage })
            })
            if (res.ok) {
                const data = await res.json()
                setActiveSession(data)
                setNewMessage('')
                fetchSessions()
            } else {
                const error = await res.json()
                if (error.sessionId) {
                    // Already has active session, switch to it
                    const existing = sessions.find(s => s.id === error.sessionId)
                    if (existing) setActiveSession(existing)
                }
            }
        } catch (error) {
            console.error('Failed to start chat:', error)
        } finally {
            setLoading(false)
        }
    }

    async function sendMessage() {
        if (!newMessage.trim() || sending) return
        setSending(true)
        try {
            const endpoint = activeTab === 'team'
                ? '/api/chat/team'
                : `/api/chat/sessions/${activeSession?.id}/messages`

            const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content: newMessage })
            })
            if (res.ok) {
                setNewMessage('')
                // PUSHER WILL HANDLE ADDING THE MESSAGE TO THE UI
            }
        } catch (error) {
            console.error('Failed to send message:', error)
        } finally {
            setSending(false)
        }
    }

    async function handleSession(sessionId: string) {
        try {
            const res = await fetch(`/api/chat/sessions/${sessionId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'handle' })
            })
            if (res.ok) {
                fetchSessions()
                fetchMessages(sessionId)
            }
        } catch (error) {
            console.error('Failed to handle session:', error)
        }
    }

    async function requestClose() {
        if (!activeSession) return
        try {
            const res = await fetch(`/api/chat/sessions/${activeSession.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'request_close' })
            })
            if (res.ok) {
                fetchMessages(activeSession.id)
                fetchSessions()
            }
        } catch (error) {
            console.error('Failed to request close:', error)
        }
    }

    async function rejectClose() {
        if (!activeSession) return
        try {
            const res = await fetch(`/api/chat/sessions/${activeSession.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'reject_close' })
            })
            if (res.ok) {
                fetchMessages(activeSession.id)
                fetchSessions()
            }
        } catch (error) {
            console.error('Failed to reject close:', error)
        }
    }

    async function convertToTicket() {
        if (!activeSession) return
        if (!confirm('Convert this chat to a ticket? The chat will be closed.')) return

        try {
            const res = await fetch(`/api/chat/sessions/${activeSession.id}/convert`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ priority: 'MEDIUM', assignToSelf: true })
            })
            if (res.ok) {
                const data = await res.json()
                alert(`Ticket created: #${data.ticketCode}`)
                setActiveSession(null)
                fetchSessions()
            } else {
                const error = await res.json()
                alert(error.error || 'Failed to convert')
            }
        } catch (error) {
            console.error('Failed to convert to ticket:', error)
            alert('Failed to convert chat to ticket')
        }
    }

    function getRoleBadgeColor(role: string) {
        switch (role) {
            case 'MANAGER': return 'bg-purple-100 text-purple-700'
            case 'TECHNICIAN': return 'bg-blue-100 text-blue-700'
            case 'ADMIN': case 'SUPER_ADMIN': return 'bg-red-100 text-red-700'
            case 'EMPLOYEE': return 'bg-slate-100 text-slate-700'
            case 'SYSTEM': return 'bg-amber-100 text-amber-700'
            default: return 'bg-slate-100 text-slate-700'
        }
    }

    function getStatusColor(status: string) {
        switch (status) {
            case 'OPEN': return 'bg-blue-500'
            case 'IN_PROGRESS': return 'bg-amber-500'
            case 'CLOSE_REQUESTED': return 'bg-orange-500'
            case 'CLOSED': return 'bg-slate-400'
            default: return 'bg-slate-400'
        }
    }

    const unreadCount = sessions.filter(s => s.status === 'OPEN' && isSupport).length

    if (!session) return null

    return (
        <>
            {/* Floating Button */}
            <button
                onClick={() => setIsOpen(true)}
                className="fixed bottom-6 right-6 z-40 p-4 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 hover:scale-110 transition-all"
            >
                <MessageCircle className="w-6 h-6" />
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                        {unreadCount}
                    </span>
                )}
            </button>

            {/* Chat Window */}
            {isOpen && (
                <div className="fixed bottom-6 right-6 z-50 w-96 h-[600px] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
                    {/* Header */}
                    <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
                        <div className="flex items-center gap-3">
                            {activeSession && (
                                <button
                                    onClick={() => setActiveSession(null)}
                                    className="p-1 hover:bg-white/20 rounded-lg transition-colors"
                                >
                                    <ArrowLeft className="w-5 h-5" />
                                </button>
                            )}
                            <MessageCircle className="w-5 h-5" />
                            <span className="font-bold">
                                {activeSession
                                    ? (isSupport ? activeSession.employeeName : 'Chat Support')
                                    : 'NexHub Chat'}
                            </span>
                        </div>
                        <button
                            onClick={() => { setIsOpen(false); setActiveSession(null) }}
                            className="p-1 hover:bg-white/20 rounded-lg transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Tabs (for support) */}
                    {isSupport && !activeSession && (
                        <div className="flex border-b border-slate-200">
                            <button
                                onClick={() => setActiveTab('helpdesk')}
                                className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'helpdesk'
                                    ? 'text-blue-600 border-b-2 border-blue-600'
                                    : 'text-slate-500 hover:text-slate-700'
                                    }`}
                            >
                                <Inbox className="w-4 h-4 inline mr-2" />
                                Helpdesk
                            </button>
                            <button
                                onClick={() => setActiveTab('team')}
                                className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'team'
                                    ? 'text-blue-600 border-b-2 border-blue-600'
                                    : 'text-slate-500 hover:text-slate-700'
                                    }`}
                            >
                                <Users className="w-4 h-4 inline mr-2" />
                                Team Room
                            </button>
                        </div>
                    )}

                    {/* Content Area */}
                    <div className="flex-1 overflow-y-auto">
                        {/* Session List */}
                        {!activeSession && activeTab === 'helpdesk' && (
                            <div className="divide-y divide-slate-100">
                                {sessions.length === 0 ? (
                                    <div className="p-8 text-center text-slate-500">
                                        <MessageCircle className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                                        <p className="font-medium">Belum ada chat</p>
                                        <p className="text-sm mt-1">
                                            {isSupport ? 'Menunggu chat masuk...' : 'Mulai chat dengan mengetik pesan'}
                                        </p>
                                    </div>
                                ) : (
                                    sessions.map(s => (
                                        <div
                                            key={s.id}
                                            onClick={() => setActiveSession(s)}
                                            className="p-4 hover:bg-slate-50 cursor-pointer transition-colors"
                                        >
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-center gap-2">
                                                    <div className={`w-2 h-2 rounded-full ${getStatusColor(s.status)}`} />
                                                    <span className="font-semibold text-slate-900">
                                                        {isSupport ? s.employeeName : 'Chat Support'}
                                                    </span>
                                                </div>
                                                <span className="text-xs text-slate-400">
                                                    {new Date(s.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </span>
                                            </div>
                                            {s.lastMessage && (
                                                <p className="text-sm text-slate-500 mt-1 line-clamp-1">
                                                    {s.lastMessage.content}
                                                </p>
                                            )}
                                            {isSupport && s.status === 'OPEN' && !s.handlerId && (
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleSession(s.id) }}
                                                    className="mt-2 px-3 py-1 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 transition-colors"
                                                >
                                                    Handle Chat
                                                </button>
                                            )}
                                        </div>
                                    ))
                                )}
                            </div>
                        )}

                        {/* Chat Messages (Helpdesk) */}
                        {activeSession && (
                            <div className="p-4 space-y-4">
                                {/* Status Banner */}
                                {activeSession.status === 'CLOSE_REQUESTED' && (
                                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                                        <div className="flex items-start gap-2">
                                            <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                                            <div className="text-sm">
                                                <p className="font-medium text-amber-800">Close Request Pending</p>
                                                <p className="text-amber-600 mt-1">
                                                    {activeSession.closeRequestedBy === userId
                                                        ? 'Menunggu konfirmasi...'
                                                        : 'Setuju untuk menutup chat?'}
                                                </p>
                                                {activeSession.closeRequestedBy !== userId && (
                                                    <div className="flex gap-2 mt-2">
                                                        <button
                                                            onClick={requestClose}
                                                            className="px-3 py-1 bg-green-600 text-white text-xs font-medium rounded-lg hover:bg-green-700"
                                                        >
                                                            <Check className="w-3 h-3 inline mr-1" />
                                                            Setuju
                                                        </button>
                                                        <button
                                                            onClick={rejectClose}
                                                            className="px-3 py-1 bg-red-600 text-white text-xs font-medium rounded-lg hover:bg-red-700"
                                                        >
                                                            <X className="w-3 h-3 inline mr-1" />
                                                            Belum Selesai
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Messages */}
                                {messages.map(msg => (
                                    <div key={msg.id} className={`${msg.senderId === userId ? 'ml-8' : 'mr-8'}`}>
                                        {msg.isSystem ? (
                                            <div className="text-center">
                                                <span className="px-3 py-1 bg-slate-100 text-slate-500 text-xs rounded-full">
                                                    {msg.content}
                                                </span>
                                            </div>
                                        ) : (
                                            <div className={`rounded-2xl p-3 ${msg.senderId === userId
                                                ? 'bg-blue-600 text-white ml-auto'
                                                : 'bg-slate-100 text-slate-900'
                                                }`}>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="text-xs font-semibold">{msg.senderName}</span>
                                                    <span className={`px-1.5 py-0.5 text-[10px] font-medium rounded ${msg.senderId === userId ? 'bg-white/20' : getRoleBadgeColor(msg.senderRole)
                                                        }`}>
                                                        {msg.senderRole}
                                                    </span>
                                                </div>
                                                <p className="text-sm">{msg.content}</p>
                                                <p className={`text-[10px] mt-1 ${msg.senderId === userId ? 'text-white/70' : 'text-slate-400'
                                                    }`}>
                                                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                ))}
                                <div ref={messagesEndRef} />
                            </div>
                        )}

                        {/* Team Room Messages */}
                        {!activeSession && activeTab === 'team' && isSupport && (
                            <div className="p-4 space-y-4">
                                {teamMessages.length === 0 ? (
                                    <div className="text-center text-slate-500 py-8">
                                        <Users className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                                        <p>Belum ada pesan di Team Room</p>
                                    </div>
                                ) : (
                                    teamMessages.map(msg => (
                                        <div key={msg.id} className={`${msg.senderId === userId ? 'ml-8' : 'mr-8'}`}>
                                            <div className={`rounded-2xl p-3 ${msg.senderId === userId
                                                ? 'bg-indigo-600 text-white'
                                                : 'bg-slate-100 text-slate-900'
                                                }`}>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="text-xs font-semibold">{msg.senderName}</span>
                                                    <span className={`px-1.5 py-0.5 text-[10px] font-medium rounded ${msg.senderId === userId ? 'bg-white/20' : getRoleBadgeColor(msg.senderRole)
                                                        }`}>
                                                        {msg.senderRole}
                                                    </span>
                                                </div>
                                                <p className="text-sm">{msg.content}</p>
                                                <p className={`text-[10px] mt-1 ${msg.senderId === userId ? 'text-white/70' : 'text-slate-400'
                                                    }`}>
                                                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </p>
                                            </div>
                                        </div>
                                    ))
                                )}
                                <div ref={messagesEndRef} />
                            </div>
                        )}
                    </div>

                    {/* Input Area */}
                    <div className="p-4 border-t border-slate-200 bg-slate-50">
                        {/* Action Buttons for Active Session */}
                        {activeSession && activeSession.status !== 'CLOSED' && (
                            <div className="flex justify-center gap-4 mb-3">
                                {isSupport && (
                                    <button
                                        onClick={convertToTicket}
                                        className="text-xs text-blue-600 hover:text-blue-800 transition-colors flex items-center"
                                    >
                                        <Ticket className="w-3 h-3 mr-1" />
                                        Convert to Ticket
                                    </button>
                                )}
                                {activeSession.status !== 'CLOSE_REQUESTED' && (
                                    <button
                                        onClick={requestClose}
                                        className="text-xs text-slate-500 hover:text-red-600 transition-colors flex items-center"
                                    >
                                        <Clock className="w-3 h-3 mr-1" />
                                        Request Close
                                    </button>
                                )}
                            </div>
                        )}

                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault()
                                        if (activeSession || activeTab === 'team') {
                                            sendMessage()
                                        } else if (!isSupport) {
                                            startNewChat()
                                        }
                                    }
                                }}
                                placeholder={
                                    activeSession
                                        ? 'Ketik pesan...'
                                        : activeTab === 'team'
                                            ? 'Pesan ke Team Room...'
                                            : isSupport
                                                ? 'Pilih chat untuk reply...'
                                                : 'Ketik pesan untuk mulai chat...'
                                }
                                disabled={(activeSession?.status === 'CLOSED') || (!activeSession && activeTab === 'helpdesk' && isSupport)}
                                className="flex-1 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none disabled:bg-slate-100 disabled:text-slate-400"
                            />
                            <button
                                onClick={() => {
                                    if (activeSession || activeTab === 'team') {
                                        sendMessage()
                                    } else if (!isSupport) {
                                        startNewChat()
                                    }
                                }}
                                disabled={!newMessage.trim() || sending || loading || (activeSession?.status === 'CLOSED')}
                                className="p-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
                            >
                                {sending || loading ? (
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                ) : (
                                    <Send className="w-5 h-5" />
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}
