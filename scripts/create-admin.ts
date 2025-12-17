
import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    const email = 'admin@test.com'
    const password = await hash('password123', 10)

    const user = await prisma.user.upsert({
        where: { email },
        update: {
            role: 'ADMIN',
            password
        },
        create: {
            email,
            name: 'Admin Test',
            password,
            role: 'ADMIN'
        }
    })

    console.log(`User ${user.email} created/updated with role ${user.role}`)
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
