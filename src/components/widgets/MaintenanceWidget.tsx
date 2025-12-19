'use client'

import { useState, useEffect } from 'react'
import { Wrench, AlertTriangle, Calendar, ArrowRight } from 'lucide-react'
import Link from 'next/link'

interface MaintenanceStats {
    overdue: number
    upcomingWeek: number
}

export default function MaintenanceWidget() {
    const [stats, setStats] = useState<MaintenanceStats | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchStats()
        const interval = setInterval(fetchStats, 5 * 60 * 1000)
        return () => clearInterval(interval)
    }, [])

    async function fetchStats() {
        try {
            const res = await fetch('/api/dashboard/stats')
            const data = await res.json()
            setStats(data.maintenance)
        } catch {
            console.error('Failed to fetch stats')
        } finally {
            setLoading(false)
        }
    }

    if (loading) {
        return (
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 animate-pulse">
                <div className="h-6 bg-slate-200 rounded w-1/3 mb-4"></div>
                <div className="h-20 bg-slate-200 rounded"></div>
            </div>
        )
    }

    const hasOverdue = (stats?.overdue || 0) > 0

    return (
        <div className={`rounded-2xl p-6 shadow-sm border ${hasOverdue ? 'bg-red-50 border-red-200' : 'bg-white border-slate-100'}`}>
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <Wrench className={`w-5 h-5 ${hasOverdue ? 'text-red-600' : 'text-slate-600'}`} />
                    <h3 className={`font-bold ${hasOverdue ? 'text-red-900' : 'text-slate-900'}`}>Maintenance</h3>
                </div>
                <Link
                    href="/dashboard/maintenance"
                    className={`text-sm flex items-center gap-1 ${hasOverdue ? 'text-red-600 hover:text-red-700' : 'text-blue-600 hover:text-blue-700'}`}
                >
                    View All <ArrowRight className="w-4 h-4" />
                </Link>
            </div>

            <div className="space-y-3">
                {hasOverdue && (
                    <div className="flex items-center gap-3 p-3 bg-red-100 rounded-xl">
                        <AlertTriangle className="w-5 h-5 text-red-600" />
                        <div className="flex-1">
                            <p className="font-bold text-red-800">{stats?.overdue} Overdue</p>
                            <p className="text-sm text-red-700">Equipment needs maintenance</p>
                        </div>
                        <Link
                            href="/dashboard/maintenance"
                            className="px-3 py-1.5 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700"
                        >
                            Fix Now
                        </Link>
                    </div>
                )}

                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                    <Calendar className="w-5 h-5 text-slate-500" />
                    <div className="flex-1">
                        <p className="font-semibold text-slate-800">{stats?.upcomingWeek || 0} Upcoming</p>
                        <p className="text-sm text-slate-500">Next 7 days</p>
                    </div>
                </div>
            </div>
        </div>
    )
}
