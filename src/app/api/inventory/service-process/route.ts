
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
        const { inventoryId, quantity, result, notes, referenceId } = await request.json()

        if (!inventoryId || !quantity || !result || !referenceId) {
            return NextResponse.json({ error: 'Missing required fields (including referenceId)' }, { status: 400 })
        }

        const qty = parseInt(quantity)
        if (isNaN(qty) || qty <= 0) {
            return NextResponse.json({ error: 'Invalid quantity' }, { status: 400 })
        }

        const txResult = await prisma.$transaction(async (tx) => {
            // 1. Get Inventory Item
            const item = await tx.inventory.findUnique({
                where: { id: inventoryId }
            })

            if (!item) {
                throw new Error('Item not found')
            }

            if (item.quantityInService < qty) {
                throw new Error(`Insufficient items in service. Available: ${item.quantityInService}`)
            }

            let transactionType = ''
            let previousQty = item.quantity
            let newQty = item.quantity

            if (result === 'FIXED') {
                // Return to Stock (Refurbished)
                transactionType = 'SERVICE_IN_GOOD'
                previousQty = item.quantity
                newQty = item.quantity + qty

                await tx.inventory.update({
                    where: { id: inventoryId },
                    data: {
                        quantityInService: { decrement: qty },
                        quantity: { increment: qty }
                    }
                })

            } else if (result === 'FAILED') {
                // Disposal
                transactionType = 'SERVICE_DISPOSAL'
                // Stock quantity doesn't change (it was already out of stock), but removed from service
                // Just decrement Service Qty

                await tx.inventory.update({
                    where: { id: inventoryId },
                    data: {
                        quantityInService: { decrement: qty }
                    }
                })

            } else {
                throw new Error('Invalid result type')
            }

            // 2. Log Inventory Transaction
            await tx.inventoryTransaction.create({
                data: {
                    inventoryId,
                    userId: session.user.id,
                    type: transactionType,
                    quantity: result === 'FIXED' ? qty : 0, // Only affects stock if FIXED
                    previousQty: previousQty,
                    newQty: newQty,
                    referenceId,
                    notes: notes || `Service Result: ${result}`
                }
            })

            return { success: true }
        })

        return NextResponse.json(txResult)

    } catch (error: any) {
        return NextResponse.json({ error: error.message || 'Transaction failed' }, { status: 400 })
    }
}
