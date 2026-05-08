'use client'

import { useEffect, useRef, useState } from 'react'
import { Html5QrcodeScanner } from 'html5-qrcode'
import { X, Camera, RefreshCw } from 'lucide-react'

interface BarcodeScannerProps {
    onScan: (decodedText: string) => void
    onClose: () => void
}

export function BarcodeScanner({ onScan, onClose }: BarcodeScannerProps) {
    const scannerRef = useRef<Html5QrcodeScanner | null>(null)
    const [scanError, setScanError] = useState<string>('')

    useEffect(() => {
        // Create scanner instance only in browser
        scannerRef.current = new Html5QrcodeScanner(
            "reader",
            {
                fps: 10,
                qrbox: { width: 250, height: 250 },
                aspectRatio: 1.0,
                showTorchButtonIfSupported: true,
                showZoomSliderIfSupported: true,
                defaultZoomValueIfSupported: 2
            },
            /* verbose= */ false
        )

        const onScanSuccess = (decodedText: string, decodedResult: any) => {
            // Once we get a successful scan, call the callback 
            // and optionally close/stop the scanner
            onScan(decodedText)
        }

        const onScanFailure = (error: string) => {
            // Usually just background noise as it tries to find a code
            // We ignore it mostly, but can log if needed mapped to a non-intrusive UI
        }

        scannerRef.current.render(onScanSuccess, onScanFailure)

        // Cleanup on unmount
        return () => {
            if (scannerRef.current) {
                scannerRef.current.clear().catch(error => {
                    console.error("Failed to clear html5QrcodeScanner. ", error)
                })
            }
        }
    }, [onScan])

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Camera className="w-5 h-5 text-slate-600" />
                        <h2 className="font-bold text-slate-800">Scan Barcode / QR</h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-slate-400 hover:text-rose-500 transition-colors p-1 rounded-md hover:bg-rose-50"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-4 bg-black relative flex items-center justify-center">
                    {/* The div where html5-qrcode will render the camera view */}
                    <div id="reader" className="w-full max-w-sm aspect-square mx-auto rounded-xl overflow-hidden [&>*]:!font-sans shadow-inner">
                        {/* It injects its own UI here, we style it mostly via global css overrides 
                               or just accept the default layout it builds */}
                    </div>
                </div>

                <div className="p-4 bg-slate-50 text-center text-sm text-slate-500 flex flex-col items-center gap-2">
                    <p>Point camera at the Barcode or QR Code to read automatically.</p>
                </div>
            </div>
        </div>
    )
}
