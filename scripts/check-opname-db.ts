import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    try {
        console.log('Checking StockOpname table...')
        const count = await prisma.stockOpname.count()
        console.log(`StockOpname count: ${count}`)

        console.log('Checking User relations...')
        const user = await prisma.user.findFirst({
            include: { stockOpnamesCreated: true }
        })
        console.log('User relation check passed.')

    } catch (e) {
        console.error('Error:', e)
    } finally {
        await prisma.$disconnect()
    }
}

main()
