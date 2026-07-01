'use client'

import { useState } from 'react'
import { ArrowLeft, Camera, QrCode, Package, CheckCircle, AlertCircle, X, Keyboard } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'

// Dynamic import for QR Scanner (avoid SSR issues)
const QRScanner = dynamic(() => import('@/components/QRScanner'), {
    ssr: false,
    loading: () => <div className="h-[300px] bg-slate-100 rounded-2xl animate-pulse" />
})

interface ScannedAsset {
    id: string
    name: string
    brand: string
    serialNumber: string
    status: string
    type: string
}

export default function ScanPage() {
    const _session = useSession() // For future auth checks
    const router = useRouter()
    const [manualInput, setManualInput] = useState('')
    const [scannedAsset, setScannedAsset] = useState<ScannedAsset | null>(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [selectedAssets, setSelectedAssets] = useState<ScannedAsset[]>([])
    const [scanMode, setScanMode] = useState<'camera' | 'manual'>('camera')

    async function lookupAsset(serialOrId: string) {
        setLoading(true)
        setError('')
        setScannedAsset(null)

        try {
            // Try to find asset by serial number
            const res = await fetch(`/api/assets?serial=${encodeURIComponent(serialOrId)}`)
            const data = await res.json()

            if (Array.isArray(data) && data.length > 0) {
                setScannedAsset(data[0])
            } else if (data.id) {
                // Direct asset returned
                setScannedAsset(data)
            } else {
                setError('Asset not found. Check the serial number and try again.')
            }
        } catch (err) {
            console.error('Lookup failed:', err)
            setError('Failed to lookup asset. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    function handleManualSubmit(e: React.FormEvent) {
        e.preventDefault()
        if (manualInput.trim()) {
            lookupAsset(manualInput.trim())
        }
    }

    function addToCheckout(asset: ScannedAsset) {
        if (selectedAssets.find(a => a.id === asset.id)) {
            setError('Asset already added')
            return
        }
        if (asset.status !== 'AVAILABLE') {
            setError(`Asset is ${asset.status}. Only AVAILABLE assets can be checked out.`)
            return
        }
        setSelectedAssets([...selectedAssets, asset])
        setScannedAsset(null)
        setManualInput('')
        setError('')
    }

    function removeFromCheckout(id: string) {
        setSelectedAssets(selectedAssets.filter(a => a.id !== id))
    }

    async function proceedToCheckout() {
        if (selectedAssets.length === 0) return

        // Store selected assets in session storage and redirect to new checkout
        sessionStorage.setItem('checkoutAssets', JSON.stringify(selectedAssets.map(a => ({
            type: 'asset',
            id: a.id,
            name: a.name,
            serialNumber: a.serialNumber,
            quantity: 1,
            requiresApproval: false
        }))))

        router.push('/dashboard/equipment-checkout/new')
    }

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center gap-4">
                <button
                    onClick={() => router.back()}
                    className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                >
                    <ArrowLeft className="w-5 h-5 text-slate-600" />
                </button>
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Scan Equipment</h1>
                    <p className="text-slate-500">Scan QR code or enter serial number</p>
                </div>
            </div>

            {/* Scanner Area */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                {/* Mode Toggle Tabs */}
                <div className="flex gap-2 mb-6">
                    <button
                        onClick={() => setScanMode('camera')}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-medium transition-all ${scanMode === 'camera'
                            ? 'bg-purple-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                    >
                        <Camera className="w-5 h-5" />
                        Camera Scan
                    </button>
                    <button
                        onClick={() => setScanMode('manual')}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-medium transition-all ${scanMode === 'manual'
                            ? 'bg-purple-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                    >
                        <Keyboard className="w-5 h-5" />
                        Manual Input
                    </button>
                </div>

                {/* Camera Scanner Mode */}
                {scanMode === 'camera' && (
                    <div className="flex justify-center">
                        <QRScanner
                            onScan={(result) => {
                                setManualInput(result)
                                lookupAsset(result)
                            }}
                            onError={(err) => setError(err)}
                            width={320}
                            height={320}
                        />
                    </div>
                )}

                {/* Manual Input Mode */}
                {scanMode === 'manual' && (
                    <>
                        <div className="text-center mb-6">
                            <div className="inline-flex p-4 bg-purple-50 rounded-2xl mb-4">
                                <QrCode className="w-12 h-12 text-purple-600" />
                            </div>
                            <p className="text-slate-600">
                                Enter the asset serial number or ID below
                            </p>
                        </div>
                        <form onSubmit={handleManualSubmit} className="flex gap-3">
                            <input
                                type="text"
                                value={manualInput}
                                onChange={(e) => setManualInput(e.target.value)}
                                placeholder="Enter serial number or asset ID..."
                                className="flex-1 rounded-xl border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none border"
                            />
                            <button
                                type="submit"
                                disabled={loading || !manualInput.trim()}
                                className="px-6 py-3 bg-purple-600 text-white font-medium rounded-xl hover:bg-purple-700 disabled:opacity-50 transition-all"
                            >
                                {loading ? 'Looking up...' : 'Lookup'}
                            </button>
                        </form>
                    </>
                )}

                {/* Error Message */}
                {error && (
                    <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3 text-red-700">
                        <AlertCircle className="w-5 h-5 flex-shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                {/* Scanned Asset Result */}
                {scannedAsset && (
                    <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-xl">
                        <div className="flex items-start justify-between">
                            <div className="flex gap-3">
                                <div className="p-2 bg-green-100 rounded-lg">
                                    <CheckCircle className="w-5 h-5 text-green-600" />
                                </div>
                                <div>
                                    <p className="font-medium text-slate-900">{scannedAsset.name}</p>
                                    <p className="text-sm text-slate-500">{scannedAsset.brand} • {scannedAsset.type}</p>
                                    <p className="text-xs font-mono text-slate-400 mt-1">{scannedAsset.serialNumber}</p>
                                    <span className={`inline-block mt-2 px-2 py-0.5 text-xs rounded font-medium ${scannedAsset.status === 'IN_STORAGE' ? 'bg-green-100 text-green-700' :
                                        scannedAsset.status === 'DEPLOYED' ? 'bg-purple-100 text-purple-700' :
                                            'bg-slate-100 text-slate-700'
                                        }`}>
                                        {scannedAsset.status}
                                    </span>
                                </div>
                            </div>
                            <button
                                onClick={() => addToCheckout(scannedAsset)}
                                disabled={scannedAsset.status !== 'IN_STORAGE'}
                                className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                Add to Checkout
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Selected Assets */}
            {selectedAssets.length > 0 && (
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                    <h3 className="font-bold text-slate-900 mb-4">Selected for Checkout ({selectedAssets.length})</h3>
                    <div className="space-y-3">
                        {selectedAssets.map(asset => (
                            <div key={asset.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                                <div className="flex items-center gap-3">
                                    <Package className="w-5 h-5 text-slate-400" />
                                    <div>
                                        <p className="font-medium text-slate-900">{asset.name}</p>
                                        <p className="text-xs text-slate-500">{asset.serialNumber}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => removeFromCheckout(asset.id)}
                                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>

                    <button
                        onClick={proceedToCheckout}
                        className="w-full mt-4 px-5 py-3 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/30"
                    >
                        <Package className="w-4 h-4 inline mr-2" />
                        Proceed to Checkout ({selectedAssets.length} items)
                    </button>
                </div>
            )}

            {/* Help Text */}
            <div className="text-center text-sm text-slate-500">
                <p>Tip: The QR code contains the asset serial number.</p>
                <p>You can find it on the asset label or in the Assets page.</p>
            </div>
        </div>
    )
}
