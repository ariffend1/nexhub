'use client'

import { useState, useEffect } from 'react'
import { Plus, Search, Filter } from 'lucide-react'

interface Asset {
    id: string
    name: string
    brand: string
    type: string
    serialNumber: string
    location: string
    status: string
}

export default function AssetsPage() {
    const [assets, setAssets] = useState<Asset[]>([])
    const [loading, setLoading] = useState(true)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editingAsset, setEditingAsset] = useState<Asset | null>(null)

    useEffect(() => {
        fetchAssets()
    }, [])

    async function fetchAssets() {
        try {
            const res = await fetch('/api/assets')
            const data = await res.json()
            setAssets(data)
        } catch (error) {
            console.error('Failed to fetch assets', error)
        } finally {
            setLoading(false)
        }
    }

    async function handleDelete(id: string) {
        if (!confirm('Are you sure you want to delete this asset?')) return
        await fetch(`/api/assets?id=${id}`, { method: 'DELETE' })
        fetchAssets()
    }

    function handleEdit(asset: Asset) {
        setEditingAsset(asset)
        setIsModalOpen(true)
    }

    function openAddModal() {
        setEditingAsset(null)
        setIsModalOpen(true)
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold text-slate-900">Assets Management</h1>
                <button
                    onClick={openAddModal}
                    className="flex items-center rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 transition-colors"
                >
                    <Plus className="mr-2 h-4 w-4" />
                    Add New Asset
                </button>
            </div>

            {/* Filters & Search */}
            <div className="flex gap-4 rounded-lg bg-white p-4 shadow-sm">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search assets..."
                        className="w-full rounded-md border border-slate-200 pl-10 py-2 text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                </div>
                <button className="flex items-center rounded-md border border-slate-200 px-4 py-2 text-slate-600 hover:bg-slate-50">
                    <Filter className="mr-2 h-4 w-4" />
                    Filter
                </button>
            </div>

            {/* Assets Table */}
            <div className="rounded-lg bg-white shadow-sm overflow-hidden">
                <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Asset Name</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Type</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">S/N</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Location</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-slate-200">
                        {loading ? (
                            <tr><td colSpan={6} className="px-6 py-4 text-center">Loading...</td></tr>
                        ) : assets.length === 0 ? (
                            <tr><td colSpan={6} className="px-6 py-4 text-center text-slate-500">No assets found</td></tr>
                        ) : (
                            assets.map((asset) => (
                                <tr key={asset.id} className="hover:bg-slate-50">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center">
                                            <div className="h-10 w-10 flex-shrink-0 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                                                {asset.name.charAt(0)}
                                            </div>
                                            <div className="ml-4">
                                                <div className="text-sm font-medium text-slate-900">{asset.name}</div>
                                                <div className="text-sm text-slate-500">{asset.brand}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{asset.type}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{asset.serialNumber}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{asset.location}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                      ${asset.status === 'AVAILABLE' ? 'bg-green-100 text-green-800' :
                                                asset.status === 'BROKEN' ? 'bg-red-100 text-red-800' :
                                                    'bg-yellow-100 text-yellow-800'}`}>
                                            {asset.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                        <button onClick={() => handleEdit(asset)} className="text-blue-600 hover:text-blue-900">Edit</button>
                                        <button onClick={() => handleDelete(asset.id)} className="text-red-600 hover:text-red-900">Delete</button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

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

                            if (editingAsset) {
                                await fetch('/api/assets', {
                                    method: 'PUT',
                                    body: JSON.stringify({ ...data, id: editingAsset.id }),
                                })
                            } else {
                                await fetch('/api/assets', {
                                    method: 'POST',
                                    body: JSON.stringify(data),
                                })
                            }

                            setIsModalOpen(false)
                            fetchAssets()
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
                                    <input
                                        name="brand"
                                        defaultValue={editingAsset?.brand}
                                        placeholder="Apple, Dell..."
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Type</label>
                                    <input
                                        name="type"
                                        defaultValue={editingAsset?.type}
                                        placeholder="Laptop, Server..."
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                                    />
                                </div>

                                <div className="col-span-2">
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Serial Number</label>
                                    <input
                                        name="serialNumber"
                                        defaultValue={editingAsset?.serialNumber}
                                        placeholder="S/N: XXXXX-XXXXX"
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none font-mono text-sm"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Location</label>
                                    <input
                                        name="location"
                                        defaultValue={editingAsset?.location}
                                        placeholder="Office 101"
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
                                    <div className="relative">
                                        <select
                                            name="status"
                                            defaultValue={editingAsset?.status}
                                            className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none appearance-none"
                                        >
                                            <option value="AVAILABLE">Available</option>
                                            <option value="IN_USE">In Use</option>
                                            <option value="BROKEN">Broken</option>
                                            <option value="MAINTENANCE">Maintenance</option>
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
        </div>
    )
}
