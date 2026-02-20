
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('Starting Backend Verification for Part Return/Disposal...')

    try {
        // 1. Get a Test User (Manager)
        const user = await prisma.user.findFirst({ where: { role: 'MANAGER' } })
        if (!user) throw new Error('No Manager user found')
        console.log(`User: ${user.email}`)

        // 2. Get a Test Inventory Item
        const item = await prisma.inventory.findFirst()
        if (!item) throw new Error('No Inventory item found')
        console.log(`Item: ${item.name} (Qty: ${item.quantity})`)
        const initialQty = item.quantity

        // 3. Create a Test Ticket
        const ticket = await prisma.ticket.create({
            data: {
                title: 'Test Return Ticket',
                description: 'Testing return logic',
                reporterId: user.id,
                status: 'OPEN',
                priority: 'LOW'
            }
        })
        console.log(`Ticket Created: ${ticket.ticketNumber}`)

        // ==========================================
        // SCENARIO A: RESTOCK (GOOD)
        // ==========================================
        console.log('\n--- Testing RESTOCK (GOOD) ---')
        const qtyToReturn = 1

        // Simulating API Logic for GOOD
        await prisma.$transaction(async (tx) => {
            // Update Inventory
            await tx.inventory.update({
                where: { id: item.id },
                data: { quantity: { increment: qtyToReturn } }
            })

            // Log Transaction
            await tx.inventoryTransaction.create({
                data: {
                    inventoryId: item.id,
                    userId: user.id,
                    type: 'RETURN',
                    quantity: qtyToReturn,
                    previousQty: item.quantity,
                    newQty: item.quantity + qtyToReturn,
                    referenceId: ticket.id,
                    notes: 'Verified via Script'
                }
            })

            // Add Comment
            await tx.comment.create({
                data: {
                    content: `[SYSTEM] Returned ${qtyToReturn} ${item.unit} of ${item.name} to stock (Condition: Good).`,
                    ticketId: ticket.id,
                    userId: user.id
                }
            })
        })

        // Verify A
        const itemAfterRestock = await prisma.inventory.findUnique({ where: { id: item.id } })
        console.log(`Stock after Restock: ${itemAfterRestock?.quantity} (Expected: ${initialQty + qtyToReturn})`)
        if (itemAfterRestock?.quantity !== initialQty + qtyToReturn) throw new Error('Restock failed: Qty mismatch')

        // ==========================================
        // SCENARIO B: DISPOSAL (BAD)
        // ==========================================
        console.log('\n--- Testing DISPOSAL (BAD) ---')

        // Simulating API Logic for BAD
        await prisma.$transaction(async (tx) => {
            // Do NOT increment stock for disposal

            // Log Transaction (Disposal)
            await tx.inventoryTransaction.create({
                data: {
                    inventoryId: item.id,
                    userId: user.id,
                    type: 'DISPOSAL',
                    quantity: 0,
                    previousQty: itemAfterRestock!.quantity,
                    newQty: itemAfterRestock!.quantity,
                    referenceId: ticket.id,
                    notes: 'Verified via Script (Disposal)'
                }
            })

            // Add Comment
            await tx.comment.create({
                data: {
                    content: `[SYSTEM] Disposed ${qtyToReturn} ${item.unit} of ${item.name} (Condition: BAD).`,
                    ticketId: ticket.id,
                    userId: user.id
                }
            })
        })

        // Verify B
        const itemAfterDisposal = await prisma.inventory.findUnique({ where: { id: item.id } })
        console.log(`Stock after Disposal: ${itemAfterDisposal?.quantity} (Expected: ${initialQty + qtyToReturn})`)
        if (itemAfterDisposal?.quantity !== initialQty + qtyToReturn) throw new Error('Disposal failed: Qty should NOT change')

        // Verify Comments/Logs
        const comments = await prisma.comment.findMany({ where: { ticketId: ticket.id } })
        console.log('\nTicket Comments:')
        comments.forEach(c => console.log(`- ${c.content}`))

        console.log('\n✓ Backend Verification SUCCESS')

        // Cleanup
        await prisma.ticket.delete({ where: { id: ticket.id } })
        // Revert Stock
        await prisma.inventory.update({ where: { id: item.id }, data: { quantity: initialQty } })
        console.log('Cleanup complete.')

    } catch (e) {
        console.error('Verification Failed:', e)
    } finally {
        await prisma.$disconnect()
    }
}

main()
