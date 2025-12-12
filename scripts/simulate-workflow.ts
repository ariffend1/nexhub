
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('--- STARTING SIMULATION ---')

    // Fetch users dynamically to ensure they exist
    const tech = await prisma.user.findFirst({ where: { role: 'TECHNICIAN' } })
    const manager = await prisma.user.findFirst({ where: { role: 'MANAGER' } })

    if (!tech || !manager) {
        throw new Error('Technician or Manager not found. Please seed users.')
    }

    const TECH_ID = tech.id
    const MANAGER_ID = manager.id

    // Find or create item
    let item = await prisma.inventory.findFirst({ where: { name: 'Simulation Part' } })
    if (!item) {
        item = await prisma.inventory.create({
            data: {
                name: 'Simulation Part',
                sku: 'SIM-001',
                quantity: 0,
                minStock: 5,
                unit: 'pcs'
            }
        })
    }
    const ITEM_ID = item.id

    console.log(`Technician: ${tech.name} (${TECH_ID})`)
    console.log(`Manager: ${manager.name} (${MANAGER_ID})`)
    console.log(`Item: ${item.name} (${ITEM_ID})`)

    // 1. Technician creates a Ticket
    console.log('\n1. Technician creates Ticket...')
    const ticket = await prisma.ticket.create({
        data: {
            title: 'Simulation: Printer Broken',
            description: 'Need new part',
            priority: 'HIGH',
            status: 'OPEN',
            reporterId: TECH_ID,
            assigneeId: TECH_ID
        }
    })
    console.log(`   Ticket Created: ${ticket.id}`)

    // 3. Technician creates Purchase Request
    console.log('\n3. Technician creates Purchase Request...')
    const pr = await prisma.purchaseRequest.create({
        data: {
            title: 'PR for Simulation Part',
            itemName: 'Simulation Part',
            quantity: 5,
            ticketId: ticket.id,
            requestedById: TECH_ID,
            status: 'PENDING',
            description: 'Urgent need'
        }
    })
    console.log(`   PR Created: ${pr.id}`)

    // 4. Manager Approves PR
    console.log('\n4. Manager Approves PR...')
    await prisma.purchaseRequest.update({
        where: { id: pr.id },
        data: { status: 'APPROVED', approvedById: MANAGER_ID }
    })
    console.log('   PR Approved.')

    // 5. Manager Restocks Inventory
    console.log('\n5. Manager Updates Inventory...')
    await prisma.inventory.update({
        where: { id: ITEM_ID },
        data: { quantity: { increment: 5 } }
    })
    console.log('   Inventory Restocked (+5).')

    // 6. Technician Uses Part
    console.log('\n6. Technician Uses Part...')
    await prisma.$transaction(async (tx) => {
        await tx.inventory.update({
            where: { id: ITEM_ID },
            data: { quantity: { decrement: 1 } }
        })

        await tx.partRequest.create({
            data: {
                ticketId: ticket.id,
                inventoryId: ITEM_ID,
                quantity: 1,
                status: 'FULFILLED',
                requestedBy: TECH_ID,
                approvedBy: TECH_ID
            }
        })

        await tx.comment.create({
            data: {
                content: '[SYSTEM] Used part: 1 pcs of Simulation Part',
                ticketId: ticket.id,
                userId: TECH_ID
            }
        })
    })
    console.log('   Part Used. Stock deducted.')

    // 7. Technician Resolves Ticket
    console.log('\n7. Technician Resolves Ticket...')
    await prisma.ticket.update({
        where: { id: ticket.id },
        data: { status: 'RESOLVED', resolvedAt: new Date() }
    })
    console.log('   Ticket Resolved.')

    console.log('\n--- SIMULATION COMPLETE ---')
}

main()
    .catch((e) => {
        console.error('Simulation Failed:', e)
        process.exit(1)
    })
    .finally(() => prisma.$disconnect())
