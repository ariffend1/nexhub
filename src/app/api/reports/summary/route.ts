import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET() {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const allowedRoles = ['MANAGER', 'ADMIN', 'SUPER_ADMIN']
        if (!allowedRoles.includes(session.user.role as string)) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        const now = new Date()
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

        const [
            totalAssets,
            totalTickets,
            openTickets,
            resolvedThisMonth,
            totalInventoryItems,
            lowStockItems,
            serviceItems,
            totalTasks,
            completedTasks,
        ] = await Promise.all([
            prisma.asset.count(),
            prisma.ticket.count(),
            prisma.ticket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
            prisma.ticket.count({ where: { status: 'RESOLVED', updatedAt: { gte: startOfMonth } } }),
            prisma.inventory.count(),
            prisma.inventory.count({ where: { quantity: { lte: prisma.inventory.fields.minStock ? 0 : 5 } } }),
            prisma.inventory.aggregate({ _sum: { quantityInService: true } }),
            prisma.task.count(),
            prisma.task.count({ where: { status: 'DONE' } }),
        ])

        // Low stock: items where quantity <= minStock
        const lowStockCount = await prisma.$queryRaw<[{ count: bigint }]>`
            SELECT COUNT(*) as count FROM "Inventory" WHERE "quantity" <= "minStock"
        `

        const summary = {
            totalAssets,
            totalTickets,
            openTickets,
            resolvedThisMonth,
            totalInventoryItems,
            lowStockCount: Number(lowStockCount[0]?.count || 0),
            activeServiceItems: serviceItems._sum.quantityInService || 0,
            totalTasks,
            completedTasks,
            taskCompletionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
        }

        return NextResponse.json(summary)
    } catch (error) {
        console.error('Summary Report Error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
