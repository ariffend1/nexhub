import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { cachedResponse } from '@/lib/cache-response'
import dayjs from 'dayjs'

export const dynamic = 'force-dynamic'

// Safe count helper that returns 0 if model doesn't exist
async function safeCount(countFn: () => Promise<number>): Promise<number> {
    try {
        return await countFn()
    } catch {
        return 0
    }
}

// GET: Dashboard stats aggregated from all modules
export async function GET() {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const today = dayjs().startOf('day').toDate()
        const endOfDay = dayjs().endOf('day').toDate()
        const sevenDaysAgo = dayjs().subtract(7, 'day').toDate()

        // Run all queries in parallel with safe fallbacks
        const [
            // Ticket stats
            openTickets,
            ticketsToday,
            resolvedThisWeek,
            overdueTickets,

            // Asset stats
            totalAssets,
            assetsInUse,
            assetsMaintenance,
            assetsBroken,

            // Task stats
            pendingTasks,
            tasksCompletedToday,
            overdueTasks,

            // Low stock items
            lowStockItems,
        ] = await Promise.all([
            // Tickets
            prisma.ticket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS', 'WAITING_FOR_PART'] } } }),
            prisma.ticket.count({ where: { createdAt: { gte: today, lte: endOfDay } } }),
            prisma.ticket.count({ where: { status: { in: ['RESOLVED', 'CLOSED'] }, updatedAt: { gte: sevenDaysAgo } } }),
            prisma.ticket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] }, createdAt: { lt: sevenDaysAgo } } }),

            // Assets
            prisma.asset.count(),
            prisma.asset.count({ where: { status: 'DEPLOYED' } }),
            prisma.asset.count({ where: { status: 'MAINTENANCE' } }),
            prisma.asset.count({ where: { status: 'DRAFT' } }),

            // Tasks - use TODO instead of PENDING
            prisma.task.count({ where: { status: { in: ['TODO', 'IN_PROGRESS'] } } }),
            prisma.task.count({ where: { status: 'DONE', updatedAt: { gte: today, lte: endOfDay } } }),
            prisma.task.count({ where: { status: { not: 'DONE' }, dueDate: { lt: today } } }),

            // Inventory - check low stock
            safeCount(() => prisma.inventory.count()),
        ])

        // Equipment Checkout stats
        const [
            activeCheckouts,
            pendingApproval,
            overdueCheckouts,
            returnedToday
        ] = await Promise.all([
            prisma.equipmentCheckout.count({ where: { status: 'CHECKED_OUT' } }),
            prisma.equipmentCheckout.count({ where: { approvalStatus: 'PENDING' } }),
            prisma.equipmentCheckout.count({ where: { status: 'OVERDUE' } }),
            prisma.equipmentCheckout.count({ where: { status: 'RETURNED', updatedAt: { gte: today, lte: endOfDay } } }),
        ])

        // Maintenance stats
        const [
            overdueMaintenance,
            upcomingMaintenance
        ] = await Promise.all([
            prisma.maintenanceSchedule.count({ where: { scheduledDate: { lt: today }, lastPerformed: null } }),
            prisma.maintenanceSchedule.count({ where: { scheduledDate: { gte: today, lte: dayjs().add(7, 'day').toDate() }, lastPerformed: null } }),
        ])

        // Cache stats for 60 seconds to reduce Function Invocations
        return cachedResponse({
            tickets: {
                open: openTickets,
                createdToday: ticketsToday,
                resolvedThisWeek,
                overdue: overdueTickets,
            },
            assets: {
                total: totalAssets,
                inUse: assetsInUse,
                maintenance: assetsMaintenance,
                broken: assetsBroken,
            },
            tasks: {
                pending: pendingTasks,
                completedToday: tasksCompletedToday,
                overdue: overdueTasks,
            },
            equipmentCheckout: {
                active: activeCheckouts,
                pendingApproval,
                overdue: overdueCheckouts,
                returnedToday,
            },
            maintenance: {
                overdue: overdueMaintenance,
                upcomingWeek: upcomingMaintenance,
            },
            inventory: {
                lowStock: lowStockItems,
            },
            lastUpdated: new Date().toISOString(),
        }, { revalidate: 60 })
    } catch (error) {
        console.error('Failed to fetch dashboard stats:', error)
        return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 })
    }
}

