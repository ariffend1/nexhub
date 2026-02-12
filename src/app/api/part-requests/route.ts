import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { checkAndAlertLowStock } from '@/lib/inventory/alerts'

export async function POST(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { ticketId, inventoryId, quantity } = await request.json()

    if (!ticketId || !inventoryId || !quantity) {
        return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const qty = parseInt(quantity)
    if (isNaN(qty) || qty <= 0) {
        return NextResponse.json({ error: 'Invalid quantity' }, { status: 400 })
    }

    try {
        // Use transaction to ensure data integrity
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
                    ticketId,
                    inventoryId,
                    quantity: qty,
                    status: 'FULFILLED',
                    requestedBy: session.user.id,
                    approvedBy: session.user.id // Auto-approved since stock exists
                }
            })

            // 4. Add System Comment to Ticket
            await tx.comment.create({
                data: {
                    content: `[SYSTEM] Used part: ${qty} ${item.unit} of ${item.name}`,
                    ticketId,
                    userId: session.user.id
                }
            })

            return partRequest
        })

        // Check for low stock alert
        await checkAndAlertLowStock(inventoryId)

        return NextResponse.json(result)

    } catch (error: any) {
        return NextResponse.json({ error: error.message || 'Transaction failed' }, { status: 400 })
    }
}
