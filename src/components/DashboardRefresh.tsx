'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, useRef } from 'react'
import { RefreshCw } from 'lucide-react'
import { useLanguage } from '@/lib/i18n/LanguageContext'

export function DashboardRefresh() {
    const router = useRouter()
    const { t } = useLanguage()
    const [secondsSinceUpdate, setSecondsSinceUpdate] = useState(0)
    const [isRefreshing, setIsRefreshing] = useState(false)
    const isRefreshingRef = useRef(false)

    // Track time since last update (NO auto-refresh - causes React Error #185)
    useEffect(() => {
        const timer = setInterval(() => {
            setSecondsSinceUpdate((prev) => prev + 1)
        }, 1000)

        return () => clearInterval(timer)
    }, [])

    // Manual refresh handler
    const handleManualRefresh = () => {
        if (isRefreshingRef.current) return
        isRefreshingRef.current = true
        setIsRefreshing(true)
        setSecondsSinceUpdate(0)
        router.refresh()
        setTimeout(() => {
            setIsRefreshing(false)
            isRefreshingRef.current = false
        }, 2000)
    }

    return (
        <button
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2 px-3 py-1.5 bg-white/50 backdrop-blur-sm rounded-full border border-slate-200/60 text-xs font-medium text-slate-500 shadow-sm transition-all hover:bg-white hover:shadow-md cursor-pointer disabled:cursor-wait"
            title="Click to refresh dashboard data"
        >
            <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin text-blue-600' : 'text-slate-400'}`} />
            <span className="tabular-nums">
                {isRefreshing ? t('common.updating') : `${t('common.updated')} ${secondsSinceUpdate}s ${t('common.ago')}`}
            </span>
        </button>
    )
}
