'use client'

import { useState, useEffect } from 'react'
import { Package, Plus, CheckCircle, Box, Database, ArrowRight } from 'lucide-react'

interface GoodsReceipt {
    id: string
    receiptNumber: string
    purchaseRequestId: string
    itemName: string
    quantityOrdered: number
    quantityReceived: number
    destinationType: 'INVENTORY' | 'ASSET'
    inventoryId?: string
    assetId?: string
    condition: 'GOOD' | 'DAMAGED' | 'PARTIAL'
    notes?: string
    receivedAt: string
    createdAt: string
}

interface PurchaseRequest {
    id: string
    title: string
    itemName: string
    quantity: number
    status: string
}

interface InventoryItem {
    id: string
    name: string
    sku: string
    quantity: number
}

export default function GoodsReceiptPage() {
    const [receipts, setReceipts] = useState<GoodsReceipt[]>([])
    const [loading, setLoading] = useState(true)
    const [showForm, setShowForm] = useState(false)
    const [purchaseRequests, setPurchaseRequests] = useState<PurchaseRequest[]>([])
    const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([])
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    // Form state
    const [selectedPR, setSelectedPR] = useState('')
    const [destinationType, setDestinationType] = useState<'INVENTORY' | 'ASSET'>('INVENTORY')
    const [selectedInventory, setSelectedInventory] = useState('')
    const [quantityReceived, setQuantityReceived] = useState(0)
    const [condition, setCondition] = useState<'GOOD' | 'DAMAGED' | 'PARTIAL'>('GOOD')
    const [notes, setNotes] = useState('')
    const [assetSerialNumber, setAssetSerialNumber] = useState('')
    const [assetLocation, setAssetLocation] = useState('')

    useEffect(() => {
        fetchReceipts()
        fetchPurchaseRequests()
        fetchInventory()
    }, [])

    async function fetchReceipts() {
        try {
            const res = await fetch('/api/goods-receipt')
            if (res.ok) {
                const data = await res.json()
                setReceipts(data)
            }
        } catch (err) {
            console.error('Error fetching receipts:', err)
        } finally {
            setLoading(false)
        }
    }

    async function fetchPurchaseRequests() {
        try {
            const res = await fetch('/api/purchase-requests')
            if (res.ok) {
                const data = await res.json()
                // Filter only APPROVED or ORDERED status
                setPurchaseRequests(data.filter((pr: PurchaseRequest) =>
                    ['APPROVED', 'ORDERED'].includes(pr.status)
                ))
            }
        } catch (err) {
            console.error('Error fetching PRs:', err)
        }
    }

    async function fetchInventory() {
        try {
            const res = await fetch('/api/inventory')
            if (res.ok) {
                const data = await res.json()
                setInventoryItems(data)
            }
        } catch (err) {
            console.error('Error fetching inventory:', err)
        }
    }

    // Auto-populate when PR selected
    useEffect(() => {
        if (selectedPR) {
            const pr = purchaseRequests.find(p => p.id === selectedPR)
            if (pr) {
                setQuantityReceived(pr.quantity)
            }
        }
    }, [selectedPR, purchaseRequests])

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        setSubmitting(true)
        setError('')
        setSuccess('')

        const pr = purchaseRequests.find(p => p.id === selectedPR)
        if (!pr) {
            setError('Pilih Purchase Request')
            setSubmitting(false)
            return
        }

        try {
            const res = await fetch('/api/goods-receipt', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    purchaseRequestId: selectedPR,
                    itemName: pr.itemName,
                    quantityOrdered: pr.quantity,
                    quantityReceived,
                    destinationType,
                    inventoryId: destinationType === 'INVENTORY' ? selectedInventory : null,
                    condition,
                    notes,
                    assetSerialNumber: destinationType === 'ASSET' ? assetSerialNumber : null,
                    assetLocation: destinationType === 'ASSET' ? assetLocation : null
                })
            })

            if (res.ok) {
                setSuccess('Penerimaan barang berhasil dicatat!')
                setShowForm(false)
                // Reset form
                setSelectedPR('')
                setDestinationType('INVENTORY')
                setSelectedInventory('')
                setQuantityReceived(0)
                setCondition('GOOD')
                setNotes('')
                setAssetSerialNumber('')
                setAssetLocation('')
                // Refresh data
                fetchReceipts()
                fetchPurchaseRequests()
            } else {
                const data = await res.json()
                setError(data.error || 'Gagal mencatat penerimaan')
            }
        } catch {
            setError('Terjadi kesalahan')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="p-8">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                        <Package className="w-7 h-7 text-green-600" />
                        Penerimaan Barang
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">
                        Terima barang dari Purchase Request
                    </p>
                </div>
                <button
                    onClick={() => setShowForm(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                >
                    <Plus className="w-5 h-5" />
                    Terima Barang
                </button>
            </div>

            {success && (
                <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg text-green-700 dark:text-green-400 flex items-center gap-2">
                    <CheckCircle className="w-5 h-5" />
                    {success}
                </div>
            )}

            {/* Form Modal */}
            {showForm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6">
                            Terima Barang Baru
                        </h2>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            {/* Select Purchase Request */}
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Purchase Request
                                </label>
                                <select
                                    value={selectedPR}
                                    onChange={(e) => setSelectedPR(e.target.value)}
                                    required
                                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                                >
                                    <option value="">Pilih Purchase Request...</option>
                                    {purchaseRequests.map(pr => (
                                        <option key={pr.id} value={pr.id}>
                                            {pr.itemName} ({pr.quantity} unit) - {pr.status}
                                        </option>
                                    ))}
                                </select>
                                {purchaseRequests.length === 0 && (
                                    <p className="text-sm text-amber-600 mt-1">
                                        Tidak ada PR yang siap diterima (status APPROVED/ORDERED)
                                    </p>
                                )}
                            </div>

                            {/* Quantity */}
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Jumlah Diterima
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    value={quantityReceived}
                                    onChange={(e) => setQuantityReceived(parseInt(e.target.value) || 0)}
                                    required
                                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                                />
                            </div>

                            {/* Destination Type */}
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                    Masuk Ke
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setDestinationType('INVENTORY')}
                                        className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${destinationType === 'INVENTORY'
                                                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                                                : 'border-slate-200 dark:border-slate-600 hover:border-slate-300'
                                            }`}
                                    >
                                        <Database className={`w-8 h-8 ${destinationType === 'INVENTORY' ? 'text-blue-600' : 'text-slate-400'}`} />
                                        <span className={`font-medium ${destinationType === 'INVENTORY' ? 'text-blue-600' : 'text-slate-600 dark:text-slate-400'}`}>
                                            Inventory
                                        </span>
                                        <span className="text-xs text-slate-500">Tambah ke stok</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setDestinationType('ASSET')}
                                        className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${destinationType === 'ASSET'
                                                ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                                                : 'border-slate-200 dark:border-slate-600 hover:border-slate-300'
                                            }`}
                                    >
                                        <Box className={`w-8 h-8 ${destinationType === 'ASSET' ? 'text-purple-600' : 'text-slate-400'}`} />
                                        <span className={`font-medium ${destinationType === 'ASSET' ? 'text-purple-600' : 'text-slate-600 dark:text-slate-400'}`}>
                                            Asset
                                        </span>
                                        <span className="text-xs text-slate-500">Buat aset baru</span>
                                    </button>
                                </div>
                            </div>

                            {/* If Inventory selected */}
                            {destinationType === 'INVENTORY' && (
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Pilih Item Inventory
                                    </label>
                                    <select
                                        value={selectedInventory}
                                        onChange={(e) => setSelectedInventory(e.target.value)}
                                        required={destinationType === 'INVENTORY'}
                                        className="w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                                    >
                                        <option value="">Pilih Item...</option>
                                        {inventoryItems.map(item => (
                                            <option key={item.id} value={item.id}>
                                                {item.name} ({item.sku}) - Stok: {item.quantity}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {/* If Asset selected */}
                            {destinationType === 'ASSET' && (
                                <>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                            Serial Number
                                        </label>
                                        <input
                                            type="text"
                                            value={assetSerialNumber}
                                            onChange={(e) => setAssetSerialNumber(e.target.value)}
                                            placeholder="Isi atau akan di-generate otomatis"
                                            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                            Lokasi Penempatan
                                        </label>
                                        <input
                                            type="text"
                                            value={assetLocation}
                                            onChange={(e) => setAssetLocation(e.target.value)}
                                            placeholder="Contoh: Gudang A, Ruang IT"
                                            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                                        />
                                    </div>
                                </>
                            )}

                            {/* Condition */}
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Kondisi Barang
                                </label>
                                <select
                                    value={condition}
                                    onChange={(e) => setCondition(e.target.value as 'GOOD' | 'DAMAGED' | 'PARTIAL')}
                                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                                >
                                    <option value="GOOD">Baik (Good)</option>
                                    <option value="PARTIAL">Sebagian (Partial)</option>
                                    <option value="DAMAGED">Rusak (Damaged)</option>
                                </select>
                            </div>

                            {/* Notes */}
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Catatan (Opsional)
                                </label>
                                <textarea
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    rows={2}
                                    placeholder="Catatan tambahan..."
                                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                                />
                            </div>

                            {error && (
                                <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400 text-sm">
                                    {error}
                                </div>
                            )}

                            <div className="flex gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    className="flex-1 px-4 py-2 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting || !selectedPR}
                                    className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    {submitting ? 'Menyimpan...' : (
                                        <>
                                            Simpan <ArrowRight className="w-4 h-4" />
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Receipts List */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                {loading ? (
                    <div className="p-8 text-center text-slate-500">Memuat data...</div>
                ) : receipts.length === 0 ? (
                    <div className="p-8 text-center">
                        <Package className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                        <p className="text-slate-500 dark:text-slate-400">Belum ada penerimaan barang</p>
                        <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">
                            Klik &quot;Terima Barang&quot; untuk mencatat penerimaan baru
                        </p>
                    </div>
                ) : (
                    <table className="w-full">
                        <thead className="bg-slate-50 dark:bg-slate-700/50">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">No. Tanda Terima</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Item</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Qty</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Destinasi</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Kondisi</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Tanggal</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                            {receipts.map(receipt => (
                                <tr key={receipt.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                                    <td className="px-4 py-3 text-sm font-mono text-slate-900 dark:text-white">
                                        {receipt.receiptNumber}
                                    </td>
                                    <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300">
                                        {receipt.itemName}
                                    </td>
                                    <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300">
                                        {receipt.quantityReceived} / {receipt.quantityOrdered}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${receipt.destinationType === 'INVENTORY'
                                                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                                                : 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
                                            }`}>
                                            {receipt.destinationType === 'INVENTORY' ? (
                                                <><Database className="w-3 h-3" /> Inventory</>
                                            ) : (
                                                <><Box className="w-3 h-3" /> Asset</>
                                            )}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${receipt.condition === 'GOOD'
                                                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                                : receipt.condition === 'PARTIAL'
                                                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                                    : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                            }`}>
                                            {receipt.condition}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
                                        {new Date(receipt.receivedAt).toLocaleDateString('id-ID')}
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
