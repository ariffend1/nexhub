
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    const technician = await prisma.user.findFirst({ where: { role: 'TECHNICIAN' } })
    const manager = await prisma.user.findFirst({ where: { role: 'MANAGER' } })

    console.log('Technician:', technician?.email, technician?.id)
    console.log('Manager:', manager?.email, manager?.id)

    // Find or create a 0 stock item
    let item = await prisma.inventory.findFirst({ where: { quantity: 0 } })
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
    console.log('Zero Stock Item:', item.name, item.id)
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect())
