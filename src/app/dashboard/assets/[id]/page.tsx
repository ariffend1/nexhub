'use client'

import { useState, useEffect, useRef } from 'react'
import { ArrowLeft, Edit, Save, X, MapPin, Wrench, Package, Network, ChevronRight, UserPlus, Check, XCircle, RotateCcw, Link as LinkIcon, Trash2, Plus, History, Printer, Download } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useRouter, useParams } from 'next/navigation'
import { QRCodeSVG } from 'qrcode.react'
import { useReactToPrint } from 'react-to-print'
import { toPng } from 'html-to-image'
import { AssetLabel } from '@/components/AssetLabel'

interface RelocationHistory {
    id: string
    fromLocation: string
    toLocation: string
    reason?: string
    relocatedAt: string
}

interface MaintenanceSchedule {
    id: string
    title: string
    frequency: string
    scheduledDate: string
    lastPerformed?: string
}

interface ChildAsset {
    id: string
    name: string
    serialNumber: string
    type: string
    status: string
}

interface Assignment {
    id: string
    assigneeName: string
    purpose?: string
    location?: string
    status: 'PENDING_APPROVAL' | 'ACTIVE' | 'RETURNED' | 'REJECTED'
    user?: { id: string; name: string; email: string }
    approvedBy?: { id: string; name: string }
    requestedAt: string
    approvedAt?: string
    startedAt?: string
    returnedAt?: string
}

interface ComponentHistory {
    id: string
    action: string
    note?: string
    createdAt: string
    performedBy: { name: string }
    asset: { name: string; serialNumber: string }
    component: { name: string; serialNumber: string; type: string }
}

interface MaintenanceLog {
    id: string
    itemName: string
    action: string
    reason?: string
    cost?: number
    createdAt: string
    loggedBy: { name: string }
}

interface Asset {
    id: string
    name: string
    brand?: string
    type: string
    serialNumber: string
    location: string
    warehousePosition?: string
    status: string
    purchaseDate?: string
    price?: number
    vendor?: string
    warrantyExpiry?: string
    ipAddress?: string
    macAddress?: string
    hostname?: string
    osVersion?: string
    processor?: string
    ramSize?: string
    storageSize?: string
    customSpecs?: string
    parentAssetId?: string
    parentAsset?: { id: string; name: string; serialNumber: string }
    childAssets: ChildAsset[]
    lastMaintenanceDate?: string
    nextMaintenanceDate?: string
    relocationHistory: RelocationHistory[]
    maintenanceSchedules: MaintenanceSchedule[]
    tickets: { id: string; ticketNumber: string; title: string; status: string }[]
    assignments?: Assignment[]
}

const STATUS_COLORS: Record<string, string> = {
    AVAILABLE: 'bg-green-100 text-green-700',
    IN_USE: 'bg-blue-100 text-blue-700',
    MAINTENANCE: 'bg-yellow-100 text-yellow-700',
    BROKEN: 'bg-red-100 text-red-700',
    DISPOSED: 'bg-slate-100 text-slate-700'
}

