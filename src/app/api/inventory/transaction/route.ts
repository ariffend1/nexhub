import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// This endpoint is for VIEWING transactions only.
// Creation happens via specific actions (Opname, Adjustment, etc.)
export async function GET(request: Request) {
    const { searchParams } = new URL(request.url)
    const inventoryId = searchParams.get('inventoryId')

    try {
        const where = inventoryId ? { inventoryId } : {}
        const transactions = await prisma.inventoryTransaction.findMany({
            where,
            include: {
                user: { select: { name: true } },
                inventory: { select: { name: true, sku: true } }
            },
            orderBy: { date: 'desc' },
            take: 100
        })
        return NextResponse.json(transactions)
    } catch {
        return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 })
    }
}
