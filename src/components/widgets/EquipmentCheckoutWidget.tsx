'use client'

import { useState, useEffect } from 'react'
import { QrCode, Clock, AlertTriangle, CheckCircle, ArrowRight } from 'lucide-react'
import Link from 'next/link'

interface CheckoutStats {
    active: number
    pendingApproval: number
    overdue: number
    returnedToday: number
}

export default function EquipmentCheckoutWidget() {
    const [stats, setStats] = useState<CheckoutStats | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchStats()
        // Refresh every 5 minutes
        const interval = setInterval(fetchStats, 5 * 60 * 1000)
        return () => clearInterval(interval)
    }, [])

    async function fetchStats() {
        try {
            const res = await fetch('/api/dashboard/stats')
            const data = await res.json()
            setStats(data.equipmentCheckout)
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
                <div className="grid grid-cols-2 gap-4">
                    <div className="h-16 bg-slate-200 rounded"></div>
                    <div className="h-16 bg-slate-200 rounded"></div>
                </div>
            </div>
        )
    }

    return (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <QrCode className="w-5 h-5 text-blue-600" />
                    <h3 className="font-bold text-slate-900">Equipment Checkout</h3>
                </div>
                <Link
                    href="/dashboard/equipment-checkout"
                    className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
                >
                    View All <ArrowRight className="w-4 h-4" />
                </Link>
            </div>

            <div className="grid grid-cols-2 gap-4">
                {/* Active */}
                <div className="bg-blue-50 rounded-xl p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-2xl font-bold text-blue-600">{stats?.active || 0}</p>
                            <p className="text-sm text-blue-700">Checked Out</p>
                        </div>
                        <Clock className="w-6 h-6 text-blue-400" />
                    </div>
                </div>

                {/* Pending Approval */}
                <div className="bg-amber-50 rounded-xl p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-2xl font-bold text-amber-600">{stats?.pendingApproval || 0}</p>
                            <p className="text-sm text-amber-700">Pending</p>
                        </div>
                        <AlertTriangle className="w-6 h-6 text-amber-400" />
                    </div>
                </div>

                {/* Overdue */}
                {(stats?.overdue || 0) > 0 && (
                    <div className="bg-red-50 rounded-xl p-4 col-span-2">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <AlertTriangle className="w-6 h-6 text-red-600" />
                                <div>
                                    <p className="font-bold text-red-600">{stats?.overdue} Overdue!</p>
                                    <p className="text-sm text-red-700">Equipment not returned on time</p>
                                </div>
                            </div>
                            <Link
                                href="/dashboard/equipment-checkout?status=OVERDUE"
                                className="px-3 py-1.5 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700"
                            >
                                View
                            </Link>
                        </div>
                    </div>
                )}

                {/* Returned Today */}
                <div className={`bg-green-50 rounded-xl p-4 ${(stats?.overdue || 0) > 0 ? '' : 'col-span-2'}`}>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-2xl font-bold text-green-600">{stats?.returnedToday || 0}</p>
                            <p className="text-sm text-green-700">Returned Today</p>
                        </div>
                        <CheckCircle className="w-6 h-6 text-green-400" />
                    </div>
                </div>
            </div>

            {/* Quick Actions */}
            <div className="mt-4 pt-4 border-t border-slate-100 flex gap-2">
                <Link
                    href="/dashboard/equipment-checkout/scan"
                    className="flex-1 py-2 text-center bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
                >
                    Scan Equipment
                </Link>
                <Link
                    href="/dashboard/equipment-checkout/new"
                    className="flex-1 py-2 text-center bg-slate-100 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-200"
                >
                    New Checkout
                </Link>
            </div>
        </div>
    )
}
