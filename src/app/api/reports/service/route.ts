import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const allowedRoles = ['MANAGER', 'ADMIN', 'SUPER_ADMIN']
        if (!allowedRoles.includes(session.user.role as string)) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        const { searchParams } = new URL(req.url)
        const dateFrom = searchParams.get('dateFrom')
        const dateTo = searchParams.get('dateTo')

        const txWhere: any = {
            type: { in: ['SERVICE_OUT', 'SERVICE_IN', 'DISPOSAL'] },
        }

        if (dateFrom || dateTo) {
            txWhere.createdAt = {}
            if (dateFrom) txWhere.createdAt.gte = new Date(dateFrom)
            if (dateTo) txWhere.createdAt.lte = new Date(dateTo + 'T23:59:59Z')
        }

        // Items currently in service
        const inServiceItems = await prisma.inventory.findMany({
            where: { quantityInService: { gt: 0 } },
            select: {
                id: true,
                name: true,
                sku: true,
                unit: true,
                quantity: true,
                quantityInService: true,
            },
            orderBy: { quantityInService: 'desc' },
        })

        // Recent service transactions
        const serviceTransactions = await prisma.inventoryTransaction.findMany({
            where: txWhere,
            include: {
                inventory: { select: { name: true } },
                user: { select: { name: true } },
            },
            orderBy: { createdAt: 'desc' },
            take: 50,
        })

        const transactionData = serviceTransactions.map(tx => ({
            id: tx.id,
            itemName: tx.inventory.name,
            type: tx.type,
            quantity: tx.quantity,
            notes: tx.notes || '-',
            performedBy: tx.user?.name || '-',
            date: tx.createdAt.toISOString().split('T')[0],
        }))

        // Summary stats
        const totalInService = inServiceItems.reduce((sum, i) => sum + i.quantityInService, 0)
        const serviceInCount = serviceTransactions.filter(t => t.type === 'SERVICE_IN').length
        const serviceOutCount = serviceTransactions.filter(t => t.type === 'SERVICE_OUT').length
        const disposalCount = serviceTransactions.filter(t => t.type === 'DISPOSAL').length

        return NextResponse.json({
            items: inServiceItems,
            transactions: transactionData,
            stats: {
                totalInService,
                recentFixed: serviceInCount,
                recentSentToService: serviceOutCount,
                recentDisposed: disposalCount,
                successRate: (serviceInCount + disposalCount) > 0
                    ? Math.round((serviceInCount / (serviceInCount + disposalCount)) * 100)
                    : 0,
            },
        })
    } catch (error) {
        console.error('Service Report Error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
