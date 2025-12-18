'use client'

import { useState, useEffect } from 'react'
import { ArrowLeft, Edit, Save, X, MapPin, Calendar, Wrench, Package, Network, HardDrive, AlertTriangle, ChevronRight } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useRouter, useParams } from 'next/navigation'
import { QRCodeSVG } from 'qrcode.react'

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
    const [activeTab, setActiveTab] = useState<'specs' | 'history' | 'maintenance' | 'assembly'>('specs')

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
        } catch (err) {
            console.error('Failed to fetch asset:', err)
            router.push('/dashboard/assets')
        } finally {
            setLoading(false)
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

    const canEdit = session?.user?.role === 'TECHNICIAN' || session?.user?.role === 'MANAGER' || session?.user?.role === 'SUPER_ADMIN'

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

                <div className="flex gap-3">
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
                                { id: 'assembly', label: 'Assembly', icon: Package }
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
                                                <p className="font-mono text-slate-900">{(asset as Record<string, string>)[field.key] || '-'}</p>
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
                                <div className="space-y-3">
                                    {asset.maintenanceSchedules.length === 0 ? (
                                        <p className="text-center text-slate-500 py-8">No maintenance schedules</p>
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
                            )}

                            {activeTab === 'assembly' && (
                                <div className="space-y-4">
                                    {asset.parentAsset && (
                                        <div className="p-4 bg-blue-50 rounded-xl">
                                            <p className="text-xs text-blue-600 font-medium mb-1">PART OF:</p>
                                            <button
                                                onClick={() => router.push(`/dashboard/assets/${asset.parentAsset!.id}`)}
                                                className="text-blue-700 font-medium hover:underline"
                                            >
                                                {asset.parentAsset.name}
                                            </button>
                                        </div>
                                    )}

                                    <div>
                                        <p className="text-sm font-medium text-slate-700 mb-2">Components ({asset.childAssets.length})</p>
                                        {asset.childAssets.length === 0 ? (
                                            <p className="text-center text-slate-500 py-4">No components</p>
                                        ) : (
                                            <div className="space-y-2">
                                                {asset.childAssets.map(child => (
                                                    <div
                                                        key={child.id}
                                                        onClick={() => router.push(`/dashboard/assets/${child.id}`)}
                                                        className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-slate-100 cursor-pointer"
                                                    >
                                                        <div>
                                                            <p className="font-medium text-slate-900">{child.name}</p>
                                                            <p className="text-xs text-slate-500">{child.type}</p>
                                                        </div>
                                                        <span className={`px-2 py-0.5 text-xs rounded ${STATUS_COLORS[child.status]}`}>{child.status}</span>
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
        </div>
    )
}
