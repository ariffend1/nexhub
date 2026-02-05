'use client'

import { useState, useEffect } from 'react'
import { Plus, QrCode, Package, Clock, CheckCircle, AlertTriangle, Search } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { SkeletonTable } from '@/components/Skeleton'

interface CheckoutItem {
    id: string
    assetId?: string
    inventoryId?: string
    quantity: number
    scannedOut: boolean
    scannedIn: boolean
    isLost: boolean
}

interface Checkout {
    id: string
    checkoutNumber: string
    purpose: string
    status: string
    approvalStatus: string
    expectedReturn: string
    checkoutTime?: string
    actualReturn?: string
    technician: { id: string; name: string }
    approver?: { name: string }
    items: CheckoutItem[]
    createdAt: string
}

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: typeof Clock }> = {
    PENDING_APPROVAL: { label: 'Pending Approval', color: 'bg-yellow-100 text-yellow-700', icon: Clock },
    APPROVED: { label: 'Approved', color: 'bg-blue-100 text-blue-700', icon: CheckCircle },
    CHECKED_OUT: { label: 'Checked Out', color: 'bg-purple-100 text-purple-700', icon: Package },
    RETURNED: { label: 'Returned', color: 'bg-green-100 text-green-700', icon: CheckCircle },
    OVERDUE: { label: 'Overdue', color: 'bg-red-100 text-red-700', icon: AlertTriangle },
    PARTIALLY_RETURNED: { label: 'Partial Return', color: 'bg-orange-100 text-orange-700', icon: Package },
    LOST: { label: 'Lost', color: 'bg-red-100 text-red-700', icon: AlertTriangle },
}

