
import { PrismaClient, Role } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    const password = await hash('123456', 12)

    console.log('Creating Technician user...')
    const technician = await prisma.user.upsert({
        where: { email: 'tech@ithub.com' },
        update: {
            password,
            role: Role.TECHNICIAN
        },
        create: {
            id: 'user-tech-001',
            email: 'tech@ithub.com',
            name: 'Teknisi Test',
            password,
            role: Role.TECHNICIAN,
            department: 'IT Support',
            isApproved: true
        },
    })
    console.log('Technician user created/updated:', technician.email)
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