export default function AssetDetailPage() {
    const { data: session } = useSession()
    const router = useRouter()
    const params = useParams()
    const [asset, setAsset] = useState<Asset | null>(null)
    const [loading, setLoading] = useState(true)
    const [editing, setEditing] = useState(false)
    const [editData, setEditData] = useState<Partial<Asset>>({})
    const [saving, setSaving] = useState(false)
    const [activeTab, setActiveTab] = useState<'specs' | 'history' | 'maintenance' | 'assembly' | 'assignment'>('specs')
    const [showAssignForm, setShowAssignForm] = useState(false)
    const [assigneeName, setAssigneeName] = useState('')
    const [assignPurpose, setAssignPurpose] = useState('')
    const [assignLocation, setAssignLocation] = useState('')
    const [selectedUserId, setSelectedUserId] = useState<string | null>(null)
    const [submittingAssign, setSubmittingAssign] = useState(false)
    const [assignments, setAssignments] = useState<Assignment[]>([])

    // Component System State
    const [componentHistory, setComponentHistory] = useState<ComponentHistory[]>([])
    const [maintenanceLogs, setMaintenanceLogs] = useState<MaintenanceLog[]>([])
    const [showLinkModal, setShowLinkModal] = useState(false)
    const [linkComponentId, setLinkComponentId] = useState('')
    const [linkNote, setLinkNote] = useState('')
    const [showMaintenanceForm, setShowMaintenanceForm] = useState(false)
    const [maintenanceForm, setMaintenanceForm] = useState({ itemName: '', action: 'REPLACED', reason: '', cost: '' })
    const [availableComponents, setAvailableComponents] = useState<Asset[]>([])

    // Printing State
    const [showLabelMenu, setShowLabelMenu] = useState(false)
    const labelRefDesktop = useRef<HTMLDivElement>(null)
    const labelRefNiimbot = useRef<HTMLDivElement>(null)
    const [printMode, setPrintMode] = useState<'NIIMBOT_15x30' | 'NIIMBOT_CABLE' | 'DESKTOP_50x30'>('DESKTOP_50x30')

    const handlePrintDesktop = useReactToPrint({
        content: () => labelRefDesktop.current,
        documentTitle: `Asset-${asset?.serialNumber || 'Label'}`,
    })

    const handleDownloadNiimbot = async (mode: 'NIIMBOT_15x30' | 'NIIMBOT_CABLE') => {
        if (!labelRefNiimbot.current) return
        setPrintMode(mode)

        // Wait for render update (tiny delay)
        setTimeout(async () => {
            if (labelRefNiimbot.current) {
                try {
                    const dataUrl = await toPng(labelRefNiimbot.current, { quality: 1.0, pixelRatio: 3 }) // High res
                    const link = document.createElement('a')
                    link.download = `niimbot-${mode}-${asset?.serialNumber}.png`
                    link.href = dataUrl
                    link.click()
                    setShowLabelMenu(false)
                } catch (err) {
                    console.error('Failed to generate PNG', err)
                    alert('Failed to generate label image')
                }
            }
        }, 100)
    }

    useEffect(() => {
        if (params.id) {
            fetchAsset()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [params.id])

    async function fetchAsset() {
        try {
            const res = await fetch(`/api/assets/${params.id}`)
            if (!res.ok) {
                router.push('/dashboard/assets')
                return
            }
            const data = await res.json()
            setAsset(data)
            setEditData(data)
            // Fetch assignments for this asset
            fetchAssignments()
        } catch (err) {
            console.error('Failed to fetch asset:', err)
            router.push('/dashboard/assets')
        } finally {
            setLoading(false)
        }
    }

    async function fetchAssignments() {
        try {
            const res = await fetch(`/api/assets/assign?assetId=${params.id}`)
            if (res.ok) {
                const data = await res.json()
                setAssignments(data)
            }
        } catch (err) {
            console.error('Failed to fetch assignments:', err)
        }
    }

    async function fetchComponentHistory() {
        try {
            const res = await fetch(`/api/assets/${params.id}/components`)
            if (res.ok) {
                const data = await res.json()
                setComponentHistory(data)
            }
        } catch (err) {
            console.error('Failed to fetch component history:', err)
        }
    }

    async function fetchMaintenanceLogs() {
        try {
            const res = await fetch(`/api/assets/${params.id}/maintenance-log`)
            if (res.ok) {
                const data = await res.json()
                setMaintenanceLogs(data)
            }
        } catch (err) {
            console.error('Failed to fetch maintenance logs:', err)
        }
    }

    async function fetchAvailableComponents() {
        try {
            // Fetch assets that are AVAILABLE and not assigned to anyone/anything
            // Reuse existing asset API with status filter? 
            // Better to have a dedicated query or filtered list.
            // For now, let's assume we can filter client side or backend supports it?
            // Existing API: /api/assets?status=AVAILABLE (need to implement status filter in GET API if not exists)
            // Or use existing list and filter.
            // Let's rely on standard GET and client filter for now as MVP.
            // Wait, standard GET returns all.
            const res = await fetch('/api/assets')
            if (res.ok) {
                const data: Asset[] = await res.json()
                // Filter: Status AVAILABLE, limit fields? 
                // We need to filter assets that are NOT this asset, and have no parent.
                setAvailableComponents(data.filter(a => a.status === 'AVAILABLE' && !a.parentAssetId && a.id !== params.id))
            }
        } catch (err) {
            console.error('Failed to fetch available components:', err)
        }
    }

    async function handleLinkComponent() {
        if (!linkComponentId) return
        try {
            const res = await fetch(`/api/assets/${params.id}/components`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ componentId: linkComponentId, note: linkNote })
            })
            if (res.ok) {
                alert('Component linked successfully')
                setShowLinkModal(false)
                setLinkComponentId('')
                setLinkNote('')
                fetchAsset()
                fetchComponentHistory()
            } else {
                alert('Failed to link component')
            }
        } catch (err) {
            console.error(err)
            alert('Failed to link component')
        }
    }

    async function handleUnlinkComponent(componentId: string) {
        if (!confirm('Are you sure you want to unlink this component?')) return
        try {
            const res = await fetch(`/api/assets/${params.id}/components?componentId=${componentId}`, {
                method: 'DELETE'
            })
            if (res.ok) {
                alert('Component unlinked successfully')
                fetchAsset()
                fetchComponentHistory()
            } else {
                alert('Failed to unlink component')
            }
        } catch (err) {
            console.error(err)
            alert('Failed to unlink component')
        }
    }

    async function handleMaintenanceSubmit() {
        if (!maintenanceForm.itemName) {
            alert('Item Name is required')
            return
        }
        try {
            const res = await fetch(`/api/assets/${params.id}/maintenance-log`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(maintenanceForm)
            })
            if (res.ok) {
                alert('Log added successfully')
                setShowMaintenanceForm(false)
                setMaintenanceForm({ itemName: '', action: 'REPLACED', reason: '', cost: '' })
                fetchMaintenanceLogs()
            } else {
                alert('Failed to add log')
            }
        } catch (err) {
            console.error(err)
            alert('Failed to add log')
        }
    }

    useEffect(() => {
        if (activeTab === 'assembly') {
            fetchComponentHistory()
        }
        if (activeTab === 'maintenance') {
            fetchMaintenanceLogs()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTab])

    async function handleAssignSubmit() {
        if (!asset || !assigneeName.trim()) {
            alert('Assignee name is required')
            return
        }
        setSubmittingAssign(true)
        try {
            const res = await fetch('/api/assets/assign', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    assetId: asset.id,
                    userId: selectedUserId,
                    assigneeName: assigneeName.trim(),
                    purpose: assignPurpose.trim() || null,
                    location: assignLocation.trim() || null
                })
            })
            if (res.ok) {
                alert('Assignment request submitted!')
                setShowAssignForm(false)
                setAssigneeName('')
                setAssignPurpose('')
                setAssignLocation('')
                setSelectedUserId(null)
                fetchAssignments()
            } else {
                const err = await res.json()
                alert(err.error || 'Failed to submit assignment')
            }
        } catch (err) {
            console.error('Submit failed:', err)
            alert('Failed to submit assignment')
        } finally {
            setSubmittingAssign(false)
        }
    }

    async function handleAssignmentAction(assignmentId: string, action: 'APPROVE' | 'REJECT' | 'RETURN') {
        try {
            const res = await fetch(`/api/assets/assign/${assignmentId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action })
            })
            if (res.ok) {
                alert(`Assignment ${action.toLowerCase()}ed!`)
                fetchAssignments()
                fetchAsset()
            } else {
                const err = await res.json()
                alert(err.error || 'Action failed')
            }
        } catch (err) {
            console.error('Action failed:', err)
            alert('Action failed')
        }
    }

    async function handleSave() {
        if (!asset) return
        setSaving(true)

        try {
            const res = await fetch(`/api/assets/${asset.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(editData)
            })

            if (res.ok) {
                const updated = await res.json()
                setAsset({ ...asset, ...updated })
                setEditing(false)
            } else {
                alert('Failed to save changes')
            }
        } catch (err) {
            console.error('Save failed:', err)
            alert('Failed to save changes')
        } finally {
            setSaving(false)
        }
    }

    async function markMaintenancePerformed(scheduleId: string) {
        try {
            const res = await fetch('/api/maintenance', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: scheduleId, action: 'PERFORM' })
            })

            if (res.ok) {
                fetchAsset()
                alert('Maintenance marked as performed!')
            }
        } catch {
            alert('Failed to update maintenance')
        }
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        )
    }

    if (!asset) {
        return (
            <div className="text-center py-12">
                <p className="text-slate-500">Asset not found</p>
            </div>
        )
    }

    const canEdit = session?.user?.role === 'TECHNICIAN' || session?.user?.role === 'MANAGER' || session?.user?.role === 'SUPER_ADMIN' || session?.user?.role === 'ADMIN'
    const canAssign = canEdit // Technician+ can assign
    const canApprove = session?.user?.role === 'MANAGER' || session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN'
    const currentAssignment = assignments.find(a => a.status === 'ACTIVE')

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button onClick={() => router.push('/dashboard/assets')} className="p-2 hover:bg-slate-100 rounded-lg">
                        <ArrowLeft className="w-5 h-5 text-slate-600" />
                    </button>
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold text-slate-900">{asset.name}</h1>
                            <span className={`px-3 py-1 rounded-full text-sm font-medium ${STATUS_COLORS[asset.status] || 'bg-slate-100 text-slate-700'}`}>
                                {asset.status}
                            </span>
                        </div>
                        <p className="text-slate-500 font-mono">{asset.serialNumber}</p>
                    </div>
                </div>

                <div className="flex gap-3 relative">
                    {/* Labeling Button */}
                    <div className="relative">
                        <button
                            onClick={() => setShowLabelMenu(!showLabelMenu)}
                            className="px-4 py-2 bg-slate-800 text-white rounded-xl hover:bg-slate-900 flex items-center gap-2"
                        >
                            <Printer className="w-4 h-4" /> Labeling
                        </button>

                        {showLabelMenu && (
                            <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-slate-200 z-50 overflow-hidden">
                                <div className="p-3 border-b border-slate-100 bg-slate-50">
                                    <p className="text-xs font-bold text-slate-500 uppercase">Desktop Printer (XPrinter)</p>
                                </div>
                                <button
                                    onClick={() => { setPrintMode('DESKTOP_50x30'); setTimeout(handlePrintDesktop, 100); setShowLabelMenu(false); }}
                                    className="w-full text-left px-4 py-3 hover:bg-slate-50 text-sm text-slate-700 flex items-center gap-2"
                                >
                                    <Printer className="w-4 h-4 text-blue-600" /> Print Label (50x30mm)
                                </button>

                                <div className="p-3 border-b border-t border-slate-100 bg-slate-50">
                                    <p className="text-xs font-bold text-slate-500 uppercase">Niimbot Mobile/PC (Download)</p>
                                </div>
                                <button
                                    onClick={() => handleDownloadNiimbot('NIIMBOT_15x30')}
                                    className="w-full text-left px-4 py-3 hover:bg-slate-50 text-sm text-slate-700 flex items-center gap-2"
                                >
                                    <Download className="w-4 h-4 text-green-600" /> Download Sticker (15x30mm)
                                </button>
                                <button
                                    onClick={() => handleDownloadNiimbot('NIIMBOT_CABLE')}
                                    className="w-full text-left px-4 py-3 hover:bg-slate-50 text-sm text-slate-700 flex items-center gap-2"
                                >
                                    <Download className="w-4 h-4 text-green-600" /> Download Cable Label
                                </button>
                            </div>
                        )}
                    </div>

                    {editing ? (
                        <>
                            <button onClick={() => setEditing(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl">
                                <X className="w-4 h-4 inline mr-2" />Cancel
                            </button>
                            <button onClick={handleSave} disabled={saving} className="px-4 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:opacity-50">
                                <Save className="w-4 h-4 inline mr-2" />{saving ? 'Saving...' : 'Save Changes'}
                            </button>
                        </>
                    ) : (
                        canEdit && (
                            <button onClick={() => setEditing(true)} className="px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700">
                                <Edit className="w-4 h-4 inline mr-2" />Edit
                            </button>
                        )
                    )}
                </div>
            </div>

            {/* Hidden Print Components */}
            <div style={{ display: 'none' }}>
                <div ref={labelRefDesktop}>
                    <AssetLabel asset={asset} mode="DESKTOP_50x30" />
                </div>
                <div ref={labelRefNiimbot}>
                    <AssetLabel asset={asset} mode={printMode} />
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Content */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Basic Info Card */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                        <h3 className="font-bold text-slate-900 mb-4">Basic Information</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-slate-500">Brand</p>
                                {editing ? (
                                    <input value={editData.brand || ''} onChange={e => setEditData({ ...editData, brand: e.target.value })} className="w-full rounded-lg border-slate-200 bg-slate-50 px-3 py-1.5 text-sm" />
                                ) : (
                                    <p className="font-medium text-slate-900">{asset.brand || '-'}</p>
                                )}
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Type</p>
                                <p className="font-medium text-slate-900">{asset.type}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Location</p>
                                {editing ? (
                                    <input value={editData.location || ''} onChange={e => setEditData({ ...editData, location: e.target.value })} className="w-full rounded-lg border-slate-200 bg-slate-50 px-3 py-1.5 text-sm" />
                                ) : (
                                    <p className="font-medium text-slate-900 flex items-center gap-1">
                                        <MapPin className="w-4 h-4 text-slate-400" />{asset.location}
                                    </p>
                                )}
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Vendor</p>
                                <p className="font-medium text-slate-900">{asset.vendor || '-'}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Purchase Date</p>
                                <p className="font-medium text-slate-900">
                                    {asset.purchaseDate ? new Date(asset.purchaseDate).toLocaleDateString('id-ID') : '-'}
                                </p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Warranty Expiry</p>
                                <p className={`font-medium ${asset.warrantyExpiry && new Date(asset.warrantyExpiry) < new Date() ? 'text-red-600' : 'text-slate-900'}`}>
                                    {asset.warrantyExpiry ? new Date(asset.warrantyExpiry).toLocaleDateString('id-ID') : '-'}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Tabs */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                        <div className="flex border-b border-slate-100">
                            {[
                                { id: 'specs', label: 'Technical Specs', icon: Network },
                                { id: 'history', label: 'Relocation', icon: MapPin },
                                { id: 'maintenance', label: 'Maintenance', icon: Wrench },
                                { id: 'assembly', label: 'Assembly', icon: Package },
                                { id: 'assignment', label: 'Assignment', icon: UserPlus }
                            ].map(tab => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id as typeof activeTab)}
                                    className={`flex-1 py-3 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${activeTab === tab.id ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    <tab.icon className="w-4 h-4" />
                                    <span className="hidden sm:inline">{tab.label}</span>
                                </button>
                            ))}
                        </div>

                        <div className="p-6">
                            {activeTab === 'specs' && (
                                <div className="grid grid-cols-2 gap-4">
                                    {[
                                        { label: 'IP Address', key: 'ipAddress' },
                                        { label: 'MAC Address', key: 'macAddress' },
                                        { label: 'Hostname', key: 'hostname' },
                                        { label: 'OS Version', key: 'osVersion' },
                                        { label: 'Processor', key: 'processor' },
                                        { label: 'RAM', key: 'ramSize' },
                                        { label: 'Storage', key: 'storageSize' }
                                    ].map(field => (
                                        <div key={field.key}>
                                            <p className="text-sm text-slate-500">{field.label}</p>
                                            {editing ? (
                                                <input
                                                    value={(editData as Record<string, string>)[field.key] || ''}
                                                    onChange={e => setEditData({ ...editData, [field.key]: e.target.value })}
                                                    className="w-full rounded-lg border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-mono"
                                                />
                                            ) : (
                                                <p className="font-mono text-slate-900">{(asset as unknown as Record<string, string>)[field.key] || '-'}</p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}

                            {activeTab === 'history' && (
                                <div className="space-y-3">
                                    {asset.relocationHistory.length === 0 ? (
                                        <p className="text-center text-slate-500 py-8">No relocation history</p>
                                    ) : (
                                        asset.relocationHistory.map(h => (
                                            <div key={h.id} className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl">
                                                <MapPin className="w-5 h-5 text-slate-400" />
                                                <div className="flex-1">
                                                    <p className="text-sm font-medium text-slate-900">
                                                        {h.fromLocation} <ChevronRight className="w-4 h-4 inline" /> {h.toLocation}
                                                    </p>
                                                    {h.reason && <p className="text-xs text-slate-500">{h.reason}</p>}
                                                </div>
                                                <p className="text-xs text-slate-400">{new Date(h.relocatedAt).toLocaleDateString('id-ID')}</p>
                                            </div>
                                        ))
                                    )}
                                </div>
                            )}

                            {activeTab === 'maintenance' && (
                                <div className="space-y-6">
                                    {/* Schedules Section */}
                                    <div>
                                        <div className="flex items-center justify-between mb-3">
                                            <h4 className="font-bold text-slate-900">Schedules</h4>
                                            {/* Add Schedule Button could go here */}
                                        </div>
                                        <div className="space-y-3">
                                            {asset.maintenanceSchedules.length === 0 ? (
                                                <p className="text-center text-slate-500 py-4 bg-slate-50 rounded-xl">No maintenance schedules</p>
                                            ) : (
                                                asset.maintenanceSchedules.map(m => {
                                                    const isPastDue = new Date(m.scheduledDate) < new Date()
                                                    return (
                                                        <div key={m.id} className={`flex items-center gap-4 p-3 rounded-xl ${isPastDue ? 'bg-red-50' : 'bg-slate-50'}`}>
                                                            <Wrench className={`w-5 h-5 ${isPastDue ? 'text-red-500' : 'text-slate-400'}`} />
                                                            <div className="flex-1">
                                                                <p className="text-sm font-medium text-slate-900">{m.title}</p>
                                                                <p className="text-xs text-slate-500">{m.frequency}</p>
                                                            </div>
                                                            <div className="text-right">
                                                                <p className={`text-sm ${isPastDue ? 'text-red-600' : 'text-slate-600'}`}>
                                                                    {new Date(m.scheduledDate).toLocaleDateString('id-ID')}
                                                                </p>
                                                            </div>
                                                            <button
                                                                onClick={() => markMaintenancePerformed(m.id)}
                                                                className="px-3 py-1.5 text-xs bg-green-100 text-green-700 rounded-lg hover:bg-green-200"
                                                            >
                                                                Done
                                                            </button>
                                                        </div>
                                                    )
                                                })
                                            )}
                                        </div>
                                    </div>

                                    {/* Logs Section */}
                                    <div>
                                        <div className="flex items-center justify-between mb-3">
                                            <h4 className="font-bold text-slate-900">Maintenance Logs</h4>
                                            {canEdit && (
                                                <button
                                                    onClick={() => setShowMaintenanceForm(true)}
                                                    className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
                                                >
                                                    <Plus className="w-4 h-4 inline mr-1" /> Add Log
                                                </button>
                                            )}
                                        </div>
                                        <div className="space-y-3">
                                            {maintenanceLogs.length === 0 ? (
                                                <p className="text-center text-slate-500 py-4 bg-slate-50 rounded-xl">No maintenance logs</p>
                                            ) : (
                                                maintenanceLogs.map(log => (
                                                    <div key={log.id} className="p-3 bg-slate-50 rounded-xl">
                                                        <div className="flex justify-between items-start mb-1">
                                                            <p className="font-medium text-slate-900">{log.itemName}</p>
                                                            <span className={`px-2 py-0.5 text-xs rounded ${log.action === 'REPLACED' ? 'bg-orange-100 text-orange-700' :
                                                                log.action === 'ADDED' ? 'bg-green-100 text-green-700' :
                                                                    'bg-red-100 text-red-700'
                                                                }`}>{log.action}</span>
                                                        </div>
                                                        {log.reason && <p className="text-sm text-slate-600 mb-1">{log.reason}</p>}
                                                        <div className="flex justify-between items-center text-xs text-slate-500 mt-2">
                                                            <span>By {log.loggedBy.name} • {new Date(log.createdAt).toLocaleDateString('id-ID')}</span>
                                                            {log.cost && <span className="font-medium text-slate-700">Rp {log.cost.toLocaleString('id-ID')}</span>}
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'assembly' && (
                                <div className="space-y-6">
                                    {asset.parentAsset && (
                                        <div className="p-4 bg-blue-50 rounded-xl">
                                            <p className="text-xs text-blue-600 font-medium mb-1">PART OF:</p>
                                            <button
                                                onClick={() => router.push(`/dashboard/assets/${asset.parentAsset!.id}`)}
                                                className="text-blue-700 font-medium hover:underline flex items-center gap-2"
                                            >
                                                <Package className="w-4 h-4" /> {asset.parentAsset.name}
                                                <span className="text-blue-500 font-normal text-sm">({asset.parentAsset.serialNumber})</span>
                                            </button>
                                        </div>
                                    )}

                                    <div>
                                        <div className="flex items-center justify-between mb-3">
                                            <p className="text-sm font-medium text-slate-700">Components ({asset.childAssets.length})</p>
                                            {canEdit && (
                                                <button
                                                    onClick={() => {
                                                        setShowLinkModal(true)
                                                        fetchAvailableComponents()
                                                    }}
                                                    className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                                                >
                                                    <LinkIcon className="w-4 h-4" /> Link Component
                                                </button>
                                            )}
                                        </div>
                                        {asset.childAssets.length === 0 ? (
                                            <p className="text-center text-slate-500 py-4 bg-slate-50 rounded-xl">No components linked</p>
                                        ) : (
                                            <div className="space-y-2">
                                                {asset.childAssets.map(child => (
                                                    <div
                                                        key={child.id}
                                                        className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-slate-100"
                                                    >
                                                        <div
                                                            onClick={() => router.push(`/dashboard/assets/${child.id}`)}
                                                            className="cursor-pointer flex-1"
                                                        >
                                                            <div className="flex items-center gap-2">
                                                                <p className="font-medium text-slate-900">{child.name}</p>
                                                                <span className={`px-2 py-0.5 text-xs rounded ${STATUS_COLORS[child.status]}`}>{child.status}</span>
                                                            </div>
                                                            <p className="text-xs text-slate-500">{child.type} • {child.serialNumber}</p>
                                                        </div>
                                                        {canEdit && (
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation()
                                                                    handleUnlinkComponent(child.id)
                                                                }}
                                                                className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                                title="Unlink Component"
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </button>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    {/* Component History Timeline */}
                                    <div>
                                        <p className="text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                                            <History className="w-4 h-4" /> Component History
                                        </p>
                                        <div className="space-y-3 pl-2 border-l-2 border-slate-100 ml-2">
                                            {componentHistory.length === 0 ? (
                                                <p className="text-sm text-slate-500 pl-4">No history recorded</p>
                                            ) : (
                                                componentHistory.map(h => {
                                                    const isParent = h.asset.name === asset.name // Am I the parent?
                                                    // If I am parent, action refers to Child.
                                                    // If "LINKED": Child X linked to Me.
                                                    // If "UNLINKED": Child X unlinked from Me.

                                                    // If I am child (component), action refers to Parent.
                                                    // If "LINKED": I was linked to Parent Y.

                                                    return (
                                                        <div key={h.id} className="relative pl-6 pb-2">
                                                            <div className={`absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full border-2 border-white ${h.action === 'LINKED' ? 'bg-green-500' : 'bg-red-500'
                                                                }`}></div>
                                                            <div className="text-sm">
                                                                <span className={`font-medium ${h.action === 'LINKED' ? 'text-green-700' : 'text-red-700'}`}>
                                                                    {h.action}
                                                                </span>
                                                                <span className="text-slate-600 mx-1">
                                                                    {isParent ? h.component.name : `to ${h.asset.name}`}
                                                                </span>
                                                                {h.note && <span className="text-slate-400 italic">- {h.note}</span>}
                                                            </div>
                                                            <p className="text-xs text-slate-400 mt-0.5">
                                                                {new Date(h.createdAt).toLocaleDateString('id-ID')} • by {h.performedBy.name}
                                                            </p>
                                                        </div>
                                                    )
                                                })
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'assignment' && (
                                <div className="space-y-4">
                                    {/* Current Assignment */}
                                    {currentAssignment && (
                                        <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl">
                                            <p className="text-xs text-blue-600 font-medium mb-1">CURRENTLY ASSIGNED TO:</p>
                                            <p className="text-lg font-bold text-blue-900">{currentAssignment.assigneeName}</p>
                                            {currentAssignment.purpose && <p className="text-sm text-blue-700">{currentAssignment.purpose}</p>}
                                            {currentAssignment.location && <p className="text-xs text-blue-500">{currentAssignment.location}</p>}
                                            <p className="text-xs text-blue-400 mt-2">Since {new Date(currentAssignment.startedAt || currentAssignment.approvedAt || currentAssignment.requestedAt).toLocaleDateString('id-ID')}</p>
                                            {canApprove && (
                                                <button
                                                    onClick={() => handleAssignmentAction(currentAssignment.id, 'RETURN')}
                                                    className="mt-3 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 text-sm"
                                                >
                                                    <RotateCcw className="w-4 h-4 inline mr-1" /> Process Return
                                                </button>
                                            )}
                                        </div>
                                    )}

                                    {/* Assign Form (only if no current assignment) */}
                                    {!currentAssignment && canAssign && (
                                        <div className="space-y-4">
                                            {!showAssignForm ? (
                                                <button
                                                    onClick={() => setShowAssignForm(true)}
                                                    className="w-full py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-medium"
                                                >
                                                    <UserPlus className="w-4 h-4 inline mr-2" /> Assign to User
                                                </button>
                                            ) : (
                                                <div className="p-4 bg-slate-50 rounded-xl space-y-3">
                                                    <h4 className="font-bold text-slate-900">New Assignment</h4>
                                                    <div>
                                                        <label className="block text-sm text-slate-600 mb-1">Assignee Name *</label>
                                                        <input
                                                            value={assigneeName}
                                                            onChange={(e) => setAssigneeName(e.target.value)}
                                                            placeholder="e.g., Budi Santoso or Pos Satpam"
                                                            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-sm text-slate-600 mb-1">Purpose</label>
                                                        <input
                                                            value={assignPurpose}
                                                            onChange={(e) => setAssignPurpose(e.target.value)}
                                                            placeholder="e.g., Work Laptop, Monitor CCTV"
                                                            className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-sm text-slate-600 mb-1">Location</label>
                                                        <input
                                                            value={assignLocation}
                                                            onChange={(e) => setAssignLocation(e.target.value)}
                                                            placeholder="e.g., Meja HRD No. 5"
                                                            className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                                                        />
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <button
                                                            onClick={() => setShowAssignForm(false)}
                                                            className="flex-1 py-2 text-slate-600 hover:bg-slate-100 rounded-lg"
                                                        >
                                                            Cancel
                                                        </button>
                                                        <button
                                                            onClick={handleAssignSubmit}
                                                            disabled={submittingAssign || !assigneeName.trim()}
                                                            className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                                                        >
                                                            {submittingAssign ? 'Submitting...' : 'Submit Request'}
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Pending Approvals */}
                                    {assignments.filter(a => a.status === 'PENDING_APPROVAL').length > 0 && (
                                        <div>
                                            <p className="text-sm font-medium text-orange-600 mb-2">Pending Approval</p>
                                            <div className="space-y-2">
                                                {assignments.filter(a => a.status === 'PENDING_APPROVAL').map(a => (
                                                    <div key={a.id} className="p-3 bg-orange-50 border border-orange-200 rounded-xl">
                                                        <p className="font-medium text-slate-900">{a.assigneeName}</p>
                                                        <p className="text-xs text-slate-500">{new Date(a.requestedAt).toLocaleDateString('id-ID')}</p>
                                                        {canApprove && (
                                                            <div className="flex gap-2 mt-2">
                                                                <button
                                                                    onClick={() => handleAssignmentAction(a.id, 'APPROVE')}
                                                                    className="flex-1 py-1.5 bg-green-500 text-white text-sm rounded-lg hover:bg-green-600"
                                                                >
                                                                    <Check className="w-3 h-3 inline mr-1" /> Approve
                                                                </button>
                                                                <button
                                                                    onClick={() => handleAssignmentAction(a.id, 'REJECT')}
                                                                    className="flex-1 py-1.5 bg-red-500 text-white text-sm rounded-lg hover:bg-red-600"
                                                                >
                                                                    <XCircle className="w-3 h-3 inline mr-1" /> Reject
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Assignment History */}
                                    <div>
                                        <p className="text-sm font-medium text-slate-700 mb-2">Assignment History</p>
                                        {assignments.filter(a => a.status !== 'PENDING_APPROVAL').length === 0 ? (
                                            <p className="text-center text-slate-500 py-4">No assignment history</p>
                                        ) : (
                                            <div className="space-y-2">
                                                {assignments.filter(a => a.status !== 'PENDING_APPROVAL').map(a => (
                                                    <div key={a.id} className={`p-3 rounded-xl flex items-center justify-between ${a.status === 'ACTIVE' ? 'bg-blue-50' :
                                                        a.status === 'RETURNED' ? 'bg-slate-50' : 'bg-red-50'
                                                        }`}>
                                                        <div>
                                                            <p className="font-medium text-slate-900">{a.assigneeName}</p>
                                                            <p className="text-xs text-slate-500">
                                                                {new Date(a.requestedAt).toLocaleDateString('id-ID')}
                                                                {a.returnedAt && ` → ${new Date(a.returnedAt).toLocaleDateString('id-ID')}`}
                                                            </p>
                                                        </div>
                                                        <span className={`px-2 py-0.5 text-xs rounded ${a.status === 'ACTIVE' ? 'bg-blue-100 text-blue-700' :
                                                            a.status === 'RETURNED' ? 'bg-slate-100 text-slate-600' :
                                                                'bg-red-100 text-red-700'
                                                            }`}>
                                                            {a.status}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Sidebar */}
                <div className="space-y-6">
                    {/* QR Code */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 text-center">
                        <h3 className="font-bold text-slate-900 mb-4">QR Code</h3>
                        <div className="inline-block p-4 bg-white border-2 border-slate-100 rounded-xl">
                            <QRCodeSVG value={asset.serialNumber} size={150} />
                        </div>
                        <p className="text-xs text-slate-500 mt-2">Scan to lookup</p>
                    </div>

                    {/* Quick Stats */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                        <h3 className="font-bold text-slate-900 mb-4">Quick Info</h3>
                        <div className="space-y-3">
                            <div className="flex justify-between">
                                <span className="text-slate-500">Last Maintenance</span>
                                <span className="font-medium text-slate-900">
                                    {asset.lastMaintenanceDate ? new Date(asset.lastMaintenanceDate).toLocaleDateString('id-ID') : 'Never'}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Components</span>
                                <span className="font-medium text-slate-900">{asset.childAssets.length}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Tickets</span>
                                <span className="font-medium text-slate-900">{asset.tickets.length}</span>
                            </div>
                        </div>
                    </div>

                    {/* Recent Tickets */}
                    {asset.tickets.length > 0 && (
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                            <h3 className="font-bold text-slate-900 mb-4">Tickets</h3>
                            <div className="space-y-2">
                                {asset.tickets.map(ticket => (
                                    <button
                                        key={ticket.id}
                                        onClick={() => router.push(`/dashboard/tickets/${ticket.id}`)}
                                        className="w-full text-left p-3 bg-slate-50 rounded-xl hover:bg-slate-100"
                                    >
                                        <p className="text-xs text-slate-500">{ticket.ticketNumber}</p>
                                        <p className="text-sm font-medium text-slate-900 truncate">{ticket.title}</p>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Link Component Modal */}
            {showLinkModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-2xl w-full max-w-md p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-bold text-lg text-slate-900">Link Component</h3>
                            <button onClick={() => setShowLinkModal(false)} className="p-2 hover:bg-slate-100 rounded-full">
                                <X className="w-5 h-5 text-slate-500" />
                            </button>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Select Component</label>
                                <select
                                    value={linkComponentId}
                                    onChange={e => setLinkComponentId(e.target.value)}
                                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="">-- Select Asset --</option>
                                    {availableComponents.map(a => (
                                        <option key={a.id} value={a.id}>
                                            {a.name} ({a.serialNumber})
                                        </option>
                                    ))}
                                </select>
                                <p className="text-xs text-slate-500 mt-1">Only showing AVAILABLE assets not currently linked.</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Note (Optional)</label>
                                <textarea
                                    value={linkNote}
                                    onChange={e => setLinkNote(e.target.value)}
                                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                                    rows={3}
                                    placeholder="e.g. Installed in slot 2"
                                />
                            </div>
                            <button
                                onClick={handleLinkComponent}
                                disabled={!linkComponentId}
                                className="w-full py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 font-medium"
                            >
                                Link Component
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Maintenance Log Modal */}
            {showMaintenanceForm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-2xl w-full max-w-md p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-bold text-lg text-slate-900">Add Maintenance Log</h3>
                            <button onClick={() => setShowMaintenanceForm(false)} className="p-2 hover:bg-slate-100 rounded-full">
                                <X className="w-5 h-5 text-slate-500" />
                            </button>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Item Name *</label>
                                <input
                                    value={maintenanceForm.itemName}
                                    onChange={e => setMaintenanceForm({ ...maintenanceForm, itemName: e.target.value })}
                                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                                    placeholder="e.g. Logitech Mouse M330"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Action *</label>
                                <select
                                    value={maintenanceForm.action}
                                    onChange={e => setMaintenanceForm({ ...maintenanceForm, action: e.target.value })}
                                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="REPLACED">Replaced (Ganti)</option>
                                    <option value="ADDED">Added (Tambah)</option>
                                    <option value="REMOVED">Removed (Copot)</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Reason</label>
                                <textarea
                                    value={maintenanceForm.reason}
                                    onChange={e => setMaintenanceForm({ ...maintenanceForm, reason: e.target.value })}
                                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                                    rows={2}
                                    placeholder="e.g. Klik kiri rusak / Macet"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Cost (Rp)</label>
                                <input
                                    type="number"
                                    value={maintenanceForm.cost}
                                    onChange={e => setMaintenanceForm({ ...maintenanceForm, cost: e.target.value })}
                                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                                    placeholder="0"
                                />
                            </div>
                            <button
                                onClick={handleMaintenanceSubmit}
                                disabled={!maintenanceForm.itemName}
                                className="w-full py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 font-medium"
                            >
                                Save Log
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
