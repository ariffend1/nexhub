import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('Clearing all Stock Opname data...')

    // Delete items first due to foreign key constraints
    const deletedItems = await prisma.stockOpnameItem.deleteMany()
    console.log(`Deleted ${deletedItems.count} opname items.`)

    // Delete opname headers
    const deletedOpnames = await prisma.stockOpname.deleteMany()
    console.log(`Deleted ${deletedOpnames.count} opname sessions.`)

    console.log('All Stock Opname data cleared successfully.')
}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect()
    })
