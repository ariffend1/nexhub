'use client'

import { useState, useEffect } from 'react'
import { Plus, Search, Filter, QrCode, X, Download, FileSpreadsheet, Upload, Calendar } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { QRCodeCanvas } from 'qrcode.react'
import { exportToExcel, ExportConfigs } from '@/lib/excel-export'
import { HelpButton } from '@/components/HelpButton'
import { SkeletonTable } from '@/components/Skeleton'
import { BarcodeScanner } from '@/components/BarcodeScanner'

interface Asset {
    id: string
    name: string
    brand: string
    type: string
    serialNumber: string
    location: string
    status: string
    isVerified: boolean
    createdAt: string
    purchaseDate?: string
}

export default function AssetsPage() {
    // Force rebuild: Fix dropdown category
    const { data: session, status } = useSession()
    const router = useRouter()
    const [assets, setAssets] = useState<Asset[]>([])
    const [loading, setLoading] = useState(true)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editingAsset, setEditingAsset] = useState<Asset | null>(null)
    const [qrAsset, setQrAsset] = useState<Asset | null>(null)
    const [searchTerm, setSearchTerm] = useState('')
    const [filterStatus, setFilterStatus] = useState('ALL')
    const [showFilterMenu, setShowFilterMenu] = useState(false)
    const [exportEnabled, setExportEnabled] = useState(true)
    const [isExportModalOpen, setIsExportModalOpen] = useState(false)
    const [startDate, setStartDate] = useState('')
    const [endDate, setEndDate] = useState('')
    const [showScanner, setShowScanner] = useState(false)

    useEffect(() => {
        if (status === 'authenticated' && session?.user?.role === 'EMPLOYEE') {
            router.push('/dashboard')
        }
    }, [session, status, router])

    // Master data for dropdowns
    const [brands, setBrands] = useState<{ id: string; name: string }[]>([])
    const [types, setTypes] = useState<{ id: string; name: string }[]>([])
    const [locations, setLocations] = useState<{ id: string; name: string }[]>([])

    useEffect(() => {
        if (status === 'authenticated' && session?.user?.role !== 'EMPLOYEE') {
            fetchAssets()
            fetchMasterData()
            fetchExportSetting()
        }
    }, [status, session])

    async function fetchExportSetting() {
        try {
            const res = await fetch('/api/settings/toggle')
            const data = await res.json()
            setExportEnabled(data['ENABLE_EXPORT'] !== false)
        } catch {
            console.error('Failed to fetch export setting')
        }
    }

    async function fetchMasterData() {
        try {
            const [brandsRes, typesRes, locationsRes] = await Promise.all([
                fetch('/api/master-data?type=BRAND'),
                fetch('/api/master-data?type=ASSET_CATEGORY'),
                fetch('/api/master-data?type=LOCATION')
            ])
            const [brandsData, typesData, locationsData] = await Promise.all([
                brandsRes.json(),
                typesRes.json(),
                locationsRes.json()
            ])
            setBrands(Array.isArray(brandsData) ? brandsData : [])
            setTypes(Array.isArray(typesData) ? typesData : [])
            setLocations(Array.isArray(locationsData) ? locationsData : [])
        } catch (error) {
            console.error('Failed to fetch master data:', error)
        }
    }

    async function fetchAssets() {
        try {
            const res = await fetch('/api/assets')
            const data = await res.json()
            if (Array.isArray(data)) {
                setAssets(data)
            } else {
                console.error('Assets API Error:', data.error)
                setAssets([])
                toast.error('Failed to load assets: ' + (data.error || 'Unknown error'))
            }
        } catch {
            console.error('Failed to fetch assets')
        } finally {
            setLoading(false)
        }
    }

    async function handleDelete(id: string) {
        if (!confirm('Are you sure you want to delete this asset?')) return
        try {
            const res = await fetch(`/api/assets?id=${id}`, { method: 'DELETE' })
            if (res.ok) {
                setAssets(assets.filter(a => a.id !== id))
                toast.success('Asset deleted successfully')
            } else {
                const error = await res.json()
                toast.error(`Failed to delete: ${error.error || 'Unknown error'}`)
            }
        } catch (error) {
            console.error('Failed to delete asset:', error)
            toast.error('Failed to delete asset. Please try again.')
        }
    }

    async function handleApprove(id: string) {
        try {
            const res = await fetch('/api/assets', {
                method: 'PUT',
                body: JSON.stringify({ id, isVerified: true }),
            })
            if (res.ok) {
                setAssets(assets.map(a => a.id === id ? { ...a, isVerified: true } : a))
                toast.success('Asset approved successfully')
            } else {
                toast.error('Failed to approve asset')
            }
        } catch (error) {
            console.error('Failed to approve asset:', error)
            toast.error('Failed to approve asset')
        }
    }

    // Filter assets by search term and status
    const filteredAssets = assets.filter(asset => {
        const matchesSearch = searchTerm === '' ||
            asset.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            asset.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
            asset.serialNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
            asset.location.toLowerCase().includes(searchTerm.toLowerCase())

        const matchesStatus = filterStatus === 'ALL' || asset.status === filterStatus

        return matchesSearch && matchesStatus
    })

    function handleEdit(asset: Asset) {
        setEditingAsset(asset)
        setIsModalOpen(true)
    }

    function openAddModal() {
        setEditingAsset(null)
        setIsModalOpen(true)
    }

    const downloadQR = () => {
        const canvas = document.getElementById('qr-code-canvas') as HTMLCanvasElement
        if (canvas) {
            const pngUrl = canvas.toDataURL('image/png')
            const downloadLink = document.createElement('a')
            downloadLink.href = pngUrl
            downloadLink.download = `QR-${qrAsset?.serialNumber}.png`
            document.body.appendChild(downloadLink)
            downloadLink.click()
            document.body.removeChild(downloadLink)
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Assets Management (v2)</h1>
                    <HelpButton pageKey="assets" />
                </div>
                <p className="text-slate-500 mt-1">Manage hardware and software inventory.</p>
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
                        onClick={() => router.push('/dashboard/assets/import')}
                        className="flex items-center rounded-xl bg-white border border-slate-200 px-4 py-2.5 text-slate-700 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-colors shadow-sm font-medium"
                    >
                        <Upload className="mr-2 h-4 w-4" />
                        Import Assets
                    </button>
                    <button
                        onClick={openAddModal}
                        className="flex items-center rounded-xl bg-blue-600 px-5 py-2.5 text-white font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/30 hover:-translate-y-0.5"
                    >
                        <Plus className="mr-2 h-5 w-5" />
                        Add New Asset
                    </button>
                </div>
            </div>

            {/* Filters & Search */}
            <div className="flex gap-4 rounded-2xl bg-white p-4 shadow-sm border border-slate-100">
                <div className="relative flex-1 flex gap-2">
                    <div className="relative flex-1">
                        <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search assets by name, brand, or serial..."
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
                <div className="relative">
                    <button
                        onClick={() => setShowFilterMenu(!showFilterMenu)}
                        className={`flex items-center rounded-xl border px-5 py-2.5 font-medium transition-all ${filterStatus !== 'ALL' ? 'border-blue-500 bg-blue-50 text-blue-600' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                    >
                        <Filter className="mr-2 h-5 w-5" />
                        {filterStatus === 'ALL' ? 'Filter' : filterStatus}
                    </button>
                    {showFilterMenu && (
                        <div className="absolute right-0 top-full mt-2 w-48 rounded-xl bg-white border border-slate-200 shadow-lg z-10 py-1">
                            {['ALL', 'DRAFT', 'IN_STORAGE', 'DEPLOYED', 'MAINTENANCE', 'RETIRED'].map(status => {
                                const displayStatus = status === 'IN_STORAGE' ? 'In Storage'
                                                    : status === 'DEPLOYED' ? 'Deployed'
                                                    : status === 'ALL' ? 'All Status'
                                                    : status.charAt(0) + status.slice(1).toLowerCase();
                                return (
                                    <button
                                        key={status}
                                        onClick={() => { setFilterStatus(status); setShowFilterMenu(false) }}
                                        className={`w-full px-4 py-2 text-left text-sm hover:bg-slate-50 ${filterStatus === status ? 'bg-blue-50 text-blue-600 font-medium' : 'text-slate-700'}`}
                                    >
                                        {displayStatus}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Assets Table */}
            <div className="rounded-lg bg-white shadow-sm overflow-hidden">
                <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Asset Name</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Type</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Serial Number</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Location</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-slate-200">
                        {loading ? (
                            <SkeletonTable columns={6} rows={8} />
                        ) : filteredAssets.length === 0 ? (
                            <tr><td colSpan={6} className="px-6 py-4 text-center text-slate-500">
                                {searchTerm || filterStatus !== 'ALL' ? 'No assets match your search/filter' : 'No assets found'}
                            </td></tr>
                        ) : (
                            filteredAssets.map((asset) => (
                                <tr
                                    key={asset.id}
                                    className="hover:bg-slate-50 cursor-pointer"
                                    onClick={() => router.push(`/dashboard/assets/${asset.id}`)}
                                >
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex flex-col">
                                            <span className="text-sm font-medium text-slate-900">{asset.name}</span>
                                            <span className="text-xs text-slate-500">{asset.brand}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{asset.type}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-slate-500">{asset.serialNumber}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{asset.location}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                            ${asset.status === 'IN_STORAGE' ? 'bg-emerald-100 text-emerald-800' :
                                                asset.status === 'DEPLOYED' ? 'bg-blue-100 text-blue-800' :
                                                    asset.status === 'MAINTENANCE' ? 'bg-amber-100 text-amber-800' :
                                                        asset.status === 'RETIRED' ? 'bg-rose-100 text-rose-800' :
                                                            'bg-slate-100 text-slate-800'}`}>
                                            {asset.status.replace('_', ' ')}
                                        </span>
                                        {!asset.isVerified && (
                                            <span className="ml-2 px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-amber-100 text-amber-800 animate-pulse">
                                                Waiting Approval
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <div className="flex justify-end gap-2" onClick={e => e.stopPropagation()}>
                                            <button
                                                onClick={() => setQrAsset(asset)}
                                                className="text-slate-400 hover:text-slate-600"
                                                title="View QR Code"
                                            >
                                                <QrCode className="h-4 w-4" />
                                            </button>
                                            {!asset.isVerified && (session?.user?.role === 'MANAGER' || session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN') && (
                                                <button
                                                    onClick={() => handleApprove(asset.id)}
                                                    className="text-amber-600 hover:text-amber-900 font-medium text-xs border border-amber-200 bg-amber-50 px-2 py-0.5 rounded"
                                                >
                                                    Approve
                                                </button>
                                            )}
                                            {(session?.user?.role === 'MANAGER' || session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN') && (
                                                <>
                                                    <button onClick={() => handleEdit(asset)} className="text-blue-600 hover:text-blue-900">Edit</button>
                                                    <button onClick={() => handleDelete(asset.id)} className="text-red-600 hover:text-red-900">Delete</button>
                                                </>
                                            )}
                                            {session?.user?.role === 'TECHNICIAN' && !asset.isVerified && (
                                                <button onClick={() => handleEdit(asset)} className="text-blue-600 hover:text-blue-900">Edit</button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* QR Code Modal */}
            {qrAsset && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-bold text-lg text-slate-800">Asset QR Code</h3>
                            <button onClick={() => setQrAsset(null)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-8 flex flex-col items-center justify-center space-y-6 bg-white">
                            <div className="bg-white p-4 rounded-xl shadow-lg border border-slate-100">
                                <QRCodeCanvas
                                    id="qr-code-canvas"
                                    value={`${typeof window !== 'undefined' ? window.location.origin : ''}/scan/${qrAsset.id}`}
                                    size={200}
                                    level={"H"}
                                    includeMargin={true}
                                />
                            </div>
                            <div className="text-center space-y-1">
                                <p className="font-bold text-xl text-slate-900">{qrAsset.name}</p>
                                <p className="text-sm text-slate-500 font-mono">{qrAsset.serialNumber}</p>
                            </div>
                            <button
                                onClick={downloadQR}
                                className="flex items-center justify-center w-full py-2.5 bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-all font-medium shadow-lg shadow-slate-200"
                            >
                                <Download className="w-4 h-4 mr-2" />
                                Download PNG
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add/Edit Asset Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden transform transition-all">
                        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                            <h2 className="text-xl font-bold text-slate-900">{editingAsset ? 'Edit Asset' : 'Add New Asset'}</h2>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                                <Plus className="w-6 h-6 rotate-45" />
                            </button>
                        </div>

                        <form onSubmit={async (e) => {
                            e.preventDefault()
                            const formData = new FormData(e.currentTarget)
                            const data = Object.fromEntries(formData)

                            let res
                            if (editingAsset) {
                                res = await fetch('/api/assets', {
                                    method: 'PUT',
                                    body: JSON.stringify({ ...data, id: editingAsset.id }),
                                })
                            } else {
                                res = await fetch('/api/assets', {
                                    method: 'POST',
                                    body: JSON.stringify(data),
                                })
                            }

                            if (res.ok) {
                                setIsModalOpen(false)
                                fetchAssets()
                                toast.success(editingAsset ? 'Asset updated' : 'Asset created')
                            } else {
                                toast.error('Failed to save asset')
                            }
                        }} className="p-6 space-y-5">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Asset Name</label>
                                    <input
                                        name="name"
                                        defaultValue={editingAsset?.name}
                                        placeholder="E.g., MacBook Pro M1"
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Brand</label>
                                    <select
                                        name="brand"
                                        defaultValue={editingAsset?.brand || ''}
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                                    >
                                        <option value="">-- Pilih Brand --</option>
                                        {brands.map(b => <option key={b.id} value={b.name}>{b.name}</option>)}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Type</label>
                                    <select
                                        name="type"
                                        defaultValue={editingAsset?.type || ''}
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                                    >
                                        <option value="">-- Pilih Type --</option>
                                        {types.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
                                    </select>
                                </div>

                                <div className="col-span-2">
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5 flex justify-between">
                                        <span>Serial Number</span>
                                        <button
                                            type="button"
                                            onClick={() => setShowScanner(true)}
                                            className="text-blue-600 hover:text-blue-700 text-xs font-semibold flex items-center gap-1"
                                        >
                                            <QrCode className="w-3 h-3" /> Scan Barcode
                                        </button>
                                    </label>
                                    <input
                                        id="serialNumberInput"
                                        name="serialNumber"
                                        defaultValue={editingAsset?.serialNumber}
                                        placeholder="S/N: XXXXX-XXXXX"
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none font-mono text-sm"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Location</label>
                                    <select
                                        name="location"
                                        defaultValue={editingAsset?.location || ''}
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                                    >
                                        <option value="">-- Pilih Lokasi --</option>
                                        {locations.map(l => <option key={l.id} value={l.name}>{l.name}</option>)}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
                                    <div className="relative">
                                        <select
                                            name="status"
                                            defaultValue={editingAsset?.status}
                                            className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none appearance-none"
                                        >
                                            <option value="DRAFT">Draft</option>
                                            <option value="IN_STORAGE">In Storage</option>
                                            <option value="DEPLOYED">Deployed</option>
                                            <option value="MAINTENANCE">Maintenance</option>
                                            <option value="RETIRED">Retired</option>
                                        </select>
                                        <Filter className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                                    </div>
                                </div>
                            </div>

                            <div className="pt-4 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 focus:ring-4 focus:ring-blue-500/20 transition-all shadow-lg shadow-blue-500/30"
                                >
                                    {editingAsset ? 'Save Changes' : 'Add Asset'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Export Filter Modal */}
            {isExportModalOpen && (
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
                                Unfiltered export includes {assets.length} items. Applying dates will filter by creation time.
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
                                        let filtered = assets
                                        if (startDate) {
                                            filtered = filtered.filter(a => new Date(a.createdAt) >= new Date(startDate))
                                        }
                                        if (endDate) {
                                            // Add 1 day to include the end date fully
                                            const end = new Date(endDate)
                                            end.setDate(end.getDate() + 1)
                                            filtered = filtered.filter(a => new Date(a.createdAt) < end)
                                        }

                                        const exportData = filtered.map(a => ({
                                            name: a.name,
                                            brand: a.brand,
                                            type: a.type,
                                            serialNumber: a.serialNumber,
                                            location: a.location,
                                            status: a.status,
                                            created_at: new Date(a.createdAt).toLocaleDateString()
                                        }))

                                        try {
                                            await exportToExcel(exportData, ExportConfigs.assets)
                                            toast.success('Assets exported successfully')
                                        } catch (error) {
                                            console.error('Export failed', error)
                                            toast.error('Failed to export assets')
                                        } finally {
                                            setIsExportModalOpen(false)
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
            )}

            {showScanner && (
                <BarcodeScanner
                    onClose={() => setShowScanner(false)}
                    onScan={(decodedText) => {
                        setShowScanner(false);

                        // Try to auto fill the input if it exists
                        const snInput = document.getElementById('serialNumberInput') as HTMLInputElement;
                        if (snInput) {
                            snInput.value = decodedText;
                            toast.success(`Barcode scanned: ${decodedText}`);
                        } else {
                            // If they scanned from outside modal, search instead
                            setSearchTerm(decodedText);
                            toast.info(`Searching for: ${decodedText}`);
                        }
                    }}
                />
            )}
        </div>
    )
}
