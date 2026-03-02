'use client'

import { useState, useEffect } from 'react'
import { ArrowLeft, Plus, Trash2, Package, Search, QrCode, AlertTriangle } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'

interface Asset {
    id: string
    name: string
    brand: string
    serialNumber: string
    status: string
    type: string
}

interface InventoryItem {
    id: string
    name: string
    sku: string
    quantity: number
    unit: string
}

interface SelectedItem {
    type: 'asset' | 'inventory'
    id: string
    name: string
    serialNumber?: string
    sku?: string
    quantity: number
    requiresApproval: boolean
}

import { BarcodeScanner } from '@/components/BarcodeScanner'

export default function NewCheckoutPage() {
    const { data: session } = useSession()
    const router = useRouter()

    const [purpose, setPurpose] = useState('')
    const [ticketId, setTicketId] = useState('')
    const [notes, setNotes] = useState('')
    const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([])
    const [assets, setAssets] = useState<Asset[]>([])
    const [inventory, setInventory] = useState<InventoryItem[]>([])
    const [searchAsset, setSearchAsset] = useState('')
    const [searchInventory, setSearchInventory] = useState('')
    const [activeTab, setActiveTab] = useState<'assets' | 'inventory'>('assets')
    const [submitting, setSubmitting] = useState(false)
    const [showScanner, setShowScanner] = useState(false)

    useEffect(() => {
        fetchAssets()
        fetchInventory()
    }, [])

    async function fetchAssets() {
        try {
            const res = await fetch('/api/assets')
            const data = await res.json()
            // Only show available assets
            setAssets(data.filter((a: Asset) => a.status === 'AVAILABLE'))
        } catch {
            console.error('Failed to fetch assets')
        }
    }

    async function fetchInventory() {
        try {
            const res = await fetch('/api/inventory')
            const data = await res.json()
            // Only show items in stock
            setInventory(data.filter((i: InventoryItem) => i.quantity > 0))
        } catch {
            console.error('Failed to fetch inventory')
        }
    }

    function addAsset(asset: Asset) {
        if (selectedItems.find(i => i.type === 'asset' && i.id === asset.id)) return

        // Check if expensive item (requires approval)
        const expensiveTypes = ['Laptop', 'Camera', 'Network Analyzer', 'Server']
        const requiresApproval = expensiveTypes.some(t => asset.type.toLowerCase().includes(t.toLowerCase()))

        setSelectedItems([...selectedItems, {
            type: 'asset',
            id: asset.id,
            name: asset.name,
            serialNumber: asset.serialNumber,
            quantity: 1,
            requiresApproval
        }])
    }

    function addInventory(item: InventoryItem) {
        if (selectedItems.find(i => i.type === 'inventory' && i.id === item.id)) return

        setSelectedItems([...selectedItems, {
            type: 'inventory',
            id: item.id,
            name: item.name,
            sku: item.sku,
            quantity: 1,
            requiresApproval: false
        }])
    }

    function removeItem(id: string) {
        setSelectedItems(selectedItems.filter(i => i.id !== id))
    }

    function updateQuantity(id: string, quantity: number) {
        setSelectedItems(selectedItems.map(i =>
            i.id === id ? { ...i, quantity: Math.max(1, quantity) } : i
        ))
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        if (selectedItems.length === 0) {
            alert('Please add at least one item')
            return
        }

        setSubmitting(true)
        try {
            const requiresApproval = selectedItems.some(i => i.requiresApproval)

            const res = await fetch('/api/equipment-checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    purpose,
                    ticketId: ticketId || null,
                    notes: notes || null,
                    requiresApproval,
                    items: selectedItems.map(item => ({
                        assetId: item.type === 'asset' ? item.id : null,
                        inventoryId: item.type === 'inventory' ? item.id : null,
                        quantity: item.quantity
                    }))
                })
            })

            if (res.ok) {
                const checkout = await res.json()
                router.push(`/dashboard/equipment-checkout/${checkout.id}`)
            } else {
                const error = await res.json()
                alert(`Failed to create checkout: ${error.error}`)
            }
        } catch (error) {
            console.error('Failed to create checkout:', error)
            alert('Failed to create checkout')
        } finally {
            setSubmitting(false)
        }
    }

    function handleBarcodeScan(scannedText: string) {
        setShowScanner(false)
        console.log("Scanned text:", scannedText)

        // Try to find in assets (by ID or Serial Number)
        const foundAsset = assets.find(a =>
            a.id === scannedText ||
            a.serialNumber.toLowerCase() === scannedText.toLowerCase()
        )

        if (foundAsset) {
            addAsset(foundAsset)
            // Switch tab to show them what they just scanned (optional, but good UX)
            setActiveTab('assets')
            setSearchAsset(foundAsset.serialNumber)
            return
        }

        // Try to find in inventory (by ID or SKU)
        const foundInventory = inventory.find(i =>
            i.id === scannedText ||
            i.sku.toLowerCase() === scannedText.toLowerCase()
        )

        if (foundInventory) {
            addInventory(foundInventory)
            setActiveTab('inventory')
            setSearchInventory(foundInventory.sku)
            return
        }

        // If not found in either
        alert(`Item with Barcode/QR "${scannedText}" not found or not available.`)
    }

    const filteredAssets = assets.filter(a =>
        a.name.toLowerCase().includes(searchAsset.toLowerCase()) ||
        a.serialNumber.toLowerCase().includes(searchAsset.toLowerCase()) ||
        a.brand.toLowerCase().includes(searchAsset.toLowerCase())
    )

    const filteredInventory = inventory.filter(i =>
        i.name.toLowerCase().includes(searchInventory.toLowerCase()) ||
        i.sku.toLowerCase().includes(searchInventory.toLowerCase())
    )

    const requiresApproval = selectedItems.some(i => i.requiresApproval)

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center gap-4">
                <button
                    onClick={() => router.back()}
                    className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                >
                    <ArrowLeft className="w-5 h-5 text-slate-600" />
                </button>
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">New Equipment Checkout</h1>
                    <p className="text-slate-500">Select tools and spare parts to checkout</p>
                </div>
            </div>

            <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Left: Item Selection */}
                    <div className="space-y-4">
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                            {/* Tabs */}
                            <div className="flex border-b border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('assets')}
                                    className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'assets' ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    <Package className="w-4 h-4 inline mr-2" />
                                    Tools & Devices
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('inventory')}
                                    className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'inventory' ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    <Package className="w-4 h-4 inline mr-2" />
                                    Spare Parts
                                </button>
                            </div>

                            {/* Search */}
                            <div className="p-4 border-b border-slate-100 flex gap-2">
                                <div className="relative flex-1">
                                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        placeholder={activeTab === 'assets' ? 'Search by name or serial...' : 'Search by name or SKU...'}
                                        value={activeTab === 'assets' ? searchAsset : searchInventory}
                                        onChange={(e) => activeTab === 'assets' ? setSearchAsset(e.target.value) : setSearchInventory(e.target.value)}
                                        className="w-full rounded-lg border-slate-200 bg-slate-50 pl-10 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowScanner(true)}
                                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors flex items-center justify-center shrink-0"
                                    title="Scan Barcode / QR Code"
                                >
                                    <QrCode className="w-5 h-5" />
                                </button>
                            </div>

                            {/* Item List */}
                            <div className="max-h-80 overflow-y-auto">
                                {activeTab === 'assets' ? (
                                    filteredAssets.length === 0 ? (
                                        <p className="p-4 text-center text-slate-500 text-sm">No available assets found</p>
                                    ) : (
                                        filteredAssets.map(asset => (
                                            <div
                                                key={asset.id}
                                                onClick={() => addAsset(asset)}
                                                className={`p-4 border-b border-slate-50 hover:bg-blue-50 cursor-pointer transition-colors ${selectedItems.find(i => i.id === asset.id) ? 'bg-blue-50' : ''}`}
                                            >
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <p className="font-medium text-slate-900">{asset.name}</p>
                                                        <p className="text-xs text-slate-500">{asset.brand} • {asset.type}</p>
                                                        <p className="text-xs font-mono text-slate-400 mt-1">{asset.serialNumber}</p>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        className="p-1.5 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors"
                                                    >
                                                        <Plus className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        ))
                                    )
                                ) : (
                                    filteredInventory.length === 0 ? (
                                        <p className="p-4 text-center text-slate-500 text-sm">No inventory items found</p>
                                    ) : (
                                        filteredInventory.map(item => (
                                            <div
                                                key={item.id}
                                                onClick={() => addInventory(item)}
                                                className={`p-4 border-b border-slate-50 hover:bg-blue-50 cursor-pointer transition-colors ${selectedItems.find(i => i.id === item.id) ? 'bg-blue-50' : ''}`}
                                            >
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <p className="font-medium text-slate-900">{item.name}</p>
                                                        <p className="text-xs text-slate-500">SKU: {item.sku}</p>
                                                        <p className="text-xs text-slate-400 mt-1">Available: {item.quantity} {item.unit}</p>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        className="p-1.5 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors"
                                                    >
                                                        <Plus className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        ))
                                    )
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right: Selected Items & Form */}
                    <div className="space-y-4">
                        {/* Selected Items */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                            <h3 className="font-bold text-slate-900 mb-4">Selected Items ({selectedItems.length})</h3>

                            {selectedItems.length === 0 ? (
                                <p className="text-center text-slate-500 py-8">Click items from the left to add them</p>
                            ) : (
                                <div className="space-y-3">
                                    {selectedItems.map(item => (
                                        <div key={item.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2">
                                                    <p className="font-medium text-slate-900">{item.name}</p>
                                                    {item.requiresApproval && (
                                                        <span className="px-1.5 py-0.5 text-[10px] bg-yellow-100 text-yellow-700 rounded font-medium">
                                                            APPROVAL REQUIRED
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-slate-500">
                                                    {item.type === 'asset' ? `SN: ${item.serialNumber}` : `SKU: ${item.sku}`}
                                                </p>
                                            </div>
                                            {item.type === 'inventory' && (
                                                <input
                                                    type="number"
                                                    min="1"
                                                    value={item.quantity}
                                                    onChange={(e) => updateQuantity(item.id, parseInt(e.target.value))}
                                                    className="w-16 text-center rounded-lg border-slate-200 py-1 text-sm"
                                                />
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => removeItem(item.id)}
                                                className="p-2 text-red-500 hover:bg-red-50 rounded-lg ml-2"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Approval Warning */}
                        {requiresApproval && (
                            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex gap-3">
                                <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                                <div>
                                    <p className="font-medium text-yellow-800">Manager Approval Required</p>
                                    <p className="text-sm text-yellow-700">One or more items require manager approval before checkout.</p>
                                </div>
                            </div>
                        )}

                        {/* Form */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1.5">Purpose *</label>
                                <input
                                    type="text"
                                    value={purpose}
                                    onChange={(e) => setPurpose(e.target.value)}
                                    placeholder="E.g., Network troubleshooting at Room 101"
                                    required
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1.5">Related Ticket (optional)</label>
                                <input
                                    type="text"
                                    value={ticketId}
                                    onChange={(e) => setTicketId(e.target.value)}
                                    placeholder="Ticket ID or number"
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1.5">Notes</label>
                                <textarea
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    placeholder="Additional notes..."
                                    rows={3}
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none resize-none"
                                />
                            </div>

                            <div className="pt-4 flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => router.back()}
                                    className="flex-1 px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting || selectedItems.length === 0}
                                    className="flex-1 px-5 py-2.5 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/30 transition-all"
                                >
                                    {submitting ? 'Creating...' : requiresApproval ? 'Submit for Approval' : 'Checkout Now'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </form>

            {showScanner && (
                <BarcodeScanner
                    onClose={() => setShowScanner(false)}
                    onScan={(decodedText) => {
                        handleBarcodeScan(decodedText)
                    }}
                />
            )}
        </div>
    )
}
