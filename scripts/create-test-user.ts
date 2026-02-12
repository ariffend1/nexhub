
import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    const email = 'test.admin@nexhub.local'
    const password = await hash('Start123!', 12)

    const user = await prisma.user.upsert({
        where: { email },
        update: {
            role: 'ADMIN',
            isApproved: true,
            password
        },
        create: {
            email,
            name: 'Test Admin',
            password,
            role: 'ADMIN',
            isApproved: true,
            department: 'IT'
        }
    })

    console.log({ user })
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
