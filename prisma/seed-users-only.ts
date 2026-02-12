
import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    console.log('Seeding ONLY Users...')
    const password = await hash('123456', 12)

    try {
        const manager = await prisma.user.upsert({
            where: { email: 'manager@ithub.com' },
            update: {
                password, // ensure password is synced
                isApproved: true,
                updatedAt: new Date()
            },
            create: {
                id: 'user-manager-001',
                email: 'manager@ithub.com',
                name: 'Manager Test',
                password,
                role: 'MANAGER',
                department: 'IT Infrastructure',
                isApproved: true,
                updatedAt: new Date()
            },
        })
        console.log('✓ Manager seeded:', manager.email)
    } catch (e) {
        console.error('Error seeding Manager:', e)
    }

    try {
        const superAdmin = await prisma.user.upsert({
            where: { email: 'admin@nexhub.id' },
            update: {
                password,
                isApproved: true,
                updatedAt: new Date()
            },
            create: {
                id: 'user-superadmin-001',
                email: 'admin@nexhub.id',
                name: 'Super Admin',
                password,
                role: 'SUPER_ADMIN',
                department: 'HQ',
                isApproved: true,
                updatedAt: new Date()
            },
        })
        console.log('✓ Super Admin seeded:', superAdmin.email)
    } catch (e) {
        console.error('Error seeding Super Admin:', e)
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
