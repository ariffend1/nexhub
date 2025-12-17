
import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    const email = 'root@ithub.com'
    const password = await hash('root123', 10)

    const user = await prisma.user.update({
        where: { email },
        data: {
            password
        }
    })

    console.log(`User ${user.email} password reset to root123`)
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
