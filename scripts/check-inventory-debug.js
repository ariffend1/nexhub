const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function main() {
    console.log('--- Recent Inventory Transactions ---')
    try {
        const transactions = await prisma.inventoryTransaction.findMany({
            take: 5,
            orderBy: { createdAt: 'desc' },
            include: {
                inventory: {
                    select: { name: true, sku: true, quantity: true }
                }
            }
        })

        transactions.forEach(t => {
            console.log(`[${t.createdAt.toISOString()}] ${t.type} | Item: ${t.inventory.name} | Qty Change: ${t.quantity} | Current Stock: ${t.inventory.quantity} | Notes: ${t.notes}`)
        })

        console.log('\n--- Current Inventory Levels ---')
        const inventory = await prisma.inventory.findMany({
            select: { id: true, name: true, sku: true, quantity: true }
        })
        inventory.forEach(i => {
            console.log(`${i.name} (${i.sku}): ${i.quantity}`)
        })
        
        console.log('\n--- Recent Checkouts ---')
        const checkouts = await prisma.equipmentCheckout.findMany({
            take: 3,
            orderBy: { createdAt: 'desc' },
            include: { items: true }
        })
        checkouts.forEach(c => {
            console.log(`[${c.createdAt.toISOString()}] ${c.checkoutNumber} | Status: ${c.status} | Items: ${c.items.length}`)
            c.items.forEach(item => {
                console.log(`  - InventoryID: ${item.inventoryId} | AssetID: ${item.assetId} | Qty: ${item.quantity} | ScannedOut: ${item.scannedOut}`)
            })
        })

    } catch (err) {
        console.error(err)
    }
}

main()
    .finally(() => prisma.$disconnect())
