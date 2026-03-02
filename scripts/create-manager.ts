import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    const password = await hash('manager123', 12)
    try {
        console.log('Seeding manager...')
        const email = 'manager@nexhub.local'
        const users = await prisma.$queryRaw`SELECT * FROM "User" WHERE email = ${email}`

        if (Array.isArray(users) && users.length > 0) {
            console.log('Manager exists, updating password...')
            await prisma.$executeRaw`
                UPDATE "User"
                SET password = ${password}, role = 'MANAGER'
                WHERE email = ${email}
            `
        } else {
            console.log('Creating new manager...')
            await prisma.$executeRaw`
                INSERT INTO "User" (id, email, name, password, role, "createdAt", "updatedAt")
                VALUES (gen_random_uuid(), ${email}, 'Manager Lokal', ${password}, 'MANAGER', NOW(), NOW())
            `
        }
        console.log('Success! Use email: manager@nexhub.local, password: manager123')
    } catch (e) {
        console.error('Failed:', e)
    } finally {
        await prisma.$disconnect()
    }
}
main()
