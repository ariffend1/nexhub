
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    const user = await prisma.user.findUnique({
        where: { email: 'support@nexhub.id' },
    })

    if (user) {
        console.log('✅ User found:', user.email)
        console.log('Role:', user.role)
        console.log('Password hash length:', user.password.length)
    } else {
        console.log('❌ User NOT found')
    }
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
