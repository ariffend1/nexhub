import { prisma } from '@/lib/prisma'
import { Ticket, BarChart3, Trophy, Clock, Wrench } from 'lucide-react'
import { DashboardRefresh } from '@/components/DashboardRefresh'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'

// --- Data Fetching ---

// --- Types ---

interface DashboardTicket {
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

interface DashboardTask {
    id: string
    title: string
    status: string
    priority: string
    dueDate: Date | null
}

interface ManagerStats {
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
}

interface DashboardPR {
    id: string
    itemName: string
    quantity: number
    requestedBy: { name: string }
    createdAt: Date
}

interface TechnicianData {
    myTickets: DashboardTicket[]
    myTasks: DashboardTask[]
}

interface EmployeeData {
    myTickets: DashboardTicket[]
}

// --- Data Fetching ---
async function getManagerStats(): Promise<ManagerStats> {
    const [
        totalTickets,
        openTickets,
        resolvedTickets,
        totalAssets,
        ticketsByPriority,
        recentTickets,
        techStats,
        pendingRequestsCount,
        recentRequests,
        unverifiedAssets,
        unverifiedInventory
    ] = await Promise.all([
        prisma.ticket.count(),
        prisma.ticket.count({ where: { status: 'OPEN' } }),
        prisma.ticket.count({ where: { status: 'RESOLVED' } }),
        prisma.asset.count(),
        prisma.ticket.groupBy({
            by: ['priority'],
            _count: { priority: true }
        }),
        prisma.ticket.findMany({
            take: 5,
            orderBy: { updatedAt: 'desc' },
            include: {
                reporter: { select: { name: true } },
                assignee: { select: { name: true } }
            }
        }),
        prisma.ticket.groupBy({
            by: ['assigneeId'],
            where: {
                status: 'RESOLVED',
                assigneeId: { not: null }
            },
            _count: { id: true },
            orderBy: { _count: { id: 'desc' } },
            take: 5
        }),
        prisma.purchaseRequest.count({ where: { status: 'PENDING' } }),
        prisma.purchaseRequest.findMany({
            where: { status: 'PENDING' },
            take: 5,
            orderBy: { createdAt: 'desc' },
            include: {
                requestedBy: { select: { name: true } }
            }
        }),
        prisma.asset.count({ where: { isVerified: false } }),
        prisma.inventory.count({ where: { isVerified: false } })
    ])

    // Parallel fetch technician names for performance
    const techIds = techStats.map((s: { assigneeId: string | null }) => s.assigneeId).filter((id: string | null): id is string => id !== null)
    const technicians = await prisma.user.findMany({
        where: { id: { in: techIds } },
        select: { id: true, name: true }
    })

    const technicianPerformance = techStats.map((stat: { assigneeId: string | null; _count: { id: number } }) => {
        const tech = technicians.find((t: { id: string; name: string | null }) => t.id === stat.assigneeId)
        return {
            name: tech?.name || 'Unknown',
            count: stat._count.id
        }
    })

    return {
        totalTickets,
        openTickets,
        resolvedTickets,
        totalAssets,
        unverifiedAssets,
        unverifiedInventory,
        ticketsByPriority: ticketsByPriority as any,

        recentTickets: recentTickets.map((t: any) => ({
            ...t,
            reporter: t.reporter,
            assignee: t.assignee
        })) as DashboardTicket[],
        technicianPerformance,
        pendingRequestsCount,
        recentRequests: recentRequests.map((r: any) => ({
            ...r,
            requestedBy: r.requestedBy
        })) as unknown as DashboardPR[]
    }
}

async function getTechnicianData(userId: string): Promise<TechnicianData> {
    const myTickets = await prisma.ticket.findMany({
        where: {
            assigneeId: userId,
            status: { not: 'CLOSED' }
        },
        orderBy: { updatedAt: 'desc' },
        include: { reporter: { select: { name: true } } }
    })

    const myTasks = await prisma.task.findMany({
        where: {
            assigneeId: userId,
            status: { not: 'DONE' }
        },
        orderBy: { dueDate: 'asc' }
    })

    return {
        myTickets: myTickets.map((t: any) => ({
            ...t,
            reporter: t.reporter
        })) as DashboardTicket[],
        myTasks: myTasks as unknown as DashboardTask[]
    }
}

async function getEmployeeData(userId: string): Promise<EmployeeData> {
    const myTickets = await prisma.ticket.findMany({
        where: { reporterId: userId },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { reporter: { select: { name: true } } }
    })

    return { myTickets: myTickets.map((t: any) => ({ ...t, reporter: t.reporter })) as DashboardTicket[] }
}

// --- Admin Data Fetching ---

import os from 'os'

interface AdminStats {
    systemHealth: {
        dbStatus: boolean
        latency: number
        cpu: {
            model: string
            cores: number
        }
        memory: {
            total: number
            free: number
            used: number
            usagePercentage: number
        }
    }
    assetValuation: number
    unverifiedAssets: number
    unverifiedInventory: number
    userCounts: {
        total: number
        active: number
        byRole: Record<string, number>
    }
    ticketAlerts: {
        open: number
        critical: number
    }
    recentAuditLogs: {
        id: string
        action: string
        details: string
        user: { name: string | null }
        createdAt: Date
    }[]
    // New module stats
    inventoryStats: {
        totalItems: number
        lowStock: number
        outOfStock: number
    }
    chatStats: {
        activeSessions: number
        waitingForHandler: number
    }
    requestStats: {
        stockPending: number
        replacementPending: number
        purchasePending: number
    }
    checkoutStats: {
        active: number
        overdue: number
    }
    taskStats: {
        active: number
        overdue: number
    }
    trendAnalytics: {
        date: string
        created: number
        resolved: number
    }[]
    integrationStatus: {
        telegram: boolean
        whatsapp: boolean
    }
    upcomingMaintenance: {
        id: string
        title: string
        scheduledDate: Date
        asset: { name: string; location: string }
    }[]
}

async function getAdminStats(): Promise<AdminStats> {
    const start = performance.now()

    // 1. Fetch almost everything in parallel
    const [
        dbPing,
        assetAggregate,
        users,
        openTicketsCount,
        criticalTicketsCount,
        recentAuditLogs,
        inventoryTotal,
        inventoryLow,
        inventoryEmpty,
        chatActive,
        chatWaiting,
        stockPending,
        replacementPending,
        purchasePending,
        activeCheckouts,
        overdueCheckouts,
        activeTasks,
        overdueTasks,
        systemSettings,
        unverifiedAssets,
        unverifiedInventory,
        maintenanceSchedules
    ] = await Promise.all([
        prisma.$queryRaw`SELECT 1`.catch(() => null),
        prisma.asset.aggregate({ _sum: { price: true } }),
        prisma.user.findMany({ select: { role: true, isApproved: true } }),
        prisma.ticket.count({ where: { status: 'OPEN' } }),
        prisma.ticket.count({ where: { priority: 'CRITICAL', status: { not: 'CLOSED' } } }),
        prisma.auditLog.findMany({ take: 5, orderBy: { createdAt: 'desc' }, include: { user: { select: { name: true } } } }),
        prisma.inventory.count(),
        prisma.inventory.count({ where: { quantity: { lte: 5, gt: 0 } } }),
        prisma.inventory.count({ where: { quantity: 0 } }),
        prisma.chatSession.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
        prisma.chatSession.count({ where: { status: 'OPEN', handlerId: null } }),
        (prisma as any).stockRequest.count({ where: { status: 'PENDING' } }),
        (prisma as any).replacementRequest.count({ where: { status: 'PENDING' } }),
        (prisma as any).purchaseRequest.count({ where: { status: 'PENDING' } }),
        prisma.equipmentCheckout.count({ where: { actualReturn: null } }),
        prisma.equipmentCheckout.count({ where: { actualReturn: null, expectedReturn: { lt: new Date() } } }),
        prisma.task.count({ where: { status: { not: 'DONE' } } }),
        prisma.task.count({ where: { status: { not: 'DONE' }, dueDate: { lt: new Date() } } }),
        (prisma as any).systemSettings.findMany().catch(() => []),
        prisma.asset.count({ where: { isVerified: false } }),
        prisma.inventory.count({ where: { isVerified: false } }),
        prisma.maintenanceSchedule.findMany({
            where: {
                isActive: true,
                scheduledDate: {
                    gte: new Date(),
                    lte: new Date(new Date().setDate(new Date().getDate() + 7))
                }
            },
            include: {
                asset: { select: { name: true, location: true } }
            },
            orderBy: { scheduledDate: 'asc' },
            take: 5
        })
    ])

    const dbStatus = !!dbPing
    const latency = Math.round(performance.now() - start)

    // 2. Trend Analytics (Last 7 Days) - Optimized range query
    const timelineStart = new Date()
    timelineStart.setDate(timelineStart.getDate() - 6)
    timelineStart.setHours(0, 0, 0, 0)

    const [createdTrend, resolvedTrend] = await Promise.all([
        prisma.ticket.findMany({
            where: { createdAt: { gte: timelineStart } },
            select: { createdAt: true }
        }),
        prisma.ticket.findMany({
            where: { status: 'CLOSED', updatedAt: { gte: timelineStart } },
            select: { updatedAt: true }
        })
    ])

    const last7Days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(timelineStart)
        d.setDate(d.getDate() + i)
        return d
    })

    const trendAnalytics = last7Days.map(date => {
        const dayStart = new Date(date)
        const dayEnd = new Date(date)
        dayEnd.setDate(dayEnd.getDate() + 1)

        return {
            date: date.toLocaleDateString('id-ID', { weekday: 'short' }),
            created: createdTrend.filter(t => t.createdAt >= dayStart && t.createdAt < dayEnd).length,
            resolved: resolvedTrend.filter(t => t.updatedAt! >= dayStart && t.updatedAt! < dayEnd).length
        }
    })

    // 3. Process remaining data
    const hardware = {
        cpu: { model: os.cpus()[0]?.model || 'Unknown', cores: os.cpus().length },
        memory: {
            total: os.totalmem(),
            free: os.freemem(),
            used: os.totalmem() - os.freemem(),
            usagePercentage: Math.round(((os.totalmem() - os.freemem()) / os.totalmem()) * 100)
        }
    }

    const userData = {
        total: users.length,
        active: users.filter(u => u.isApproved).length,
        byRole: users.reduce((acc, user) => {
            acc[user.role] = (acc[user.role] || 0) + 1
            return acc
        }, {} as Record<string, number>)
    }

    const getVal = (key: string) => systemSettings.find((s: any) => s.key === key)?.value === 'true'

    return {
        systemHealth: {
            dbStatus,
            latency,
            cpu: hardware.cpu,
            memory: hardware.memory
        },
        assetValuation: assetAggregate._sum.price ? Number(assetAggregate._sum.price) : 0,
        userCounts: userData,
        ticketAlerts: { open: openTicketsCount, critical: criticalTicketsCount },
        recentAuditLogs: recentAuditLogs as unknown as AdminStats['recentAuditLogs'],
        inventoryStats: { totalItems: inventoryTotal, lowStock: inventoryLow, outOfStock: inventoryEmpty },
        chatStats: { activeSessions: chatActive, waitingForHandler: chatWaiting },
        requestStats: { stockPending, replacementPending, purchasePending },
        checkoutStats: { active: activeCheckouts, overdue: overdueCheckouts },
        taskStats: { active: activeTasks, overdue: overdueTasks },
        unverifiedAssets,
        unverifiedInventory,
        trendAnalytics,
        integrationStatus: {
            telegram: getVal('telegram_enabled'),
            whatsapp: getVal('whatsapp_enabled')
        },
        upcomingMaintenance: maintenanceSchedules
    }
}

