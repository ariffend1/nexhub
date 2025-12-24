'use client'

import { useState, useEffect } from 'react'
import { Plus, Search, CheckCircle, XCircle, Clock, Package, X, Loader2, ShoppingCart, Archive } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'

interface StockRequest {
    id: string
    requestNumber: string
    type: 'RESTOCK' | 'NEW_ITEM'
    itemName: string
    itemDescription?: string
    category?: string
    quantity: number
    estimatedPrice?: number
    reason: string
    urgency: string
    status: string
    requestedAt: string
    requestedBy: { id: string; name: string }
    approvedBy?: { id: string; name: string }
    inventory?: { id: string; name: string; sku: string; quantity: number }
}

interface Inventory {
    id: string
    name: string
    sku: string
    quantity: number
}

export default function StockRequestsPage() {
    const { data: session, status } = useSession()
    const router = useRouter()
    const [requests, setRequests] = useState<StockRequest[]>([])
    const [inventoryItems, setInventoryItems] = useState<Inventory[]>([])
    const [loading, setLoading] = useState(true)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [searchTerm, setSearchTerm] = useState('')
    const [filterStatus, setFilterStatus] = useState<string>('all')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [formType, setFormType] = useState<'RESTOCK' | 'NEW_ITEM'>('NEW_ITEM')
    const [selectedInventory, setSelectedInventory] = useState<string>('')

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
        fetchInventory()
        fetchCategories()
    }, [])

    async function fetchRequests() {
        try {
            const res = await fetch('/api/stock-requests')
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

    async function fetchInventory() {
        try {
            const res = await fetch('/api/inventory')
            const data = await res.json()
            if (Array.isArray(data)) {
                setInventoryItems(data)
            }
        } catch {
            console.error('Gagal memuat inventory')
        }
    }

    // Master data for category dropdown
    const [categories, setCategories] = useState<{ id: string; name: string }[]>([])

    async function fetchCategories() {
        try {
            const res = await fetch('/api/master-data?type=CATEGORY')
            const data = await res.json()
            setCategories(Array.isArray(data) ? data : [])
        } catch {
            console.error('Gagal memuat kategori')
        }
    }

    async function handleAction(id: string, action: string, rejectionReason?: string) {
        const confirmMsg = action === 'APPROVE' ? 'Setujui permintaan ini?' :
            action === 'REJECT' ? 'Tolak permintaan ini?' :
                'Tandai sebagai diterima?'
        if (!confirm(confirmMsg)) return

        try {
            const res = await fetch(`/api/stock-requests/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action, rejectionReason })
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
            type: formType,
            inventoryId: formType === 'RESTOCK' ? selectedInventory : null,
            itemName: formData.get('itemName'),
            itemDescription: formData.get('itemDescription'),
            category: formData.get('category'),
            quantity: formData.get('quantity'),
            estimatedPrice: formData.get('estimatedPrice'),
            reason: formData.get('reason'),
            urgency: formData.get('urgency'),
        }

        try {
            const res = await fetch('/api/stock-requests', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            })
            if (res.ok) {
                setIsModalOpen(false)
                setFormType('NEW_ITEM')
                setSelectedInventory('')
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
            case 'APPROVED': return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700 flex items-center w-fit"><CheckCircle className="w-3 h-3 mr-1" /> Disetujui</span>
            case 'REJECTED': return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 flex items-center w-fit"><XCircle className="w-3 h-3 mr-1" /> Ditolak</span>
            case 'ORDERED': return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700 flex items-center w-fit"><ShoppingCart className="w-3 h-3 mr-1" /> Dipesan</span>
            case 'RECEIVED': return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 flex items-center w-fit"><Archive className="w-3 h-3 mr-1" /> Diterima</span>
            default: return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">{status}</span>
        }
    }

    const getTypeBadge = (type: string) => {
        return type === 'RESTOCK'
            ? <span className="px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700">Restock</span>
            : <span className="px-2 py-0.5 rounded text-xs font-medium bg-purple-50 text-purple-700">Item Baru</span>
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
        const matchesSearch = req.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            req.requestNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
            req.requestedBy.name.toLowerCase().includes(searchTerm.toLowerCase())
        const matchesStatus = filterStatus === 'all' || req.status === filterStatus
        return matchesSearch && matchesStatus
    })

    const isManager = session?.user?.role === 'MANAGER' || session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN'

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Permintaan Stok</h1>
                    <p className="text-slate-500 mt-1">Kelola permintaan restock dan item baru.</p>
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
                    <option value="ORDERED">Dipesan</option>
                    <option value="RECEIVED">Diterima</option>
                    <option value="REJECTED">Ditolak</option>
                </select>
            </div>

            {/* List */}
            <div className="grid gap-4">
                {loading ? (
                    <div className="text-center py-12 text-slate-500">Memuat data...</div>
                ) : filteredRequests.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                        Tidak ada permintaan stok.
                    </div>
                ) : (
                    filteredRequests.map((req) => (
                        <div key={req.id} className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-all">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <div className="flex items-center gap-3 mb-1">
                                        <span className="text-xs font-mono text-slate-400">{req.requestNumber}</span>
                                        {getTypeBadge(req.type)}
                                        {getStatusBadge(req.status)}
                                        {getUrgencyBadge(req.urgency)}
                                    </div>
                                    <h3 className="font-bold text-lg text-slate-900">{req.itemName}</h3>
                                    <p className="text-sm text-slate-500">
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
                                                    if (reason) handleAction(req.id, 'REJECT', reason)
                                                }}
                                                className="px-3 py-1.5 bg-red-50 text-red-700 hover:bg-red-100 rounded-lg text-sm font-medium transition-colors"
                                            >
                                                Tolak
                                            </button>
                                        </>
                                    )}
                                    {['APPROVED', 'ORDERED'].includes(req.status) && (
                                        <button
                                            onClick={() => handleAction(req.id, 'RECEIVED')}
                                            className="px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg text-sm font-medium transition-colors"
                                        >
                                            Tandai Diterima
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="bg-slate-50 rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                                <div>
                                    <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Jumlah</span>
                                    <div className="font-medium text-slate-700">{req.quantity} unit</div>
                                </div>
                                <div>
                                    <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Perkiraan Harga</span>
                                    <div className="font-medium text-slate-700">
                                        {req.estimatedPrice ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(req.estimatedPrice)) : '-'}
                                    </div>
                                </div>
                                <div>
                                    <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Kategori</span>
                                    <div className="font-medium text-slate-700">{req.category || '-'}</div>
                                </div>
                                {req.inventory && (
                                    <div>
                                        <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Item Terkait</span>
                                        <div className="font-medium text-slate-700">{req.inventory.name} (Stok: {req.inventory.quantity})</div>
                                    </div>
                                )}
                            </div>

                            {req.reason && (
                                <div className="mt-4 text-sm text-slate-600 border-t border-slate-100 pt-3">
                                    <span className="font-medium">Alasan:</span> {req.reason}
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden max-h-[90vh] overflow-y-auto">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 sticky top-0">
                            <h3 className="font-bold text-lg text-slate-900">Permintaan Stok Baru</h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            {/* Type Selection */}
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">Jenis Permintaan</label>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => { setFormType('NEW_ITEM'); setSelectedInventory(''); }}
                                        className={`p-3 rounded-xl border-2 text-left transition-all ${formType === 'NEW_ITEM' ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:border-slate-300'}`}
                                    >
                                        <Package className={`w-5 h-5 mb-1 ${formType === 'NEW_ITEM' ? 'text-blue-600' : 'text-slate-400'}`} />
                                        <div className="font-medium text-slate-900">Item Baru</div>
                                        <div className="text-xs text-slate-500">Item yang belum ada di inventory</div>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setFormType('RESTOCK')}
                                        className={`p-3 rounded-xl border-2 text-left transition-all ${formType === 'RESTOCK' ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:border-slate-300'}`}
                                    >
                                        <Archive className={`w-5 h-5 mb-1 ${formType === 'RESTOCK' ? 'text-blue-600' : 'text-slate-400'}`} />
                                        <div className="font-medium text-slate-900">Restock</div>
                                        <div className="text-xs text-slate-500">Tambah stok item yang sudah ada</div>
                                    </button>
                                </div>
                            </div>

                            {/* Inventory Selection for Restock */}
                            {formType === 'RESTOCK' && (
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Pilih Item Inventory</label>
                                    <select
                                        value={selectedInventory}
                                        onChange={(e) => setSelectedInventory(e.target.value)}
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                                    >
                                        <option value="">-- Pilih Item --</option>
                                        {inventoryItems.map(inv => (
                                            <option key={inv.id} value={inv.id}>
                                                {inv.name} ({inv.sku}) - Stok: {inv.quantity}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Nama Item</label>
                                <input
                                    name="itemName"
                                    required
                                    defaultValue={formType === 'RESTOCK' && selectedInventory ? inventoryItems.find(i => i.id === selectedInventory)?.name : ''}
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                                    placeholder="e.g. SSD 1TB NVMe"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Jumlah</label>
                                    <input type="number" name="quantity" required min="1" defaultValue="1" className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Perkiraan Harga (Rp)</label>
                                    <input type="number" name="estimatedPrice" className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none" placeholder="0" />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Kategori</label>
                                    <select name="category" className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none">
                                        <option value="">-- Pilih Kategori --</option>
                                        {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Urgensi</label>
                                    <select name="urgency" defaultValue="MEDIUM" className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none">
                                        <option value="LOW">Rendah</option>
                                        <option value="MEDIUM">Medium</option>
                                        <option value="HIGH">Tinggi</option>
                                        <option value="CRITICAL">Kritis</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Deskripsi Item (Opsional)</label>
                                <input name="itemDescription" className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none" placeholder="Spesifikasi atau detail lainnya" />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Alasan Permintaan *</label>
                                <textarea name="reason" required className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none resize-none h-20" placeholder="Kenapa butuh item ini?" />
                            </div>

                            <div className="pt-4 flex justify-end gap-3">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors">Batal</button>
                                <button type="submit" disabled={isSubmitting} className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/30 flex items-center">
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
