'use client'

import { useState, useEffect } from 'react'
import { Plus, Search, Edit2, Trash2, Package, AlertTriangle, ArrowUp, X, ClipboardCheck, FileSpreadsheet, Calendar, Download, QrCode } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { exportToExcel, ExportConfigs } from '@/lib/excel-export'
import { HelpButton } from '@/components/HelpButton'
import { BarcodeScanner } from '@/components/BarcodeScanner'

import { toast } from 'sonner'

interface InventoryItem {
    id: string
    name: string
    description?: string
    sku: string
    quantity: number
    minStock: number
    unit: string
    location?: string
    isVerified: boolean
    quantityInService: number
    createdAt: string
}
// ... (existing code omitted) ...



export default function InventoryPage() {
    const { data: session, status } = useSession()
    const router = useRouter()
    const [items, setItems] = useState<InventoryItem[]>([])
    const [loading, setLoading] = useState(true)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false)
    const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null)
    const [searchTerm, setSearchTerm] = useState('')
    const [adjustType, setAdjustType] = useState<'IN' | 'OUT'>('IN')
    const [exportEnabled, setExportEnabled] = useState(true)
    const [isExportModalOpen, setIsExportModalOpen] = useState(false)
    const [startDate, setStartDate] = useState('')
    const [endDate, setEndDate] = useState('')
    const [activeTab, setActiveTab] = useState<'INVENTORY' | 'SERVICE'>('INVENTORY')
    const [isServiceModalOpen, setIsServiceModalOpen] = useState(false)
    const [serviceAction, setServiceAction] = useState<'FIXED' | 'FAILED'>('FIXED')
    const [showScanner, setShowScanner] = useState(false)

    useEffect(() => {
        if (status === 'authenticated' && session?.user?.role === 'EMPLOYEE') {
            router.push('/dashboard')
        }
    }, [session, status, router])

    // Master data for location dropdown
    const [locations, setLocations] = useState<{ id: string; name: string }[]>([])

    useEffect(() => {
        fetchInventory()
        fetchLocations()
        fetchExportSetting()
    }, [])

    async function fetchExportSetting() {
        try {
            const res = await fetch('/api/settings/toggle')
            const data = await res.json()
            setExportEnabled(data['ENABLE_EXPORT'] !== false)
        } catch {
            console.error('Failed to fetch export setting')
        }
    }

    async function fetchLocations() {
        try {
            const res = await fetch('/api/master-data?type=LOCATION')
            const data = await res.json()
            setLocations(Array.isArray(data) ? data : [])
        } catch {
            console.error('Failed to fetch locations')
        }
    }

    async function fetchInventory() {
        try {
            const res = await fetch('/api/inventory')
            const data = await res.json()
            setItems(Array.isArray(data) ? data : [])
        } catch {
            console.error('Failed to fetch inventory')
            setItems([])
        } finally {
            setLoading(false)
        }
    }

    async function handleApprove(id: string) {
        try {
            const res = await fetch('/api/inventory', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, isVerified: true }),
            })
            if (res.ok) {
                setItems(items.map(i => i.id === id ? { ...i, isVerified: true } : i))
            } else {
                alert('Failed to approve item')
            }
        } catch (error) {
            console.error('Failed to approve item:', error)
        }
    }

    async function handleDelete(id: string) {
        if (!confirm('Are you sure you want to delete this item?')) return
        try {
            await fetch(`/api/inventory?id=${id}`, { method: 'DELETE' })
            fetchInventory()
        } catch {
            console.error('Failed to delete item')
        }
    }

    async function handleRequestAdjustment(e: React.FormEvent) {
        e.preventDefault()
        if (!selectedItem) return

        const formData = new FormData(e.currentTarget as HTMLFormElement)
        const quantity = formData.get('quantity')
        const reason = formData.get('reason')

        try {
            const res = await fetch('/api/inventory/adjustment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    inventoryId: selectedItem.id,
                    type: adjustType,
                    quantity,
                    reason
                })
            })
            if (res.ok) {
                alert('Adjustment request submitted for approval.')
                setIsAdjustModalOpen(false)
            } else {
                alert('Failed to submit request')
            }
        } catch {
            console.error('Failed to submit adjustment')
        }
    }

    async function handleProcessService(e: React.FormEvent) {
        e.preventDefault()
        if (!selectedItem) return

        const formData = new FormData(e.currentTarget as HTMLFormElement)
        const quantity = formData.get('quantity')
        const referenceId = formData.get('referenceId')
        const notes = formData.get('notes')

        try {
            const res = await fetch('/api/inventory/service-process', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    inventoryId: selectedItem.id,
                    quantity,
                    result: serviceAction,
                    referenceId,
                    notes
                })
            })
            if (res.ok) {
                toast.success('Service processed successfully')
                setIsServiceModalOpen(false)
                fetchInventory()
            } else {
                const data = await res.json()
                toast.error(data.error || 'Failed to process service')
            }
        } catch {
            console.error('Failed to process service')
            toast.error('Failed to process service')
        }
    }

    const filteredItems = items.filter(item =>
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.sku.toLowerCase().includes(searchTerm.toLowerCase())
    )

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Inventory Management</h1>
                    <HelpButton pageKey="inventory" />
                </div>
                <p className="text-slate-500 mt-1">Track consumables, spare parts, and stock levels.</p>
                <div className="flex gap-3">
                    {exportEnabled && (
                        <button
                            onClick={() => setIsExportModalOpen(true)}
                            className="flex items-center rounded-xl bg-white border border-slate-200 px-4 py-2.5 text-slate-700 hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-200 transition-colors shadow-sm font-medium"
                        >
                            <FileSpreadsheet className="mr-2 h-4 w-4" />
                            Export Excel
                        </button>
                    )}
                    <button
                        onClick={() => router.push('/dashboard/inventory/opname')}
                        className="flex items-center rounded-xl bg-white border border-slate-200 px-5 py-2.5 text-slate-700 font-medium hover:bg-slate-50 hover:text-blue-600 transition-all shadow-sm"
                    >
                        <ClipboardCheck className="mr-2 h-5 w-5" />
                        Stock Opname
                    </button>
                    {(session?.user?.role === 'MANAGER' || session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN') && (
                        <button
                            onClick={() => router.push('/dashboard/inventory/approvals')}
                            className="flex items-center rounded-xl bg-orange-50 text-orange-700 border border-orange-200 px-5 py-2.5 font-medium hover:bg-orange-100 transition-all shadow-sm"
                        >
                            <ClipboardCheck className="mr-2 h-5 w-5" />
                            Approvals
                        </button>
                    )}
                    <button
                        onClick={() => { setSelectedItem(null); setIsModalOpen(true) }}
                        className="flex items-center rounded-xl bg-blue-600 px-5 py-2.5 text-white font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/30 hover:-translate-y-0.5"
                    >
                        <Plus className="mr-2 h-5 w-5" />
                        Add New Item
                    </button>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 border-b border-slate-200">
                <button
                    onClick={() => setActiveTab('INVENTORY')}
                    className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'INVENTORY' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                >
                    Inventory
                </button>
                <button
                    onClick={() => setActiveTab('SERVICE')}
                    className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'SERVICE' ? 'border-orange-600 text-orange-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                >
                    In Service / Repair
                </button>
            </div>

            {/* Filters */}
            <div className="flex gap-4 rounded-2xl bg-white p-4 shadow-sm border border-slate-100">
                <div className="relative flex-1 flex gap-2">
                    <div className="relative flex-1">
                        <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search by Name or SKU..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full rounded-xl border-slate-200 bg-slate-50 pl-12 py-3 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                        />
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowScanner(true)}
                        className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors flex items-center justify-center shrink-0"
                        title="Scan Barcode / QR Code to Search"
                    >
                        <QrCode className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Table */}
            {activeTab === 'INVENTORY' ? (
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                    <table className="min-w-full divide-y divide-slate-200">
                        <thead className="bg-slate-50">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Item Details</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">SKU</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Stock Level</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Location</th>
                                <th className="px-6 py-4 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-slate-200">
                            {loading ? (
                                <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-500">Loading inventory...</td></tr>
                            ) : filteredItems.length === 0 ? (
                                <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-500">No items found.</td></tr>
                            ) : (
                                filteredItems.map((item) => (
                                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center">
                                                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg mr-3">
                                                    <Package className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <div className="font-bold text-slate-900">{item.name}</div>
                                                        {!item.isVerified && (
                                                            <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-700 rounded-full animate-pulse">
                                                                Pending Approval
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-xs text-slate-500">{item.description || '-'}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm font-mono text-slate-600">{item.sku}</td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col">
                                                <span className={`text-sm font-bold ${item.quantity <= item.minStock ? 'text-red-600' : 'text-slate-900'}`}>
                                                    {item.quantity} {item.unit}
                                                </span>
                                                {item.quantity <= item.minStock && (
                                                    <span className="text-[10px] font-bold text-red-500 flex items-center mt-0.5">
                                                        <AlertTriangle className="w-3 h-3 mr-1" /> Low Stock
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-slate-600">{item.location || '-'}</td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => { setSelectedItem(item); setIsAdjustModalOpen(true) }}
                                                    className="p-2 text-slate-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors"
                                                    title="Request Stock Adjustment"
                                                >
                                                    <ArrowUp className="w-4 h-4" />
                                                </button>
                                                {!item.isVerified && (session?.user?.role === 'MANAGER' || session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN') && (
                                                    <button
                                                        onClick={() => handleApprove(item.id)}
                                                        className="px-2 py-1 text-xs font-bold bg-amber-50 text-amber-600 border border-amber-200 rounded-lg hover:bg-amber-100 transition-colors"
                                                    >
                                                        Approve
                                                    </button>
                                                )}
                                                {(session?.user?.role === 'TECHNICIAN' || session?.user?.role === 'MANAGER' || session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN') && (
                                                    <button
                                                        onClick={() => { setSelectedItem(item); setIsModalOpen(true) }}
                                                        className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                        title="Edit Item"
                                                    >
                                                        <Edit2 className="w-4 h-4" />
                                                    </button>
                                                )}
                                                {(session?.user?.role === 'MANAGER' || session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN') && (
                                                    <button
                                                        onClick={() => handleDelete(item.id)}
                                                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                        title="Delete Item"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                    <table className="min-w-full divide-y divide-slate-200">
                        <thead className="bg-orange-50">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-bold text-orange-800 uppercase tracking-wider">Item Details</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-orange-800 uppercase tracking-wider">SKU</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-orange-800 uppercase tracking-wider">Qty In Service</th>
                                <th className="px-6 py-4 text-right text-xs font-bold text-orange-800 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-slate-200">
                            {loading ? (
                                <tr><td colSpan={4} className="px-6 py-8 text-center text-slate-500">Loading service items...</td></tr>
                            ) : filteredItems.filter(i => i.quantityInService > 0).length === 0 ? (
                                <tr><td colSpan={4} className="px-6 py-8 text-center text-slate-500">No items currently in service.</td></tr>
                            ) : (
                                filteredItems.filter(i => i.quantityInService > 0).map((item) => (
                                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center">
                                                <div className="p-2 bg-orange-100 text-orange-600 rounded-lg mr-3">
                                                    <Package className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <div className="font-bold text-slate-900">{item.name}</div>
                                                    <div className="text-xs text-slate-500">{item.description || '-'}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm font-mono text-slate-600">{item.sku}</td>
                                        <td className="px-6 py-4">
                                            <span className="text-sm font-bold text-orange-600">
                                                {item.quantityInService} {item.unit}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button
                                                onClick={() => { setSelectedItem(item); setIsServiceModalOpen(true) }}
                                                className="px-3 py-1.5 text-xs font-bold bg-blue-50 text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
                                            >
                                                Process
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Adjustment Modal */}
            {isAdjustModalOpen && selectedItem && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-bold text-lg text-slate-900">Stock Adjustment</h3>
                            <button onClick={() => setIsAdjustModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleRequestAdjustment} className="p-6 space-y-4">
                            <div className="p-4 bg-slate-50 rounded-xl mb-4">
                                <div className="font-bold text-slate-900">{selectedItem.name}</div>
                                <div className="text-sm text-slate-500">Current Stock: {selectedItem.quantity} {selectedItem.unit}</div>
                            </div>

                            <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
                                <button
                                    type="button"
                                    onClick={() => setAdjustType('IN')}
                                    className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${adjustType === 'IN' ? 'bg-white text-green-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    Stock IN (+)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setAdjustType('OUT')}
                                    className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${adjustType === 'OUT' ? 'bg-white text-red-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    Stock OUT (-)
                                </button>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Quantity</label>
                                <input type="number" name="quantity" required min="1" className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Reason / Notes</label>
                                <textarea name="reason" required className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none resize-none h-20" placeholder="Why is this adjustment needed?" />
                            </div>

                            <div className="pt-4 flex justify-end gap-3">
                                <button type="button" onClick={() => setIsAdjustModalOpen(false)} className="px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors">Cancel</button>
                                <button type="submit" className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/30">Submit Request</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Service Process Modal */}
            {isServiceModalOpen && selectedItem && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-bold text-lg text-slate-900">Process Service Item</h3>
                            <button onClick={() => setIsServiceModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleProcessService} className="p-6 space-y-4">
                            <div className="p-4 bg-orange-50 rounded-xl mb-4 border border-orange-100">
                                <div className="font-bold text-slate-900">{selectedItem.name}</div>
                                <div className="text-sm text-slate-500">In Service: {selectedItem.quantityInService} {selectedItem.unit}</div>
                            </div>

                            <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
                                <button
                                    type="button"
                                    onClick={() => setServiceAction('FIXED')}
                                    className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${serviceAction === 'FIXED' ? 'bg-white text-green-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    Fixed (Restock)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setServiceAction('FAILED')}
                                    className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${serviceAction === 'FAILED' ? 'bg-white text-red-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    Failed (Dispose)
                                </button>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Quantity Processed</label>
                                <input
                                    type="number"
                                    name="quantity"
                                    required
                                    min="1"
                                    max={selectedItem.quantityInService}
                                    defaultValue={1}
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Reference ID (e.g. Ticket ID or Checkout ID)</label>
                                <input
                                    type="text"
                                    name="referenceId"
                                    required
                                    placeholder="Enter Ticket ID or Checkout ID"
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
                                <textarea name="notes" required className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none resize-none h-20" placeholder=" Repair details or failure reason..." />
                            </div>

                            <div className="pt-4 flex justify-end gap-3">
                                <button type="button" onClick={() => setIsServiceModalOpen(false)} className="px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors">Cancel</button>
                                <button type="submit" className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/30">Confirm</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Add/Edit Modal (Simplified) */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-bold text-lg text-slate-900">{selectedItem ? 'Edit Item' : 'Add New Item'}</h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={async (e) => {
                            e.preventDefault()
                            const formData = new FormData(e.currentTarget)
                            const data = Object.fromEntries(formData)

                            const url = '/api/inventory'
                            const method = selectedItem ? 'PUT' : 'POST'
                            const body = selectedItem ? { ...data, id: selectedItem.id } : data

                            try {
                                const res = await fetch(url, {
                                    method,
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify(body)
                                })
                                if (res.ok) {
                                    setIsModalOpen(false)
                                    fetchInventory()
                                }
                            } catch {
                                console.error('Failed to save')
                            }
                        }} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1 flex justify-between">
                                    <span>Item Name</span>
                                </label>
                                <input name="name" defaultValue={selectedItem?.name} required className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1 flex justify-between">
                                    <span>SKU</span>
                                    <button
                                        type="button"
                                        onClick={() => setShowScanner(true)}
                                        className="text-blue-600 hover:text-blue-700 text-xs font-semibold flex items-center gap-1"
                                    >
                                        <QrCode className="w-3 h-3" /> Scan Barcode
                                    </button>
                                </label>
                                <input id="skuInput" name="sku" defaultValue={selectedItem?.sku} required className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none font-mono" />
                            </div>
                            {!selectedItem && (
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Initial Quantity</label>
                                        <input type="number" name="quantity" defaultValue={0} required className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Min Stock</label>
                                        <input type="number" name="minStock" defaultValue={5} required className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none" />
                                    </div>
                                </div>
                            )}
                            {selectedItem && (
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Min Stock</label>
                                    <input type="number" name="minStock" defaultValue={selectedItem.minStock} required className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none" />
                                </div>
                            )}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Unit</label>
                                    <select name="unit" defaultValue={selectedItem?.unit || 'pcs'} className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none">
                                        <option value="pcs">Pieces (pcs)</option>
                                        <option value="box">Box</option>
                                        <option value="meter">Meter</option>
                                        <option value="pack">Pack</option>
                                        <option value="unit">Unit</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
                                    <select name="location" defaultValue={selectedItem?.location || ''} className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none">
                                        <option value="">-- Pilih Lokasi --</option>
                                        {locations.map(l => <option key={l.id} value={l.name}>{l.name}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                                <textarea name="description" defaultValue={selectedItem?.description || ''} className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none resize-none h-20" />
                            </div>

                            <div className="pt-4 flex justify-end gap-3">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors">Cancel</button>
                                <button type="submit" className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/30">Save Item</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Export Filter Modal */}
            {
                isExportModalOpen && (
                    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-in fade-in duration-200">
                        <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
                            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                                <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                                    <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                                    Export Options
                                </h3>
                                <button onClick={() => setIsExportModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <div className="p-6 space-y-4">
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center gap-2">
                                            <Calendar className="w-4 h-4 text-slate-400" />
                                            Start Date (Optional)
                                        </label>
                                        <input
                                            type="date"
                                            value={startDate}
                                            onChange={(e) => setStartDate(e.target.value)}
                                            className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center gap-2">
                                            <Calendar className="w-4 h-4 text-slate-400" />
                                            End Date (Optional)
                                        </label>
                                        <input
                                            type="date"
                                            value={endDate}
                                            onChange={(e) => setEndDate(e.target.value)}
                                            className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                                        />
                                    </div>
                                </div>

                                <div className="bg-blue-50 p-3 rounded-lg text-xs text-blue-700 flex gap-2">
                                    <span className="font-bold">Info:</span>
                                    Unfiltered export includes {items.length} items. Applying dates will filter by creation time.
                                </div>

                                <div className="pt-2 flex justify-end gap-3">
                                    <button
                                        onClick={() => setIsExportModalOpen(false)}
                                        className="px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={async () => {
                                            let filtered = items
                                            if (startDate) {
                                                filtered = filtered.filter(i => new Date(i.createdAt) >= new Date(startDate))
                                            }
                                            if (endDate) {
                                                const end = new Date(endDate)
                                                end.setDate(end.getDate() + 1)
                                                filtered = filtered.filter(i => new Date(i.createdAt) < end)
                                            }

                                            const exportData = filtered.map(i => ({
                                                sku: i.sku,
                                                name: i.name,
                                                description: i.description || '',
                                                quantity: i.quantity,
                                                minStock: i.minStock,
                                                unit: i.unit,
                                                location: i.location || '',
                                                created_at: new Date(i.createdAt).toLocaleDateString()
                                            }))

                                            try {
                                                await exportToExcel(exportData, ExportConfigs.inventory)
                                                toast.success('Inventory exported successfully')
                                                setIsExportModalOpen(false)
                                            } catch (error) {
                                                console.error('Export failed', error)
                                                toast.error('Failed to export inventory')
                                            }
                                        }}
                                        className="px-5 py-2.5 bg-emerald-600 text-white font-medium rounded-xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-500/30 flex items-center"
                                    >
                                        <Download className="w-4 h-4 mr-2" />
                                        Download
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )
            }

            {showScanner && (
                <BarcodeScanner
                    onClose={() => setShowScanner(false)}
                    onScan={(decodedText) => {
                        setShowScanner(false);

                        // Try to auto fill the input if it exists
                        const skuInput = document.getElementById('skuInput') as HTMLInputElement;
                        if (skuInput) {
                            skuInput.value = decodedText;
                            toast.success(`Barcode scanned: ${decodedText}`);
                        } else {
                            // If they scanned from outside modal, search instead
                            setSearchTerm(decodedText);
                            toast.info(`Searching for: ${decodedText}`);
                        }
                    }}
                />
            )}
        </div >
    )
}
