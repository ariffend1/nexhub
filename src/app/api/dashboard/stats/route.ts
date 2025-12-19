import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import dayjs from 'dayjs'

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
        const thirtyDaysAgo = dayjs().subtract(30, 'day').toDate()

        // Run all queries in parallel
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

            // Equipment Checkout stats
            activeCheckouts,
            pendingApproval,
            overdueCheckouts,
            returnedToday,

            // Maintenance stats
            overdueMaintenance,
            upcomingMaintenance,

            // Inventory low stock
            lowStockItems,
        ] = await Promise.all([
            // Tickets
            prisma.ticket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS', 'PENDING'] } } }),
            prisma.ticket.count({ where: { createdAt: { gte: today, lte: endOfDay } } }),
            prisma.ticket.count({ where: { status: { in: ['RESOLVED', 'CLOSED'] }, updatedAt: { gte: sevenDaysAgo } } }),
            prisma.ticket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] }, createdAt: { lt: sevenDaysAgo } } }),

            // Assets
            prisma.asset.count(),
            prisma.asset.count({ where: { status: 'IN_USE' } }),
            prisma.asset.count({ where: { status: 'MAINTENANCE' } }),
            prisma.asset.count({ where: { status: 'BROKEN' } }),

            // Tasks
            prisma.task.count({ where: { status: { in: ['PENDING', 'IN_PROGRESS'] } } }),
            prisma.task.count({ where: { status: 'DONE', updatedAt: { gte: today, lte: endOfDay } } }),
            prisma.task.count({ where: { status: { not: 'DONE' }, dueDate: { lt: today } } }),

            // Equipment Checkout - these will fail gracefully if table doesn't exist yet
            prisma.equipmentCheckout.count({ where: { status: 'CHECKED_OUT' } }).catch(() => 0),
            prisma.equipmentCheckout.count({ where: { status: 'PENDING_APPROVAL' } }).catch(() => 0),
            prisma.equipmentCheckout.count({ where: { status: 'CHECKED_OUT', expectedReturn: { lt: new Date() } } }).catch(() => 0),
            prisma.equipmentCheckout.count({ where: { status: 'RETURNED', actualReturn: { gte: today, lte: endOfDay } } }).catch(() => 0),

            // Maintenance
            prisma.maintenanceSchedule.count({ where: { isActive: true, scheduledDate: { lt: today } } }).catch(() => 0),
            prisma.maintenanceSchedule.count({ where: { isActive: true, scheduledDate: { gte: today, lte: dayjs().add(7, 'day').toDate() } } }).catch(() => 0),

            // Inventory
            prisma.inventoryItem.count({ where: { quantity: { lte: prisma.inventoryItem.fields.minStock } } }).catch(() => 0),
        ])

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
