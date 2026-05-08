import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('--- Recent Inventory Transactions ---')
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
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect())
