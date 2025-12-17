import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    // Reset Tech password
    const techPassword = await hash('tech123', 10)
    await prisma.user.update({
        where: { email: 'tech@ithub.com' },
        data: { password: techPassword, isApproved: true }
    })
    console.log('✅ Tech password reset to: tech123')

    // Reset Employee password
    const employeePassword = await hash('employee123', 10)
    await prisma.user.update({
        where: { email: 'employee@ithub.com' },
        data: { password: employeePassword, isApproved: true }
    })
    console.log('✅ Employee password reset to: employee123')

    // Show all users
    const users = await prisma.user.findMany({
        select: {
            email: true,
            name: true,
            role: true,
            isApproved: true
        },
        orderBy: { role: 'asc' }
    })

    console.log('\n📋 All Users:')
    console.table(users)
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
