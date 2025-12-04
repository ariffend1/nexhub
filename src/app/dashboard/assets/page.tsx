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

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold text-slate-900">Assets Management</h1>
                <button
                    onClick={() => setIsModalOpen(true)}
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
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <button className="text-blue-600 hover:text-blue-900">Edit</button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Add Asset Modal (Simplified) */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 w-full max-w-md">
                        <h2 className="text-xl font-bold mb-4">Add New Asset</h2>
                        <form onSubmit={async (e) => {
                            e.preventDefault()
                            const formData = new FormData(e.currentTarget)
                            const data = Object.fromEntries(formData)
                            await fetch('/api/assets', {
                                method: 'POST',
                                body: JSON.stringify(data),
                            })
                            setIsModalOpen(false)
                            fetchAssets()
                        }}>
                            <div className="space-y-4">
                                <input name="name" placeholder="Asset Name" required className="w-full border p-2 rounded text-slate-900" />
                                <input name="brand" placeholder="Brand" className="w-full border p-2 rounded text-slate-900" />
                                <input name="type" placeholder="Type (Laptop, Server...)" required className="w-full border p-2 rounded text-slate-900" />
                                <input name="serialNumber" placeholder="Serial Number" required className="w-full border p-2 rounded text-slate-900" />
                                <input name="location" placeholder="Location" required className="w-full border p-2 rounded text-slate-900" />
                                <select name="status" className="w-full border p-2 rounded text-slate-900">
                                    <option value="AVAILABLE">Available</option>
                                    <option value="IN_USE">In Use</option>
                                    <option value="BROKEN">Broken</option>
                                    <option value="MAINTENANCE">Maintenance</option>
                                </select>
                            </div>
                            <div className="mt-6 flex justify-end gap-2">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-slate-600">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded">Save</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
