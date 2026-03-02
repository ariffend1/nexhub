
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const { ticketId, taskId, inventoryId, quantity, condition, notes } = await request.json()

        if ((!ticketId && !taskId) || !inventoryId || !quantity || !condition) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        const qty = parseInt(quantity)
        if (isNaN(qty) || qty <= 0) {
            return NextResponse.json({ error: 'Invalid quantity' }, { status: 400 })
        }

        const result = await prisma.$transaction(async (tx) => {
            // 1. Get Inventory Item
            const item = await tx.inventory.findUnique({
                where: { id: inventoryId }
            })

            if (!item) {
                throw new Error('Item not found')
            }

            let transactionType = 'RETURN'
            let systemComment = ''

            // 2. Handle Logic based on Condition
            if (condition === 'GOOD') {
                // RESTOCK
                transactionType = 'RETURN'

                await tx.inventory.update({
                    where: { id: inventoryId },
                    data: { quantity: { increment: qty } }
                })
                systemComment = `[SYSTEM] Returned ${qty} ${item.unit} of ${item.name} to stock (Condition: Good).`
            } else if (condition === 'REPAIR') {
                // SERVICE / REPAIR
                transactionType = 'SERVICE_OUT'

                await tx.inventory.update({
                    where: { id: inventoryId },
                    data: { quantityInService: { increment: qty } }
                })

                systemComment = `[SYSTEM] Sent ${qty} ${item.unit} of ${item.name} to Service/Repair.`

            } else {
                // DISPOSAL / BAD
                transactionType = 'DISPOSAL'
                // Do NOT increment stock

                systemComment = `[SYSTEM] Disposed ${qty} ${item.unit} of ${item.name} (Condition: ${condition}). Notes: ${notes || '-'}`
            }

            // 3. Log Inventory Transaction
            await tx.inventoryTransaction.create({
                data: {
                    inventoryId,
                    userId: session.user.id,
                    type: transactionType,
                    quantity: condition === 'GOOD' ? qty : 0, // Only show positive qty change if restocked
                    previousQty: item.quantity,
                    newQty: condition === 'GOOD' ? item.quantity + qty : item.quantity,
                    referenceId: ticketId || taskId,
                    notes: notes || `Return/Disposal from ${ticketId ? 'Ticket #' + ticketId : 'Task #' + taskId}`
                }
            })

            // 4. Add System Comment (Only for Tickets)
            if (ticketId) {
                await tx.comment.create({
                    data: {
                        content: systemComment,
                        ticketId,
                        userId: session.user.id
                    }
                })
            }

            return { success: true }
        })

        return NextResponse.json(result)

    } catch (error: any) {
        console.error('Failed to process return:', error)
        return NextResponse.json({ error: error.message || 'Transaction failed' }, { status: 500 })
    }
}
