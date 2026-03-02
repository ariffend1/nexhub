'use client'

import React from 'react'
import {
    Ticket, BarChart3, Trophy, Clock, Wrench, Shield, ShieldAlert, Zap,
    DollarSign, Users, FileText, Server, Cpu, Database, MessageSquare,
    History, Globe, Activity, Plus, Box, ShoppingCart, AlertTriangle,
    ClipboardList, CheckSquare, CheckCircle, MapPin
} from 'lucide-react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import Pusher from 'pusher-js'
import { GlassCard } from '@/components/dashboard/GlassCard'
import { StatHero } from '@/components/dashboard/StatHero'
import { DashboardRefresh } from '@/components/DashboardRefresh'
import { TicketTrendChart } from '@/components/TicketTrendChart'
import { HelpButton } from '@/components/HelpButton'
import { DashboardCustomizeMenu, useDashboardPreferences } from '@/components/dashboard/DashboardCustomizeMenu'

// --- Types ---
export interface DashboardTicket {
    id: string
    title: string
    description: string
    status: string
    priority: string
    createdAt: Date
    updatedAt: Date
    reporter: { name: string | null }
    assignee?: { name: string | null } | null
}

export interface DashboardTask {
    id: string
    title: string
    status: string
    priority: string
    dueDate: Date | null
}

export interface DashboardPR {
    id: string
    itemName: string
    quantity: number
    requestedBy: { name: string }
    createdAt: Date
}

export interface ManagerStats {
    totalTickets: number
    openTickets: number
    resolvedTickets: number
    totalAssets: number
    ticketsByPriority: { priority: string; _count: { priority: number } }[]
    recentTickets: DashboardTicket[]
    technicianPerformance: { name: string; count: number }[]
    pendingRequestsCount: number
    recentRequests: DashboardPR[]
    unverifiedAssets: number
    unverifiedInventory: number
    trendAnalytics: any[]
}

export interface TechnicianData {
    myTickets: DashboardTicket[]
    myTasks: DashboardTask[]
}

export interface EmployeeData {
    myTickets: DashboardTicket[]
}

export interface AdminStats {
    systemHealth: {
        dbStatus: boolean
        latency: number
        cpu: { model: string; cores: number }
        memory: { total: number; free: number; used: number; usagePercentage: number }
    }
    userCounts: { total: number; active: number; byRole: Record<string, number> }
    ticketAlerts: { open: number; critical: number }
    assetValuation: number
    recentLogs: any[]
    unverifiedAssets: number
    unverifiedInventory: number
    trendAnalytics: any[]
    schedules: any[]
}

