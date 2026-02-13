import { PrismaClient } from '@prisma/client'
import { hash } from 'bcrypt'

const prisma = new PrismaClient()

async function main() {
    const password = await hash('admin123', 12)
    // Use raw SQL to bypass Prisma schema validation issues
    try {
        // Check if user exists
        const users = await prisma.$queryRaw`SELECT * FROM "User" WHERE email = 'admin@nexhub.com'`

        if (Array.isArray(users) && users.length > 0) {
            console.log('User already exists, updating password...')
            await prisma.$executeRaw`
            UPDATE "User" 
            SET password = ${password}, role = 'ADMIN' 
            WHERE email = 'admin@nexhub.com'
        `
        } else {
            console.log('Creating new user...')
            // We need an ID. Let's let Postgres generate it if possible, or use a fixed one if UUID
            await prisma.$executeRaw`
            INSERT INTO "User" (id, email, name, password, role, "createdAt", "updatedAt")
            VALUES (gen_random_uuid(), 'admin@nexhub.com', 'Admin User', ${password}, 'ADMIN', NOW(), NOW())
        `
        }
        console.log('Seed successful')
    } catch (e) {
        console.error('Raw query failed:', e)
        throw e
    }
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
