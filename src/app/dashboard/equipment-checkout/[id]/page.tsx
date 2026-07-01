'use client'

import { useState, useEffect } from 'react'
import { ArrowLeft, Clock, CheckCircle, AlertTriangle, Package, User, Calendar, FileText, Camera, Trash2, X } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useRouter, useParams } from 'next/navigation'

interface CheckoutItem {
    id: string
    assetId?: string
    inventoryId?: string
    quantity: number
    scannedOut: boolean
    scannedOutAt?: string
    scannedIn: boolean
    scannedInAt?: string
    conditionOut?: string
    conditionIn?: string
    isLost: boolean
    damageNotes?: string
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
    notes?: string
    rejectionReason?: string
    technician: { id: string; name: string; email: string; phone?: string }
    approver?: { id: string; name: string }
    items: CheckoutItem[]
    createdAt: string
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
    PENDING_APPROVAL: { label: 'Pending Approval', color: 'text-yellow-700', bgColor: 'bg-yellow-100' },
    APPROVED: { label: 'Approved', color: 'text-blue-700', bgColor: 'bg-blue-100' },
    CHECKED_OUT: { label: 'Checked Out', color: 'text-purple-700', bgColor: 'bg-purple-100' },
    RETURNED: { label: 'Returned', color: 'text-green-700', bgColor: 'bg-green-100' },
    OVERDUE: { label: 'Overdue', color: 'text-red-700', bgColor: 'bg-red-100' },
    PARTIALLY_RETURNED: { label: 'Partial Return', color: 'text-orange-700', bgColor: 'bg-orange-100' },
    LOST: { label: 'Lost', color: 'text-red-700', bgColor: 'bg-red-100' },
}

import { BarcodeScanner } from '@/components/BarcodeScanner'

