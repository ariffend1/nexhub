import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
    try {
        // 1. Total Assets
        const totalAssets = await prisma.asset.count()

        // 2. Total Value
        const valueAgg = await prisma.asset.aggregate({
            _sum: { price: true }
        })
        const totalValue = valueAgg._sum.price ? Number(valueAgg._sum.price) : 0

        // 3. By Status
        const statusGroup = await prisma.asset.groupBy({
            by: ['status'],
            _count: { status: true }
        })

        // 4. By Category (Type)
        const categoryGroup = await prisma.asset.groupBy({
            by: ['type'],
            _count: { type: true }
        })

        // 5. Upcoming Maintenance
        const upcomingMaintenance = await prisma.maintenanceSchedule.findMany({
            where: {
                scheduledDate: { gte: new Date() } // Future only
            },
            orderBy: { scheduledDate: 'asc' },
            take: 5,
            include: {
                asset: {
                    select: { name: true, serialNumber: true }
                }
            }
        })

        return NextResponse.json({
            totalAssets,
            totalValue,
            statusDistribution: statusGroup.map(g => ({ name: g.status, value: g._count.status })),
            categoryDistribution: categoryGroup.map(g => ({ name: g.type || 'Other', value: g._count.type })),
            upcomingMaintenance: upcomingMaintenance.map(m => ({
                id: m.id,
                title: m.title,
                date: m.scheduledDate,
                assetName: m.asset.name,
                assetSerial: m.asset.serialNumber
            }))
        })

    } catch (error) {
        console.error('Asset Analytics Error:', error)
        return NextResponse.json({ error: 'Failed to fetch asset analytics' }, { status: 500 })
    }
}
