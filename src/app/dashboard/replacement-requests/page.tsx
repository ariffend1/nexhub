'use client'

import { useState, useEffect } from 'react'
import { Plus, Search, CheckCircle, XCircle, Clock, RefreshCw, X, Loader2, AlertTriangle, Box } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Skeleton, SkeletonText } from '@/components/Skeleton'

interface ReplacementRequest {
    id: string
    requestNumber: string
    reason: 'BROKEN' | 'WORN_OUT' | 'OBSOLETE' | 'UPGRADE' | 'OTHER'
    reasonDetails?: string
    urgency: string
    status: string
    requestedAt: string
    approvedAt?: string
    completedAt?: string
    rejectionReason?: string
    notes?: string
    requestedBy: { id: string; name: string }
    approvedBy?: { id: string; name: string }
    asset: { id: string; name: string; serialNumber: string; type: string }
    ticket?: { id: string; ticketNumber: string; title: string }
    newAsset?: { id: string; name: string; serialNumber: string }
}

interface Asset {
    id: string
    name: string
    serialNumber: string
    type: string
    status: string
}

export default function ReplacementRequestsPage() {
    const { data: session, status } = useSession()
    const router = useRouter()
    const [requests, setRequests] = useState<ReplacementRequest[]>([])
    const [assets, setAssets] = useState<Asset[]>([])
    const [loading, setLoading] = useState(true)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [searchTerm, setSearchTerm] = useState('')
    const [filterStatus, setFilterStatus] = useState<string>('all')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [selectedAsset, setSelectedAsset] = useState<string>('')

    useEffect(() => {
        if (status === 'unauthenticated') {
            router.push('/login')
        }
        if (session?.user?.role === 'EMPLOYEE') {
            router.push('/dashboard')
        }
    }, [status, session, router])

    useEffect(() => {
        fetchRequests()
        fetchAssets()
    }, [])

    async function fetchRequests() {
        try {
            const res = await fetch('/api/replacement-requests')
            const data = await res.json()
            if (Array.isArray(data)) {
                setRequests(data)
            } else {
                setRequests([])
            }
        } catch {
            console.error('Gagal memuat data')
            setRequests([])
        } finally {
            setLoading(false)
        }
    }

    async function fetchAssets() {
        try {
            const res = await fetch('/api/assets?status=IN_USE,BROKEN,MAINTENANCE')
            const data = await res.json()
            if (Array.isArray(data)) {
                setAssets(data)
            }
        } catch {
            console.error('Gagal memuat aset')
        }
    }

    async function handleAction(id: string, action: string, extras?: { rejectionReason?: string; newAssetId?: string; notes?: string }) {
        const confirmMsg = action === 'APPROVE' ? 'Setujui permintaan penggantian ini?' :
            action === 'REJECT' ? 'Tolak permintaan ini?' :
                'Tandai proses penggantian selesai?'
        if (!confirm(confirmMsg)) return

        try {
            const res = await fetch(`/api/replacement-requests/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action, ...extras })
            })
            if (res.ok) {
                fetchRequests()
            } else {
                const err = await res.json()
                alert(err.error || 'Gagal memproses')
            }
        } catch {
            console.error('Gagal memproses aksi')
        }
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        setIsSubmitting(true)
        const formData = new FormData(e.currentTarget as HTMLFormElement)

        const data = {
            assetId: selectedAsset,
            reason: formData.get('reason'),
            reasonDetails: formData.get('reasonDetails'),
            urgency: formData.get('urgency'),
        }

        try {
            const res = await fetch('/api/replacement-requests', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            })
            if (res.ok) {
                setIsModalOpen(false)
                setSelectedAsset('')
                fetchRequests()
            } else {
                const err = await res.json()
                alert(err.error || 'Gagal membuat permintaan')
            }
        } catch {
            console.error('Gagal membuat permintaan')
        } finally {
            setIsSubmitting(false)
        }
    }

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'PENDING': return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700 flex items-center w-fit"><Clock className="w-3 h-3 mr-1" /> Pending</span>
            case 'APPROVED': return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700 flex items-center w-fit"><CheckCircle className="w-3 h-3 mr-1" /> Disetujui</span>
            case 'REJECTED': return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 flex items-center w-fit"><XCircle className="w-3 h-3 mr-1" /> Ditolak</span>
            case 'COMPLETED': return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 flex items-center w-fit"><RefreshCw className="w-3 h-3 mr-1" /> Selesai</span>
            default: return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">{status}</span>
        }
    }

    const getReasonLabel = (reason: string) => {
        switch (reason) {
            case 'BROKEN': return 'Rusak'
            case 'WORN_OUT': return 'Aus/Usang'
            case 'OBSOLETE': return 'Ketinggalan'
            case 'UPGRADE': return 'Upgrade'
            default: return 'Lainnya'
        }
    }

    const getUrgencyBadge = (urgency: string) => {
        switch (urgency) {
            case 'CRITICAL': return <span className="px-2 py-0.5 rounded text-xs font-bold bg-red-100 text-red-700">KRITIS</span>
            case 'HIGH': return <span className="px-2 py-0.5 rounded text-xs font-bold bg-orange-100 text-orange-700">TINGGI</span>
            case 'LOW': return <span className="px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-600">RENDAH</span>
            default: return <span className="px-2 py-0.5 rounded text-xs font-bold bg-yellow-100 text-yellow-700">MEDIUM</span>
        }
    }

    const filteredRequests = requests.filter(req => {
        const matchesSearch = req.asset.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            req.requestNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
            req.asset.serialNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
            req.requestedBy.name.toLowerCase().includes(searchTerm.toLowerCase())
        const matchesStatus = filterStatus === 'all' || req.status === filterStatus
        return matchesSearch && matchesStatus
    })

    const isManager = session?.user?.role === 'MANAGER' || session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN'

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Permintaan Penggantian</h1>
                    <p className="text-slate-500 mt-1">Kelola permintaan penggantian aset rusak atau usang.</p>
                </div>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center rounded-xl bg-blue-600 px-5 py-2.5 text-white font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/30 hover:-translate-y-0.5"
                >
                    <Plus className="mr-2 h-5 w-5" />
                    Permintaan Baru
                </button>
            </div>

            {/* Filters */}
            <div className="flex gap-4 rounded-2xl bg-white p-4 shadow-sm border border-slate-100">
                <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Cari permintaan..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full rounded-xl border-slate-200 bg-slate-50 pl-12 py-3 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                    />
                </div>
                <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="rounded-xl border-slate-200 bg-slate-50 px-4 py-3 text-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                >
                    <option value="all">Semua Status</option>
                    <option value="PENDING">Pending</option>
                    <option value="APPROVED">Disetujui</option>
                    <option value="COMPLETED">Selesai</option>
                    <option value="REJECTED">Ditolak</option>
                </select>
            </div>

            {/* List */}
            <div className="grid gap-4">
                {loading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm space-y-4 animate-pulse">
                            <div className="flex justify-between">
                                <div className="space-y-3">
                                    <SkeletonText className="w-32" />
                                    <SkeletonText className="w-64 h-6" />
                                    <SkeletonText className="w-48" />
                                </div>
                                <Skeleton className="w-24 h-8 rounded-lg" />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
                                <SkeletonText className="w-full" />
                                <SkeletonText className="w-full" />
                                <SkeletonText className="w-full" />
                                <SkeletonText className="w-full" />
                            </div>
                        </div>
                    ))
                ) : filteredRequests.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                        Tidak ada permintaan penggantian.
                    </div>
                ) : (
                    filteredRequests.map((req) => (
                        <div key={req.id} className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-all">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <div className="flex items-center gap-3 mb-1">
                                        <span className="text-xs font-mono text-slate-400">{req.requestNumber}</span>
                                        {getStatusBadge(req.status)}
                                        {getUrgencyBadge(req.urgency)}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Box className="w-4 h-4 text-slate-400" />
                                        <Link href={`/dashboard/assets/${req.asset.id}`} className="font-bold text-lg text-slate-900 hover:text-blue-600 transition-colors">
                                            {req.asset.name}
                                        </Link>
                                        <span className="text-sm text-slate-500">({req.asset.serialNumber})</span>
                                    </div>
                                    <p className="text-sm text-slate-500 mt-1">
                                        Diminta oleh <span className="font-medium text-slate-700">{req.requestedBy.name}</span> pada {new Date(req.requestedAt).toLocaleDateString('id-ID')}
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    {isManager && req.status === 'PENDING' && (
                                        <>
                                            <button
                                                onClick={() => handleAction(req.id, 'APPROVE')}
                                                className="px-3 py-1.5 bg-green-50 text-green-700 hover:bg-green-100 rounded-lg text-sm font-medium transition-colors"
                                            >
                                                Setujui
                                            </button>
                                            <button
                                                onClick={() => {
                                                    const reason = prompt('Alasan ditolak:')
                                                    if (reason) handleAction(req.id, 'REJECT', { rejectionReason: reason })
                                                }}
                                                className="px-3 py-1.5 bg-red-50 text-red-700 hover:bg-red-100 rounded-lg text-sm font-medium transition-colors"
                                            >
                                                Tolak
                                            </button>
                                        </>
                                    )}
                                    {req.status === 'APPROVED' && (
                                        <button
                                            onClick={() => {
                                                const notes = prompt('Catatan penyelesaian (opsional):')
                                                handleAction(req.id, 'COMPLETE', { notes: notes || undefined })
                                            }}
                                            className="px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg text-sm font-medium transition-colors"
                                        >
                                            Selesai
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="bg-slate-50 rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                                <div>
                                    <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Alasan</span>
                                    <div className="font-medium text-slate-700 flex items-center gap-1">
                                        <AlertTriangle className="w-3.5 h-3.5 text-orange-500" />
                                        {getReasonLabel(req.reason)}
                                    </div>
                                </div>
                                <div>
                                    <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Tipe Aset</span>
                                    <div className="font-medium text-slate-700">{req.asset.type}</div>
                                </div>
                                {req.ticket && (
                                    <div>
                                        <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Dari Tiket</span>
                                        <Link href={`/dashboard/tickets?id=${req.ticket.id}`} className="font-medium text-blue-600 hover:underline">
                                            {req.ticket.ticketNumber}
                                        </Link>
                                    </div>
                                )}
                                {req.newAsset && (
                                    <div>
                                        <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Aset Pengganti</span>
                                        <Link href={`/dashboard/assets/${req.newAsset.id}`} className="font-medium text-emerald-600 hover:underline">
                                            {req.newAsset.name}
                                        </Link>
                                    </div>
                                )}
                            </div>

                            {req.reasonDetails && (
                                <div className="mt-4 text-sm text-slate-600 border-t border-slate-100 pt-3">
                                    <span className="font-medium">Detail:</span> {req.reasonDetails}
                                </div>
                            )}

                            {req.rejectionReason && (
                                <div className="mt-3 text-sm text-red-600 bg-red-50 rounded-lg p-3">
                                    <span className="font-medium">Alasan Ditolak:</span> {req.rejectionReason}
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
                            <h3 className="font-bold text-lg text-slate-900">Permintaan Penggantian Aset</h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Pilih Aset yang Mau Diganti *</label>
                                <select
                                    value={selectedAsset}
                                    onChange={(e) => setSelectedAsset(e.target.value)}
                                    required
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                                >
                                    <option value="">-- Pilih Aset --</option>
                                    {assets.map(asset => (
                                        <option key={asset.id} value={asset.id}>
                                            {asset.name} ({asset.serialNumber}) - {asset.status}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Alasan Penggantian *</label>
                                    <select name="reason" required className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none">
                                        <option value="BROKEN">Rusak</option>
                                        <option value="WORN_OUT">Aus/Usang</option>
                                        <option value="OBSOLETE">Ketinggalan</option>
                                        <option value="UPGRADE">Upgrade</option>
                                        <option value="OTHER">Lainnya</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Urgensi *</label>
                                    <select name="urgency" defaultValue="MEDIUM" className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none">
                                        <option value="LOW">Rendah</option>
                                        <option value="MEDIUM">Medium</option>
                                        <option value="HIGH">Tinggi</option>
                                        <option value="CRITICAL">Kritis</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Detail Tambahan</label>
                                <textarea name="reasonDetails" className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none resize-none h-24" placeholder="Jelaskan kondisi aset atau alasan detail..." />
                            </div>

                            <div className="pt-4 flex justify-end gap-3">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors">Batal</button>
                                <button type="submit" disabled={isSubmitting || !selectedAsset} className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/30 flex items-center disabled:opacity-50 disabled:cursor-not-allowed">
                                    {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                                    Kirim Permintaan
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
