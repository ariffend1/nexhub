
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    const tech = await prisma.user.findFirst({ where: { role: 'TECHNICIAN' } })
    if (!tech) throw new Error('Technician not found')

    const pr = await prisma.purchaseRequest.create({
        data: {
            title: 'Test Pending PR',
            itemName: 'Test Item',
            quantity: 10,
            requestedById: tech.id,
            status: 'PENDING',
            description: 'For dashboard verification'
        }
    })

    console.log(`Created Pending PR: ${pr.id}`)
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect())
