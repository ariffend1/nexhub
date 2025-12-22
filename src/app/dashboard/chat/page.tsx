'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import {
    MessageCircle,
    Search,
    Clock,
    CheckCircle,
    Users,
    TrendingUp,
    FileSpreadsheet,
    Eye,
    X,
    ArrowLeft,
    Loader2
} from 'lucide-react'
import { exportToExcel } from '@/lib/excel-export'

interface ChatSession {
    id: string
    employeeId: string
    employeeName: string
    handlerId: string | null
    handlerName: string | null
    status: 'OPEN' | 'IN_PROGRESS' | 'CLOSE_REQUESTED' | 'CLOSED'
    messageCount: number
    responseTime: number | null
    duration: number | null
    slaStatus: 'OK' | 'WARNING' | 'BREACHED' | 'PENDING'
    createdAt: string
    closedAt: string | null
}

interface Stats {
    totalChats: number
    openChats: number
    closedToday: number
    avgResponseTime: number
    slaTarget: number
}

interface ChatMessage {
    id: string
    senderName: string
    senderRole: string
    content: string
    isSystem: boolean
    createdAt: string
}

export default function ChatManagementPage() {
    const { data: session, status } = useSession()
    const router = useRouter()
    const [sessions, setSessions] = useState<ChatSession[]>([])
    const [stats, setStats] = useState<Stats | null>(null)
    const [loading, setLoading] = useState(true)
    const [filterStatus, setFilterStatus] = useState('ALL')
    const [searchQuery, setSearchQuery] = useState('')
    const [page, setPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)

    // Modal state
    const [selectedSession, setSelectedSession] = useState<ChatSession | null>(null)
    const [sessionMessages, setSessionMessages] = useState<ChatMessage[]>([])
    const [loadingMessages, setLoadingMessages] = useState(false)

    const allowedRoles = ['MANAGER', 'ADMIN', 'SUPER_ADMIN']

    useEffect(() => {
        if (status === 'authenticated') {
            if (!allowedRoles.includes(session?.user?.role || '')) {
                router.push('/dashboard')
            } else {
                fetchData()
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [status, session, filterStatus, searchQuery, page])

    async function fetchData() {
        setLoading(true)
        try {
            const params = new URLSearchParams({
                status: filterStatus,
                search: searchQuery,
                page: page.toString(),
                limit: '20'
            })
            const res = await fetch(`/api/chat/management?${params}`)
            if (res.ok) {
                const data = await res.json()
                setSessions(data.sessions)
                setStats(data.stats)
                setTotalPages(data.pagination.totalPages)
            }
        } catch (error) {
            console.error('Failed to fetch data:', error)
        } finally {
            setLoading(false)
        }
    }

    async function viewSession(session: ChatSession) {
        setSelectedSession(session)
        setLoadingMessages(true)
        try {
            const res = await fetch(`/api/chat/sessions/${session.id}`)
            if (res.ok) {
                const data = await res.json()
                setSessionMessages(data.messages || [])
            }
        } catch (error) {
            console.error('Failed to fetch messages:', error)
        } finally {
            setLoadingMessages(false)
        }
    }

    function getSlaStatusColor(sla: string) {
        switch (sla) {
            case 'OK': return 'bg-green-100 text-green-700'
            case 'WARNING': return 'bg-amber-100 text-amber-700'
            case 'BREACHED': return 'bg-red-100 text-red-700'
            case 'PENDING': return 'bg-blue-100 text-blue-700'
            default: return 'bg-slate-100 text-slate-700'
        }
    }

    function getStatusColor(status: string) {
        switch (status) {
            case 'OPEN': return 'bg-blue-100 text-blue-700'
            case 'IN_PROGRESS': return 'bg-amber-100 text-amber-700'
            case 'CLOSE_REQUESTED': return 'bg-orange-100 text-orange-700'
            case 'CLOSED': return 'bg-slate-100 text-slate-700'
            default: return 'bg-slate-100 text-slate-700'
        }
    }

    function handleExport() {
        const exportData = sessions.map(s => ({
            employeeName: s.employeeName,
            handlerName: s.handlerName || 'Unassigned',
            status: s.status,
            messageCount: s.messageCount,
            responseTime: s.responseTime ? `${s.responseTime} min` : '-',
            duration: s.duration ? `${s.duration} min` : '-',
            slaStatus: s.slaStatus,
            createdAt: new Date(s.createdAt).toLocaleString('id-ID'),
            closedAt: s.closedAt ? new Date(s.closedAt).toLocaleString('id-ID') : '-'
        }))
        exportToExcel(exportData, {
            filename: 'chat-history',
            sheetName: 'Chats',
            columns: [
                { header: 'Employee', key: 'employeeName' },
                { header: 'Handler', key: 'handlerName' },
                { header: 'Status', key: 'status' },
                { header: 'Messages', key: 'messageCount' },
                { header: 'Response Time', key: 'responseTime' },
                { header: 'Duration', key: 'duration' },
                { header: 'SLA', key: 'slaStatus' },
                { header: 'Created', key: 'createdAt' },
                { header: 'Closed', key: 'closedAt' }
            ]
        })
    }

    if (status === 'loading' || loading) {
        return (
            <div className="flex items-center justify-center h-[calc(100vh-100px)]">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => router.back()}
                        className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
                    >
                        <ArrowLeft className="w-6 h-6 text-slate-600" />
                    </button>
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Chat Management</h1>
                        <p className="text-slate-500">Monitor dan kelola semua chat support.</p>
                    </div>
                </div>
                <button
                    onClick={handleExport}
                    className="flex items-center rounded-xl bg-white border border-slate-200 px-4 py-2.5 text-slate-700 hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-200 transition-colors shadow-sm font-medium"
                >
                    <FileSpreadsheet className="mr-2 h-4 w-4" />
                    Export Excel
                </button>
            </div>

            {/* Stats Cards */}
            {stats && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                        <div className="flex items-center gap-3">
                            <div className="p-3 bg-blue-100 rounded-xl">
                                <MessageCircle className="w-6 h-6 text-blue-600" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold text-slate-900">{stats.totalChats}</p>
                                <p className="text-sm text-slate-500">Total Chats</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                        <div className="flex items-center gap-3">
                            <div className="p-3 bg-amber-100 rounded-xl">
                                <Users className="w-6 h-6977 text-amber-600" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold text-slate-900">{stats.openChats}</p>
                                <p className="text-sm text-slate-500">Active Now</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                        <div className="flex items-center gap-3">
                            <div className="p-3 bg-green-100 rounded-xl">
                                <CheckCircle className="w-6 h-6 text-green-600" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold text-slate-900">{stats.closedToday}</p>
                                <p className="text-sm text-slate-500">Closed Today</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                        <div className="flex items-center gap-3">
                            <div className="p-3 bg-purple-100 rounded-xl">
                                <TrendingUp className="w-6 h-6 text-purple-600" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold text-slate-900">
                                    {stats.avgResponseTime} <span className="text-sm font-normal">min</span>
                                </p>
                                <p className="text-sm text-slate-500">Avg Response (target: {stats.slaTarget}min)</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Filters */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex flex-col md:flex-row gap-4">
                    <div className="flex-1 relative">
                        <input
                            type="text"
                            placeholder="Search by employee or handler name..."
                            value={searchQuery}
                            onChange={(e) => { setSearchQuery(e.target.value); setPage(1) }}
                            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                        />
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    </div>

                    <div className="flex gap-2">
                        {['ALL', 'OPEN', 'IN_PROGRESS', 'CLOSED'].map(s => (
                            <button
                                key={s}
                                onClick={() => { setFilterStatus(s); setPage(1) }}
                                className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${filterStatus === s
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                            >
                                {s === 'ALL' ? 'All' : s.replace('_', ' ')}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Employee</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Handler</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Messages</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Response</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">SLA</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Created</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-slate-200">
                        {sessions.length === 0 ? (
                            <tr>
                                <td colSpan={8} className="px-6 py-12 text-center text-slate-500">
                                    <MessageCircle className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                                    <p>No chats found</p>
                                </td>
                            </tr>
                        ) : (
                            sessions.map(s => (
                                <tr key={s.id} className="hover:bg-slate-50">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className="font-medium text-slate-900">{s.employeeName}</span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={s.handlerName ? 'text-slate-900' : 'text-slate-400 italic'}>
                                            {s.handlerName || 'Unassigned'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${getStatusColor(s.status)}`}>
                                            {s.status.replace('_', ' ')}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                                        {s.messageCount}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                                        {s.responseTime ? `${s.responseTime} min` : '-'}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${getSlaStatusColor(s.slaStatus)}`}>
                                            {s.slaStatus}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                                        {new Date(s.createdAt).toLocaleDateString('id-ID')}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right">
                                        <button
                                            onClick={() => viewSession(s)}
                                            className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                            title="View Messages"
                                        >
                                            <Eye className="w-4 h-4" />
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between">
                        <p className="text-sm text-slate-500">
                            Page {page} of {totalPages}
                        </p>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page === 1}
                                className="px-3 py-1.5 text-sm font-medium text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                Previous
                            </button>
                            <button
                                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages}
                                className="px-3 py-1.5 text-sm font-medium text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Message View Modal */}
            {selectedSession && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                            <div>
                                <h3 className="font-bold text-lg text-slate-900">
                                    Chat: {selectedSession.employeeName}
                                </h3>
                                <p className="text-sm text-slate-500">
                                    {selectedSession.handlerName ? `Handled by ${selectedSession.handlerName}` : 'Unassigned'}
                                </p>
                            </div>
                            <button
                                onClick={() => setSelectedSession(null)}
                                className="p-2 hover:bg-slate-200 rounded-lg transition-colors"
                            >
                                <X className="w-5 h-5 text-slate-500" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 space-y-4">
                            {loadingMessages ? (
                                <div className="flex justify-center py-8">
                                    <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
                                </div>
                            ) : sessionMessages.length === 0 ? (
                                <p className="text-center text-slate-500">No messages</p>
                            ) : (
                                sessionMessages.map(msg => (
                                    <div key={msg.id}>
                                        {msg.isSystem ? (
                                            <div className="text-center">
                                                <span className="px-3 py-1 bg-slate-100 text-slate-500 text-xs rounded-full">
                                                    {msg.content}
                                                </span>
                                            </div>
                                        ) : (
                                            <div className={`${msg.senderRole === 'EMPLOYEE' ? 'mr-12' : 'ml-12'}`}>
                                                <div className={`rounded-2xl p-3 ${msg.senderRole === 'EMPLOYEE'
                                                    ? 'bg-slate-100 text-slate-900'
                                                    : 'bg-blue-600 text-white'
                                                    }`}>
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <span className="text-xs font-semibold">{msg.senderName}</span>
                                                        <span className={`px-1.5 py-0.5 text-[10px] font-medium rounded ${msg.senderRole === 'EMPLOYEE' ? 'bg-slate-200' : 'bg-white/20'
                                                            }`}>
                                                            {msg.senderRole}
                                                        </span>
                                                    </div>
                                                    <p className="text-sm">{msg.content}</p>
                                                    <p className={`text-[10px] mt-1 ${msg.senderRole === 'EMPLOYEE' ? 'text-slate-400' : 'text-white/70'
                                                        }`}>
                                                        {new Date(msg.createdAt).toLocaleString('id-ID')}
                                                    </p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-between items-center">
                            <div className="flex items-center gap-4 text-sm text-slate-500">
                                <span className="flex items-center gap-1">
                                    <Clock className="w-4 h-4" />
                                    {selectedSession.responseTime ? `${selectedSession.responseTime}min response` : 'No response yet'}
                                </span>
                                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getSlaStatusColor(selectedSession.slaStatus)}`}>
                                    SLA: {selectedSession.slaStatus}
                                </span>
                            </div>
                            <button
                                onClick={() => setSelectedSession(null)}
                                className="px-4 py-2 bg-slate-600 text-white font-medium rounded-xl hover:bg-slate-700 transition-colors"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
