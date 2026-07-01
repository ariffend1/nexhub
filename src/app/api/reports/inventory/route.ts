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
        const search = searchParams.get('search')
        const lowStockOnly = searchParams.get('lowStock') === 'true'
        const dateFrom = searchParams.get('dateFrom')
        const dateTo = searchParams.get('dateTo')

        const where: any = {}
        if (search) {
            where.name = { contains: search, mode: 'insensitive' as const }
        }
        if (dateFrom || dateTo) {
            where.createdAt = {}
            if (dateFrom) where.createdAt.gte = new Date(dateFrom)
            if (dateTo) where.createdAt.lte = new Date(dateTo + 'T23:59:59Z')
        }

        const items = await prisma.inventory.findMany({
            where,
            orderBy: { name: 'asc' },
            take: 500,
        })

        let reportData = items.map(item => ({
            id: item.id,
            name: item.name,
            sku: item.sku,
            quantity: item.quantity,
            quantityInService: item.quantityInService,
            minStock: item.minStock,
            unit: item.unit,
            location: item.location || '-',
            isLowStock: item.quantity <= item.minStock,
        }))

        if (lowStockOnly) {
            reportData = reportData.filter(i => i.isLowStock)
        }

        return NextResponse.json(reportData)
    } catch (error) {
        console.error('Inventory Report Error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
