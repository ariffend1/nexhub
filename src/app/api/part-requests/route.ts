import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { checkAndAlertLowStock } from '@/lib/inventory/alerts'

export const dynamic = 'force-dynamic'

// ... imports

export async function POST(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { ticketId, taskId, inventoryId, quantity } = await request.json()

    if ((!ticketId && !taskId) || !inventoryId || !quantity) {
        return NextResponse.json({ error: 'Missing required fields (ticketId or taskId required)' }, { status: 400 })
    }

    const qty = parseInt(quantity)
    if (isNaN(qty) || qty <= 0) {
        return NextResponse.json({ error: 'Invalid quantity' }, { status: 400 })
    }

    try {
        const result = await prisma.$transaction(async (tx) => {
            // 1. Check Stock
            const item = await tx.inventory.findUnique({
                where: { id: inventoryId }
            })

            if (!item) {
                throw new Error('Item not found')
            }

            if (item.quantity < qty) {
                throw new Error(`Insufficient stock. Available: ${item.quantity} ${item.unit}`)
            }

            // 2. Deduct Stock
            await tx.inventory.update({
                where: { id: inventoryId },
                data: { quantity: { decrement: qty } }
            })

            // 3. Create Part Request Record
            const partRequest = await tx.partRequest.create({
                data: {
                    ticketId: ticketId || undefined,
                    taskId: taskId || undefined,
                    inventoryId,
                    quantity: qty,
                    status: 'FULFILLED',
                    requestedBy: session.user.id,
                    approvedBy: session.user.id
                }
            })

            // 4. Log Inventory Transaction
            await tx.inventoryTransaction.create({
                data: {
                    inventoryId,
                    userId: session.user.id,
                    type: 'USAGE',
                    quantity: -qty,
                    previousQty: item.quantity,
                    newQty: item.quantity - qty,
                    referenceId: ticketId || taskId,
                    notes: `Used in ${ticketId ? 'Ticket #' + ticketId : 'Task #' + taskId}`
                }
            })

            // 5. Add System Comment (Only for Tickets currently)
            if (ticketId) {
                await tx.comment.create({
                    data: {
                        content: `[SYSTEM] Used part: ${qty} ${item.unit} of ${item.name}`,
                        ticketId,
                        userId: session.user.id
                    }
                })
            }

            return partRequest
        })

        await checkAndAlertLowStock(inventoryId)

        return NextResponse.json(result)

    } catch (error: any) {
        return NextResponse.json({ error: error.message || 'Transaction failed' }, { status: 400 })
    }
}

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url)
    const ticketId = searchParams.get('ticketId')
    const taskId = searchParams.get('taskId')

    if (!ticketId && !taskId) return NextResponse.json({ error: 'Ticket ID or Task ID required' }, { status: 400 })

    try {
        const parts = await prisma.partRequest.findMany({
            where: {
                OR: [
                    { ticketId: ticketId || undefined },
                    { taskId: taskId || undefined }
                ]
            },
            include: {
                Inventory: {
                    select: { name: true, sku: true, unit: true }
                }
            },
            orderBy: { createdAt: 'desc' }
        })
        return NextResponse.json(parts)
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch parts' }, { status: 500 })
    }
}
