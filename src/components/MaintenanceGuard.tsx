'use client'

import { useEffect, useState, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { AlertTriangle } from 'lucide-react'

export default function MaintenanceGuard({ children }: { children: React.ReactNode }) {
    const { data: session } = useSession()
    const [isMaintenance, setIsMaintenance] = useState(false)
    const [checking, setChecking] = useState(true)

    const checkMaintenance = useCallback(async () => {
        try {
            const res = await fetch('/api/settings/maintenance')
            const data = await res.json()
            setIsMaintenance(data.enabled)
        } catch (err) {
            console.error('Failed to check maintenance status', err)
        } finally {
            setChecking(false)
        }
    }, [])

    useEffect(() => {
         
        checkMaintenance()
        // Poll every minute to check status changes
        const interval = setInterval(checkMaintenance, 60000)
        return () => clearInterval(interval)
    }, [checkMaintenance])

    if (checking) return <>{children}</> // Don't block while checking initially to avoid flash

    if (isMaintenance && session?.user?.role !== 'MANAGER') {
        return (
            <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
                <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center border border-slate-100">
                    <div className="w-20 h-20 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <AlertTriangle className="w-10 h-10 text-yellow-600" />
                    </div>
                    <h1 className="text-2xl font-bold text-slate-900 mb-2">Under Maintenance</h1>
                    <p className="text-slate-500 mb-6">
                        The system is currently undergoing scheduled maintenance. Please check back later.
                    </p>
                    <div className="text-xs text-slate-400">
                        Contact support if this persists.
                    </div>
                </div>
            </div>
        )
    }

    return <>{children}</>
}

