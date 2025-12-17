import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    const email = 'manager@ithub.com'
    const password = 'manager123'
    const hashedPassword = await bcrypt.hash(password, 10)

    const user = await prisma.user.update({
        where: { email },
        data: {
            password: hashedPassword
        }
    })

    console.log(`Password for ${user.email} has been reset to: ${password}`)
}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect()
    })
