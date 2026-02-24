import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    const email = 'support@nexhub.id'
    const password = await bcrypt.hash('123456', 10)

    console.log('Creating Super Admin user...')

    const user = await prisma.user.upsert({
        where: { email },
        update: {
            password,
            role: 'SUPER_ADMIN',
            isApproved: true,
            isBlocked: false
        },
        create: {
            email,
            name: 'Super Admin',
            password,
            role: 'SUPER_ADMIN',
            isApproved: true,
            isBlocked: false
        }
    })

    console.log('✅ Super Admin user created/updated:', user.email)
    console.log('Role:', user.role)
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
