import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    const email = 'support@nexhub.id'
    const passwordRaw = 'nexhub-secure-root-2025'
    const passwordHash = await hash(passwordRaw, 12)

    console.log(`Upserting Super Admin: ${email}...`)

    const user = await prisma.user.upsert({
        where: { email },
        update: {
            password: passwordHash,
            role: 'SUPER_ADMIN',
        },
        create: {
            email,
            name: 'Super Admin',
            password: passwordHash,
            role: 'SUPER_ADMIN',
            department: 'IT Administration',
        },
    })

    console.log(`Super Admin upserted successfully: ${user.email} (Role: ${user.role})`)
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
