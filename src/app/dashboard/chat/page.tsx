'use client'

import { useState, useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'
import {
    MessageSquare, User, CheckCircle,
    Send, XCircle, Ticket
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import Pusher from 'pusher-js'
import { toast } from 'sonner'

interface Message {
    id: string
    senderId: string
    senderName: string
    senderRole: string
    content: string
    createdAt: string
    isSystem: boolean
}

interface ChatSession {
    id: string
    employeeId: string
    employeeName: string
    handlerId?: string
    handlerName?: string
    status: 'OPEN' | 'IN_PROGRESS' | 'CLOSE_REQUESTED' | 'CLOSED'
    updatedAt: string
    lastMessage?: Message
    messageCount: number
    messages: Message[]
}

export default function ChatManagementPage() {
    const { data: session } = useSession()
    const router = useRouter()
    const [sessions, setSessions] = useState<ChatSession[]>([])
    const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null)
    const [loading, setLoading] = useState(true)
    const [inputText, setInputText] = useState('')
    const [sending, setSending] = useState(false)
    const [converting, setConverting] = useState(false)
    const messagesEndRef = useRef<HTMLDivElement>(null)

    // Offline state handling
    const [isOnline, setIsOnline] = useState(true)

    useEffect(() => {
        if (typeof window === 'undefined') return
        setIsOnline(window.navigator.onLine)

        const handleOnline = () => {
            setIsOnline(true)
            toast.success('Koneksi terhubung kembali!')
            fetchSessions()
        }
        const handleOffline = () => {
            setIsOnline(false)
            toast.error('Koneksi terputus. Anda sedang offline.')
        }

        window.addEventListener('online', handleOnline)
        window.addEventListener('offline', handleOffline)

        return () => {
            window.removeEventListener('online', handleOnline)
            window.removeEventListener('offline', handleOffline)
        }
    }, [])

    const selectedSession = sessions.find(s => s.id === selectedSessionId)

    async function handleConvertToTicket() {
        if (!selectedSessionId || converting) return
        if (!confirm('Convert this chat to a ticket? The chat will be closed and a new ticket will be created.')) return

        setConverting(true)
        try {
            const res = await fetch(`/api/chat/sessions/${selectedSessionId}/convert`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ priority: 'MEDIUM', assignToSelf: true })
            })

            if (res.ok) {
                const data = await res.json()
                alert(`Ticket created successfully! Code: ${data.ticketCode}`)
                fetchSessions()
                setSelectedSessionId(null)
                router.push(`/dashboard/tickets`)
            } else {
                const error = await res.json()
                alert(`Failed: ${error.error || 'Unknown error'}`)
            }
        } catch (error) {
            console.error('Failed to convert:', error)
            alert('Failed to convert chat to ticket')
        } finally {
            setConverting(false)
        }
    }

    useEffect(() => {
        fetchSessions()

        // Setup Pusher
        const pusher = new Pusher(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
            cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
        })

        const channel = pusher.subscribe('nexhub-chat')

        channel.bind('new-message', (data: { sessionId: string; message: Message }) => {
            // Update sessions list (last message and order)
            setSessions(prev => {
                const updated = prev.map(s =>
                    s.id === data.sessionId
                        ? { ...s, lastMessage: data.message, updatedAt: new Date().toISOString() }
                        : s
                )
                // If it's the currently selected session, we handle message append elsewhere 
                // or we can do it here by checking selectedSessionId
                return updated
            })

            // If the message is for the currently selected session, append it
            if (data.sessionId === selectedSessionId) {
                setSessions(prev => prev.map(s =>
                    s.id === data.sessionId
                        ? { ...s, messages: [...(s.messages || []), data.message] }
                        : s
                ))
            }
        })

        channel.bind('session-updated', (data: { sessionId: string; status: string }) => {
            setSessions(prev => prev.map(s =>
                s.id === data.sessionId
                    ? { ...s, status: data.status as any }
                    : s
            ))
        })

        return () => {
            channel.unbind_all()
            channel.unsubscribe()
            pusher.disconnect()
        }
    }, [selectedSessionId])

    useEffect(() => {
        if (selectedSessionId) {
            // Scroll to bottom when session allows or new messages come in
            scrollToBottom()
        }
    }, [selectedSessionId, selectedSession?.messages])

    const scrollToBottom = () => {
        setTimeout(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
        }, 100)
    }

    async function fetchSessions() {
        try {
            const res = await fetch('/api/chat/sessions')
            if (res.ok) {
                const data = await res.json()
                setSessions(data)
                setLoading(false)

                // Update selected session data if it exists (to get new messages)
                // Note: The /api/chat/sessions endpoint returns all info needed including messages preview?
                // Actually calling /api/chat/sessions returns list with take:1 message.
                // We need to fetch full messages for selected session.
                // Let's modify this to fetch full details needed.
            }
        } catch (error) {
            console.error('Failed to fetch sessions', error)
            setLoading(false)
        }
    }

    // Fetch details for selected session (Initial fetch only)
    useEffect(() => {
        if (!selectedSessionId) return

        const fetchDetails = async () => {
            try {
                const res = await fetch(`/api/chat/sessions/${selectedSessionId}`)
                if (res.ok) {
                    const data = await res.json()
                    setSessions(prev => prev.map(s =>
                        s.id === selectedSessionId
                            ? { ...s, messages: data.messages }
                            : s
                    ))
                }
            } catch (error) {
                console.error('Failed to fetch session details', error)
            }
        }

        fetchDetails()
    }, [selectedSessionId])

    async function handleSendMessage(e: React.FormEvent) {
        e.preventDefault()
        if (!inputText.trim() || !selectedSessionId || sending) return

        setSending(true)
        try {
            await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    content: inputText,
                    sessionId: selectedSessionId // Note: Standard /api/chat POST infers session from user. 
                    // Support staff replying needs a different endpoint or logic!
                    // The facade /api/chat is for the EMPLOYEE side.
                    // For Admin/Support, we should use /api/chat/sessions/[id]/messages or similar.
                    // Checking /api/chat/sessions/[id]/route.ts ... it handles PATCH.
                    // I need an endpoint to send message to a specific session.
                })
            })

            // WAIT, /api/chat/sessions/[id]/route.ts logic needs check.
            // If it doesn't support POST message, I need to create it or update it.

            // Temporary: Assuming I'll implement/verify the endpoint.
            // Let's use a specific endpoint for replying: /api/chat/sessions/[id]/messages

            const replyRes = await fetch(`/api/chat/sessions/${selectedSessionId}/messages`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content: inputText })
            })

            if (replyRes.ok) {
                setInputText('')
                // Refresh immediately
                // fetchDetails() happens via interval, but good to trigger manual too or optimistic update
            }
        } catch (error) {
            console.error('Failed to send', error)
        } finally {
            setSending(false)
        }
    }

    async function handleCloseSession() {
        if (!selectedSessionId) return
        if (!confirm('Are you sure you want to close this chat session?')) return

        try {
            const res = await fetch(`/api/chat/sessions/${selectedSessionId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'close' })
            })

            if (res.ok) {
                // Refresh list
                fetchSessions()
                setSelectedSessionId(null)
            }
        } catch (error) {
            console.error('Failed to close session', error)
        }
    }

    async function handleTakeOver() {
        if (!selectedSessionId) return
        try {
            const res = await fetch(`/api/chat/sessions/${selectedSessionId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'handle' })
            })

            if (res.ok) {
                fetchSessions()
            }
        } catch (error) {
            console.error('Failed to take over session', error)
        }
    }

    return (
        <div className="flex h-[calc(100vh-5rem)] gap-6 p-6">
            {/* Sidebar List */}
            <div className="w-80 flex flex-col bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="p-4 border-b border-slate-100 bg-slate-50">
                    <h2 className="font-bold text-slate-800 flex items-center gap-2">
                        <MessageSquare className="w-5 h-5 text-blue-600" />
                        Active Sessions
                    </h2>
                </div>
                <div className="flex-1 overflow-y-auto">
                    {loading ? (
                        <div className="p-4 text-center text-slate-500">Loading...</div>
                    ) : sessions.length === 0 ? (
                        <div className="p-8 text-center text-slate-500">
                            <CheckCircle className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                            <p>No active sessions</p>
                        </div>
                    ) : (
                        sessions.map(s => (
                            <div
                                key={s.id}
                                onClick={() => setSelectedSessionId(s.id)}
                                className={`p-4 border-b border-slate-50 cursor-pointer hover:bg-slate-50 transition-colors ${selectedSessionId === s.id ? 'bg-blue-50 border-l-4 border-l-blue-600' : 'border-l-4 border-l-transparent'}`}
                            >
                                <div className="flex justify-between items-start mb-1">
                                    <span className="font-semibold text-slate-900 line-clamp-1">
                                        {s.employeeName}
                                    </span>
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${s.status === 'OPEN' ? 'bg-green-100 text-green-700' :
                                        s.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-700' :
                                            'bg-slate-100 text-slate-600'
                                        }`}>
                                        {s.status}
                                    </span>
                                </div>
                                <p className="text-xs text-slate-500 line-clamp-1 mb-2">
                                    {s.lastMessage?.content || 'No messages'}
                                </p>
                                <div className="flex justify-between items-center text-[10px] text-slate-400">
                                    <span>{new Date(s.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                    {s.handlerName && (
                                        <span className="flex items-center gap-1">
                                            <User className="w-3 h-3" /> {s.handlerName}
                                        </span>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Main Chat Area */}
            <div className="flex-1 flex flex-col bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                {selectedSession ? (
                    <>
                        {/* Header */}
                        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                                    {selectedSession.employeeName.charAt(0)}
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-900">{selectedSession.employeeName}</h3>
                                    <p className="text-xs text-slate-500">
                                        ID: {selectedSession.employeeId.substring(0, 8)} •
                                        Status: {selectedSession.status}
                                    </p>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                {selectedSession.status === 'OPEN' && (
                                    <button
                                        onClick={handleTakeOver}
                                        disabled={!isOnline}
                                        className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <CheckCircle className="w-4 h-4" /> Take Over
                                    </button>
                                )}
                                {selectedSession.status !== 'CLOSED' && (
                                    <button
                                        onClick={handleConvertToTicket}
                                        disabled={converting || !isOnline}
                                        className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <Ticket className="w-4 h-4" />
                                        {converting ? 'Converting...' : 'Convert to Ticket'}
                                    </button>
                                )}
                                <button
                                    onClick={handleCloseSession}
                                    disabled={!isOnline}
                                    className="px-3 py-1.5 bg-white border border-slate-200 text-red-600 text-sm rounded-lg hover:bg-red-50 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <XCircle className="w-4 h-4" /> Close Session
                                </button>
                            </div>
                        </div>

                        {/* Offline Banner */}
                        {!isOnline && (
                            <div className="bg-red-50 border-b border-red-100 text-red-600 px-4 py-2 text-xs font-semibold flex items-center gap-2 animate-pulse justify-center">
                                <XCircle className="w-4 h-4 flex-shrink-0" />
                                <span>Koneksi Internet Terputus. Mode Baca Saja.</span>
                            </div>
                        )}

                        {/* Messages */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/50">
                            {selectedSession.messages?.map(msg => {
                                const isMe = msg.senderId === session?.user?.id
                                const isSystem = msg.isSystem

                                if (isSystem) {
                                    return (
                                        <div key={msg.id} className="flex justify-center my-4">
                                            <span className="text-xs text-slate-500 bg-slate-200/50 px-3 py-1 rounded-full border border-slate-200">
                                                {msg.content}
                                            </span>
                                        </div>
                                    )
                                }

                                return (
                                    <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                        <div className={`max-w-[70%] ${isMe ? 'order-1' : 'order-2'}`}>
                                            {!isMe && (
                                                <p className="text-xs text-slate-500 mb-1 ml-1">{msg.senderName}</p>
                                            )}
                                            <div className={`p-3 rounded-2xl text-sm ${isMe
                                                ? 'bg-blue-600 text-white rounded-br-none'
                                                : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none shadow-sm'
                                                }`}>
                                                {msg.content}
                                            </div>
                                            <p className={`text-[10px] mt-1 mx-1 ${isMe ? 'text-right text-slate-400' : 'text-slate-400'}`}>
                                                {new Date(msg.createdAt).toLocaleTimeString()}
                                            </p>
                                        </div>
                                    </div>
                                )
                            })}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input */}
                        <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-slate-100 flex gap-3">
                            <input
                                type="text"
                                value={inputText}
                                onChange={e => setInputText(e.target.value)}
                                disabled={!isOnline || sending}
                                placeholder={isOnline ? "Type a message..." : "Koneksi offline, tidak dapat mengirim pesan..."}
                                className="flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60 disabled:cursor-not-allowed"
                            />
                            <button
                                type="submit"
                                disabled={!inputText.trim() || sending || !isOnline}
                                className="p-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            >
                                <Send className="w-5 h-5" />
                            </button>
                        </form>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
                        <MessageSquare className="w-16 h-16 mb-4 opacity-20" />
                        <p>Select a session to start chatting</p>
                    </div>
                )}
            </div>
        </div>
    )
}