export default function EquipmentCheckoutPage() {
    const { data: session, status } = useSession()
    const router = useRouter()
    const [checkouts, setCheckouts] = useState<Checkout[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [filterStatus, setFilterStatus] = useState('ALL')
    const [searchTerm, setSearchTerm] = useState('')

    useEffect(() => {
        if (status === 'authenticated' && session?.user?.role === 'EMPLOYEE') {
            router.push('/dashboard')
        }
    }, [session, status, router])

    useEffect(() => {
        if (status === 'authenticated' && session?.user?.role !== 'EMPLOYEE') {
            fetchCheckouts()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [status, session])

    async function fetchCheckouts() {
        try {
            setLoading(true)
            setError(null)
            const params = new URLSearchParams()
            if (filterStatus !== 'ALL') params.append('status', filterStatus)

            const res = await fetch(`/api/equipment-checkout?${params}`)
            const data = await res.json()

            if (Array.isArray(data)) {
                setCheckouts(data)
            } else {
                setCheckouts([])
                if (data.error) setError(data.error)
            }
        } catch (err) {
            console.error('Failed to fetch checkouts:', err)
            setError('Failed to connect to the server')
        } finally {
            setLoading(false)
        }
    }

    const filteredCheckouts = checkouts.filter(checkout => {
        const matchesSearch = searchTerm === '' ||
            checkout.checkoutNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
            checkout.purpose.toLowerCase().includes(searchTerm.toLowerCase()) ||
            checkout.technician.name.toLowerCase().includes(searchTerm.toLowerCase())
        return matchesSearch
    })

    const pendingApprovals = checkouts.filter(c => c.status === 'PENDING_APPROVAL').length
    const overdueCheckouts = checkouts.filter(c => {
        if (c.status !== 'CHECKED_OUT') return false
        return new Date(c.expectedReturn) < new Date()
    }).length

    const canApprove = session?.user?.role === 'MANAGER' || session?.user?.role === 'SUPER_ADMIN'

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Equipment Checkout</h1>
                    <p className="text-slate-500 mt-1">Track tools and spare parts checked out by technicians.</p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={() => router.push('/dashboard/equipment-checkout/scan')}
                        className="flex items-center rounded-xl bg-purple-600 px-5 py-2.5 text-white font-medium hover:bg-purple-700 transition-all shadow-lg shadow-purple-500/30"
                    >
                        <QrCode className="mr-2 h-5 w-5" />
                        Scan QR
                    </button>
                    <button
                        onClick={() => router.push('/dashboard/equipment-checkout/new')}
                        className="flex items-center rounded-xl bg-blue-600 px-5 py-2.5 text-white font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/30"
                    >
                        <Plus className="mr-2 h-5 w-5" />
                        New Checkout
                    </button>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-slate-500">Total Active</p>
                            <p className="text-2xl font-bold text-slate-900">
                                {checkouts.filter(c => c.status === 'CHECKED_OUT').length}
                            </p>
                        </div>
                        <div className="p-3 bg-purple-50 rounded-xl">
                            <Package className="w-6 h-6 text-purple-600" />
                        </div>
                    </div>
                </div>

                {canApprove && (
                    <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">Pending Approval</p>
                                <p className="text-2xl font-bold text-yellow-600">{pendingApprovals}</p>
                            </div>
                            <div className="p-3 bg-yellow-50 rounded-xl">
                                <Clock className="w-6 h-6 text-yellow-600" />
                            </div>
                        </div>
                    </div>
                )}

                <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-slate-500">Overdue</p>
                            <p className="text-2xl font-bold text-red-600">{overdueCheckouts}</p>
                        </div>
                        <div className="p-3 bg-red-50 rounded-xl">
                            <AlertTriangle className="w-6 h-6 text-red-600" />
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-slate-500">Returned Today</p>
                            <p className="text-2xl font-bold text-green-600">
                                {checkouts.filter(c => {
                                    if (c.status !== 'RETURNED' || !c.actualReturn) return false
                                    const today = new Date().toDateString()
                                    return new Date(c.actualReturn).toDateString() === today
                                }).length}
                            </p>
                        </div>
                        <div className="p-3 bg-green-50 rounded-xl">
                            <CheckCircle className="w-6 h-6 text-green-600" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Error Message */}
            {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center gap-3">
                    <AlertTriangle className="h-5 w-5" />
                    <p>{error}</p>
                </div>
            )}

            {/* Search & Filter */}
            <div className="flex gap-4 rounded-2xl bg-white p-4 shadow-sm border border-slate-100">
                <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search by checkout number, purpose, or technician..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full rounded-xl border-slate-200 bg-slate-50 pl-12 py-3 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                    />
                </div>
                <select
                    value={filterStatus}
                    onChange={(e) => { setFilterStatus(e.target.value); fetchCheckouts() }}
                    className="rounded-xl border-slate-200 bg-slate-50 px-4 py-3 text-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                >
                    <option value="ALL">All Status</option>
                    <option value="PENDING_APPROVAL">Pending Approval</option>
                    <option value="CHECKED_OUT">Checked Out</option>
                    <option value="RETURNED">Returned</option>
                    <option value="OVERDUE">Overdue</option>
                </select>
            </div>

            {/* Checkout List */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200">
                        <thead className="bg-slate-50">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Checkout #</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Technician</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Purpose</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Items</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Return By</th>
                                <th className="px-6 py-4 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-slate-200">
                            {loading ? (
                                <SkeletonTable columns={7} rows={5} />
                            ) : filteredCheckouts.length === 0 ? (
                                <tr><td colSpan={7} className="px-6 py-8 text-center text-slate-500">
                                    No checkouts found. Click &quot;New Checkout&quot; to create one.
                                </td></tr>
                            ) : (
                                filteredCheckouts.map((checkout) => {
                                    const statusConfig = STATUS_CONFIG[checkout.status] || STATUS_CONFIG.CHECKED_OUT
                                    const isOverdue = checkout.status === 'CHECKED_OUT' && new Date(checkout.expectedReturn) < new Date()

                                    return (
                                        <tr
                                            key={checkout.id}
                                            className="hover:bg-slate-50 cursor-pointer transition-colors"
                                            onClick={() => router.push(`/dashboard/equipment-checkout/${checkout.id}`)}
                                        >
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="font-mono font-medium text-slate-900">{checkout.checkoutNumber}</span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="text-sm text-slate-700">{checkout.technician.name}</span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="text-sm text-slate-600 line-clamp-1">{checkout.purpose}</span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="text-sm text-slate-600">{checkout.items.length} items</span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${isOverdue ? 'bg-red-100 text-red-700' : statusConfig.color}`}>
                                                    {isOverdue ? 'OVERDUE' : statusConfig.label}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`text-sm ${isOverdue ? 'text-red-600 font-medium' : 'text-slate-600'}`}>
                                                    {new Date(checkout.expectedReturn).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/equipment-checkout/${checkout.id}`) }}
                                                    className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                                                >
                                                    View
                                                </button>
                                            </td>
                                        </tr>
                                    )
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}
