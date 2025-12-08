import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    const password = await hash('123456', 12)

    // 1. Manager
    const manager = await prisma.user.upsert({
        where: { email: 'manager@ithub.com' },
        update: {},
        create: {
            email: 'manager@ithub.com',
            name: 'Manager Test',
            password,
            role: 'MANAGER',
        },
    })

    // 2. Technician
    const technician = await prisma.user.upsert({
        where: { email: 'tech@ithub.com' },
        update: {},
        create: {
            email: 'tech@ithub.com',
            name: 'Teknisi Test',
            password,
            role: 'TECHNICIAN',
        },
    })

    // 3. Employee (User)
    const employee = await prisma.user.upsert({
        where: { email: 'user@ithub.com' },
        update: {},
        create: {
            email: 'user@ithub.com',
            name: 'User Test',
            password,
            role: 'EMPLOYEE',
        },
    })

    console.log({ manager, technician, employee })
}

main()
    .then(async () => {
        await prisma.$disconnect()
    })
    .catch(async (e) => {
        console.error(e)
        await prisma.$disconnect()
        process.exit(1)
    })
