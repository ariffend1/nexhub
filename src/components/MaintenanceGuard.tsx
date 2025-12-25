'use client'

import { useEffect, useState, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'

export default function MaintenanceGuard({ children }: { children: React.ReactNode }) {
    const { data: session } = useSession()
    const router = useRouter()
    const [isMaintenance, setIsMaintenance] = useState(false)
    const [checking, setChecking] = useState(true)

    // Roles allowed to access dashboard during maintenance
    const BYPASS_ROLES = ['ROOT', 'SUPER_ADMIN', 'ADMIN', 'MANAGER']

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

    useEffect(() => {
        if (!checking && isMaintenance) {
            const role = session?.user?.role
            // If user has no role (not loaded yet) or not in bypass list, redirect
            // We wait for session to be available? 'session' might be undefined during loading.
            // If session is undefined but we are in dashboard (protected), we rely on middleware/layout for auth.
            // But if we have a session and role is not allowed, redirect.

            if (session?.user && role && !BYPASS_ROLES.includes(role)) {
                router.push('/maintenance')
            }
        }
    }, [checking, isMaintenance, session, router])

    // If maintenance is active and user should be blocked, hide content to prevent interaction
    const userRole = session?.user?.role
    const shouldBlock = !checking && isMaintenance && session?.user && !BYPASS_ROLES.includes(userRole || '')

    if (shouldBlock) {
        return null // Hide content while redirecting
    }

    // While checking or if allowed, render children
    return <>{children}</>
}
