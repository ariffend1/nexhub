import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const session = await getServerSession(authOptions)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    try {
        const { inventoryId } = await request.json()

        // 1. Check if item already exists in this opname
        const existing = await prisma.stockOpnameItem.findUnique({
            where: {
                opnameId_inventoryId: {
                    opnameId: id,
                    inventoryId
                }
            }
        })

        if (existing) {
            return NextResponse.json({ error: 'Item already added to this opname' }, { status: 400 })
        }

        // 2. Get current system qty
        const inventory = await prisma.inventory.findUnique({ where: { id: inventoryId } })
        if (!inventory) return NextResponse.json({ error: 'Inventory item not found' }, { status: 404 })

        // 3. Add to Opname
        const opnameItem = await prisma.stockOpnameItem.create({
            data: {
                stockOpname: { connect: { id } },
                inventory: { connect: { id: inventoryId } },
                systemQty: inventory.quantity,
                physicalQty: null,
                difference: null
            },
            include: {
                inventory: { select: { name: true, sku: true, unit: true, location: true } }
            }
        })

        return NextResponse.json(opnameItem)
    } catch (error) {
        console.error('Failed to add item to opname', error)
        return NextResponse.json({ error: 'Failed to add item' }, { status: 500 })
    }
}
