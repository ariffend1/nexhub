'use client'

import { useState, useEffect } from 'react'
import { MapPin, Tag, Activity, Box, ShieldCheck } from 'lucide-react'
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
    updatedAt: string
}

export default function PublicScanPage() {
    const params = useParams()
    const [asset, setAsset] = useState<Asset | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        if (params.id) {
            fetchAsset(params.id as string)
        }
    }, [params.id])

    async function fetchAsset(id: string) {
        try {
            const res = await fetch(`/api/scan/${id}`)
            if (!res.ok) throw new Error('Asset not found or invalid QR code')
            const data = await res.json()
            setAsset(data)
        } catch (err) {
            setError('Failed to load asset details')
        } finally {
            setLoading(false)
        }
    }

    if (loading) return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="animate-pulse flex flex-col items-center">
                <div className="h-12 w-12 bg-slate-200 rounded-full mb-4"></div>
                <div className="h-4 w-32 bg-slate-200 rounded"></div>
            </div>
        </div>
    )

    if (error || !asset) return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="bg-white p-8 rounded-2xl shadow-sm text-center max-w-sm w-full">
                <div className="w-16 h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Box className="w-8 h-8" />
                </div>
                <h1 className="text-xl font-bold text-slate-900 mb-2">Asset Not Found</h1>
                <p className="text-slate-500 mb-6">The QR code you scanned is invalid or the asset has been removed.</p>
                <Link href="/login" className="block w-full py-3 bg-slate-900 text-white rounded-xl font-medium">
                    Go to Login
                </Link>
            </div>
        </div>
    )

    return (
        <div className="min-h-screen bg-slate-50 p-4 md:p-8">
            <div className="max-w-md mx-auto bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100">
                {/* Header */}
                <div className="bg-blue-600 p-8 text-white text-center relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-full bg-white/10 opacity-50 transform -skew-y-12"></div>
                    <Box className="w-16 h-16 mx-auto mb-4 relative z-10 opacity-90" />
                    <h1 className="text-2xl font-bold relative z-10">{asset.name}</h1>
                    <p className="text-blue-100 relative z-10">{asset.brand} {asset.type}</p>
                </div>

                {/* Status Badge */}
                <div className="flex justify-center -mt-4 relative z-20">
                    <span className={`px-6 py-2 rounded-full text-sm font-bold shadow-sm border-4 border-white
                        ${asset.status === 'AVAILABLE' ? 'bg-green-500 text-white' :
                            asset.status === 'BROKEN' ? 'bg-red-500 text-white' :
                                'bg-blue-500 text-white'}`}>
                        {asset.status}
                    </span>
                </div>

                {/* Details */}
                <div className="p-8 space-y-6">
                    <div className="flex items-center p-4 bg-slate-50 rounded-2xl border border-slate-100">
                        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm text-slate-400 mr-4">
                            <Tag className="w-5 h-5" />
                        </div>
                        <div>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Serial Number</p>
                            <p className="font-mono text-slate-900 font-medium">{asset.serialNumber}</p>
                        </div>
                    </div>

                    <div className="flex items-center p-4 bg-slate-50 rounded-2xl border border-slate-100">
                        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm text-slate-400 mr-4">
                            <MapPin className="w-5 h-5" />
                        </div>
                        <div>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Location</p>
                            <p className="text-slate-900 font-medium">{asset.location}</p>
                        </div>
                    </div>

                    <div className="flex items-center p-4 bg-slate-50 rounded-2xl border border-slate-100">
                        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm text-slate-400 mr-4">
                            <Activity className="w-5 h-5" />
                        </div>
                        <div>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Last Updated</p>
                            <p className="text-slate-900 font-medium">{new Date(asset.updatedAt).toLocaleDateString()}</p>
                        </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100">
                        <div className="flex items-center justify-center text-slate-400 text-sm mb-6">
                            <ShieldCheck className="w-4 h-4 mr-1.5" />
                            Verified Asset Property
                        </div>
                        <Link
                            href={`/dashboard/assets/${asset.id}`}
                            className="block w-full py-3.5 bg-slate-900 text-white text-center rounded-xl font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
                        >
                            Login to Manage
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    )
}
