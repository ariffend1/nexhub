'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Search, X, Ticket, Package, Users, Settings, BarChart3, Calendar, MessageSquare, Wrench, FileText, Home } from 'lucide-react'

interface Command {
    id: string
    label: string
    icon: React.ReactNode
    action: () => void
    keywords: string[]
}

export default function CommandPalette() {
    const [isOpen, setIsOpen] = useState(false)
    const [query, setQuery] = useState('')
    const router = useRouter()

    const commands: Command[] = [
        { id: 'dashboard', label: 'Go to Dashboard', icon: <Home className="w-4 h-4" />, action: () => router.push('/dashboard'), keywords: ['home', 'main'] },
        { id: 'tickets', label: 'View Tickets', icon: <Ticket className="w-4 h-4" />, action: () => router.push('/dashboard/tickets'), keywords: ['support', 'helpdesk'] },
        { id: 'new-ticket', label: 'Create New Ticket', icon: <Ticket className="w-4 h-4" />, action: () => router.push('/dashboard/tickets?new=true'), keywords: ['add', 'create', 'support'] },
        { id: 'assets', label: 'View Assets', icon: <Package className="w-4 h-4" />, action: () => router.push('/dashboard/assets'), keywords: ['equipment', 'inventory'] },
        { id: 'checkout', label: 'Equipment Checkout', icon: <Wrench className="w-4 h-4" />, action: () => router.push('/dashboard/equipment-checkout'), keywords: ['scan', 'borrow'] },
        { id: 'scan', label: 'Scan QR Code', icon: <Search className="w-4 h-4" />, action: () => router.push('/dashboard/equipment-checkout/scan'), keywords: ['qr', 'camera'] },
        { id: 'users', label: 'User Management', icon: <Users className="w-4 h-4" />, action: () => router.push('/dashboard/users'), keywords: ['admin', 'people'] },
        { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-4 h-4" />, action: () => router.push('/dashboard/analytics'), keywords: ['reports', 'charts'] },
        { id: 'calendar', label: 'Calendar', icon: <Calendar className="w-4 h-4" />, action: () => router.push('/dashboard/calendar'), keywords: ['schedule', 'events'] },
        { id: 'chat', label: 'Chat Support', icon: <MessageSquare className="w-4 h-4" />, action: () => router.push('/dashboard/chat'), keywords: ['help', 'message'] },
        { id: 'kb', label: 'Knowledge Base', icon: <FileText className="w-4 h-4" />, action: () => router.push('/dashboard/kb'), keywords: ['docs', 'articles'] },
        { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" />, action: () => router.push('/dashboard/settings'), keywords: ['config', 'preferences'] },
    ]

    const filteredCommands = commands.filter(cmd => {
        const searchLower = query.toLowerCase()
        return cmd.label.toLowerCase().includes(searchLower) ||
            cmd.keywords.some(k => k.includes(searchLower))
    })

    const handleKeyDown = useCallback((e: KeyboardEvent) => {
        // Ctrl+K or Cmd+K to open
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault()
            setIsOpen(prev => !prev)
        }
        // Escape to close
        if (e.key === 'Escape') {
            setIsOpen(false)
        }
    }, [])

    useEffect(() => {
        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [handleKeyDown])

    const executeCommand = (cmd: Command) => {
        cmd.action()
        setIsOpen(false)
        setQuery('')
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh]">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsOpen(false)} />

            {/* Modal */}
            <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden">
                {/* Search Input */}
                <div className="flex items-center gap-3 p-4 border-b border-slate-100">
                    <Search className="w-5 h-5 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Type a command or search..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        className="flex-1 text-lg outline-none placeholder:text-slate-400"
                        autoFocus
                    />
                    <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-slate-100 rounded">
                        <X className="w-5 h-5 text-slate-400" />
                    </button>
                </div>

                {/* Commands List */}
                <div className="max-h-80 overflow-y-auto p-2">
                    {filteredCommands.length === 0 ? (
                        <p className="text-center text-slate-500 py-8">No commands found</p>
                    ) : (
                        filteredCommands.map((cmd, index) => (
                            <button
                                key={cmd.id}
                                onClick={() => executeCommand(cmd)}
                                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-blue-50 text-left transition-colors ${index === 0 ? 'bg-blue-50' : ''}`}
                            >
                                <span className="text-slate-500">{cmd.icon}</span>
                                <span className="font-medium text-slate-900">{cmd.label}</span>
                            </button>
                        ))
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between px-4 py-2 bg-slate-50 text-xs text-slate-500 border-t border-slate-100">
                    <span>↵ to select</span>
                    <span>esc to close</span>
                    <span className="flex items-center gap-1">
                        <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[10px]">⌘</kbd>
                        <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[10px]">K</kbd>
                        to toggle
                    </span>
                </div>
            </div>
        </div>
    )
}
