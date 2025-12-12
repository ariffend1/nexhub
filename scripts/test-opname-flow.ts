import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('Starting Opname Flow Test...')

    // 1. Get a Manager User
    const manager = await prisma.user.findFirst({ where: { role: 'MANAGER' } })
    if (!manager) throw new Error('No Manager found')
    console.log('Manager found:', manager.email)

    // 2. Get an Inventory Item
    const item = await prisma.inventory.findFirst()
    if (!item) throw new Error('No Inventory Item found')
    console.log('Item found:', item.name, item.id)

    // 3. Create Opname (Simulate POST /api/inventory/opname)
    const opname = await prisma.stockOpname.create({
        data: {
            notes: 'Test Opname Script',
            createdById: manager.id,
            status: 'IN_PROGRESS'
        }
    })
    console.log('Opname created:', opname.id)

    // 4. Add Item (Simulate POST /api/inventory/opname/[id]/items)
    // Check for existing
    const existing = await prisma.stockOpnameItem.findUnique({
        where: {
            opnameId_inventoryId: {
                opnameId: opname.id,
                inventoryId: item.id
            }
        }
    })
    if (existing) console.log('Item already exists (unexpected for new opname)')

    const opnameItem = await prisma.stockOpnameItem.create({
        data: {
            opnameId: opname.id,
            inventoryId: item.id,
            systemQty: item.quantity,
            physicalQty: null,
            difference: null
        }
    })
    console.log('Item added to Opname:', opnameItem.id)

    // 5. Update Item (Simulate PUT /api/inventory/opname/[id])
    const physicalQty = item.quantity + 5 // Difference of +5
    const updatedItem = await prisma.stockOpnameItem.update({
        where: { id: opnameItem.id },
        data: {
            physicalQty: physicalQty,
            difference: physicalQty - item.quantity,
            reason: 'Found extra'
        }
    })
    console.log('Item updated:', updatedItem.difference)

    // 6. Finalize (Simulate POST /api/inventory/opname/[id] with action=finalize)
    // Transaction
    await prisma.$transaction(async (tx) => {
        // Update Inventory
        await tx.inventory.update({
            where: { id: item.id },
            data: { quantity: physicalQty }
        })

        // Complete Opname
        await tx.stockOpname.update({
            where: { id: opname.id },
            data: { status: 'COMPLETED' }
        })
    })
    console.log('Opname Finalized. Inventory updated.')

    // Verify Inventory
    const finalItem = await prisma.inventory.findUnique({ where: { id: item.id } })
    console.log('Final Inventory Qty:', finalItem?.quantity)
}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect()
    })
