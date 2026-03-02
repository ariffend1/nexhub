'use client'

import { useState, useEffect } from 'react'
import { Plus, Search, Filter, CheckCircle, XCircle, Clock, ShoppingCart, X, Loader2 } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { HelpButton } from '@/components/HelpButton'

interface PurchaseRequest {
    id: string
    title: string
    description: string
    itemName: string
    quantity: number
    estimatedCost?: number
    status: string
    createdAt: string
    requestedBy: { name: string }
    approvedBy?: { name: string }
    ticket?: { title: string }
}

export default function PurchaseRequestsPage() {
    const { data: session, status } = useSession()
    const router = useRouter()
    const isAdmin = ['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(session?.user?.role || '')
    const [requests, setRequests] = useState<PurchaseRequest[]>([])
    const [loading, setLoading] = useState(true)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [searchTerm, setSearchTerm] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)

    useEffect(() => {
        if (status === 'unauthenticated') {
            router.push('/login')
        }
        if (session?.user?.role === 'TECHNICIAN' || session?.user?.role === 'EMPLOYEE') {
            router.push('/dashboard')
        }
    }, [status, session, router])

    useEffect(() => {
        fetchRequests()
    }, [])

    async function fetchRequests() {
        try {
            const res = await fetch('/api/purchase-requests')
            const data = await res.json()

            if (Array.isArray(data)) {
                setRequests(data)
            } else {
                console.error('API returned non-array:', data)
                setRequests([])
            }
        } catch {
            console.error('Failed to fetch requests')
            setRequests([])
        } finally {
            setLoading(false)
        }
    }

    async function handleUpdateStatus(id: string, newStatus: string) {
        if (!confirm(`Are you sure you want to ${newStatus} this request?`)) return

        try {
            const res = await fetch('/api/purchase-requests', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, status: newStatus })
            })
            if (res.ok) {
                fetchRequests()
            }
        } catch {
            console.error('Failed to update status')
        }
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        setIsSubmitting(true)
        const formData = new FormData(e.currentTarget as HTMLFormElement)
        const data = Object.fromEntries(formData)

        try {
            const res = await fetch('/api/purchase-requests', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            })
            if (res.ok) {
                setIsModalOpen(false)
                fetchRequests()
            }
        } catch {
            console.error('Failed to create request')
        } finally {
            setIsSubmitting(false)
        }
    }

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'PENDING': return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700 flex items-center w-fit"><Clock className="w-3 h-3 mr-1" /> Pending</span>
            case 'APPROVED': return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700 flex items-center w-fit"><CheckCircle className="w-3 h-3 mr-1" /> Approved</span>
            case 'REJECTED': return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 flex items-center w-fit"><XCircle className="w-3 h-3 mr-1" /> Rejected</span>
            case 'ORDERED': return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700 flex items-center w-fit"><ShoppingCart className="w-3 h-3 mr-1" /> Ordered</span>
            default: return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">{status}</span>
        }
    }

    const filteredRequests = requests.filter(req =>
        req.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.requestedBy.name.toLowerCase().includes(searchTerm.toLowerCase())
    )

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <div className="flex items-center gap-2">
                        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Purchase Requests</h1>
                        <HelpButton pageKey="purchase-requests" />
                    </div>
                    <p className="text-slate-500 mt-1">Manage procurement for out-of-stock items.</p>
                </div>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center rounded-md bg-blue-600 px-5 py-2.5 text-white font-medium hover:bg-blue-700 transition-all shadow-sm hover:-translate-y-0.5"
                >
                    <Plus className="mr-2 h-5 w-5" />
                    New Request
                </button>
            </div>

            {/* Filters */}
            <div className="flex gap-4 rounded-2xl bg-white p-4 shadow-sm border border-slate-100">
                <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search requests..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full rounded-md border-slate-200 bg-slate-50 pl-12 py-3 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                    />
                </div>
            </div>

            {/* List */}
            <div className="grid gap-4">
                {loading ? (
                    <div className="text-center py-12 text-slate-500">Loading requests...</div>
                ) : filteredRequests.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                        No purchase requests found.
                    </div>
                ) : (
                    filteredRequests.map((req) => (
                        <div key={req.id} className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-all">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <div className="flex items-center gap-3 mb-1">
                                        <h3 className="font-bold text-lg text-slate-900">{req.title}</h3>
                                        {getStatusBadge(req.status)}
                                    </div>
                                    <p className="text-sm text-slate-500">
                                        Requested by <span className="font-medium text-slate-700">{req.requestedBy.name}</span> on {new Date(req.createdAt).toLocaleDateString()}
                                    </p>
                                </div>
                                {isAdmin && req.status === 'PENDING' && (
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleUpdateStatus(req.id, 'APPROVED')}
                                            className="px-3 py-1.5 bg-green-50 text-green-700 hover:bg-green-100 rounded-lg text-sm font-medium transition-colors"
                                        >
                                            Approve
                                        </button>
                                        <button
                                            onClick={() => handleUpdateStatus(req.id, 'REJECTED')}
                                            className="px-3 py-1.5 bg-red-50 text-red-700 hover:bg-red-100 rounded-lg text-sm font-medium transition-colors"
                                        >
                                            Reject
                                        </button>
                                    </div>
                                )}
                                {isAdmin && req.status === 'APPROVED' && (
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleUpdateStatus(req.id, 'ORDERED')}
                                            className="px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-sm font-medium transition-colors"
                                        >
                                            Mark as Ordered
                                        </button>
                                    </div>
                                )}
                            </div>

                            <div className="bg-slate-50 rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                                <div>
                                    <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Item Details</span>
                                    <div className="font-medium text-slate-700">{req.itemName} (Qty: {req.quantity})</div>
                                </div>
                                <div>
                                    <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Estimated Cost</span>
                                    <div className="font-medium text-slate-700">{req.estimatedCost ? `$${req.estimatedCost}` : '-'}</div>
                                </div>
                                <div>
                                    <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Linked Ticket</span>
                                    <div className="font-medium text-slate-700">{req.ticket?.title || 'None'}</div>
                                </div>
                            </div>

                            {req.description && (
                                <div className="mt-4 text-sm text-slate-600 border-t border-slate-100 pt-3">
                                    {req.description}
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-bold text-lg text-slate-900">New Purchase Request</h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Item Name</label>
                                <input name="itemName" required className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none" placeholder="e.g. SSD 1TB" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Quantity</label>
                                    <input type="number" name="quantity" required min="1" defaultValue="1" className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Est. Cost (Optional)</label>
                                    <input type="number" name="estimatedCost" className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none" placeholder="0.00" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Reason / Description</label>
                                <textarea name="description" className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none resize-none h-24" placeholder="Why is this needed?" />
                            </div>

                            <div className="pt-4 flex justify-end gap-3">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors">Cancel</button>
                                <button type="submit" disabled={isSubmitting} className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/30 flex items-center">
                                    {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                                    Submit Request
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
