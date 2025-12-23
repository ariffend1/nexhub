'use client'

import { useState, useEffect, useRef } from 'react'
import { MessageSquare, X, Send, Minimize2, Maximize2, Loader2, User } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { usePathname } from 'next/navigation'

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
    status: 'OPEN' | 'IN_PROGRESS' | 'CLOSE_REQUESTED' | 'CLOSED'
    handlerName?: string
}

export default function ChatSystem() {
    const { data: session } = useSession()
    const pathname = usePathname()

    // Feature flag check could happen here or in parent
    const [enabled, setEnabled] = useState(false)

    const [isOpen, setIsOpen] = useState(false)
    const [isMinimized, setIsMinimized] = useState(false)
    const [messages, setMessages] = useState<Message[]>([])
    const [input, setInput] = useState('')
    const [loading, setLoading] = useState(false)
    const [sessionData, setSessionData] = useState<ChatSession | null>(null)
    const [isSending, setIsSending] = useState(false)

    const messagesEndRef = useRef<HTMLDivElement>(null)

    // Check if chat is enabled via Feature Flag
    useEffect(() => {
        async function checkFeature() {
            try {
                const res = await fetch('/api/settings/toggle')
                if (res.ok) {
                    const settings = await res.json()
                    // If settings returns object { ENABLE_CHAT_SYSTEM: true, ... }
                    if (settings.ENABLE_CHAT_SYSTEM) {
                        setEnabled(true)
                    }
                }
            } catch (e) {
                console.error("Failed to check chat feature flag", e)
            }
        }
        // Only fetch once on mount
        checkFeature()
    }, [])

    // Poll for messages if open and enabled
    useEffect(() => {
        if (!isOpen || !enabled || !session) return

        const fetchMessages = async () => {
            try {
                const res = await fetch('/api/chat')
                if (res.status === 404) return // No active chat
                if (res.ok) {
                    const data = await res.json()
                    setSessionData(data.session)
                    setMessages(data.messages)
                }
            } catch (e) {
                console.error("Failed to fetch messages", e)
            }
        }

        fetchMessages() // Initial fetch
        const interval = setInterval(fetchMessages, 3000) // Poll every 3s
        return () => clearInterval(interval)
    }, [isOpen, enabled, session])

    // Scroll to bottom
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages, isOpen])

    async function handleSend(e: React.FormEvent) {
        e.preventDefault()
        if (!input.trim() || isSending) return

        setIsSending(true)
        try {
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content: input })
            })

            if (res.ok) {
                setInput('')
                // Optimistic update or wait for poll? Wait for poll is safer for now
                const data = await res.json()
                // If API returns the new message, we could append it
                setMessages(prev => [...prev, data])
            }
        } catch (e) {
            console.error("Failed to send message")
        } finally {
            setIsSending(false)
        }
    }

    if (!enabled || !session) return null

    // If chat is closed/minimized, show launcher bubble
    if (!isOpen) {
        return (
            <button
                onClick={() => setIsOpen(true)}
                className="fixed bottom-6 right-6 p-4 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 transition-all z-50 flex items-center gap-2"
            >
                <MessageSquare className="w-6 h-6" />
                <span className="font-medium">Need Help?</span>
            </button>
        )
    }

    // Minimized state
    if (isMinimized) {
        return (
            <div className="fixed bottom-6 right-6 w-72 bg-white rounded-t-lg shadow-xl border border-slate-200 z-50">
                <div
                    className="p-3 bg-blue-600 text-white rounded-t-lg flex justify-between items-center cursor-pointer"
                    onClick={() => setIsMinimized(false)}
                >
                    <span className="font-medium flex items-center gap-2">
                        <MessageSquare className="w-4 h-4" />
                        IT Helpdesk
                    </span>
                    <div className="flex items-center gap-2">
                        <Maximize2 className="w-4 h-4" />
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="fixed bottom-6 right-6 w-80 md:w-96 h-[500px] bg-white rounded-xl shadow-2xl border border-slate-200 flex flex-col z-50 transition-all">
            {/* Header */}
            <div className="p-4 bg-blue-600 text-white rounded-t-xl flex justify-between items-center shadow-sm">
                <div>
                    <h3 className="font-bold flex items-center gap-2">
                        <MessageSquare className="w-5 h-5" />
                        IT Helpdesk
                    </h3>
                    {sessionData?.handlerName && (
                        <p className="text-xs text-blue-100 mt-1">
                            Chatting with: {sessionData.handlerName}
                        </p>
                    )}
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => setIsMinimized(true)}
                        className="p-1 hover:bg-blue-500 rounded transition-colors"
                    >
                        <Minimize2 className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => setIsOpen(false)}
                        className="p-1 hover:bg-blue-500 rounded transition-colors"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 bg-slate-50 space-y-4">
                {messages.length === 0 && (
                    <div className="text-center text-slate-500 mt-8">
                        <p className="text-sm">Welcome to IT Helpdesk.</p>
                        <p className="text-xs mt-1">Describe your issue to start a chat.</p>
                    </div>
                )}

                {messages.map((msg) => {
                    const isMe = msg.senderId === session.user?.id || (session.user?.email === msg.senderId); // Adjust based on ID usage
                    // Actually, msg.senderId should be user ID. 
                    const isSystem = msg.isSystem

                    if (isSystem) {
                        return (
                            <div key={msg.id} className="flex justify-center my-2">
                                <span className="text-xs text-slate-500 bg-slate-200 px-2 py-1 rounded-full">
                                    {msg.content}
                                </span>
                            </div>
                        )
                    }

                    return (
                        <div
                            key={msg.id}
                            className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                        >
                            <div
                                className={`max-w-[80%] p-3 rounded-xl text-sm ${isMe
                                        ? 'bg-blue-600 text-white rounded-br-none'
                                        : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none shadow-sm'
                                    }`}
                            >
                                {!isMe && <p className="text-[10px] font-bold mb-1 opacity-70">{msg.senderName}</p>}
                                <p>{msg.content}</p>
                                <p className={`text-[10px] mt-1 text-right ${isMe ? 'text-blue-100' : 'text-slate-400'}`}>
                                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                            </div>
                        </div>
                    )
                })}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <form onSubmit={handleSend} className="p-3 bg-white border-t border-slate-100 rounded-b-xl flex gap-2">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Type your message..."
                    className="flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                    type="submit"
                    disabled={!input.trim() || isSending}
                    className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    {isSending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                </button>
            </form>
        </div>
    )
}
