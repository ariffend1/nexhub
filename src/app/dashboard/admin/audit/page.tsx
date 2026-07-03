'use client'

import { useState, useEffect, useCallback } from 'react'
import { Search, Filter, Calendar, User, Activity, ChevronLeft, ChevronRight, Download, RefreshCw, AlertCircle } from 'lucide-react'
import { HelpButton } from '@/components/HelpButton'

interface AuditLog {
    id: string
    action: string
    details: string | null
    userId: string
    createdAt: string
    user: {
        name: string | null
        email: string
        role: string
    }
}

interface Pagination {
    page: number
    limit: number
    total: number
    totalPages: number
}

const ACTION_COLORS: Record<string, string> = {
    CREATE: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    UPDATE: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    DELETE: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
    LOGIN: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
    LOGOUT: 'bg-slate-100 text-slate-700 dark:bg-slate-700/40 dark:text-slate-300',
    APPROVE: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
    REJECT: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
    ASSIGN: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300',
    EXPORT: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300',
    SLA: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
}

export default function AuditTrailPage() {
    const [logs, setLogs] = useState<AuditLog[]>([])
    const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, totalPages: 0 })
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [actionFilter, setActionFilter] = useState('')
    const [dateFrom, setDateFrom] = useState('')
    const [dateTo, setDateTo] = useState('')
    const [showFilters, setShowFilters] = useState(false)

    const fetchLogs = useCallback(async (page = 1) => {
        setLoading(true)
        try {
            const params = new URLSearchParams({ page: String(page), limit: '20' })
            if (search) params.set('search', search)
            if (actionFilter) params.set('action', actionFilter)
            if (dateFrom) params.set('dateFrom', dateFrom)
            if (dateTo) params.set('dateTo', dateTo)

            const res = await fetch(`/api/audit?${params}`)
            const data = await res.json()

            if (data.logs) {
                setLogs(data.logs)
                setPagination(data.pagination)
            }
        } catch (err) {
            console.error('Failed to fetch audit logs:', err)
        } finally {
            setLoading(false)
        }
    }, [search, actionFilter, dateFrom, dateTo])

    useEffect(() => {
        fetchLogs()
    }, [fetchLogs])

    const formatDate = (dateStr: string) => {
        const d = new Date(dateStr)
        return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
    }

    const formatTime = (dateStr: string) => {
        const d = new Date(dateStr)
        return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    }

    const getActionBadge = (action: string) => {
        const actionKey = action.split('_')[0]?.toUpperCase() || action.toUpperCase()
        const color = ACTION_COLORS[actionKey] || 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
        return (
            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${color}`}>
                {action}
            </span>
        )
    }

    const exportCSV = () => {
        const headers = ['Date', 'Time', 'User', 'Email', 'Role', 'Action', 'Details']
        const rows = logs.map(log => [
            formatDate(log.createdAt),
            formatTime(log.createdAt),
            log.user.name || 'Unknown',
            log.user.email,
            log.user.role,
            log.action,
            log.details || ''
        ])
        const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(',')).join('\n')
        const blob = new Blob([csv], { type: 'text/csv' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `audit-log-${new Date().toISOString().split('T')[0]}.csv`
        a.click()
        URL.revokeObjectURL(url)
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-indigo-100 dark:bg-indigo-900/40">
                        <Activity className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Audit Trail</h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {pagination.total} events recorded
                        </p>
                    </div>
                    <HelpButton pageKey="audit" />
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => fetchLogs(1)}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                        title="Refresh"
                    >
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                    <button
                        onClick={exportCSV}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-sm font-medium"
                    >
                        <Download className="w-4 h-4" />
                        Export CSV
                    </button>
                </div>
            </div>

            {/* Search & Filters */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-4">
                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search actions, details, or users..."
                            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                        />
                    </div>
                    <button
                        onClick={() => {
                            if (actionFilter === 'SLA_VIOLATION_DETECTED') {
                                setActionFilter('')
                            } else {
                                setActionFilter('SLA_VIOLATION_DETECTED')
                            }
                        }}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition-all ${actionFilter === 'SLA_VIOLATION_DETECTED'
                            ? 'bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-700 text-amber-600 dark:text-amber-300 font-semibold'
                            : 'border-slate-200 dark:border-slate-655 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                            }`}
                    >
                        <AlertCircle className={`w-4 h-4 ${actionFilter === 'SLA_VIOLATION_DETECTED' ? 'text-amber-500' : 'text-slate-400'}`} />
                        SLA Violations
                    </button>
                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition-all ${showFilters
                            ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-700 text-blue-600 dark:text-blue-300'
                            : 'border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                            }`}
                    >
                        <Filter className="w-4 h-4" />
                        Filters
                    </button>
                </div>

                {showFilters && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100 dark:border-slate-700">
                        <div>
                            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                                <Calendar className="inline w-3 h-3 mr-1" />
                                From Date
                            </label>
                            <input
                                type="date"
                                value={dateFrom}
                                onChange={(e) => setDateFrom(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                                <Calendar className="inline w-3 h-3 mr-1" />
                                To Date
                            </label>
                            <input
                                type="date"
                                value={dateTo}
                                onChange={(e) => setDateTo(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                                <User className="inline w-3 h-3 mr-1" />
                                Action Type
                            </label>
                            <select
                                value={actionFilter}
                                onChange={(e) => setActionFilter(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                            >
                                <option value="">All Actions</option>
                                <option value="SLA_VIOLATION_DETECTED">SLA Violations</option>
                                <option value="CREATE">Create</option>
                                <option value="UPDATE">Update</option>
                                <option value="DELETE">Delete</option>
                                <option value="LOGIN">Login</option>
                                <option value="APPROVE">Approve</option>
                                <option value="REJECT">Reject</option>
                                <option value="ASSIGN">Assign</option>
                                <option value="EXPORT">Export</option>
                            </select>
                        </div>
                    </div>
                )}
            </div>

            {/* Logs Table */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <RefreshCw className="w-6 h-6 text-slate-400 animate-spin" />
                    </div>
                ) : logs.length === 0 ? (
                    <div className="text-center py-20">
                        <Activity className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
                        <p className="text-slate-500 dark:text-slate-400 font-medium">No audit logs found</p>
                        <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">Try adjusting your filters</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-slate-100 dark:border-slate-700">
                                    <th className="text-left py-3.5 px-4 font-semibold text-slate-600 dark:text-slate-300">Timestamp</th>
                                    <th className="text-left py-3.5 px-4 font-semibold text-slate-600 dark:text-slate-300">User</th>
                                    <th className="text-left py-3.5 px-4 font-semibold text-slate-600 dark:text-slate-300">Action</th>
                                    <th className="text-left py-3.5 px-4 font-semibold text-slate-600 dark:text-slate-300">Details</th>
                                </tr>
                            </thead>
                            <tbody>
                                {logs.map((log) => (
                                    <tr
                                        key={log.id}
                                        className="border-b border-slate-50 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors"
                                    >
                                        <td className="py-3.5 px-4 whitespace-nowrap">
                                            <div className="text-slate-900 dark:text-white font-medium">{formatDate(log.createdAt)}</div>
                                            <div className="text-slate-400 dark:text-slate-500 text-xs">{formatTime(log.createdAt)}</div>
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <div className="flex items-center gap-2">
                                                <div className="h-7 w-7 rounded-full bg-slate-200 dark:bg-slate-600 flex items-center justify-center text-xs font-bold text-slate-600 dark:text-slate-300">
                                                    {(log.user.name || '?')[0]?.toUpperCase()}
                                                </div>
                                                <div>
                                                    <div className="text-slate-900 dark:text-white font-medium text-xs">{log.user.name || 'Unknown'}</div>
                                                    <div className="text-slate-400 dark:text-slate-500 text-xs">{log.user.role}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-3.5 px-4">
                                            {getActionBadge(log.action)}
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <p className="text-slate-600 dark:text-slate-300 text-xs max-w-xs truncate" title={log.details || ''}>
                                                {log.details || '-'}
                                            </p>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 dark:border-slate-700">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                        </p>
                        <div className="flex items-center gap-1">
                            <button
                                onClick={() => fetchLogs(pagination.page - 1)}
                                disabled={pagination.page <= 1}
                                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => fetchLogs(pagination.page + 1)}
                                disabled={pagination.page >= pagination.totalPages}
                                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
