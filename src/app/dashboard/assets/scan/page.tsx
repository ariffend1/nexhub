'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Camera, Search, X, Loader2, ArrowLeft, Keyboard, AlertCircle, CheckCircle, QrCode } from 'lucide-react'
import { HelpButton } from '@/components/HelpButton'

type ScanMode = 'camera' | 'manual'

interface Asset {
    id: string
    name: string
    serialNumber: string
    type: string
    status: string
    location: string | null
}

export default function AssetScanPage() {
    const router = useRouter()
    const [mode, setMode] = useState<ScanMode>('manual')
    const [manualInput, setManualInput] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [found, setFound] = useState<Asset | null>(null)
    const [cameraActive, setCameraActive] = useState(false)
    const videoRef = useRef<HTMLVideoElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const streamRef = useRef<MediaStream | null>(null)
    const scanIntervalRef = useRef<NodeJS.Timeout | null>(null)

    const lookupAsset = useCallback(async (serial: string) => {
        setLoading(true)
        setError(null)
        setFound(null)

        try {
            const res = await fetch(`/api/assets/lookup?serial=${encodeURIComponent(serial)}`)
            const data = await res.json()

            if (res.ok) {
                setFound(data)
                // Auto-redirect after 1.5s
                setTimeout(() => {
                    router.push(`/dashboard/assets/${data.id}`)
                }, 1500)
            } else {
                setError(data.error || 'Asset not found')
            }
        } catch {
            setError('Failed to lookup asset. Check your connection.')
        } finally {
            setLoading(false)
        }
    }, [router])

    const startCamera = useCallback(async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
            })
            if (videoRef.current) {
                videoRef.current.srcObject = stream
                streamRef.current = stream
                setCameraActive(true)
            }
        } catch {
            setError('Camera access denied. Please allow camera permission or use manual input.')
            setMode('manual')
        }
    }, [])

    const stopCamera = useCallback(() => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop())
            streamRef.current = null
        }
        if (scanIntervalRef.current) {
            clearInterval(scanIntervalRef.current)
            scanIntervalRef.current = null
        }
        setCameraActive(false)
    }, [])

    // QR scanning using BarcodeDetector API (if available)
    useEffect(() => {
        if (!cameraActive || !videoRef.current) return

        // Check if BarcodeDetector API is available
        if ('BarcodeDetector' in window) {
            const detector = new (window as unknown as { BarcodeDetector: new (options: { formats: string[] }) => { detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> } }).BarcodeDetector({
                formats: ['qr_code', 'code_128', 'ean_13', 'upc_a', 'code_39']
            })

            scanIntervalRef.current = setInterval(async () => {
                if (!videoRef.current) return
                try {
                    const barcodes = await detector.detect(videoRef.current)
                    if (barcodes.length > 0) {
                        const value = barcodes[0].rawValue
                        if (value) {
                            stopCamera()
                            // Extract serial from URL or use raw value
                            const serial = value.includes('/assets/') ? value.split('/assets/')[1] : value
                            lookupAsset(serial)
                        }
                    }
                } catch {
                    // Ignore detection errors
                }
            }, 500)
        }

        return () => {
            if (scanIntervalRef.current) {
                clearInterval(scanIntervalRef.current)
            }
        }
    }, [cameraActive, stopCamera, lookupAsset])

    useEffect(() => {
        if (mode === 'camera') {
            startCamera()
        } else {
            stopCamera()
        }

        return () => stopCamera()
    }, [mode, startCamera, stopCamera])

    const handleManualSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (manualInput.trim()) {
            lookupAsset(manualInput.trim())
        }
    }

    return (
        <div className="max-w-lg mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center gap-3">
                <button
                    onClick={() => router.back()}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="flex-1">
                    <h1 className="text-xl font-bold text-slate-900 dark:text-white">Scan Asset</h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Scan QR code or enter serial number</p>
                </div>
                <HelpButton pageKey="assets" />
            </div>

            {/* Mode Switcher */}
            <div className="flex bg-slate-100 dark:bg-slate-800 rounded-xl p-1">
                <button
                    onClick={() => setMode('camera')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-semibold transition-all ${mode === 'camera'
                        ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm'
                        : 'text-slate-500 dark:text-slate-400'
                        }`}
                >
                    <Camera className="w-4 h-4" />
                    Camera
                </button>
                <button
                    onClick={() => setMode('manual')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-semibold transition-all ${mode === 'manual'
                        ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm'
                        : 'text-slate-500 dark:text-slate-400'
                        }`}
                >
                    <Keyboard className="w-4 h-4" />
                    Manual
                </button>
            </div>

            {/* Camera View */}
            {mode === 'camera' && (
                <div className="relative rounded-2xl overflow-hidden bg-black aspect-[4/3]">
                    <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                    />
                    <canvas ref={canvasRef} className="hidden" />

                    {/* Scan Overlay */}
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-56 h-56 border-2 border-white/40 rounded-2xl relative">
                            <div className="absolute -top-0.5 -left-0.5 w-8 h-8 border-t-4 border-l-4 border-blue-400 rounded-tl-xl" />
                            <div className="absolute -top-0.5 -right-0.5 w-8 h-8 border-t-4 border-r-4 border-blue-400 rounded-tr-xl" />
                            <div className="absolute -bottom-0.5 -left-0.5 w-8 h-8 border-b-4 border-l-4 border-blue-400 rounded-bl-xl" />
                            <div className="absolute -bottom-0.5 -right-0.5 w-8 h-8 border-b-4 border-r-4 border-blue-400 rounded-br-xl" />
                            {/* Scanning line animation */}
                            <div className="absolute left-2 right-2 h-0.5 bg-gradient-to-r from-transparent via-blue-400 to-transparent animate-scan-line" />
                        </div>
                    </div>

                    {!cameraActive && (
                        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80">
                            <div className="text-center">
                                <Loader2 className="w-8 h-8 text-blue-400 animate-spin mx-auto mb-2" />
                                <p className="text-white text-sm">Starting camera...</p>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Manual Input */}
            {mode === 'manual' && (
                <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
                    <div className="text-center mb-6">
                        <div className="inline-flex p-4 rounded-2xl bg-blue-50 dark:bg-blue-900/30 mb-3">
                            <QrCode className="w-10 h-10 text-blue-500" />
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Enter the asset serial number or barcode
                        </p>
                    </div>
                    <form onSubmit={handleManualSubmit} className="space-y-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input
                                type="text"
                                value={manualInput}
                                onChange={(e) => setManualInput(e.target.value)}
                                placeholder="e.g. AST-2024-001 or serial number"
                                className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 font-mono text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                autoFocus
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={!manualInput.trim() || loading}
                            className="w-full py-3 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] flex items-center justify-center gap-2"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Looking up...
                                </>
                            ) : (
                                <>
                                    <Search className="w-4 h-4" />
                                    Lookup Asset
                                </>
                            )}
                        </button>
                    </form>
                </div>
            )}

            {/* Error */}
            {error && (
                <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
                    <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                    <div>
                        <p className="text-sm font-medium text-red-700 dark:text-red-300">{error}</p>
                        <p className="text-xs text-red-500 dark:text-red-400 mt-1">
                            Double-check the serial number and try again
                        </p>
                    </div>
                    <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-600">
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Found */}
            {found && (
                <div className="flex items-start gap-3 p-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl animate-slide-up">
                    <CheckCircle className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                        <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">{found.name}</p>
                        <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5 font-mono">{found.serialNumber}</p>
                        <div className="flex items-center gap-2 mt-1.5">
                            <span className="text-xs bg-emerald-100 dark:bg-emerald-800 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full">{found.type}</span>
                            <span className="text-xs text-emerald-500 dark:text-emerald-400">{found.location || 'No location'}</span>
                        </div>
                        <p className="text-xs text-emerald-500 dark:text-emerald-400 mt-2 flex items-center gap-1">
                            <Loader2 className="w-3 h-3 animate-spin" />
                            Redirecting to asset detail...
                        </p>
                    </div>
                </div>
            )}
        </div>
    )
}
