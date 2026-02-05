'use client'

import { useEffect } from 'react'
import { AlertTriangle, RefreshCw, Home } from 'lucide-react'
import Link from 'next/link'

export default function Error({
    error,
    reset,
}: {
    error: Error & { digest?: string }
    reset: () => void
}) {
    useEffect(() => {
        // Log the error to an error reporting service
        console.error('Dashboard Error:', error)
    }, [error])

    return (
        <div className="min-h-[600px] flex flex-col items-center justify-center p-6 text-center animate-in fade-in zoom-in duration-300">
            <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mb-6 shadow-sm border border-red-100">
                <AlertTriangle className="w-8 h-8" />
            </div>

            <h2 className="text-2xl font-bold text-slate-900 mb-2">Something went wrong!</h2>
            <p className="text-slate-500 mb-8 max-w-md mx-auto">
                We encountered an unexpected error while loading this page. Our team has been notified.
            </p>

            {/* Error Details (Optional, helpful for dev) */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 mb-8 text-left max-w-lg w-full overflow-hidden">
                <p className="font-mono text-xs text-red-600 break-all">
                    {error.message || 'Unknown error occurred'}
                </p>
                {error.digest && (
                    <p className="font-mono text-xs text-slate-400 mt-2">
                        Digest: {error.digest}
                    </p>
                )}
            </div>

            <div className="flex gap-4">
                <button
                    onClick={reset}
                    className="flex items-center px-5 py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-all hover:scale-105 shadow-lg shadow-blue-500/30"
                >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Try Again
                </button>
                <Link
                    href="/dashboard"
                    className="flex items-center px-5 py-2.5 bg-white text-slate-700 border border-slate-200 rounded-xl font-medium hover:bg-slate-50 transition-all hover:border-slate-300"
                >
                    <Home className="w-4 h-4 mr-2" />
                    Dashboard
                </Link>
            </div>
        </div>
    )
}
