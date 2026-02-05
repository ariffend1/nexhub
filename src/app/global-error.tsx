'use client'

import { useEffect } from 'react'
import { AlertCircle, RefreshCw } from 'lucide-react'

export default function GlobalError({
    error,
    reset,
}: {
    error: Error & { digest?: string }
    reset: () => void
}) {
    useEffect(() => {
        console.error('Global Error:', error)
    }, [error])

    return (
        <html>
            <body className="bg-slate-50 min-h-screen flex items-center justify-center p-4 font-sans text-slate-900">
                <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-100 p-8 text-center">
                    <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-6 mx-auto">
                        <AlertCircle className="w-8 h-8" />
                    </div>

                    <h2 className="text-2xl font-bold mb-2">Critical System Error</h2>
                    <p className="text-slate-500 mb-6">
                        A critical error has occurred in the application core.
                    </p>

                    <div className="bg-slate-50 p-4 rounded-xl text-left mb-6 overflow-hidden">
                        <p className="font-mono text-xs text-slate-600 break-all">
                            {error.message}
                        </p>
                    </div>

                    <button
                        onClick={() => window.location.reload()}
                        className="w-full flex items-center justify-center px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors"
                    >
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Reload Application
                    </button>
                </div>
            </body>
        </html>
    )
}
