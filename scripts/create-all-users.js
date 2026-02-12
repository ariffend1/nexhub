const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function main() {
    try {
        const password = await bcrypt.hash('123456', 12)

        const users = [
            {
                id: 'user-employee-001',
                email: 'employee@ithub.com',
                name: 'Karyawan Test',
                role: 'EMPLOYEE',
                department: 'General',
            },
            {
                id: 'user-tech-001',
                email: 'tech@ithub.com',
                name: 'Teknisi Test',
                role: 'TECHNICIAN',
                department: 'IT Support',
            },
            {
                id: 'user-manager-001',
                email: 'manager@ithub.com',
                name: 'Manager Test',
                role: 'MANAGER',
                department: 'IT Infrastructure',
            },
            {
                id: 'user-admin-001',
                email: 'admin@ithub.com',
                name: 'Admin Test',
                role: 'ADMIN',
                department: 'IT',
            },
            {
                id: 'user-superadmin-001',
                email: 'superadmin@ithub.com',
                name: 'Super Admin',
                role: 'SUPER_ADMIN',
                department: 'IT',
            },
        ]

        for (const user of users) {
            const result = await prisma.user.upsert({
                where: { email: user.email },
                update: {
                    password,
                    role: user.role,
                    isApproved: true,
                    updatedAt: new Date(),
                },
                create: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    password,
                    role: user.role,
                    department: user.department,
                    isApproved: true,
                    updatedAt: new Date(),
                },
            })
            console.log(`✓ ${result.role}: ${result.email}`)
        }

        console.log('\nAll test accounts ready! Password: 123456')
    } catch (e) {
        console.error('Error:', e.message)
    } finally {
        await prisma.$disconnect()
    }
}

main()
