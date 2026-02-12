'use client'

import { useState, useEffect } from 'react'
import { Wrench, Calendar, AlertTriangle, CheckCircle, Plus } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { AddMaintenanceModal } from '@/components/AddMaintenanceModal'

interface MaintenanceItem {
    id: string
    title: string
    description?: string
    frequency: string
    scheduledDate: string
    lastPerformed?: string
    asset: {
        id: string
        name: string
        serialNumber: string
        location: string
    }
}

const FREQUENCY_OPTIONS = ['WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY', 'ONCE']

export default function MaintenancePage() {
    const { data: session, status } = useSession()
    const router = useRouter()
    const [schedules, setSchedules] = useState<MaintenanceItem[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [daysFilter, setDaysFilter] = useState(30)
    const [showAddModal, setShowAddModal] = useState(false)

    useEffect(() => {
        if (status === 'authenticated' && session?.user?.role === 'EMPLOYEE') {
            router.push('/dashboard')
        }
    }, [session, status, router])

    useEffect(() => {
        if (status === 'authenticated') {
            fetchSchedules()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [status, daysFilter])

    async function fetchSchedules() {
        try {
            setLoading(true)
            setError(null)
            const res = await fetch(`/api/maintenance?upcoming=true&days=${daysFilter}`)
            const data = await res.json()

            if (Array.isArray(data)) {
                setSchedules(data)
            } else {
                setSchedules([])
                if (data.error) setError(data.error)
            }
        } catch (err) {
            console.error('Failed to fetch schedules:', err)
            setError('Failed to connect to the server')
        } finally {
            setLoading(false)
        }
    }

    async function markPerformed(id: string) {
        try {
            const res = await fetch('/api/maintenance', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, action: 'PERFORM' })
            })

            if (res.ok) {
                fetchSchedules()
            }
        } catch {
            console.error('Failed to mark as performed')
        }
    }

    const overdue = schedules.filter(s => new Date(s.scheduledDate) < new Date())
    const upcoming = schedules.filter(s => new Date(s.scheduledDate) >= new Date())

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Maintenance Schedule</h1>
                    <p className="text-slate-500 mt-1">Track and manage scheduled maintenance for all assets.</p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={() => setShowAddModal(true)}
                        className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 transition-colors"
                    >
                        <Plus className="w-4 h-4" />
                        New Schedule
                    </button>
                    <select
                        value={daysFilter}
                        onChange={(e) => setDaysFilter(parseInt(e.target.value))}
                        className="rounded-md border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    >
                        <option value="7">Next 7 days</option>
                        <option value="14">Next 14 days</option>
                        <option value="30">Next 30 days</option>
                        <option value="90">Next 90 days</option>
                    </select>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-slate-500">Overdue</p>
                            <p className="text-2xl font-bold text-red-600">{overdue.length}</p>
                        </div>
                        <div className="p-3 bg-red-50 rounded-xl">
                            <AlertTriangle className="w-6 h-6 text-red-600" />
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-slate-500">Upcoming ({daysFilter} days)</p>
                            <p className="text-2xl font-bold text-blue-600">{upcoming.length}</p>
                        </div>
                        <div className="p-3 bg-blue-50 rounded-xl">
                            <Calendar className="w-6 h-6 text-blue-600" />
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-slate-500">Total Scheduled</p>
                            <p className="text-2xl font-bold text-slate-900">{schedules.length}</p>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-xl">
                            <Wrench className="w-6 h-6 text-slate-600" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Overdue Section */}
            {overdue.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-2xl p-6">
                    <h2 className="font-bold text-red-800 mb-4 flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5" />
                        Overdue Maintenance ({overdue.length})
                    </h2>
                    <div className="space-y-3">
                        {overdue.map(item => (
                            <div key={item.id} className="flex items-center justify-between p-4 bg-white rounded-xl shadow-sm">
                                <div className="flex items-center gap-4">
                                    <Wrench className="w-5 h-5 text-red-500" />
                                    <div>
                                        <p className="font-medium text-slate-900">{item.title}</p>
                                        <p className="text-sm text-slate-500">{item.asset.name} • {item.asset.location}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4">
                                    <div className="text-right">
                                        <p className="text-sm text-red-600 font-medium">
                                            {new Date(item.scheduledDate).toLocaleDateString('id-ID')}
                                        </p>
                                        <p className="text-xs text-red-500">{item.frequency}</p>
                                    </div>
                                    <button
                                        onClick={() => markPerformed(item.id)}
                                        className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700 transition-colors"
                                    >
                                        <CheckCircle className="w-4 h-4 inline mr-1" />
                                        Done
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Upcoming Section */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="p-6 border-b border-slate-100">
                    <h2 className="font-bold text-slate-900">Upcoming Maintenance</h2>
                </div>

                {loading ? (
                    <div className="p-8 text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                    </div>
                ) : upcoming.length === 0 ? (
                    <div className="p-8 text-center text-slate-500">
                        No upcoming maintenance in the next {daysFilter} days.
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {upcoming.map(item => {
                            const daysUntil = Math.ceil((new Date(item.scheduledDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
                            const isUrgent = daysUntil <= 3

                            return (
                                <div key={item.id} className="p-4 hover:bg-slate-50 transition-colors">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-4">
                                            <div className={`p-2 rounded-xl ${isUrgent ? 'bg-orange-100' : 'bg-slate-100'}`}>
                                                <Wrench className={`w-5 h-5 ${isUrgent ? 'text-orange-600' : 'text-slate-500'}`} />
                                            </div>
                                            <div>
                                                <p className="font-medium text-slate-900">{item.title}</p>
                                                <button
                                                    onClick={() => router.push(`/dashboard/assets/${item.asset.id}`)}
                                                    className="text-sm text-blue-600 hover:underline"
                                                >
                                                    {item.asset.name}
                                                </button>
                                                <p className="text-xs text-slate-400">{item.asset.location}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <div className="text-right">
                                                <p className={`text-sm font-medium ${isUrgent ? 'text-orange-600' : 'text-slate-600'}`}>
                                                    {new Date(item.scheduledDate).toLocaleDateString('id-ID')}
                                                </p>
                                                <p className="text-xs text-slate-400">
                                                    {daysUntil === 0 ? 'Today' : daysUntil === 1 ? 'Tomorrow' : `In ${daysUntil} days`}
                                                </p>
                                            </div>
                                            <span className="px-2 py-1 text-xs bg-slate-100 text-slate-600 rounded">
                                                {item.frequency}
                                            </span>
                                            <button
                                                onClick={() => markPerformed(item.id)}
                                                className="px-3 py-1.5 bg-green-100 text-green-700 text-sm font-medium rounded-md hover:bg-green-200 transition-colors"
                                            >
                                                Done
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>
            {/* Error Message */}
            {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center gap-3">
                    <AlertTriangle className="h-5 w-5" />
                    <p>{error}</p>
                </div>
            )}

            {/* Add Maintenance Modal */}
            <AddMaintenanceModal
                isOpen={showAddModal}
                onClose={() => setShowAddModal(false)}
                onSuccess={() => fetchSchedules()}
            />
        </div>
    )
}
