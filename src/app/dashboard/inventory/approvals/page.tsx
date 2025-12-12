'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, CheckCircle, XCircle, Clock } from 'lucide-react'
import { useSession } from 'next-auth/react'

interface AdjustmentRequest {
    id: string
    type: 'IN' | 'OUT'
    quantity: number
    reason: string
    status: 'PENDING' | 'APPROVED' | 'REJECTED'
    inventory: {
        name: string
        sku: string
        unit: string
    }
    requestedBy: {
        name: string
    }
    createdAt: string
}

export default function InventoryApprovalsPage() {
    const { data: session } = useSession()
    const router = useRouter()
    const [requests, setRequests] = useState<AdjustmentRequest[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchRequests()
    }, [])

    async function fetchRequests() {
        try {
            const res = await fetch('/api/inventory/adjustment')
            const data = await res.json()
            if (Array.isArray(data)) {
                setRequests(data)
            }
        } catch (error) {
            console.error('Failed to fetch requests', error)
        } finally {
            setLoading(false)
        }
    }

    async function handleApproval(id: string, status: 'APPROVED' | 'REJECTED') {
        if (!confirm(`Are you sure you want to ${status} this request?`)) return

        try {
            const res = await fetch('/api/inventory/adjustment', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, status })
            })

            if (res.ok) {
                fetchRequests()
            } else {
                alert('Failed to process request')
            }
        } catch (error) {
            console.error('Failed to process request', error)
        }
    }

    if (loading) return <div className="p-8 text-center text-slate-500">Loading requests...</div>

    return (
        <div className="space-y-6 pb-20">
            {/* Header */}
            <div className="flex items-center gap-4 bg-white p-4 rounded-2xl shadow-sm border border-slate-200 sticky top-0 z-10">
                <button onClick={() => router.back()} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                    <ArrowLeft className="w-5 h-5 text-slate-600" />
                </button>
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Stock Adjustment Approvals</h1>
                    <p className="text-sm text-slate-500">Review and approve stock change requests</p>
                </div>
            </div>

            {/* Requests List */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                {requests.length === 0 ? (
                    <div className="p-8 text-center text-slate-500">No pending requests found.</div>
                ) : (
                    <table className="min-w-full divide-y divide-slate-200">
                        <thead className="bg-slate-50">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Date</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Item</th>
                                <th className="px-6 py-4 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">Type</th>
                                <th className="px-6 py-4 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">Qty</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Reason</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Requester</th>
                                <th className="px-6 py-4 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-4 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-slate-200">
                            {requests.map(req => (
                                <tr key={req.id} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4 text-sm text-slate-500">
                                        {new Date(req.createdAt).toLocaleDateString()}
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="font-bold text-slate-900">{req.inventory.name}</div>
                                        <div className="text-xs text-slate-500 font-mono">{req.inventory.sku}</div>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${req.type === 'IN' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                                            }`}>
                                            {req.type}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-center font-medium text-slate-900">
                                        {req.quantity} {req.inventory.unit}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-slate-600 max-w-xs truncate" title={req.reason}>
                                        {req.reason}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-slate-600">
                                        {req.requestedBy.name}
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <span className={`flex items-center justify-center gap-1 text-xs font-bold px-2 py-1 rounded-full ${req.status === 'APPROVED' ? 'bg-green-100 text-green-700' :
                                                req.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                                                    'bg-yellow-100 text-yellow-700'
                                            }`}>
                                            {req.status === 'PENDING' && <Clock className="w-3 h-3" />}
                                            {req.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        {req.status === 'PENDING' && (session?.user?.role === 'MANAGER' || session?.user?.role === 'SUPER_ADMIN') && (
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => handleApproval(req.id, 'APPROVED')}
                                                    className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors"
                                                    title="Approve"
                                                >
                                                    <CheckCircle className="w-5 h-5" />
                                                </button>
                                                <button
                                                    onClick={() => handleApproval(req.id, 'REJECTED')}
                                                    className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                                                    title="Reject"
                                                >
                                                    <XCircle className="w-5 h-5" />
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    )
}
