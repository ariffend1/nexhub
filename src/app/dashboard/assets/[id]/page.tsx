'use client'

import { useState, useEffect } from 'react'
import { ArrowLeft, MapPin, Tag, Activity, Calendar } from 'lucide-react'
import { useParams } from 'next/navigation'
import Link from 'next/link'

interface Asset {
    id: string
    name: string
    brand: string
    type: string
    serialNumber: string
    location: string
    status: string
    createdAt: string
    updatedAt: string
}

export default function AssetDetailPage() {
    const params = useParams()
    const [asset, setAsset] = useState<Asset | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (params.id) {
            fetchAsset(params.id as string)
        }
    }, [params.id])

    async function fetchAsset(id: string) {
        try {
            const res = await fetch(`/api/assets?id=${id}`)
            if (!res.ok) throw new Error('Asset not found')
            const data = await res.json()
            setAsset(data)
        } catch (error) {
            console.error('Failed to fetch asset', error)
            setAsset(null)
        } finally {
            setLoading(false)
        }
    }

    if (loading) return <div className="p-8 text-center">Loading asset details...</div>
    if (!asset) return <div className="p-8 text-center">Asset not found</div>

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <Link href="/dashboard/assets" className="flex items-center text-slate-500 hover:text-blue-600 transition-colors">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Assets
            </Link>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="bg-slate-50/50 p-6 border-b border-slate-100 flex justify-between items-start">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 mb-1">{asset.name}</h1>
                        <p className="text-slate-500 flex items-center">
                            <Tag className="w-4 h-4 mr-1.5" />
                            {asset.brand} {asset.type}
                        </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium 
                        ${asset.status === 'AVAILABLE' ? 'bg-green-100 text-green-700' :
                            asset.status === 'BROKEN' ? 'bg-red-100 text-red-700' :
                                'bg-blue-100 text-blue-700'}`}>
                        {asset.status}
                    </span>
                </div>

                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Serial Number</label>
                        <p className="font-mono text-slate-700 bg-slate-50 p-2 rounded border border-slate-100 inline-block">
                            {asset.serialNumber}
                        </p>
                    </div>

                    <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Location</label>
                        <p className="text-slate-700 flex items-center">
                            <MapPin className="w-4 h-4 mr-2 text-slate-400" />
                            {asset.location}
                        </p>
                    </div>

                    <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Added On</label>
                        <p className="text-slate-700 flex items-center">
                            <Calendar className="w-4 h-4 mr-2 text-slate-400" />
                            {new Date(asset.createdAt).toLocaleDateString()}
                        </p>
                    </div>

                    <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Last Updated</label>
                        <p className="text-slate-700 flex items-center">
                            <Activity className="w-4 h-4 mr-2 text-slate-400" />
                            {new Date(asset.updatedAt).toLocaleDateString()}
                        </p>
                    </div>
                </div>

                <div className="p-6 bg-slate-50 border-t border-slate-100">
                    <button className="w-full py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/30">
                        Report Issue / Maintenance
                    </button>
                </div>
            </div>
        </div>
    )
}