// --- Main Page Component ---

export default async function DashboardPage() {
    const session = await getServerSession(authOptions)

    if (!session) {
        redirect('/login')
    }

    const role = session.user.role

    if (role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'ROOT') {
        const stats = await getAdminStats()
        return <AdminDashboard stats={stats} role={role} />
    } else if (role === 'MANAGER') {
        const stats = await getManagerStats()
        return <ManagerDashboard stats={stats} />
    } else if (role === 'TECHNICIAN') {
        const data = await getTechnicianData(session.user.id)
        return <TechnicianDashboard data={data} />
    } else {
        const data = await getEmployeeData(session.user.id)
        return <EmployeeDashboard data={data} />
    }
}

// --- Admin Dashboard View ---

import {
    Shield, ShieldAlert, Zap, DollarSign, Users, FileText, Server, Cpu,
    Database, MessageSquare, History, Globe, Activity, Plus, Box,
    ShoppingCart, AlertTriangle, ClipboardList, CheckSquare, CheckCircle, MapPin
} from 'lucide-react'
import { TicketTrendChart } from '@/components/TicketTrendChart'

function AdminDashboard({ stats, role }: { stats: AdminStats, role: string }) {
    const formatBytes = (bytes: number) => {
        if (bytes === 0) return '0 B'
        const k = 1024
        const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
        const i = Math.floor(Math.log(bytes) / Math.log(k))
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    }

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-900 tracking-tight flex items-center gap-3">
                        <Shield className="w-8 h-8 text-teal-600 dark:text-teal-400" />
                        System Command Center
                    </h1>
                    <p className="text-slate-500 dark:text-slate-600 mt-1">
                        {role === 'ROOT' || role === 'SUPER_ADMIN' ? 'Root Access Granted' : 'Administrator Access'} • {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    {/* Integration Status Badges */}
                    <div className="hidden xl:flex items-center gap-2 mr-2">
                        <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border shadow-sm ${stats.integrationStatus.telegram ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300' : 'bg-slate-50 dark:bg-transparent border-slate-200 dark:border-slate-700 text-slate-400 opacity-60'}`}>
                            <Globe className="w-4 h-4" />
                            <span className="text-[10px] font-bold uppercase tracking-wider">Telegram</span>
                            <div className={`w-1.5 h-1.5 rounded-full ${stats.integrationStatus.telegram ? 'bg-blue-500 animate-pulse' : 'bg-slate-400'}`} />
                        </div>
                        <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border shadow-sm ${stats.integrationStatus.whatsapp ? 'bg-green-50 dark:bg-green-900/30 border-green-200 dark:border-green-800 text-green-700 dark:text-green-300' : 'bg-slate-50 dark:bg-transparent border-slate-200 dark:border-slate-700 text-slate-400 opacity-60'}`}>
                            <MessageSquare className="w-4 h-4" />
                            <span className="text-[10px] font-bold uppercase tracking-wider">WhatsApp</span>
                            <div className={`w-1.5 h-1.5 rounded-full ${stats.integrationStatus.whatsapp ? 'bg-green-500 animate-pulse' : 'bg-slate-400'}`} />
                        </div>
                    </div>

                    <DashboardRefresh />
                    <div className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-white/5 rounded-full border border-slate-200 dark:border-slate-700 shadow-sm">
                        <div className={`w-3 h-3 rounded-full ${stats.systemHealth.dbStatus ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
                        <span className="text-sm font-medium text-slate-600 dark:text-slate-700">
                            Latency: <span className="text-slate-900 dark:text-slate-900">{stats.systemHealth.latency}ms</span>
                        </span>
                    </div>
                </div>
            </div>

            {/* Executive Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Asset Valuation */}
                <div className="bg-white/80 dark:bg-white/5 backdrop-blur-sm rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm relative overflow-hidden group hover:scale-[1.02] transition-all duration-300 hover:shadow-xl hover:border-teal-300 dark:hover:border-teal-800">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <DollarSign className="w-24 h-24 text-teal-600 dark:text-teal-400" />
                    </div>
                    <div className="relative z-10">
                        <div className="flex items-center gap-2 mb-2 text-teal-600 dark:text-teal-400 font-bold text-sm uppercase tracking-wider">
                            <DollarSign className="w-4 h-4" />
                            Asset Valuation
                        </div>
                        <h3 className="text-3xl font-extrabold text-slate-900 dark:text-slate-900">
                            {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(stats.assetValuation)}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-600 mt-1">Total estimated value of registered assets</p>
                    </div>
                </div>

                {/* User Population */}
                <div className="bg-white/80 dark:bg-white/5 backdrop-blur-sm rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm relative overflow-hidden group hover:scale-[1.02] transition-all duration-300 hover:shadow-xl hover:border-blue-300 dark:hover:border-blue-800">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <Users className="w-24 h-24 text-blue-400" />
                    </div>
                    <div className="relative z-10">
                        <div className="flex items-center gap-2 mb-2 text-blue-500 dark:text-blue-400 font-bold text-sm uppercase tracking-wider">
                            <Users className="w-4 h-4" />
                            User Population
                        </div>
                        <div className="flex items-end gap-2">
                            <h3 className="text-3xl font-extrabold text-slate-900 dark:text-slate-900">{stats.userCounts.total}</h3>
                            <span className="text-sm font-medium text-slate-500 dark:text-slate-600 mb-1.5">Users</span>
                        </div>
                        <div className="flex gap-2 mt-2">
                            <span className="text-xs px-2 py-0.5 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-md font-medium">
                                {stats.userCounts.byRole['MANAGER'] || 0} Managers
                            </span>
                            <span className="text-xs px-2 py-0.5 bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded-md font-medium">
                                {stats.userCounts.byRole['TECHNICIAN'] || 0} Techs
                            </span>
                        </div>
                    </div>
                </div>

                {/* Critical Alerts */}
                <div className="bg-white/80 dark:bg-white/5 backdrop-blur-sm rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm relative overflow-hidden group hover:scale-[1.02] transition-all duration-300 hover:shadow-xl hover:border-red-300 dark:hover:border-red-800">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <ShieldAlert className="w-24 h-24 text-red-400" />
                    </div>
                    <div className="relative z-10">
                        <div className="flex items-center gap-2 mb-2 text-red-500 dark:text-red-400 font-bold text-sm uppercase tracking-wider">
                            <ShieldAlert className="w-4 h-4" />
                            Critical Attention
                        </div>
                        <div className="flex items-end gap-2">
                            <h3 className="text-3xl font-extrabold text-slate-900 dark:text-slate-900">{stats.ticketAlerts.critical}</h3>
                            <span className="text-sm font-medium text-slate-500 dark:text-slate-600 mb-1.5">Critical Tickets</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-600 mt-1">
                            {stats.ticketAlerts.open} total open tickets requiring action.
                        </p>
                    </div>
                </div>

                {/* System Status (Enhanced) */}
                <div className="bg-white/80 dark:bg-white/5 backdrop-blur-sm rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm relative overflow-hidden group hover:scale-[1.02] transition-all duration-300 hover:shadow-xl hover:border-slate-300 dark:hover:border-slate-600">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <Server className="w-24 h-24 text-slate-400" />
                    </div>
                    <div className="relative z-10">
                        <div className="flex items-center gap-2 mb-3 text-slate-600 dark:text-slate-600 font-bold text-sm uppercase tracking-wider">
                            <Server className="w-4 h-4" />
                            System Health
                        </div>

                        <div className="space-y-3">
                            {/* CPU */}
                            <div>
                                <div className="flex justify-between text-xs mb-1">
                                    <span className="text-slate-500 dark:text-slate-600 font-medium flex items-center gap-1"><Cpu className="w-3 h-3" /> CPU ({stats.systemHealth.cpu.cores} Cores)</span>
                                </div>
                                <div className="text-xs font-bold text-slate-700 dark:text-slate-700 truncate" title={stats.systemHealth.cpu.model}>
                                    {stats.systemHealth.cpu.model}
                                </div>
                            </div>

                            {/* RAM */}
                            <div>
                                <div className="flex justify-between text-xs mb-1">
                                    <span className="text-slate-500 dark:text-slate-600 font-medium flex items-center gap-1"><Database className="w-3 h-3" /> RAM Usage</span>
                                    <span className={`font-bold ${stats.systemHealth.memory.usagePercentage > 80 ? 'text-red-500' : 'text-slate-700 dark:text-slate-700'}`}>
                                        {stats.systemHealth.memory.usagePercentage}%
                                    </span>
                                </div>
                                <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden">
                                    <div
                                        className={`h-full rounded-full ${stats.systemHealth.memory.usagePercentage > 80 ? 'bg-red-500' : 'bg-teal-500'}`}
                                        style={{ width: `${stats.systemHealth.memory.usagePercentage}%` }}
                                    />
                                </div>
                                <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                                    <span>Used: {formatBytes(stats.systemHealth.memory.used)}</span>
                                    <span>Total: {formatBytes(stats.systemHealth.memory.total)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Dashboard Power-Up Section (Trends & Activity) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Approval Queue Widget - New */}
                {(stats.unverifiedAssets > 0 || stats.unverifiedInventory > 0) && (
                    <div className="lg:col-span-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 animate-pulse hover:animate-none transition-all mb-8">
                        <div className="flex items-center gap-4 text-amber-700 dark:text-amber-300">
                            <div className="p-3 bg-amber-100 dark:bg-amber-800/50 rounded-xl">
                                <ShieldAlert className="w-8 h-8" />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold">Verification Needed</h2>
                                <p className="text-sm font-medium opacity-80">There are new records waiting for your approval before going live.</p>
                            </div>
                        </div>
                        <div className="flex gap-4">
                            {stats.unverifiedAssets > 0 && (
                                <Link href="/dashboard/assets" className="flex items-center gap-3 bg-white dark:bg-white/5 border border-amber-200 dark:border-amber-700 px-5 py-3 rounded-xl hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-colors shadow-sm">
                                    <div className="text-2xl font-black text-amber-500">{stats.unverifiedAssets}</div>
                                    <div className="text-xs font-bold text-slate-600 dark:text-slate-700 uppercase tracking-wider">Pending<br />Assets</div>
                                </Link>
                            )}
                            {stats.unverifiedInventory > 0 && (
                                <Link href="/dashboard/inventory" className="flex items-center gap-3 bg-white dark:bg-white/5 border border-amber-200 dark:border-amber-700 px-5 py-3 rounded-xl hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-colors shadow-sm">
                                    <div className="text-2xl font-black text-amber-500">{stats.unverifiedInventory}</div>
                                    <div className="text-xs font-bold text-slate-600 dark:text-slate-700 uppercase tracking-wider">Pending<br />Inventory</div>
                                </Link>
                            )}
                        </div>
                    </div>
                )}

                {/* Ticket Volume Trends */}
                <div className="lg:col-span-2 bg-white/80 dark:bg-white/5 backdrop-blur-sm rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col hover:shadow-lg transition-all duration-300">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-900 flex items-center gap-2">
                                <Zap className="w-5 h-5 text-amber-400" />
                                Ticket Volume Trends
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-slate-600">Weekly operational performance & resolved capacity</p>
                        </div>
                        <div className="flex gap-4">
                            <div className="flex items-center gap-1.5">
                                <div className="w-3 h-3 rounded-full bg-blue-400" />
                                <span className="text-[10px] font-bold text-slate-600 dark:text-slate-600 uppercase tracking-tighter">New</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <div className="w-3 h-3 rounded-full bg-teal-400" />
                                <span className="text-[10px] font-bold text-slate-600 dark:text-slate-600 uppercase tracking-tighter">Resolved</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex-1 min-h-[300px] w-full mt-4">
                        <TicketTrendChart data={stats.trendAnalytics} />
                    </div>
                </div>

                {/* Maintenance Radar Widget - New */}
                <div className="bg-white/80 dark:bg-white/5 backdrop-blur-sm rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col hover:shadow-lg transition-all duration-300">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-900 flex items-center gap-2">
                            <Wrench className="w-5 h-5 text-orange-400" />
                            Maintenance Radar
                        </h2>
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">Next 7 Days</span>
                    </div>

                    <div className="flex-1 overflow-y-auto max-h-[350px] custom-scrollbar space-y-4">
                        {stats.upcomingMaintenance.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-center py-8 opacity-60">
                                <CheckCircle className="w-12 h-12 text-green-400 mb-2" />
                                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">All Systems Go!</p>
                                <p className="text-xs text-slate-500">No maintenance scheduled for this week.</p>
                            </div>
                        ) : (
                            stats.upcomingMaintenance.map((m) => (
                                <div key={m.id} className="flex gap-3 items-start group">
                                    <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-900/20 text-orange-500 flex items-center justify-center border border-orange-100 dark:border-orange-900/50">
                                        <Clock className="w-5 h-5" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-start">
                                            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate pr-2 group-hover:text-orange-600 transition-colors">
                                                {m.asset.name}
                                            </h4>
                                            <span className="text-[10px] font-medium px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded">
                                                {new Date(m.scheduledDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-500 truncate mb-1">{m.title}</p>
                                        <div className="flex items-center gap-1.5">
                                            <MapPin className="w-3 h-3 text-slate-400" />
                                            <span className="text-[10px] text-slate-500 font-medium truncate">{m.asset.location}</span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Activity History Timeline */}
                <div className="bg-white/80 dark:bg-white/5 backdrop-blur-sm rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col hover:shadow-lg transition-all duration-300">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-900 mb-6 flex items-center gap-2">
                        <History className="w-5 h-5 text-indigo-400" />
                        Activity History
                    </h2>
                    <div className="flex-1 space-y-6 overflow-y-auto max-h-[350px] pr-2 custom-scrollbar">
                        {stats.recentAuditLogs.map((log, idx) => (
                            <div key={log.id} className="relative pl-6 group">
                                {idx !== stats.recentAuditLogs.length - 1 && (
                                    <div className="absolute left-1.5 top-6 bottom-[-24px] w-0.5 bg-slate-100 dark:bg-slate-700 group-hover:bg-indigo-200 dark:group-hover:bg-indigo-800 transition-colors" />
                                )}
                                <div className="absolute left-0 top-1.5 w-3 h-3 rounded-full border-2 border-white dark:border-slate-800 bg-slate-300 dark:bg-slate-600 group-hover:bg-indigo-400 transition-colors shadow-sm" />
                                <div>
                                    <div className="flex justify-between items-start mb-0.5">
                                        <span className="text-xs font-bold text-slate-900 dark:text-slate-800 truncate max-w-[140px] uppercase tracking-wide">{log.action.replace(/_/g, ' ')}</span>
                                        <span className="text-[10px] font-medium text-slate-400 whitespace-nowrap">{new Date(log.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-600 line-clamp-2 leading-relaxed mb-1">
                                        {log.details}
                                    </p>
                                    <div className="flex items-center gap-1.5">
                                        <div className="w-4 h-4 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                                            <Users className="w-2.5 h-2.5 text-slate-400" />
                                        </div>
                                        <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-600">{log.user.name || 'System'}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                    <Link href="/dashboard/audit-logs" className="mt-6 flex items-center justify-center gap-2 py-2 px-4 bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-700 text-xs font-bold rounded-xl transition-all border border-slate-100 dark:border-slate-600">
                        View All Logs
                        <FileText className="w-3.5 h-3.5" />
                    </Link>
                </div>
            </div>

            {/* Operations Overview - New Module Stats */}
            <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-900 mb-4 flex items-center">
                    <Activity className="w-5 h-5 mr-2 text-teal-400" />
                    Operations Overview
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                    {/* Inventory */}
                    <Link href="/dashboard/inventory" className="bg-white/90 dark:bg-white/5 backdrop-blur rounded-xl p-4 border border-slate-200 dark:border-slate-700 shadow-sm hover:border-purple-400 dark:hover:border-purple-700 hover:shadow-xl hover:scale-105 transition-all group duration-300">
                        <div className="flex items-center gap-2 text-purple-500 dark:text-purple-400 mb-2">
                            <Box className="w-5 h-5" />
                            <span className="font-bold text-sm">Inventory</span>
                        </div>
                        <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-900">{stats.inventoryStats.totalItems}</div>
                        <div className="flex gap-2 mt-2">
                            {stats.inventoryStats.lowStock > 0 && (
                                <span className="text-[10px] px-1.5 py-0.5 bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 rounded font-medium">
                                    {stats.inventoryStats.lowStock} Low
                                </span>
                            )}
                            {stats.inventoryStats.outOfStock > 0 && (
                                <span className="text-[10px] px-1.5 py-0.5 bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 rounded font-medium">
                                    {stats.inventoryStats.outOfStock} Empty
                                </span>
                            )}
                        </div>
                    </Link>

                    {/* Chat Sessions */}
                    <Link href="/dashboard/chat" className="bg-white/90 dark:bg-white/5 backdrop-blur rounded-xl p-4 border border-slate-200 dark:border-slate-700 shadow-sm hover:border-blue-400 dark:hover:border-blue-700 hover:shadow-xl hover:scale-105 transition-all group duration-300">
                        <div className="flex items-center gap-2 text-blue-500 dark:text-blue-400 mb-2">
                            <MessageSquare className="w-5 h-5" />
                            <span className="font-bold text-sm">Chat</span>
                        </div>
                        <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-900">{stats.chatStats.activeSessions}</div>
                        {stats.chatStats.waitingForHandler > 0 && (
                            <span className="text-[10px] px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded font-medium">
                                {stats.chatStats.waitingForHandler} Waiting
                            </span>
                        )}
                    </Link>

                    {/* Stock Requests */}
                    <Link href="/dashboard/stock-requests" className="bg-white/90 dark:bg-white/5 backdrop-blur rounded-xl p-4 border border-slate-200 dark:border-slate-700 shadow-sm hover:border-orange-400 dark:hover:border-orange-700 hover:shadow-xl hover:scale-105 transition-all group duration-300">
                        <div className="flex items-center gap-2 text-orange-500 dark:text-orange-400 mb-2">
                            <ShoppingCart className="w-5 h-5" />
                            <span className="font-bold text-sm">Stock Req</span>
                        </div>
                        <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-900">{stats.requestStats.stockPending}</div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-600">Pending</span>
                    </Link>

                    {/* Replacement Requests */}
                    <Link href="/dashboard/replacement-requests" className="bg-white/90 dark:bg-white/5 backdrop-blur rounded-xl p-4 border border-slate-200 dark:border-slate-700 shadow-sm hover:border-amber-400 dark:hover:border-amber-700 hover:shadow-xl hover:scale-105 transition-all group duration-300">
                        <div className="flex items-center gap-2 text-amber-500 dark:text-amber-400 mb-2">
                            <AlertTriangle className="w-5 h-5" />
                            <span className="font-bold text-sm">Replace Req</span>
                        </div>
                        <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-900">{stats.requestStats.replacementPending}</div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-600">Pending</span>
                    </Link>

                    {/* Equipment Checkouts */}
                    <Link href="/dashboard/equipment-checkout" className="bg-white/90 dark:bg-white/5 backdrop-blur rounded-xl p-4 border border-slate-200 dark:border-slate-700 shadow-sm hover:border-teal-400 dark:hover:border-teal-700 hover:shadow-xl hover:scale-105 transition-all group duration-300">
                        <div className="flex items-center gap-2 text-teal-500 dark:text-teal-400 mb-2">
                            <ClipboardList className="w-5 h-5" />
                            <span className="font-bold text-sm">Checkouts</span>
                        </div>
                        <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-900">{stats.checkoutStats.active}</div>
                        {stats.checkoutStats.overdue > 0 && (
                            <span className="text-[10px] px-1.5 py-0.5 bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 rounded font-medium">
                                {stats.checkoutStats.overdue} Overdue
                            </span>
                        )}
                    </Link>

                    {/* Tasks */}
                    <Link href="/dashboard/tasks" className="bg-white/90 dark:bg-white/5 backdrop-blur rounded-xl p-4 border border-slate-200 dark:border-slate-700 shadow-sm hover:border-green-400 dark:hover:border-green-700 hover:shadow-xl hover:scale-105 transition-all group duration-300">
                        <div className="flex items-center gap-2 text-green-500 dark:text-green-400 mb-2">
                            <CheckSquare className="w-5 h-5" />
                            <span className="font-bold text-sm">Tasks</span>
                        </div>
                        <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-900">{stats.taskStats.active}</div>
                        {stats.taskStats.overdue > 0 && (
                            <span className="text-[10px] px-1.5 py-0.5 bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 rounded font-medium">
                                {stats.taskStats.overdue} Overdue
                            </span>
                        )}
                    </Link>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Quick Actions Grid */}
                <div className="lg:col-span-2">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-900 mb-4 flex items-center">
                        <Zap className="w-5 h-5 mr-2 text-yellow-400" />
                        Quick Actions
                    </h2>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <Link href="/dashboard/settings?tab=admin" className="p-4 bg-white dark:bg-white/5 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-blue-400 dark:hover:border-blue-700 hover:shadow-md transition-all group flex flex-col items-center text-center gap-3">
                            <div className="p-3 bg-blue-50 dark:bg-blue-900/40 text-blue-500 dark:text-blue-400 rounded-lg group-hover:scale-110 transition-transform">
                                <Users className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-900 dark:text-slate-900">User Management</h3>
                                <p className="text-xs text-slate-500 dark:text-slate-600 mt-1">Add, edit, or remove users</p>
                            </div>
                        </Link>

                        <Link href="/dashboard/settings?tab=audit" className="p-4 bg-white dark:bg-white/5 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-purple-400 dark:hover:border-purple-700 hover:shadow-md transition-all group flex flex-col items-center text-center gap-3">
                            <div className="p-3 bg-purple-50 dark:bg-purple-900/40 text-purple-500 dark:text-purple-400 rounded-lg group-hover:scale-110 transition-transform">
                                <FileText className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-900 dark:text-slate-900">Audit Logs</h3>
                                <p className="text-xs text-slate-500 dark:text-slate-600 mt-1">View system security logs</p>
                            </div>
                        </Link>

                        <Link href="/dashboard/settings?tab=system" className="p-4 bg-white dark:bg-white/5 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-slate-400 dark:hover:border-slate-600 hover:shadow-md transition-all group flex flex-col items-center text-center gap-3">
                            <div className="p-3 bg-slate-50 dark:bg-slate-700 text-slate-500 dark:text-slate-600 rounded-lg group-hover:scale-110 transition-transform">
                                <Server className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-900 dark:text-slate-900">System Settings</h3>
                                <p className="text-xs text-slate-500 dark:text-slate-600 mt-1">Maintenance & Config</p>
                            </div>
                        </Link>
                    </div>
                </div>

                {/* Security Watch */}
                <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-900 mb-4 flex items-center">
                        <Shield className="w-5 h-5 mr-2 text-slate-400" />
                        Security Watch
                    </h2>
                    <div className="bg-white dark:bg-white/5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                        <div className="divide-y divide-slate-100 dark:divide-slate-700">
                            {stats.recentAuditLogs.length === 0 ? (
                                <div className="p-6 text-center text-slate-500 dark:text-slate-600 text-sm">No recent security events.</div>
                            ) : (
                                stats.recentAuditLogs.slice(0, 5).map((log) => (
                                    <div key={log.id} className="p-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                                        <div className="flex items-start gap-3">
                                            <div className={`mt-0.5 p-1.5 rounded-full ${log.action.includes('DELETE') ? 'bg-red-100 dark:bg-red-900/40 text-red-500' :
                                                log.action.includes('UPDATE') ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-500' :
                                                    'bg-green-100 dark:bg-green-900/40 text-green-500'
                                                }`}>
                                                <Activity className="w-3 h-3" />
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-slate-900 dark:text-slate-900">{log.action}</p>
                                                <p className="text-xs text-slate-500 dark:text-slate-600 mt-0.5 line-clamp-1">{log.details}</p>
                                                <div className="flex items-center gap-2 mt-2">
                                                    <span className="text-[10px] font-medium bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-700 px-1.5 py-0.5 rounded">
                                                        {log.user?.name || 'Unknown'}
                                                    </span>
                                                    <span className="text-[10px] text-slate-400">
                                                        {new Date(log.createdAt).toLocaleTimeString()}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                        <div className="p-3 bg-slate-50 border-t border-slate-100 text-center">
                            <Link href="/dashboard/settings?tab=audit" className="text-xs font-bold text-blue-600 hover:text-blue-700">
                                View All Logs
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

function ManagerDashboard({ stats }: { stats: ManagerStats }) {
    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Dashboard Manajer</h1>
                    <p className="text-slate-500 mt-1">Ringkasan operasional dan performa tim IT.</p>
                </div>
                <DashboardRefresh />
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="Total Tiket" value={stats.totalTickets} icon={Ticket} color="text-blue-600" bg="bg-blue-50" border="border-blue-100" />
                <StatCard title="Masalah Terbuka" value={stats.openTickets} icon={AlertTriangle} color="text-red-600" bg="bg-red-50" border="border-red-100" />
                <StatCard title="Diselesaikan" value={stats.resolvedTickets} icon={CheckCircle} color="text-green-600" bg="bg-green-50" border="border-green-100" />
                <StatCard title="Total Aset" value={stats.totalAssets} icon={Box} color="text-purple-600" bg="bg-purple-50" border="border-purple-100" />
                <StatCard title="Pending Requests" value={stats.pendingRequestsCount} icon={ShoppingCart} color="text-orange-600" bg="bg-orange-50" border="border-orange-100" />
            </div>

            {/* Approval Queue Widget - New for Manager */}
            {(stats.unverifiedAssets > 0 || stats.unverifiedInventory > 0) && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 animate-pulse hover:animate-none transition-all">
                    <div className="flex items-center gap-4 text-amber-700">
                        <div className="p-3 bg-amber-100 rounded-xl">
                            <ShieldAlert className="w-8 h-8" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold">Verifikasi Data Baru</h2>
                            <p className="text-sm font-medium opacity-80">Ada data aset atau inventory baru yang memerlukan persetujuan Anda.</p>
                        </div>
                    </div>
                    <div className="flex gap-4">
                        {stats.unverifiedAssets > 0 && (
                            <Link href="/dashboard/assets" className="flex items-center gap-3 bg-white border border-amber-200 px-5 py-3 rounded-xl hover:bg-amber-100 transition-colors shadow-sm">
                                <div className="text-2xl font-black text-amber-600">{stats.unverifiedAssets}</div>
                                <div className="text-xs font-bold text-slate-600 uppercase tracking-wider">Aset<br />Pending</div>
                            </Link>
                        )}
                        {stats.unverifiedInventory > 0 && (
                            <Link href="/dashboard/inventory" className="flex items-center gap-3 bg-white border border-amber-200 px-5 py-3 rounded-xl hover:bg-amber-100 transition-colors shadow-sm">
                                <div className="text-2xl font-black text-amber-600">{stats.unverifiedInventory}</div>
                                <div className="text-xs font-bold text-slate-600 uppercase tracking-wider">Inventory<br />Pending</div>
                            </Link>
                        )}
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Content Column */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Recent Activity */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-lg font-bold text-slate-900 flex items-center">
                                <Activity className="w-5 h-5 mr-2 text-slate-400" />
                                Aktivitas Terbaru
                            </h2>
                        </div>
                        <div className="space-y-3">
                            {stats.recentTickets.length === 0 ? (
                                <p className="text-slate-500 italic">Belum ada aktivitas.</p>
                            ) : (
                                stats.recentTickets.map((ticket) => (
                                    <div key={ticket.id} className="flex items-center justify-between p-4 bg-white border border-slate-100 rounded-xl hover:border-blue-200 hover:shadow-sm transition-all group">
                                        <div className="flex items-center gap-4">
                                            <div className={`p-2.5 rounded-xl ${ticket.priority === 'CRITICAL' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'}`}>
                                                <Ticket className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h3 className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">{ticket.title}</h3>
                                                <p className="text-xs text-slate-500 mt-0.5">
                                                    {ticket.assignee ? `Ditugaskan ke ${ticket.assignee.name}` : `Dilaporkan oleh ${ticket.reporter.name}`}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <span className={`px-2.5 py-1 text-[10px] font-bold rounded-lg uppercase tracking-wide ${ticket.status === 'OPEN' ? 'bg-blue-100 text-blue-700' :
                                                ticket.status === 'RESOLVED' ? 'bg-green-100 text-green-700' :
                                                    'bg-slate-100 text-slate-700'
                                                }`}>
                                                {ticket.status}
                                            </span>
                                            <p className="text-[10px] text-slate-400 mt-1.5 font-medium">
                                                {new Date(ticket.updatedAt).toLocaleDateString()}
                                            </p>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Pending Purchase Requests */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-lg font-bold text-slate-900 flex items-center">
                                <ShoppingCart className="w-5 h-5 mr-2 text-orange-500" />
                                Permintaan Barang Pending
                            </h2>
                            <Link href="/dashboard/purchase-requests" className="text-sm text-blue-600 hover:text-blue-700 font-medium hover:underline">
                                Kelola
                            </Link>
                        </div>
                        <div className="space-y-3">
                            {stats.recentRequests.length === 0 ? (
                                <p className="text-slate-500 italic">Tidak ada permintaan pending.</p>
                            ) : (
                                stats.recentRequests.map((req) => (
                                    <div key={req.id} className="flex items-center justify-between p-4 bg-orange-50/50 border border-orange-100 rounded-xl hover:border-orange-200 transition-all">
                                        <div className="flex items-center gap-4">
                                            <div className="p-2.5 rounded-xl bg-white text-orange-600 shadow-sm">
                                                <ShoppingCart className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h3 className="font-semibold text-slate-900">{req.itemName} <span className="text-slate-500 text-xs font-normal">(Qty: {req.quantity})</span></h3>
                                                <p className="text-xs text-slate-500 mt-0.5">
                                                    Diminta oleh {req.requestedBy.name}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <span className="px-2.5 py-1 text-[10px] font-bold rounded-lg uppercase tracking-wide bg-orange-100 text-orange-700">
                                                PENDING
                                            </span>
                                            <p className="text-[10px] text-slate-400 mt-1.5 font-medium">
                                                {new Date(req.createdAt).toLocaleDateString()}
                                            </p>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                {/* Sidebar Column */}
                <div className="space-y-8">
                    {/* Priority Distribution */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                        <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center">
                            <BarChart3 className="w-5 h-5 mr-2 text-slate-400" />
                            Statistik Prioritas
                        </h2>
                        <div className="space-y-4">
                            {stats.ticketsByPriority.map((item) => (
                                <div key={item.priority} className="space-y-2">
                                    <div className="flex justify-between text-sm">
                                        <span className={`font-semibold ${item.priority === 'CRITICAL' ? 'text-red-600' :
                                            item.priority === 'HIGH' ? 'text-orange-600' :
                                                'text-slate-700'
                                            }`}>
                                            {item.priority}
                                        </span>
                                        <span className="font-bold text-slate-900">{item._count.priority}</span>
                                    </div>
                                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                        <div
                                            className={`h-full rounded-full ${item.priority === 'CRITICAL' ? 'bg-red-500' :
                                                item.priority === 'HIGH' ? 'bg-orange-500' :
                                                    'bg-blue-500'
                                                }`}
                                            style={{ width: `${(item._count.priority / stats.totalTickets) * 100}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                            {stats.ticketsByPriority.length === 0 && <p className="text-slate-500 text-sm italic">Tidak ada data.</p>}
                        </div>
                    </div>

                    {/* Technician Leaderboard */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                        <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center">
                            <Trophy className="w-5 h-5 mr-2 text-yellow-500" />
                            Teknisi Terbaik
                        </h2>
                        <div className="space-y-4">
                            {stats.technicianPerformance.length === 0 ? (
                                <p className="text-slate-500 text-sm italic">Belum ada tiket selesai.</p>
                            ) : (
                                stats.technicianPerformance.map((tech, index) => (
                                    <div key={index} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shadow-sm ${index === 0 ? 'bg-yellow-100 text-yellow-700' :
                                                index === 1 ? 'bg-slate-200 text-slate-700' :
                                                    'bg-orange-100 text-orange-700'
                                                }`}>
                                                {index + 1}
                                            </div>
                                            <span className="text-sm font-semibold text-slate-700">{tech.name}</span>
                                        </div>
                                        <span className="text-xs font-bold bg-white px-2 py-1 rounded-md border border-slate-200 text-slate-600 shadow-sm">
                                            {tech.count} Selesai
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

function TechnicianDashboard({ data }: { data: TechnicianData }) {
    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Dashboard Teknisi</h1>
                    <p className="text-slate-500 mt-1">Tugas dan Tiket Anda hari ini</p>
                </div>
                <DashboardRefresh />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Active Tickets */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-lg font-bold text-slate-900 flex items-center">
                            <Ticket className="w-5 h-5 mr-2 text-blue-500" />
                            Tiket Aktif ({data.myTickets.length})
                        </h2>
                        <Link href="/dashboard/tickets" className="text-sm text-blue-600 hover:text-blue-700 font-medium hover:underline">
                            Lihat Semua
                        </Link>
                    </div>
                    <div className="space-y-3">
                        {data.myTickets.length === 0 ? (
                            <div className="text-center py-12 text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                                <p>Tidak ada tiket aktif.</p>
                            </div>
                        ) : (
                            data.myTickets.map((ticket) => (
                                <div key={ticket.id} className="p-4 bg-white rounded-xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all group cursor-pointer">
                                    <div className="flex justify-between items-start mb-3">
                                        <span className={`px-2.5 py-1 text-[10px] font-bold rounded-lg uppercase tracking-wide ${ticket.priority === 'CRITICAL' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                                            {ticket.priority}
                                        </span>
                                        <span className="text-[10px] text-slate-400 font-medium bg-slate-50 px-2 py-1 rounded-md">{new Date(ticket.updatedAt).toLocaleDateString()}</span>
                                    </div>
                                    <h3 className="font-bold text-slate-900 mb-1.5 group-hover:text-blue-600 transition-colors">{ticket.title}</h3>
                                    <p className="text-sm text-slate-500 mb-4 line-clamp-2 leading-relaxed">{ticket.description}</p>
                                    <div className="flex items-center justify-between text-xs pt-3 border-t border-slate-100">
                                        <span className="text-slate-500 font-medium">Pelapor: {ticket.reporter.name}</span>
                                        <span className={`font-bold ${ticket.status === 'OPEN' ? 'text-blue-600' : 'text-green-600'}`}>{ticket.status}</span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* My Tasks */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-lg font-bold text-slate-900 flex items-center">
                            <ClipboardList className="w-5 h-5 mr-2 text-purple-500" />
                            Tugas Saya ({data.myTasks.length})
                        </h2>
                        <Link href="/dashboard/tasks" className="text-sm text-blue-600 hover:text-blue-700 font-medium hover:underline">
                            Lihat Semua
                        </Link>
                    </div>
                    <div className="space-y-3">
                        {data.myTasks.length === 0 ? (
                            <div className="text-center py-12 text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                                <p>Tidak ada tugas pending.</p>
                            </div>
                        ) : (
                            data.myTasks.map((task) => (
                                <div key={task.id} className="flex items-center p-4 bg-white rounded-xl border border-slate-200 hover:border-purple-300 transition-all">
                                    <div className={`w-3 h-3 rounded-full mr-4 flex-shrink-0 ${task.priority === 'HIGH' ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]' : 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]'}`} />
                                    <div className="flex-1">
                                        <h3 className="text-sm font-bold text-slate-900">{task.title}</h3>
                                        {task.dueDate && (
                                            <div className="flex items-center mt-1 text-xs text-slate-500 font-medium">
                                                <Clock className="w-3 h-3 mr-1.5" />
                                                {new Date(task.dueDate).toLocaleDateString()}
                                            </div>
                                        )}
                                    </div>
                                    <span className="text-[10px] font-bold px-2.5 py-1 bg-slate-100 border border-slate-200 rounded-lg text-slate-600 uppercase tracking-wide">
                                        {task.status}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

function EmployeeDashboard({ data }: { data: EmployeeData }) {
    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Halo, Apa kabar?</h1>
                    <p className="text-slate-500 mt-1">Laporkan masalah IT atau cek status tiket Anda.</p>
                </div>
                <div className="flex items-center gap-3">
                    <DashboardRefresh />
                    <Link href="/dashboard/tickets" className="px-5 py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 flex items-center shadow-lg shadow-blue-500/30 transition-all hover:-translate-y-0.5">
                        <Plus className="w-5 h-5 mr-2" />
                        Buat Tiket Baru
                    </Link>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
                <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center">
                    <Ticket className="w-6 h-6 mr-3 text-blue-500" />
                    Tiket Saya ({data.myTickets.length})
                </h2>

                {data.myTickets.length === 0 ? (
                    <div className="text-center py-12">
                        <div className="w-16 h-16 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                            <CheckSquare className="w-8 h-8" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">Tidak ada tiket</h3>
                        <p className="text-slate-500 mt-1">Anda belum melaporkan masalah apapun.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {data.myTickets.map((ticket) => (
                            <div key={ticket.id} className="group p-5 bg-white rounded-2xl border border-slate-200 hover:border-blue-400 hover:shadow-lg transition-all cursor-pointer">
                                <div className="flex justify-between items-start mb-4">
                                    <span className={`px-2.5 py-1 text-[10px] font-bold rounded-lg uppercase tracking-wide ${ticket.status === 'RESOLVED' ? 'bg-green-100 text-green-700' :
                                        ticket.status === 'OPEN' ? 'bg-blue-100 text-blue-700' :
                                            'bg-slate-100 text-slate-700'
                                        }`}>
                                        {ticket.status}
                                    </span>
                                    <span className="text-[10px] text-slate-400 font-medium bg-slate-50 px-2 py-1 rounded-md">{new Date(ticket.createdAt).toLocaleDateString()}</span>
                                </div>
                                <h3 className="font-bold text-slate-900 mb-2 group-hover:text-blue-600 transition-colors line-clamp-1">{ticket.title}</h3>
                                <p className="text-sm text-slate-500 line-clamp-2 mb-4 leading-relaxed">{ticket.description}</p>
                                <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
                                    <span className="text-xs text-slate-400 font-mono">#{ticket.id.slice(0, 8)}</span>
                                    <Link href={`/dashboard/tickets?id=${ticket.id}`} className="text-sm font-bold text-blue-600 hover:text-blue-700 flex items-center">
                                        Lihat Detail &rarr;
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

interface StatCardProps {
    title: string
    value: number
    icon: React.ElementType
    color: string
    bg: string
    border: string
}

function StatCard({ title, value, icon: Icon, color, bg, border }: StatCardProps) {
    return (
        <div className={`bg-white rounded-2xl shadow-sm border ${border || 'border-slate-100'} p-6 flex items-center hover:shadow-md transition-all duration-300 group`}>
            <div className={`p-4 rounded-xl ${bg} ${color} transition-all mr-5 group-hover:scale-110`}>
                <Icon className="w-7 h-7" />
            </div>
            <div>
                <p className="text-xs text-slate-500 font-bold mb-1 tracking-wider uppercase">{title}</p>
                <h3 className="text-3xl font-extrabold text-slate-900 tracking-tight">{value}</h3>
            </div>
        </div>
    )
}
