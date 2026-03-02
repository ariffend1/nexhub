import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function createUser(email: string, name: string, role: string) {
    const password = await bcrypt.hash('123456', 10)
    return prisma.user.upsert({
        where: { email },
        update: {
            password,
            role: role as any,
            isApproved: true,
            isBlocked: false
        },
        create: {
            email,
            name,
            password,
            role: role as any,
            isApproved: true,
            isBlocked: false
        }
    })
}

async function main() {
    console.log('Creating test users...')

    const users = [
        { email: 'teknisi.a@nexhub.id', name: 'Teknisi A', role: 'TECHNICIAN' },
        { email: 'teknisi.b@nexhub.id', name: 'Teknisi B', role: 'TECHNICIAN' },
        { email: 'employee.a@nexhub.id', name: 'Employee A', role: 'EMPLOYEE' },
        { email: 'employee.b@nexhub.id', name: 'Employee B', role: 'EMPLOYEE' },
        { email: 'manager.a@nexhub.id', name: 'Manager A', role: 'MANAGER' },
        { email: 'manager.b@nexhub.id', name: 'Manager B', role: 'MANAGER' },
    ]

    for (const u of users) {
        const user = await createUser(u.email, u.name, u.role)
        console.log(`✅ Created/Updated ${user.role}: ${user.email}`)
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
