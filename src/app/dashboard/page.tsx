import { prisma } from '@/lib/prisma'
import {
    Ticket, BarChart3, Trophy, Clock, Wrench, Shield, ShieldAlert, Zap,
    DollarSign, Users, FileText, Server, Cpu, Database, MessageSquare,
    History, Globe, Activity, Plus, Box, ShoppingCart, AlertTriangle,
    ClipboardList, CheckSquare, CheckCircle, MapPin
} from 'lucide-react'
import { DashboardRefresh } from '@/components/DashboardRefresh'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import {
    AdminDashboardView,
    ManagerDashboardView,
    TechnicianDashboardView,
    EmployeeDashboardView
} from './DashboardClient'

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
async function getManagerStats(): Promise<ManagerStats & { trendAnalytics: any[] }> {
    const start = performance.now()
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

    // Trend Analytics (Last 7 Days)
    const timelineStart = new Date()
    timelineStart.setDate(timelineStart.getDate() - 6)
    timelineStart.setHours(0, 0, 0, 0)

    const [createdTrend, resolvedTrend] = await Promise.all([
        prisma.ticket.findMany({
            where: { createdAt: { gte: timelineStart } },
            select: { createdAt: true }
        }),
        prisma.ticket.findMany({
            where: { status: 'RESOLVED', updatedAt: { gte: timelineStart } },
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
        trendAnalytics,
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
    recentLogs: {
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
    schedules: {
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
        // Real-time metrics from procurement tables
        prisma.stockRequest.count({ where: { status: 'PENDING' } }).catch(() => 0),
        prisma.replacementRequest.count({ where: { status: 'PENDING' } }).catch(() => 0),
        prisma.purchaseRequest.count({ where: { status: 'PENDING' } }).catch(() => 0),
        prisma.equipmentCheckout.count({ where: { actualReturn: null } }),
        prisma.equipmentCheckout.count({ where: { actualReturn: null, expectedReturn: { lt: new Date() } } }),
        prisma.task.count({ where: { status: { not: 'DONE' } } }),
        prisma.task.count({ where: { status: { not: 'DONE' }, dueDate: { lt: new Date() } } }),
        prisma.systemSettings.findMany().catch(() => []),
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
    // OS module causes 500 errors on Vercel Edge/Serverless functions. Using fallback data.
    const hardware = {
        cpu: { model: 'Vercel Serverless Platform', cores: 8 },
        memory: {
            total: 1024 * 1024 * 1024 * 8, // Dummy 8GB
            free: 1024 * 1024 * 1024 * 4,
            used: 1024 * 1024 * 1024 * 4,
            usagePercentage: 50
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
        recentLogs: recentAuditLogs as any,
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
        schedules: maintenanceSchedules as any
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
        return <AdminDashboardView stats={stats} role={role} />
    } else if (role === 'MANAGER') {
        const stats = await getManagerStats()
        return <ManagerDashboardView stats={stats} />
    } else if (role === 'TECHNICIAN') {
        const data = await getTechnicianData(session.user.id)
        return <TechnicianDashboardView data={data} />
    } else {
        const data = await getEmployeeData(session.user.id)
        return <EmployeeDashboardView data={data} />
    }
}

// UI views have been moved to DashboardClient.tsx to resolve environment-specific runtime errors.
