'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { useLanguage } from '@/lib/i18n/LanguageContext'

export function DashboardRefresh() {
    const router = useRouter()
    const { t } = useLanguage()
    const [secondsSinceUpdate, setSecondsSinceUpdate] = useState(0)
    const [isRefreshing, setIsRefreshing] = useState(false)

    // DISABLED: Auto-refresh causing React Error #185 (infinite loop)
    // The router.refresh() resets all client component states, which combined with
    // SSE reconnection logic and Recharts rendering creates cascade re-renders
    // TODO: Implement manual refresh button instead of auto-refresh
    const ENABLE_AUTO_REFRESH = false

    useEffect(() => {
        const timer = setInterval(() => {
            setSecondsSinceUpdate((prev) => {
                if (ENABLE_AUTO_REFRESH && prev >= 30) {
                    setIsRefreshing(true)
                    router.refresh()
                    // Reset refreshing state after a short delay to allow UI to settle
                    setTimeout(() => setIsRefreshing(false), 1500)
                    return 0
                }
                return prev + 1
            })
        }, 1000)

        return () => clearInterval(timer)
    }, [router])

    return (
        <div className="flex items-center gap-2 px-3 py-1.5 bg-white/50 backdrop-blur-sm rounded-full border border-slate-200/60 text-xs font-medium text-slate-500 shadow-sm transition-all hover:bg-white hover:shadow-md cursor-help" title={`Auto-refreshing every 30 seconds`}>
            <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin text-blue-600' : 'text-slate-400'}`} />
            <span className="tabular-nums">
                {isRefreshing ? t('common.updating') : `${t('common.updated')} ${secondsSinceUpdate}s ${t('common.ago')}`}
            </span>
        </div>
    )
}