export default function CheckoutDetailPage() {
    const { data: session } = useSession()
    const router = useRouter()
    const params = useParams()
    const [checkout, setCheckout] = useState<Checkout | null>(null)
    const [loading, setLoading] = useState(true)
    const [actionLoading, setActionLoading] = useState(false)
    const [showScanner, setShowScanner] = useState(false)
    const [selectedReturnItem, setSelectedReturnItem] = useState<CheckoutItem | null>(null)
    const [returnCondition, setReturnCondition] = useState<'GOOD' | 'DAMAGED'>('GOOD')
    const [returnNotes, setReturnNotes] = useState('')

    useEffect(() => {
        if (params.id) {
            fetchCheckout()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [params.id])

    async function fetchCheckout() {
        try {
            const res = await fetch(`/api/equipment-checkout/${params.id}`)
            if (!res.ok) {
                router.push('/dashboard/equipment-checkout')
                return
            }
            const data = await res.json()
            setCheckout(data)
        } catch {
            console.error('Failed to fetch checkout')
            router.push('/dashboard/equipment-checkout')
        } finally {
            setLoading(false)
        }
    }

    async function handleAction(action: string, data?: Record<string, unknown>) {
        if (!checkout) return
        setActionLoading(true)

        try {
            const res = await fetch(`/api/equipment-checkout/${checkout.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action, ...data })
            })

            if (res.ok) {
                fetchCheckout() // Refresh data
            } else {
                const error = await res.json()
                alert(`Action failed: ${error.error}`)
            }
        } catch (error) {
            console.error('Action failed:', error)
            alert('Action failed')
        } finally {
            setActionLoading(false)
        }
    }

    async function handleBarcodeScan(scannedText: string) {
        setShowScanner(false)

        if (!checkout) return

        // Look for the item in the checkout list that matches the barcode
        // First try to match by assetId or inventoryId exactly
        let foundItem = checkout.items.find(item =>
            !item.scannedIn && !item.isLost && (item.assetId === scannedText || item.inventoryId === scannedText)
        )

        if (!foundItem) {
            alert(`Item with Barcode/QR "${scannedText}" not found in this checkout, or it has already been returned.`)
            return
        }

        // Open return modal for the scanned item
        setReturnCondition('GOOD')
        setReturnNotes('')
        setSelectedReturnItem(foundItem)
    }

    async function handleDelete() {
        if (!checkout) return
        if (!confirm('Are you sure you want to cancel this checkout?')) return

        try {
            const res = await fetch(`/api/equipment-checkout/${checkout.id}`, {
                method: 'DELETE'
            })

            if (res.ok) {
                router.push('/dashboard/equipment-checkout')
            } else {
                const error = await res.json()
                alert(`Failed to cancel: ${error.error}`)
            }
        } catch {
            alert('Failed to cancel checkout')
        }
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        )
    }

    if (!checkout) {
        return (
            <div className="text-center py-12">
                <p className="text-slate-500">Checkout not found</p>
                <button onClick={() => router.push('/dashboard/equipment-checkout')} className="mt-4 text-blue-600 hover:text-blue-700">
                    Back to Equipment Checkout
                </button>
            </div>
        )
    }

    const statusConfig = STATUS_CONFIG[checkout.status] || STATUS_CONFIG.CHECKED_OUT
    const isOverdue = checkout.status === 'CHECKED_OUT' && new Date(checkout.expectedReturn) < new Date()
    const canApprove = (session?.user?.role === 'MANAGER' || session?.user?.role === 'SUPER_ADMIN') && checkout.status === 'PENDING_APPROVAL'
    const canCheckout = checkout.status === 'APPROVED'
    const canReturn = checkout.status === 'CHECKED_OUT' || checkout.status === 'PARTIALLY_RETURNED'
    const canCancel = ['PENDING_APPROVAL', 'APPROVED'].includes(checkout.status)

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => router.push('/dashboard/equipment-checkout')}
                        className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5 text-slate-600" />
                    </button>
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold text-slate-900">{checkout.checkoutNumber}</h1>
                            <span className={`px-3 py-1 rounded-full text-sm font-medium ${isOverdue ? 'bg-red-100 text-red-700' : statusConfig.bgColor + ' ' + statusConfig.color}`}>
                                {isOverdue ? 'OVERDUE' : statusConfig.label}
                            </span>
                        </div>
                        <p className="text-slate-500">Created {new Date(checkout.createdAt).toLocaleDateString('id-ID', { dateStyle: 'long' })}</p>
                    </div>
                </div>

                {canCancel && (
                    <button
                        onClick={handleDelete}
                        className="flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                    >
                        <Trash2 className="w-4 h-4" />
                        Cancel
                    </button>
                )}
            </div>

            {/* Overdue Warning */}
            {isOverdue && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex gap-3">
                    <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <div>
                        <p className="font-medium text-red-800">Equipment Overdue!</p>
                        <p className="text-sm text-red-700">
                            This checkout was expected to be returned by {new Date(checkout.expectedReturn).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}.
                            Please return immediately or contact the technician.
                        </p>
                    </div>
                </div>
            )}

            {/* Rejection Reason */}
            {checkout.approvalStatus === 'REJECTED' && checkout.rejectionReason && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex gap-3">
                    <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <div>
                        <p className="font-medium text-red-800">Checkout Rejected</p>
                        <p className="text-sm text-red-700">{checkout.rejectionReason}</p>
                    </div>
                </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3 flex-wrap">
                {canApprove && (
                    <>
                        <button
                            onClick={() => handleAction('APPROVE')}
                            disabled={actionLoading}
                            className="px-5 py-2.5 bg-green-600 text-white font-medium rounded-xl hover:bg-green-700 disabled:opacity-50 transition-all shadow-lg shadow-green-500/30"
                        >
                            ✓ Approve
                        </button>
                        <button
                            onClick={() => {
                                const reason = prompt('Reason for rejection:')
                                if (reason) handleAction('REJECT', { reason })
                            }}
                            disabled={actionLoading}
                            className="px-5 py-2.5 bg-red-600 text-white font-medium rounded-xl hover:bg-red-700 disabled:opacity-50 transition-all"
                        >
                            ✕ Reject
                        </button>
                    </>
                )}

                {canCheckout && (
                    <button
                        onClick={() => handleAction('CHECKOUT')}
                        disabled={actionLoading}
                        className="px-5 py-2.5 bg-purple-600 text-white font-medium rounded-xl hover:bg-purple-700 disabled:opacity-50 transition-all shadow-lg shadow-purple-500/30"
                    >
                        <Package className="w-4 h-4 inline mr-2" />
                        Confirm Checkout
                    </button>
                )}

                {canReturn && (
                    <>
                        <button
                            onClick={() => setShowScanner(true)}
                            className="px-5 py-2.5 bg-slate-100 text-slate-700 font-medium rounded-xl hover:bg-slate-200 transition-all shadow-sm"
                        >
                            <Camera className="w-4 h-4 inline mr-2" />
                            Scan to Return
                        </button>
                        <button
                            onClick={() => handleAction('RETURN')}
                            disabled={actionLoading}
                            className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 disabled:opacity-50 transition-all shadow-lg shadow-blue-500/30"
                        >
                            <CheckCircle className="w-4 h-4 inline mr-2" />
                            Return All Items
                        </button>
                    </>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Info */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Details Card */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                        <h3 className="font-bold text-slate-900 mb-4">Checkout Details</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-slate-500">Purpose</p>
                                <p className="font-medium text-slate-900">{checkout.purpose}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Technician</p>
                                <p className="font-medium text-slate-900">{checkout.technician.name}</p>
                                <p className="text-xs text-slate-500">{checkout.technician.email}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Expected Return</p>
                                <p className={`font-medium ${isOverdue ? 'text-red-600' : 'text-slate-900'}`}>
                                    {new Date(checkout.expectedReturn).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} Today
                                </p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Checked Out At</p>
                                <p className="font-medium text-slate-900">
                                    {checkout.checkoutTime
                                        ? new Date(checkout.checkoutTime).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })
                                        : 'Not yet'}
                                </p>
                            </div>
                            {checkout.actualReturn && (
                                <div>
                                    <p className="text-sm text-slate-500">Returned At</p>
                                    <p className="font-medium text-green-600">
                                        {new Date(checkout.actualReturn).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}
                                    </p>
                                </div>
                            )}
                            {checkout.approver && (
                                <div>
                                    <p className="text-sm text-slate-500">Approved By</p>
                                    <p className="font-medium text-slate-900">{checkout.approver.name}</p>
                                </div>
                            )}
                        </div>
                        {checkout.notes && (
                            <div className="mt-4 pt-4 border-t border-slate-100">
                                <p className="text-sm text-slate-500">Notes</p>
                                <p className="text-slate-700">{checkout.notes}</p>
                            </div>
                        )}
                    </div>

                    {/* Items List */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                        <h3 className="font-bold text-slate-900 mb-4">Items ({checkout.items.length})</h3>
                        <div className="space-y-3">
                            {checkout.items.map((item, index) => (
                                <div
                                    key={item.id}
                                    className={`p-4 rounded-xl border ${item.isLost ? 'bg-red-50 border-red-200' : item.scannedIn ? 'bg-green-50 border-green-200' : 'bg-slate-50 border-slate-100'}`}
                                >
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-medium text-slate-900">
                                                Item #{index + 1}
                                                {item.isLost && <span className="ml-2 text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded font-medium">LOST</span>}
                                                {item.scannedIn && !item.isLost && <span className="ml-2 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded font-medium">RETURNED</span>}
                                            </p>
                                            <p className="text-sm text-slate-500">
                                                {item.assetId ? `Asset ID: ${item.assetId}` : `Inventory ID: ${item.inventoryId}`}
                                            </p>
                                            <p className="text-sm text-slate-500">Quantity: {item.quantity}</p>
                                        </div>
                                        {canReturn && !item.scannedIn && !item.isLost && (
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => {
                                                        setReturnCondition('GOOD')
                                                        setReturnNotes('')
                                                        setSelectedReturnItem(item)
                                                    }}
                                                    className="text-xs px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                                                >
                                                    Return
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        const reason = prompt('Describe what happened:')
                                                        if (reason) handleAction('MARK_LOST', { itemId: item.id, reason })
                                                    }}
                                                    disabled={actionLoading}
                                                    className="text-xs px-3 py-1.5 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                                                >
                                                    Mark Lost
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                    {item.damageNotes && (
                                        <p className="mt-2 text-sm text-red-600">Damage: {item.damageNotes}</p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Sidebar */}
                <div className="space-y-6">
                    {/* Timeline */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                        <h3 className="font-bold text-slate-900 mb-4">Timeline</h3>
                        <div className="space-y-4">
                            <div className="flex gap-3">
                                <div className="flex flex-col items-center">
                                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                                    <div className="w-0.5 h-8 bg-slate-200"></div>
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-slate-900">Created</p>
                                    <p className="text-xs text-slate-500">{new Date(checkout.createdAt).toLocaleString('id-ID')}</p>
                                </div>
                            </div>

                            {checkout.approvalStatus !== 'NOT_REQUIRED' && (
                                <div className="flex gap-3">
                                    <div className="flex flex-col items-center">
                                        <div className={`w-3 h-3 rounded-full ${checkout.approvalStatus === 'APPROVED' ? 'bg-green-500' : checkout.approvalStatus === 'REJECTED' ? 'bg-red-500' : 'bg-yellow-500'}`}></div>
                                        <div className="w-0.5 h-8 bg-slate-200"></div>
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-slate-900">
                                            {checkout.approvalStatus === 'APPROVED' ? 'Approved' : checkout.approvalStatus === 'REJECTED' ? 'Rejected' : 'Pending Approval'}
                                        </p>
                                        {checkout.approver && <p className="text-xs text-slate-500">by {checkout.approver.name}</p>}
                                    </div>
                                </div>
                            )}

                            {checkout.checkoutTime && (
                                <div className="flex gap-3">
                                    <div className="flex flex-col items-center">
                                        <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                                        <div className="w-0.5 h-8 bg-slate-200"></div>
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-slate-900">Checked Out</p>
                                        <p className="text-xs text-slate-500">{new Date(checkout.checkoutTime).toLocaleString('id-ID')}</p>
                                    </div>
                                </div>
                            )}

                            {checkout.actualReturn && (
                                <div className="flex gap-3">
                                    <div className="flex flex-col items-center">
                                        <div className="w-3 h-3 rounded-full bg-green-500"></div>
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-slate-900">Returned</p>
                                        <p className="text-xs text-slate-500">{new Date(checkout.actualReturn).toLocaleString('id-ID')}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Quick Stats */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                        <h3 className="font-bold text-slate-900 mb-4">Summary</h3>
                        <div className="space-y-3">
                            <div className="flex justify-between">
                                <span className="text-slate-500">Total Items</span>
                                <span className="font-medium text-slate-900">{checkout.items.length}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Returned</span>
                                <span className="font-medium text-green-600">{checkout.items.filter(i => i.scannedIn).length}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Lost</span>
                                <span className="font-medium text-red-600">{checkout.items.filter(i => i.isLost).length}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Pending</span>
                                <span className="font-medium text-slate-900">{checkout.items.filter(i => !i.scannedIn && !i.isLost).length}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {showScanner && (
                <BarcodeScanner
                    onClose={() => setShowScanner(false)}
                    onScan={(decodedText) => {
                        handleBarcodeScan(decodedText)
                    }}
                />
            )}

            {selectedReturnItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl">
                        <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-slate-800">
                            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                                Return Equipment
                            </h3>
                            <button
                                onClick={() => setSelectedReturnItem(null)}
                                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            >
                                <X className="w-5 h-5 text-slate-500" />
                            </button>
                        </div>

                        <div>
                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                Item ID
                            </p>
                            <p className="text-sm font-mono text-slate-500">
                                {selectedReturnItem.assetId ? `Asset ID: ${selectedReturnItem.assetId}` : `Inventory ID: ${selectedReturnItem.inventoryId}`}
                            </p>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 block">
                                Condition on Return
                            </label>
                            <div className="flex gap-4">
                                <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                                    <input
                                        type="radio"
                                        name="condition"
                                        value="GOOD"
                                        checked={returnCondition === 'GOOD'}
                                        onChange={() => setReturnCondition('GOOD')}
                                        className="h-4 w-4 text-blue-600 border-slate-350 focus:ring-blue-500/20"
                                    />
                                    <span>Good (Baik)</span>
                                </label>
                                <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                                    <input
                                        type="radio"
                                        name="condition"
                                        value="DAMAGED"
                                        checked={returnCondition === 'DAMAGED'}
                                        onChange={() => setReturnCondition('DAMAGED')}
                                        className="h-4 w-4 text-red-600 border-slate-350 focus:ring-red-500/20"
                                    />
                                    <span>Damaged (Rusak)</span>
                                </label>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 block">
                                Notes (Optional)
                            </label>
                            <textarea
                                value={returnNotes}
                                onChange={(e) => setReturnNotes(e.target.value)}
                                placeholder="E.g., Minor scratches, normal wear..."
                                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                                rows={3}
                            />
                        </div>

                        <div className="flex justify-end gap-3 pt-2">
                            <button
                                onClick={() => setSelectedReturnItem(null)}
                                className="px-4 py-2 bg-slate-100 dark:bg-slate-850 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium rounded-xl transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={async () => {
                                    const item = selectedReturnItem;
                                    setSelectedReturnItem(null);
                                    await handleAction('SCAN_RETURN_ITEM', {
                                        itemId: item.id,
                                        condition: returnCondition,
                                        notes: returnNotes
                                    });
                                }}
                                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition-all shadow-md shadow-blue-500/20"
                            >
                                Submit Return
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
