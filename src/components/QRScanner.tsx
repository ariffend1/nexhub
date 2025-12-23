'use client'

import { useEffect, useRef, useState } from 'react'
import { Camera, XCircle, RefreshCw } from 'lucide-react'

interface QRScannerProps {
    onScan: (result: string) => void
    onError?: (error: string) => void
    width?: number
    height?: number
}

export default function QRScanner({ onScan, onError, width = 300, height = 300 }: QRScannerProps) {
    const [isScanning, setIsScanning] = useState(false)
    const [hasPermission, setHasPermission] = useState<boolean | null>(null)
    const [error, setError] = useState<string | null>(null)
    const scannerRef = useRef<{ stop: () => Promise<void> } | null>(null)
    const containerRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        return () => {
            // Cleanup on unmount
            if (scannerRef.current) {
                try {
                    scannerRef.current.stop()
                } catch {
                    // Ignore cleanup errors
                }
            }
        }
    }, [])

    async function startScanner() {
        setError(null)
        setIsScanning(true)

        try {
            // Dynamically import html5-qrcode to avoid SSR issues
            const { Html5Qrcode } = await import('html5-qrcode')

            const html5QrCode = new Html5Qrcode('qr-reader')
            scannerRef.current = html5QrCode

            await html5QrCode.start(
                { facingMode: 'environment' }, // Use back camera
                {
                    fps: 10,
                    qrbox: { width: 250, height: 250 },
                    aspectRatio: 1.0
                },
                (decodedText) => {
                    // Stop scanner after successful scan
                    html5QrCode.stop().then(() => {
                        setIsScanning(false)
                        onScan(decodedText)
                    }).catch(console.error)
                },
                (errorMessage) => {
                    // Ignore scanning frame errors (normal until QR found)
                    if (errorMessage.includes('No QR code found')) return
                    console.log('QR Error:', errorMessage)
                }
            )

            setHasPermission(true)
        } catch (err: unknown) {
            const errorMessage = err instanceof Error ? err.message : 'Unknown error'
            console.error('Scanner error:', err)
            setIsScanning(false)

            if (errorMessage.includes('NotAllowedError') || (err instanceof Error && err.name === 'NotAllowedError')) {
                setError('Camera permission denied. Please allow camera access.')
                setHasPermission(false)
            } else if (errorMessage.includes('NotFoundError') || (err instanceof Error && err.name === 'NotFoundError')) {
                setError('No camera found on this device.')
            } else {
                setError(errorMessage)
            }

            onError?.(errorMessage)
        }
    }

    async function stopScanner() {
        if (scannerRef.current) {
            try {
                await scannerRef.current.stop()
            } catch {
                // Ignore
            }
        }
        setIsScanning(false)
    }

    return (
        <div className="flex flex-col items-center">
            {/* Scanner Container */}
            <div
                ref={containerRef}
                className="relative bg-black rounded-2xl overflow-hidden"
                style={{ width, height }}
            >
                {!isScanning ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900">
                        <Camera className="w-16 h-16 text-slate-600 mb-4" />
                        <button
                            onClick={startScanner}
                            className="px-6 py-3 bg-purple-600 text-white font-medium rounded-xl hover:bg-purple-700 transition-all flex items-center gap-2"
                        >
                            <Camera className="w-5 h-5" />
                            Start Camera
                        </button>
                    </div>
                ) : (
                    <>
                        {/* Video element container for html5-qrcode */}
                        <div id="qr-reader" style={{ width: '100%', height: '100%' }} />

                        {/* Stop button overlay */}
                        <button
                            onClick={stopScanner}
                            className="absolute top-3 right-3 p-2 bg-red-500/80 text-white rounded-full hover:bg-red-600 transition-colors z-10"
                        >
                            <XCircle className="w-5 h-5" />
                        </button>

                        {/* Scanning indicator */}
                        <div className="absolute bottom-3 left-0 right-0 text-center">
                            <span className="px-3 py-1 bg-black/50 text-white text-sm rounded-full animate-pulse">
                                Point camera at QR code...
                            </span>
                        </div>
                    </>
                )}
            </div>

            {/* Error Display */}
            {error && (
                <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-center max-w-sm">
                    <p className="text-sm">{error}</p>
                    {hasPermission === false && (
                        <button
                            onClick={startScanner}
                            className="mt-2 px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 flex items-center gap-2 mx-auto"
                        >
                            <RefreshCw className="w-4 h-4" />
                            Try Again
                        </button>
                    )}
                </div>
            )}

            {/* Help Text */}
            <p className="mt-4 text-sm text-slate-500 text-center">
                Position the QR code within the camera frame
            </p>
        </div>
    )
}
