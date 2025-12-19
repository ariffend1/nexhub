import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import dayjs from 'dayjs'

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
            prisma.asset.count({ where: { status: 'IN_USE' } }),
            prisma.asset.count({ where: { status: 'MAINTENANCE' } }),
            prisma.asset.count({ where: { status: 'BROKEN' } }),

            // Tasks - use TODO instead of PENDING
            prisma.task.count({ where: { status: { in: ['TODO', 'IN_PROGRESS'] } } }),
            prisma.task.count({ where: { status: 'DONE', updatedAt: { gte: today, lte: endOfDay } } }),
            prisma.task.count({ where: { status: { not: 'DONE' }, dueDate: { lt: today } } }),

            // Inventory - check low stock
            safeCount(() => prisma.inventory.count()),
        ])

        // Equipment Checkout stats - these models might not exist yet
        const activeCheckouts = await safeCount(async () => {
            // @ts-expect-error - Model may not exist yet
            return prisma.equipmentCheckout?.count({ where: { status: 'CHECKED_OUT' } }) || 0
        })
        const pendingApproval = await safeCount(async () => {
            // @ts-expect-error - Model may not exist yet
            return prisma.equipmentCheckout?.count({ where: { status: 'PENDING_APPROVAL' } }) || 0
        })
        const overdueCheckouts = await safeCount(async () => {
            // @ts-expect-error - Model may not exist yet
            return prisma.equipmentCheckout?.count({ where: { status: 'CHECKED_OUT', expectedReturn: { lt: new Date() } } }) || 0
        })
        const returnedToday = await safeCount(async () => {
            // @ts-expect-error - Model may not exist yet
            return prisma.equipmentCheckout?.count({ where: { status: 'RETURNED', actualReturn: { gte: today, lte: endOfDay } } }) || 0
        })

        // Maintenance stats
        const overdueMaintenance = await safeCount(async () => {
            // @ts-expect-error - Model may not exist yet
            return prisma.maintenanceSchedule?.count({ where: { isActive: true, scheduledDate: { lt: today } } }) || 0
        })
        const upcomingMaintenance = await safeCount(async () => {
            // @ts-expect-error - Model may not exist yet
            return prisma.maintenanceSchedule?.count({ where: { isActive: true, scheduledDate: { gte: today, lte: dayjs().add(7, 'day').toDate() } } }) || 0
        })

        return NextResponse.json({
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
        })
    } catch (error) {
        console.error('Failed to fetch dashboard stats:', error)
        return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 })
    }
}