// --- Helper Functions ---
function formatBytes(bytes: number) {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// --- Custom Hooks ---
function useDashboardRealtime() {
    const router = useRouter()

    useEffect(() => {
        const key = process.env.NEXT_PUBLIC_PUSHER_KEY
        const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER

        if (!key || !cluster) return

        const pusher = new Pusher(key, { cluster })
        const channel = pusher.subscribe('nexhub-dashboard')

        channel.bind('dashboard-update', () => {
            router.refresh()
        })

        return () => {
            channel.unbind_all()
            channel.unsubscribe()
            pusher.disconnect()
        }
    }, [router])
}

// --- Admin Dashboard View ---
export function AdminDashboardView({ stats, role }: { stats: AdminStats, role: string }) {
    useDashboardRealtime()
    const { preferences, updatePreference, resetPreferences, isLoaded } = useDashboardPreferences(role)

    if (!isLoaded) return null // Hide until preferences are loaded to prevent flash of content

    return (
        <div className="space-y-10 pb-20">
            {/* Header / Command Info */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                    <div className="flex items-center gap-3">
                        <motion.h1
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter"
                        >
                            Command Center
                        </motion.h1>
                        <HelpButton pageKey="dashboard" />
                    </div>
                    <div className="flex items-center gap-3 mt-2">
                        <span className="px-3 py-1 bg-indigo-600 text-white text-[10px] font-black rounded-lg uppercase tracking-widest shadow-lg shadow-indigo-500/30">
                            {role} Portal
                        </span>
                        <div className="w-1 h-1 rounded-full bg-slate-300" />
                        <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">System integrity: Optimal</p>
                    </div>
                </div>
                <div className="flex items-center gap-4 bg-slate-100 dark:bg-slate-800/50 p-2 rounded-2xl border border-slate-200 dark:border-slate-700">
                    <DashboardCustomizeMenu
                        role={role}
                        preferences={preferences}
                        updatePreference={updatePreference}
                        resetPreferences={resetPreferences}
                    />
                    <DashboardRefresh />
                    <GlassCard className="!p-3 flex items-center gap-3 bg-white/40 border-slate-200/50">
                        <div className={`w-2.5 h-2.5 rounded-full ${stats?.systemHealth?.dbStatus ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)] animate-pulse' : 'bg-red-500'}`} />
                        <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                            {stats?.systemHealth?.latency ?? 0}ms
                        </span>
                    </GlassCard>
                </div>
            </div>

            {/* Top 4 Stats - Bento Hero */}
            <AnimatePresence>
                {preferences.showAdminHero && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
                    >
                        <StatHero
                            title="Asset Valuation"
                            value={new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(stats.assetValuation)}
                            description="Total estimated value in system"
                            icon={DollarSign}
                            color="teal"
                            delay={0.1}
                        />
                        <StatHero
                            title="Active Users"
                            value={stats.userCounts.total}
                            description={`${stats.userCounts.active} approved & active`}
                            icon={Users}
                            color="blue"
                            delay={0.2}
                        />
                        <StatHero
                            title="Critical Tickets"
                            value={stats.ticketAlerts.critical}
                            description={`${stats.ticketAlerts.open} total open tickets`}
                            icon={ShieldAlert}
                            color="red"
                            delay={0.3}
                        />
                        <StatHero
                            title="System Memory"
                            value={`${stats?.systemHealth?.memory?.usagePercentage ?? 0}%`}
                            description={`${formatBytes(stats?.systemHealth?.memory?.used ?? 0)} of ${formatBytes(stats?.systemHealth?.memory?.total ?? 0)}`}
                            icon={Database}
                            color="indigo"
                            delay={0.4}
                        />
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Verification Alert Bento */}
            <AnimatePresence>
                {(stats.unverifiedAssets > 0 || stats.unverifiedInventory > 0) && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                    >
                        <Link href="/dashboard/admin/users" className="block">
                            <GlassCard className="bg-amber-500/10 border-amber-500/20 hover:bg-amber-500/15 group">
                                <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                                    <div className="flex items-center gap-5">
                                        <div className="p-4 bg-amber-500 text-white rounded-2xl shadow-lg group-hover:rotate-6 transition-transform">
                                            <ShieldAlert className="w-8 h-8" />
                                        </div>
                                        <div>
                                            <h2 className="text-2xl font-black text-amber-900 dark:text-amber-100">Verification Required</h2>
                                            <p className="text-amber-700 dark:text-amber-400 font-medium">New records are pending administrator approval.</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-4">
                                        <div className="px-6 py-3 bg-white/50 backdrop-blur rounded-2xl border border-amber-200 dark:border-amber-800 text-center">
                                            <div className="text-3xl font-black text-amber-600">{stats.unverifiedAssets + stats.unverifiedInventory}</div>
                                            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Records</div>
                                        </div>
                                        <div className="p-4 bg-amber-600 text-white rounded-2xl flex items-center justify-center group-hover:translate-x-2 transition-transform shadow-lg">
                                            <Plus className="w-6 h-6" />
                                        </div>
                                    </div>
                                </div>
                            </GlassCard>
                        </Link>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Visual Trends */}
                <AnimatePresence>
                    {preferences.showAdminTrends && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="lg:col-span-2"
                        >
                            <GlassCard className="h-full flex flex-col" delay={0.5}>
                                <div className="flex justify-between items-start mb-10">
                                    <div>
                                        <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                                            <Activity className="w-6 h-6 text-indigo-500" />
                                            Operational Trends
                                        </h2>
                                        <p className="text-sm text-slate-500 font-medium">Weekly performance and resolution capacity</p>
                                    </div>
                                    <div className="flex gap-4">
                                        <div className="flex items-center gap-2">
                                            <div className="w-3 h-3 rounded-full bg-blue-500" />
                                            <span className="text-[10px] font-bold text-slate-500 uppercase">New</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <div className="w-3 h-3 rounded-full bg-emerald-500" />
                                            <span className="text-[10px] font-bold text-slate-500 uppercase">Resolved</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex-1 min-h-[300px]">
                                    <TicketTrendChart data={stats.trendAnalytics} />
                                </div>
                            </GlassCard>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Maintenance Radar */}
                <AnimatePresence>
                    {preferences.showAdminMaintenance && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                        >
                            <GlassCard delay={0.6}>
                                <div className="flex items-center justify-between mb-8">
                                    <div>
                                        <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                                            <Wrench className="w-6 h-6 text-purple-500" />
                                            Lifecycle
                                        </h2>
                                        <p className="text-xs text-slate-500 font-medium mt-1">Upcoming maintenance windows</p>
                                    </div>
                                    <Link href="/dashboard/maintenance" className="text-[10px] font-black text-indigo-600 uppercase tracking-widest hover:underline">Full Schedule</Link>
                                </div>

                                <div className="space-y-4">
                                    {stats.schedules.length === 0 ? (
                                        <div className="text-center py-12 opacity-50">
                                            <p className="font-bold text-slate-900 dark:text-white">All systems go.</p>
                                        </div>
                                    ) : (
                                        stats.schedules.map((item, idx) => (
                                            <motion.div
                                                key={item.id}
                                                initial={{ opacity: 0, x: 20 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: 0.7 + (idx * 0.1) }}
                                                className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-700 group hover:border-purple-500 transition-all cursor-pointer"
                                            >
                                                <div className="flex justify-between items-start mb-2">
                                                    <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase truncate pr-4">{item.title}</h3>
                                                    <div className="p-1 px-2 bg-purple-500 text-white text-[8px] font-black rounded uppercase">Next Week</div>
                                                </div>
                                                <div className="flex items-center gap-2 text-[10px] font-medium text-slate-500">
                                                    <MapPin className="w-3 h-3" />
                                                    {item?.asset?.location ?? 'Unknown'}
                                                </div>
                                                <div className="mt-3 flex items-center justify-between">
                                                    <span className="text-[10px] font-mono text-slate-400">{item?.asset?.name ?? 'Unknown Asset'}</span>
                                                    <Link href={`/dashboard/maintenance?id=${item.id}`} className="text-[10px] font-black text-purple-600 uppercase group-hover:underline">Verify</Link>
                                                </div>
                                            </motion.div>
                                        ))
                                    )}
                                </div>
                            </GlassCard>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Bottom Row - Audit Stream */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                <AnimatePresence>
                    {preferences.showAdminAudit && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="lg:col-span-3"
                        >
                            <GlassCard delay={0.7}>
                                <div className="flex items-center justify-between mb-10">
                                    <div>
                                        <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                                            <Shield className="w-6 h-6 text-blue-500" />
                                            Security Audit Stream
                                        </h2>
                                        <p className="text-xs text-slate-500 font-medium">Critical system changes and user actions</p>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    {stats.recentLogs.map((log, idx) => (
                                        <motion.div
                                            key={log.id}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: 0.8 + (idx * 0.05) }}
                                            className="flex items-center justify-between p-4 bg-white dark:bg-slate-800/20 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-indigo-500/30 transition-all"
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-black text-slate-400 text-xs">
                                                    {log?.user?.name?.slice(0, 2).toUpperCase() || '??'}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                                                        <span className="text-indigo-600 dark:text-indigo-400">{log?.user?.name || 'System'}</span> {log?.action?.toLowerCase().replace('_', ' ')}
                                                    </p>
                                                    <p className="text-[10px] text-slate-400 font-medium mt-1 uppercase tracking-widest">{(log as any)?.entityType || 'General'} • {log?.createdAt ? new Date(log.createdAt).toLocaleTimeString() : '--:--'}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-4">
                                                <div className="h-2 w-2 rounded-full bg-emerald-500" />
                                                <div className="text-[10px] font-mono text-slate-400 opacity-50">#{log.id.slice(-6)}</div>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            </GlassCard>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className="space-y-8">
                    <AnimatePresence>
                        {preferences.showAdminScale && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                            >
                                <GlassCard className="bg-gradient-to-br from-indigo-600 to-blue-700 text-white border-none shadow-2xl shadow-blue-500/30" delay={0.8}>
                                    <h3 className="text-lg font-black mb-1">Scale NexHub</h3>
                                    <p className="text-blue-100 text-xs font-medium mb-6">Explore the enterprise features</p>
                                    <div className="space-y-3">
                                        {['API Access', 'Custom Roles', 'Adv. Analytics'].map(f => (
                                            <div key={f} className="flex items-center gap-3">
                                                <div className="h-5 w-5 rounded-full bg-white/20 flex items-center justify-center">
                                                    <Zap className="w-3 h-3 text-yellow-300 fill-yellow-300" />
                                                </div>
                                                <span className="text-xs font-black uppercase tracking-widest">{f}</span>
                                            </div>
                                        ))}
                                    </div>
                                    <button className="w-full mt-8 py-4 bg-white text-blue-600 rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl hover:bg-blue-50 transition-all">Upgrade Now</button>
                                </GlassCard>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    )
}

// --- Manager Dashboard View ---
export function ManagerDashboardView({ stats }: { stats: ManagerStats }) {
    useDashboardRealtime()
    const { preferences, updatePreference, resetPreferences, isLoaded } = useDashboardPreferences('MANAGER')

    if (!isLoaded) return null // Hide until preferences are loaded to prevent flash of content

    return (
        <div className="space-y-10 pb-20">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center gap-3 mb-2"
                    >
                        <div className="p-2 bg-blue-500/10 rounded-xl border border-blue-500/20">
                            <BarChart3 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                                Analytics Hub
                            </h1>
                            <HelpButton pageKey="dashboard" />
                        </div>
                    </motion.div>
                    <p className="text-slate-500 dark:text-slate-400 font-medium ml-11">
                        Monitoring IT Performance & Resource Efficiency
                    </p>
                </div>
                <div className="flex items-center gap-4">
                    <DashboardCustomizeMenu
                        role="MANAGER"
                        preferences={preferences}
                        updatePreference={updatePreference}
                        resetPreferences={resetPreferences}
                    />
                    <DashboardRefresh />
                </div>
            </div>

            {/* Top 4 Stats - Bento Hero */}
            <AnimatePresence>
                {preferences.showManagerHero && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
                    >
                        <StatHero
                            title="Total Incidents"
                            value={stats.totalTickets}
                            description="Total reported cases"
                            icon={Ticket}
                            color="blue"
                            delay={0.1}
                        />
                        <StatHero
                            title="Open Issues"
                            value={stats.openTickets}
                            description="Waiting for resolution"
                            icon={AlertTriangle}
                            color="red"
                            delay={0.2}
                        />
                        <StatHero
                            title="Resolved Cases"
                            value={stats.resolvedTickets}
                            description="Successfully fixed"
                            icon={CheckCircle}
                            color="teal"
                            delay={0.3}
                        />
                        <StatHero
                            title="Total Assets"
                            value={stats.totalAssets}
                            description="Managed inventory"
                            icon={Box}
                            color="purple"
                            delay={0.4}
                        />
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Verification Alert Bento (Manager Approval) */}
            <AnimatePresence>
                {(stats.unverifiedAssets > 0 || stats.unverifiedInventory > 0) && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                    >
                        <Link href="/dashboard/inventory/verify" className="block">
                            <GlassCard className="bg-amber-500/10 border-amber-500/20 hover:bg-amber-500/15 group">
                                <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                                    <div className="flex items-center gap-5">
                                        <div className="p-4 bg-amber-500 text-white rounded-2xl shadow-lg group-hover:rotate-6 transition-transform">
                                            <ShieldAlert className="w-8 h-8" />
                                        </div>
                                        <div>
                                            <h2 className="text-2xl font-black text-amber-900 dark:text-amber-100">Verification Pending</h2>
                                            <p className="text-amber-700 dark:text-amber-400 font-medium">Please audit and verify {stats.unverifiedAssets + stats.unverifiedInventory} new asset records.</p>
                                        </div>
                                    </div>
                                    <div className="p-4 bg-amber-600 text-white rounded-2xl flex items-center justify-center group-hover:translate-x-2 transition-transform shadow-lg">
                                        <Plus className="w-6 h-6" />
                                    </div>
                                </div>
                            </GlassCard>
                        </Link>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Visual Trends */}
                <AnimatePresence>
                    {preferences.showManagerTrends && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="lg:col-span-2"
                        >
                            <GlassCard className="h-full flex flex-col" delay={0.5}>
                                <div className="flex justify-between items-start mb-10">
                                    <div>
                                        <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                                            <Activity className="w-6 h-6 text-indigo-500" />
                                            Performance Trends
                                        </h2>
                                        <p className="text-sm text-slate-500 font-medium">Incident lifecycle velocity</p>
                                    </div>
                                </div>
                                <div className="flex-1 min-h-[300px]">
                                    <TicketTrendChart data={stats.trendAnalytics} />
                                </div>
                            </GlassCard>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Sidebar Metrics */}
                <div className="space-y-8">
                    {/* Priority Mix */}
                    <AnimatePresence>
                        {preferences.showManagerPriority && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                            >
                                <GlassCard delay={0.6}>
                                    <h2 className="text-lg font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                                        <BarChart3 className="w-5 h-5 text-indigo-500" />
                                        Incident Mix
                                    </h2>
                                    <div className="space-y-4">
                                        {stats.ticketsByPriority.map((item) => (
                                            <div key={item.priority} className="space-y-2">
                                                <div className="flex justify-between text-xs font-black uppercase tracking-widest">
                                                    <span className={item.priority === 'CRITICAL' ? 'text-red-500' : 'text-slate-500'}>{item.priority}</span>
                                                    <span className="text-slate-900 dark:text-white">{item._count.priority}</span>
                                                </div>
                                                <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                                    <motion.div
                                                        initial={{ width: 0 }}
                                                        animate={{ width: `${(item._count.priority / Math.max(1, stats.totalTickets)) * 100}%` }}
                                                        className={`h-full rounded-full ${item.priority === 'CRITICAL' ? 'bg-red-500' :
                                                            item.priority === 'HIGH' ? 'bg-orange-500' :
                                                                'bg-blue-500'
                                                            }`}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </GlassCard>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Pending PRs */}
                    <AnimatePresence>
                        {preferences.showManagerRequests && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                            >
                                <GlassCard delay={0.7} className="bg-indigo-600 text-white border-none shadow-2xl shadow-indigo-500/40">
                                    <div className="flex justify-between items-start mb-6">
                                        <div>
                                            <h2 className="text-lg font-black flex items-center gap-2">
                                                <Zap className="w-5 h-5 text-yellow-400" />
                                                Procurement
                                            </h2>
                                            <p className="text-[10px] text-indigo-200 font-bold uppercase tracking-widest">{stats.pendingRequestsCount} Pending Approval</p>
                                        </div>
                                        <Link href="/dashboard/purchase-requests" className="p-2 bg-white/10 hover:bg-white/20 rounded-xl transition-colors">
                                            <Plus className="w-4 h-4" />
                                        </Link>
                                    </div>

                                    <div className="space-y-3">
                                        {stats.recentRequests.length === 0 ? (
                                            <div className="text-center py-4 border border-dashed border-indigo-400/50 rounded-xl">
                                                <p className="text-xs text-indigo-200">All requests approved!</p>
                                            </div>
                                        ) : (
                                            stats.recentRequests.map((req, idx) => (
                                                <div key={req.id} className="p-3 bg-white/10 rounded-xl hover:bg-white/20 transition-all group">
                                                    <div className="flex justify-between items-center mb-1">
                                                        <span className="text-xs font-black uppercase truncate max-w-[120px]">{req?.itemName || 'Unknown Item'}</span>
                                                        <span className="text-[10px] font-mono opacity-80">{req?.quantity ?? 0}x</span>
                                                    </div>
                                                    <p className="text-[10px] text-indigo-200">By: {req?.requestedBy?.name || 'System'}</p>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </GlassCard>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Top Performers */}
                    <AnimatePresence>
                        {preferences.showManagerMVP && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                            >
                                <GlassCard delay={0.8} className="bg-gradient-to-br from-teal-500/5 to-blue-500/5 transition-all">
                                    <h2 className="text-lg font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                                        <Trophy className="w-5 h-5 text-yellow-500" />
                                        MVP Squad
                                    </h2>
                                    <div className="space-y-4">
                                        {stats.technicianPerformance.map((tech, index) => (
                                            <div key={index} className="flex items-center justify-between group">
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black ${index === 0 ? 'bg-yellow-500 text-white shadow-lg shadow-yellow-500/20' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                                                        {index + 1}
                                                    </div>
                                                    <span className="text-sm font-bold text-slate-700 dark:text-slate-300 group-hover:text-blue-500 transition-colors">{tech.name}</span>
                                                </div>
                                                <span className="text-[10px] font-black px-2 py-1 bg-teal-500/10 text-teal-600 rounded-md uppercase">{tech.count} Closed</span>
                                            </div>
                                        ))}
                                    </div>
                                </GlassCard>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            {/* Recent Global Activity (Wide) */}
            <AnimatePresence>
                {preferences.showManagerStream && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                    >
                        <GlassCard delay={0.9}>
                            <div className="flex items-center justify-between mb-8">
                                <div>
                                    <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                                        <Activity className="w-6 h-6 text-indigo-500" />
                                        System Health Stream
                                    </h2>
                                    <p className="text-sm text-slate-500 font-medium">Recent resolution flow across all departments</p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                {stats.recentTickets.map((ticket, idx) => (
                                    <motion.div
                                        key={ticket.id}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: 1.0 + (idx * 0.1) }}
                                        className="flex items-center justify-between p-5 bg-white/50 dark:bg-slate-800/40 rounded-3xl border border-slate-100 dark:border-slate-700/50 hover:border-blue-500 transition-all group"
                                    >
                                        <div className="flex items-center gap-5">
                                            <div className={`p-4 rounded-2xl ${ticket.priority === 'CRITICAL' ? 'bg-red-500/10 text-red-600' : 'bg-blue-500/10 text-blue-600'}`}>
                                                <Ticket className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <h3 className="text-base font-black text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors">{ticket?.title || 'Untitled Case'}</h3>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">
                                                    {ticket?.assignee ? `Handled by ${ticket.assignee.name}` : `Reported by ${ticket?.reporter?.name || 'Unknown'}`} • {ticket?.updatedAt ? new Date(ticket.updatedAt).toLocaleDateString() : '--'}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <span className={`px-4 py-1.5 text-[10px] font-black rounded-xl uppercase tracking-widest border ${ticket.status === 'OPEN' ? 'bg-blue-500/10 text-blue-600 border-blue-500/20' :
                                                ticket.status === 'RESOLVED' ? 'bg-teal-500/10 text-teal-600 border-teal-500/20' :
                                                    'bg-slate-500/10 text-slate-400 border-slate-500/20'
                                                }`}>
                                                {ticket.status}
                                            </span>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        </GlassCard>
                    </motion.div>
                )}
            </AnimatePresence>
        </div >
    )
}

// --- Technician Dashboard View ---
export function TechnicianDashboardView({ data }: { data: TechnicianData }) {
    useDashboardRealtime()
    return (
        <div className="space-y-10 pb-20">
            <div className="flex justify-between items-start">
                <div>
                    <div className="flex items-center gap-3">
                        <motion.h1
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-3xl font-black text-slate-900 dark:text-white tracking-tight"
                        >
                            Personal Inbox
                        </motion.h1>
                        <HelpButton pageKey="dashboard" />
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">
                        Your active assignments and daily tasks.
                    </p>
                </div>
                <DashboardRefresh />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Active Tickets */}
                <GlassCard delay={0.2}>
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                                <Ticket className="w-6 h-6 text-blue-500" />
                                Active Tickets
                            </h2>
                            <p className="text-xs text-slate-500 font-medium mt-1">Incidents assigned to you</p>
                        </div>
                        <Link href="/dashboard/tickets" className="text-xs font-black text-blue-500 uppercase tracking-widest hover:underline">View All</Link>
                    </div>

                    <div className="space-y-4">
                        {data.myTickets.length === 0 ? (
                            <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/50 rounded-3xl border border-dashed border-slate-200 dark:border-slate-700">
                                <p className="text-slate-500 font-medium">No active tickets.</p>
                            </div>
                        ) : (
                            data.myTickets.map((ticket, idx) => (
                                <motion.div
                                    key={ticket.id}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.3 + (idx * 0.1) }}
                                    className="p-5 bg-white dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 transition-all group relative overflow-hidden"
                                >
                                    <div className="flex justify-between items-start mb-4">
                                        <span className={`px-2.5 py-1 text-[10px] font-black rounded-lg uppercase tracking-widest ${ticket.priority === 'CRITICAL' ? 'bg-red-500 text-white' : 'bg-blue-500 text-white'
                                            }`}>
                                            {ticket.priority}
                                        </span>
                                        <span className="text-[10px] text-slate-400 font-mono italic">
                                            {new Date(ticket.updatedAt).toLocaleDateString()}
                                        </span>
                                    </div>
                                    <h3 className="font-black text-slate-900 dark:text-white mb-2 group-hover:text-blue-500 transition-colors uppercase text-sm tracking-tight">{ticket.title}</h3>
                                    <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed mb-4">{ticket.description}</p>
                                    <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-700/50">
                                        <span className="text-xs font-bold text-slate-500 truncate max-w-[150px]">From: {ticket.reporter.name}</span>
                                        <span className="text-xs font-black text-blue-500 uppercase tracking-widest">{ticket.status}</span>
                                    </div>
                                </motion.div>
                            ))
                        )}
                    </div>
                </GlassCard>

                {/* My Tasks */}
                <GlassCard delay={0.4}>
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                                <ClipboardList className="w-6 h-6 text-purple-500" />
                                Action Items
                            </h2>
                            <p className="text-xs text-slate-500 font-medium mt-1">Pending tasks and deadlines</p>
                        </div>
                        <Link href="/dashboard/tasks" className="text-xs font-black text-purple-500 uppercase tracking-widest hover:underline">Full List</Link>
                    </div>

                    <div className="space-y-4">
                        {data.myTasks.length === 0 ? (
                            <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/50 rounded-3xl border border-dashed border-slate-200 dark:border-slate-700">
                                <p className="text-slate-500 font-medium">Clear schedule!</p>
                            </div>
                        ) : (
                            data.myTasks.map((task, idx) => (
                                <motion.div
                                    key={task.id}
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.5 + (idx * 0.1) }}
                                    className="flex items-center p-5 bg-white dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-purple-500 transition-all group"
                                >
                                    <div className={`w-4 h-4 rounded-full mr-5 flex-shrink-0 ${task.priority === 'HIGH' ? 'bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.4)]' : 'bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.4)]'
                                        }`} />
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight truncate">{task.title}</h3>
                                        {task.dueDate && (
                                            <div className="flex items-center mt-1.5 text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                                                <Clock className="w-3 h-3 mr-2 text-slate-400" />
                                                Due: {new Date(task.dueDate).toLocaleDateString()}
                                            </div>
                                        )}
                                    </div>
                                    <span className="text-[10px] font-black px-3 py-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-400 uppercase tracking-widest">
                                        {task.status}
                                    </span>
                                </motion.div>
                            ))
                        )}
                    </div>
                </GlassCard>
            </div>
        </div>
    )
}

// --- Employee Dashboard View ---
export function EmployeeDashboardView({ data }: { data: EmployeeData }) {
    useDashboardRealtime()
    return (
        <div className="space-y-10 pb-20">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                    <div className="flex items-center gap-3">
                        <motion.h1
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="text-4xl font-black text-slate-900 dark:text-white tracking-tight"
                        >
                            Support Hub
                        </motion.h1>
                        <HelpButton pageKey="dashboard" />
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">
                        Report issues or track your active support requests.
                    </p>
                </div>
                <div className="flex items-center gap-4">
                    <DashboardRefresh />
                    <Link href="/dashboard/tickets">
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="px-8 py-4 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest flex items-center shadow-2xl shadow-blue-500/40 hover:bg-blue-700 transition-all border-b-4 border-blue-800"
                        >
                            <Plus className="w-6 h-6 mr-3" />
                            New Ticket
                        </motion.button>
                    </Link>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatHero
                    title="Active Tickets"
                    value={data.myTickets.filter(t => t.status !== 'RESOLVED').length}
                    icon={Ticket}
                    color="blue"
                    delay={0.1}
                />
                <StatHero
                    title="Solved Cases"
                    value={data.myTickets.filter(t => t.status === 'RESOLVED').length}
                    icon={CheckCircle}
                    color="teal"
                    delay={0.2}
                />
            </div>

            <GlassCard delay={0.3}>
                <div className="flex items-center justify-between mb-10">
                    <h2 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-3">
                        <div className="p-3 bg-blue-500/10 rounded-2xl">
                            <Ticket className="w-8 h-8 text-blue-500" />
                        </div>
                        My Tickets ({data.myTickets.length})
                    </h2>
                </div>

                {data.myTickets.length === 0 ? (
                    <div className="text-center py-20 bg-slate-50 dark:bg-slate-800/50 rounded-3xl border border-dashed border-slate-200 dark:border-slate-700">
                        <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/40 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
                            <CheckSquare className="w-10 h-10" />
                        </div>
                        <h3 className="text-2xl font-black text-slate-900 dark:text-white">Clear Desk!</h3>
                        <p className="text-slate-500 font-medium mt-2">You haven't reported any issues yet.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {data.myTickets.map((ticket, idx) => (
                            <motion.div
                                key={ticket.id}
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 0.4 + (idx * 0.1) }}
                                className="group p-6 bg-white dark:bg-slate-800/50 rounded-3xl border border-slate-100 dark:border-slate-700 hover:border-blue-500 hover:shadow-2xl hover:shadow-blue-500/10 transition-all relative overflow-hidden"
                            >
                                <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-bl-full -mr-12 -mt-12 group-hover:scale-150 transition-transform" />
                                <div className="flex justify-between items-start mb-6">
                                    <span className={`px-3 py-1.5 text-[10px] font-black rounded-xl uppercase tracking-widest ${ticket.status === 'RESOLVED' ? 'bg-teal-500 text-white' :
                                        ticket.status === 'OPEN' ? 'bg-blue-600 text-white' :
                                            'bg-slate-500 text-white'
                                        }`}>
                                        {ticket.status}
                                    </span>
                                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">{new Date(ticket.createdAt).toLocaleDateString('id-ID')}</span>
                                </div>
                                <h3 className="text-lg font-black text-slate-900 dark:text-white mb-3 group-hover:text-blue-600 transition-colors line-clamp-1">{ticket.title}</h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 mb-6 leading-relaxed">{ticket.description}</p>
                                <div className="pt-6 border-t border-slate-100 dark:border-slate-700/50 flex justify-between items-center">
                                    <span className="text-[10px] font-mono text-slate-400 bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded">#{ticket.id.slice(0, 8)}</span>
                                    <Link href={`/dashboard/tickets?id=${ticket.id}`} className="text-xs font-black text-blue-600 uppercase tracking-widest flex items-center gap-2 hover:gap-3 transition-all">
                                        Details <Plus className="w-4 h-4" />
                                    </Link>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </GlassCard>
        </div>
    )
}
