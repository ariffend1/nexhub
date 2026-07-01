'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { ArrowLeft, Save, CheckCircle, AlertTriangle, Search, Filter, Plus, Printer } from 'lucide-react'
import { useSession } from 'next-auth/react'

interface OpnameItem {
    id: string
    systemQty: number
    physicalQty: number | null
    difference: number | null
    reason: string | null
    inventory: {
        name: string
        sku: string
        unit: string
        location: string | null
    }
}

interface OpnameDetail {
    id: string
    date: string
    status: string
    notes: string
    createdBy: { name: string }
    items: OpnameItem[]
    printCount: number
}

interface InventoryItem {
    id: string
    name: string
    sku: string
}

export default function OpnameDetailPage() {
    const { id } = useParams()
    const { data: session } = useSession()
    const router = useRouter()
    const [opname, setOpname] = useState<OpnameDetail | null>(null)
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [filterDiff, setFilterDiff] = useState(false)
    const [savingItem, setSavingItem] = useState<string | null>(null)

    // Item Selection State
    const [inventoryList, setInventoryList] = useState<InventoryItem[]>([])
    const [selectedInventoryId, setSelectedInventoryId] = useState('')
    const [addingItem, setAddingItem] = useState(false)
    const [printEnabled, setPrintEnabled] = useState(false)
    const [companySettings, setCompanySettings] = useState({
        companyName: 'NexHub Corporation',
        companyAddress: 'Jl. Teknologi Masa Depan No. 88, Jakarta',
        companyPhone: '(021) 555-0123',
        companyEmail: 'admin@nexhub.com'
    })

    useEffect(() => {
        fetchOpname()
        fetchInventoryList()
        fetchPrintSetting()
        fetchCompanySettings()
    }, [])

    async function fetchPrintSetting() {
        try {
            const res = await fetch('/api/settings/toggle')
            const data = await res.json()
            setPrintEnabled(data['ENABLE_OPNAME_PRINT'] ?? true)
        } catch (error) {
            console.error('Failed to fetch print setting', error)
        }
    }

    async function fetchCompanySettings() {
        try {
            const res = await fetch('/api/settings')
            if (res.ok) {
                const data = await res.json()
                if (data.companyName) {
                    setCompanySettings({
                        companyName: data.companyName || 'NexHub Corporation',
                        companyAddress: data.companyAddress || '',
                        companyPhone: data.companyPhone || '',
                        companyEmail: data.companyEmail || ''
                    })
                }
            }
        } catch (error) {
            console.error('Failed to fetch company settings', error)
        }
    }

    async function fetchInventoryList() {
        try {
            const res = await fetch('/api/inventory')
            const data = await res.json()
            setInventoryList(data)
        } catch (error) {
            console.error('Failed to fetch inventory list', error)
        }
    }

    async function fetchOpname() {
        if (!id) return
        try {
            const res = await fetch(`/api/inventory/opname/${id}`)
            const data = await res.json()
            if (!data.error) setOpname(data)
        } catch (error) {
            console.error('Failed to fetch opname', error)
        } finally {
            setLoading(false)
        }
    }

    async function handleAddItem() {
        if (!selectedInventoryId) return
        setAddingItem(true)
        try {
            const res = await fetch(`/api/inventory/opname/${id}/items`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ inventoryId: selectedInventoryId })
            })

            if (res.ok) {
                fetchOpname()
                setSelectedInventoryId('')
            } else {
                const err = await res.json()
                alert(err.error || 'Failed to add item')
            }
        } catch (error) {
            console.error('Failed to add item', error)
        } finally {
            setAddingItem(false)
        }
    }

    async function handleUpdateItem(itemId: string, physicalQty: number, reason: string | null) {
        setSavingItem(itemId)
        try {
            const res = await fetch(`/api/inventory/opname/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ itemId, physicalQty, reason })
            })

            if (res.ok) {
                const updatedItem = await res.json()
                setOpname(prev => prev ? ({
                    ...prev,
                    items: prev.items.map(item => item.id === itemId ? { ...item, ...updatedItem } : item)
                }) : null)
            }
        } catch (error) {
            console.error('Failed to update item', error)
        } finally {
            setSavingItem(null)
        }
    }

    async function handleFinalize() {
        if (!confirm('Are you sure you want to finalize this Stock Opname? This will update the system inventory quantities to match the physical counts. This action cannot be undone.')) return

        try {
            const res = await fetch(`/api/inventory/opname/${id}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'finalize' })
            })

            if (res.ok) {
                alert('Stock Opname Finalized Successfully!')
                fetchOpname()
            } else {
                alert('Failed to finalize opname')
            }
        } catch (error) {
            console.error('Failed to finalize', error)
        }
    }

    if (loading) return <div className="p-8 text-center text-slate-500">Loading details...</div>
    if (!opname) return <div className="p-8 text-center text-red-500">Opname not found</div>

    const filteredItems = opname.items.filter(item => {
        const matchesSearch = item.inventory.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.inventory.sku.toLowerCase().includes(searchTerm.toLowerCase())
        const matchesDiff = filterDiff ? (item.difference !== 0 && item.difference !== null) : true
        return matchesSearch && matchesDiff
    })

    const progress = opname.items.length > 0
        ? Math.round((opname.items.filter(i => i.physicalQty !== null).length / opname.items.length) * 100)
        : 0

    return (
        <div className="space-y-6 pb-20 print:pb-0 print:space-y-4">
            {/* Print Styles */}
            <style jsx global>{`
                @media print {
                    @page {
                        size: 210mm 330mm; /* F4 / Folio */
                        margin: 0mm; /* Hide browser header/footer */
                    }
                    body {
                        print-color-adjust: exact;
                        -webkit-print-color-adjust: exact;
                    }
                }
            `}</style>

            {/* DRAFT Watermark (Print Only) */}
            {opname.status !== 'COMPLETED' && (
                <div className="hidden print:block fixed inset-0 flex items-center justify-center pointer-events-none z-50">
                    <div
                        className="text-slate-300 font-black text-[12rem] opacity-20 rotate-[-45deg] select-none"
                        style={{ letterSpacing: '0.2em' }}
                    >
                        DRAFT
                    </div>
                </div>
            )}

            {/* Print Header */}
            <div className="hidden print:block mb-8 border-b-2 border-slate-900 pb-4">
                <div className="flex justify-between items-start">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 uppercase tracking-wider">{companySettings.companyName}</h1>
                        <p className="text-sm text-slate-600">{companySettings.companyAddress}</p>
                        <p className="text-sm text-slate-600">Tel: {companySettings.companyPhone} | Email: {companySettings.companyEmail}</p>
                    </div>
                    <div className="text-right">
                        <h2 className="text-xl font-bold text-slate-900 uppercase">Stock Opname Report</h2>
                        <p className="text-sm text-slate-600">No: {opname.id.slice(-6).toUpperCase()}</p>
                        {opname.printCount > 0 && (
                            <p className="text-xs font-bold text-slate-400 mt-1 uppercase tracking-widest border border-slate-300 inline-block px-2 py-0.5 rounded">
                                {opname.printCount === 0 ? 'ORIGINAL' : `COPY #${opname.printCount + 1}`}
                            </p>
                        )}
                    </div>
                </div>
                <div className="mt-6 flex justify-between text-sm border-t border-slate-300 pt-4">
                    <div className="grid grid-cols-2 gap-x-8 gap-y-1">
                        <span className="text-slate-500">Opname Date:</span>
                        <span className="font-medium text-slate-900">{new Date(opname.date).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>

                        <span className="text-slate-500">Auditor:</span>
                        <span className="font-medium text-slate-900">{opname.createdBy.name}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-right">
                        <span className="text-slate-500">Print Date:</span>
                        <span className="font-medium text-slate-900">{new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })} {new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>

                        <span className="text-slate-500">Status:</span>
                        <span className="font-medium text-slate-900 uppercase">{opname.status}</span>
                    </div>
                </div>
            </div>

            {/* Screen Header (Hidden in Print) */}
            <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-200 sticky top-0 z-10 print:hidden">
                <div className="flex items-center gap-4">
                    <button onClick={() => router.back()} className="p-2 hover:bg-slate-100 rounded-full transition-colors print:hidden">
                        <ArrowLeft className="w-5 h-5 text-slate-600" />
                    </button>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                            Opname #{opname.id.slice(-6)}
                            <span className={`text-xs px-2 py-0.5 rounded-full ${opname.status === 'COMPLETED' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                                }`}>{opname.status}</span>
                        </h1>
                        <p className="text-sm text-slate-500">
                            {new Date(opname.date).toLocaleDateString()} • By {opname.createdBy.name}
                        </p>
                    </div>
                </div>

                {(session?.user?.role === 'MANAGER' || session?.user?.role === 'SUPER_ADMIN') && (
                    <div className="flex gap-2 print:hidden">
                        {/* Print Button - Disabled if IN_PROGRESS */}
                        {(printEnabled || session?.user?.role === 'SUPER_ADMIN') && (
                            <button
                                onClick={async () => {
                                    if (opname.status !== 'COMPLETED') {
                                        if (!confirm('Status masih IN_PROGRESS. Print akan menampilkan watermark "DRAFT". Lanjutkan?')) return
                                    }

                                    // Increment Print Count
                                    try {
                                        await fetch(`/api/inventory/opname/${id}`, {
                                            method: 'POST',
                                            headers: { 'Content-Type': 'application/json' },
                                            body: JSON.stringify({ action: 'print' })
                                        })
                                        // Refresh data to show updated count
                                        fetchOpname()
                                    } catch (e) {
                                        console.error('Failed to update print count')
                                    }

                                    setTimeout(() => window.print(), 100)
                                }}
                                disabled={opname.status !== 'COMPLETED'}
                                className={`flex items-center rounded-xl px-5 py-2.5 font-medium transition-all ${opname.status === 'COMPLETED'
                                    ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                    : 'bg-slate-50 text-slate-400 cursor-not-allowed opacity-60'
                                    }`}
                                title={opname.status !== 'COMPLETED' ? 'Finalize Opname terlebih dahulu untuk mencetak laporan resmi' : ''}
                            >
                                <Printer className="mr-2 h-5 w-5" />
                                Print
                            </button>
                        )}

                        {/* Finalize Button - Only for IN_PROGRESS */}
                        {opname.status === 'IN_PROGRESS' && (
                            <button
                                onClick={handleFinalize}
                                disabled={progress < 100 || opname.items.length === 0}
                                className="flex items-center rounded-xl bg-green-600 px-5 py-2.5 text-white font-medium hover:bg-green-700 transition-all shadow-lg shadow-green-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
                                title={progress < 100 ? "Complete all items first" : "Finalize and update inventory"}
                            >
                                <CheckCircle className="mr-2 h-5 w-5" />
                                Finalize Opname
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* Add Item Section (Spot Check) */}
            {opname.status === 'IN_PROGRESS' && (
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex gap-4 items-center print:hidden">
                    <div className="flex-1">
                        <select
                            value={selectedInventoryId}
                            onChange={(e) => setSelectedInventoryId(e.target.value)}
                            className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                        >
                            <option value="">Select Item to Audit...</option>
                            {inventoryList
                                .filter(inv => !opname.items.some(opItem => opItem.inventory.sku === inv.sku)) // Filter out already added items (rough check by SKU or ID if available in list)
                                .map(item => (
                                    <option key={item.id} value={item.id}>
                                        {item.name} ({item.sku})
                                    </option>
                                ))}
                        </select>
                    </div>
                    <button
                        onClick={handleAddItem}
                        disabled={!selectedInventoryId || addingItem}
                        className="flex items-center rounded-xl bg-blue-600 px-5 py-2.5 text-white font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/30 disabled:opacity-50"
                    >
                        <Plus className="mr-2 h-5 w-5" />
                        {addingItem ? 'Adding...' : 'Add to Audit'}
                    </button>
                </div>
            )}

            {/* Progress Bar */}
            {opname.items.length > 0 && (
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 print:hidden">
                    <div className="flex justify-between text-sm mb-2">
                        <span className="font-medium text-slate-700">Progress</span>
                        <span className="text-slate-500">{progress}% Completed</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 transition-all duration-500" style={{ width: `${progress}%` }}></div>
                    </div>
                </div>
            )}

            {/* Filters */}
            <div className="flex gap-4 print:hidden">
                <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search items in list..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full rounded-xl border-slate-200 bg-white pl-12 py-3 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none shadow-sm"
                    />
                </div>
                <button
                    onClick={() => setFilterDiff(!filterDiff)}
                    className={`px-4 py-2 rounded-xl border font-medium flex items-center gap-2 transition-colors ${filterDiff ? 'bg-red-50 border-red-200 text-red-600' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                >
                    <AlertTriangle className="w-4 h-4" />
                    Show Differences Only
                </button>
            </div>

            {/* Items Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden print:shadow-none print:border-0">
                <table className="min-w-full divide-y divide-slate-200 print:divide-slate-900">
                    <thead className="bg-slate-50 border-b border-slate-200 print:bg-white print:border-slate-900 print:table-header-group">
                        <tr>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider print:text-black print:px-2 print:py-1 print:text-[10px] w-[35%]">Item</th>
                            <th className="px-6 py-4 text-center text-xs font-bold text-slate-500 uppercase tracking-wider print:text-black print:px-2 print:py-1 print:text-[10px] w-[15%]">System Qty</th>
                            <th className="px-6 py-4 text-center text-xs font-bold text-slate-500 uppercase tracking-wider w-32 print:text-black print:px-2 print:py-1 print:text-[10px] w-[15%]">Actual</th>
                            <th className="px-6 py-4 text-center text-xs font-bold text-slate-500 uppercase tracking-wider print:text-black print:px-2 print:py-1 print:text-[10px] w-[10%]">Diff</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider print:text-black print:px-2 print:py-1 print:text-[10px] w-[25%]">Notes</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-slate-200 print:divide-slate-300">
                        {filteredItems.length === 0 ? (
                            <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-500">No items in this audit session. Add items above.</td></tr>
                        ) : (
                            filteredItems.map(item => (
                                <tr key={item.id} className="hover:bg-slate-50 transition-colors print:hover:bg-transparent break-inside-avoid">
                                    <td className="px-6 py-4 print:px-2 print:py-1 align-top">
                                        <div className="font-bold text-slate-900 print:text-[11px] leading-tight mb-0.5">{item.inventory.name}</div>
                                        <div className="text-xs text-slate-500 font-mono print:text-[9px]">{item.inventory.sku} • {item.inventory.location || 'No Loc'}</div>
                                    </td>
                                    <td className="px-6 py-4 text-center font-medium text-slate-600 print:px-2 print:py-2 print:text-slate-900">
                                        {item.systemQty} {item.inventory.unit}
                                    </td>
                                    <td className="px-6 py-4 print:px-2 print:py-2">
                                        <div className="print:hidden">
                                            <input
                                                type="number"
                                                disabled={opname.status === 'COMPLETED'}
                                                defaultValue={item.physicalQty ?? ''}
                                                onBlur={(e) => {
                                                    const val = e.target.value === '' ? null : parseInt(e.target.value)
                                                    if (val !== item.physicalQty) {
                                                        handleUpdateItem(item.id, val || 0, item.reason)
                                                    }
                                                }}
                                                className={`w-full text-center rounded-xl border-2 px-3 py-2 outline-none font-bold text-lg transition-all ${item.physicalQty !== null && item.physicalQty !== item.systemQty
                                                    ? 'border-red-200 bg-red-50 text-red-700 focus:border-red-500 focus:ring-4 focus:ring-red-500/10'
                                                    : 'border-slate-200 bg-white text-slate-900 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10'
                                                    } disabled:opacity-50 disabled:bg-slate-100`}
                                                placeholder="-"
                                            />
                                        </div>
                                        <div className="hidden print:block text-center font-bold text-lg text-slate-900 print:text-sm">
                                            {item.physicalQty ?? '-'}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-center print:px-2 print:py-1 align-top">
                                        {item.difference !== null && (
                                            <span className={`font-bold text-lg print:text-sm ${item.difference === 0 ? 'text-green-600 print:text-black' :
                                                item.difference > 0 ? 'text-blue-600 print:text-black' : 'text-red-600 print:text-black'
                                                }`}>
                                                {item.difference > 0 ? '+' : ''}{item.difference}
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 print:px-2 print:py-2">
                                        <div className="print:hidden">
                                            <input
                                                type="text"
                                                disabled={opname.status === 'COMPLETED'}
                                                defaultValue={item.reason || ''}
                                                onBlur={(e) => {
                                                    if (e.target.value !== item.reason) {
                                                        handleUpdateItem(item.id, item.physicalQty || 0, e.target.value)
                                                    }
                                                }}
                                                placeholder="Add note..."
                                                className="w-full text-sm rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700 placeholder:text-slate-400 outline-none focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all disabled:opacity-50"
                                            />
                                        </div>
                                        <div className="hidden print:block text-xs font-mono text-slate-700 print:text-[10px] leading-tight">
                                            {item.reason}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Print Footer */}
            <div className="hidden print:block mt-12 pt-8 border-t border-slate-300 print:mx-8">
                <div className="flex justify-between text-center">
                    <div className="w-40">
                        <p className="mb-16 text-sm text-slate-600">Prepared By,</p>
                        <p className="font-bold text-slate-900 border-b border-slate-900 pb-1">&nbsp;</p>
                        <p className="text-xs text-slate-500 mt-1">Technician</p>
                    </div>
                    <div className="w-40">
                        <p className="mb-16 text-sm text-slate-600">Audited By,</p>
                        <p className="font-bold text-slate-900 border-b border-slate-900 pb-1">{opname.createdBy.name}</p>
                        <p className="text-xs text-slate-500 mt-1">Auditor</p>
                    </div>
                    <div className="w-40">
                        <p className="mb-16 text-sm text-slate-600">Approved By,</p>
                        <p className="font-bold text-slate-900 border-b border-slate-900 pb-1">&nbsp;</p>
                        <p className="text-xs text-slate-500 mt-1">Manager</p>
                    </div>
                </div>
            </div>
        </div>
    )
}
