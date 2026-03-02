import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { logActivity } from '@/lib/audit'
import { checkAndAlertLowStock } from '@/lib/inventory/alerts'

export const dynamic = 'force-dynamic'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    try {
        const opname = await prisma.stockOpname.findUnique({
            where: { id: id },
            include: {
                items: {
                    include: {
                        inventory: { select: { name: true, sku: true, unit: true, location: true } }
                    },
                    orderBy: { inventory: { name: 'asc' } }
                },
                createdBy: { select: { name: true } }
            }
        })

        if (!opname) return NextResponse.json({ error: 'Opname not found' }, { status: 404 })

        return NextResponse.json(opname)
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch opname details' }, { status: 500 })
    }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const session = await getServerSession(authOptions)
    if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const { itemId, physicalQty, reason } = await request.json()

        // Calculate difference
        const item = await prisma.stockOpnameItem.findUnique({ where: { id: itemId } })
        if (!item) return NextResponse.json({ error: 'Item not found' }, { status: 404 })

        const difference = physicalQty - item.systemQty

        const updatedItem = await prisma.stockOpnameItem.update({
            where: { id: itemId },
            data: {
                physicalQty,
                difference,
                reason
            }
        })

        return NextResponse.json(updatedItem)
    } catch (error) {
        return NextResponse.json({ error: 'Failed to update item' }, { status: 500 })
    }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const session = await getServerSession(authOptions)
    if (!session || (session.user.role !== 'MANAGER' && session.user.role !== 'SUPER_ADMIN')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    try {
        const { action } = await request.json()

        if (action === 'finalize') {
            // 1. Get all items
            const opnameItems = await prisma.stockOpnameItem.findMany({
                where: { opnameId: id }
            })

            // 2. Update Inventory Quantities (Transaction)
            await prisma.$transaction(async (tx) => {
                for (const item of opnameItems) {
                    if (item.physicalQty !== null) {
                        const invItem = await tx.inventory.findUnique({ where: { id: item.inventoryId } })
                        if (!invItem) continue;

                        await tx.inventory.update({
                            where: { id: item.inventoryId },
                            data: { quantity: item.physicalQty }
                        })

                        if (item.difference !== null && item.difference !== 0) {
                            await tx.inventoryTransaction.create({
                                data: {
                                    inventoryId: item.inventoryId,
                                    userId: session.user.id,
                                    type: item.difference > 0 ? 'OPNAME_IN' : 'OPNAME_OUT',
                                    quantity: item.difference,
                                    previousQty: invItem.quantity,
                                    newQty: item.physicalQty,
                                    notes: `Stock Opname #${id} adjustment. Reason: ${item.reason || '-'}`,
                                    referenceId: id
                                }
                            })
                        }
                    }
                }

                // 3. Mark Opname as COMPLETED
                await tx.stockOpname.update({
                    where: { id: id },
                    data: { status: 'COMPLETED' }
                })
            })

            // Check for low stock alerts for all updated items
            for (const item of opnameItems) {
                if (item.physicalQty !== null) {
                    await checkAndAlertLowStock(item.inventoryId)
                }
            }

            await logActivity(session.user.id, 'FINALIZE_OPNAME', `Finalized Stock Opname #${id}`)
            return NextResponse.json({ success: true })
        }

        if (action === 'print') {
            // Simply increment print count using raw SQL to avoid type issues
            await prisma.$executeRaw`UPDATE "StockOpname" SET "printCount" = COALESCE("printCount", 0) + 1 WHERE "id" = ${id}`;
            const opname = await prisma.stockOpname.findUnique({
                where: { id }
            })
            return NextResponse.json({ success: true, printCount: (opname as Record<string, unknown>)?.printCount ?? 1 })
        }

        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    } catch (error) {
        console.error('Failed to finalize opname', error)
        return NextResponse.json({ error: 'Failed to finalize opname' }, { status: 500 })
    }
}
