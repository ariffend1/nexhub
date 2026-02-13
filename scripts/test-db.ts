import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    try {
        console.log('Connecting to database...')
        await prisma.$connect()
        console.log('Connected successfully.')

        const count = await prisma.asset.count()
        console.log(`Asset count: ${count}`)

        await prisma.$disconnect()
    } catch (e) {
        console.error('Connection failed:', e)
        await prisma.$disconnect()
        process.exit(1)
    }
}

main()
