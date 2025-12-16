import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    const result = await prisma.user.updateMany({
        where: {
            isApproved: false
        },
        data: {
            isApproved: true
        }
    })

    console.log(`✅ Approved ${result.count} users`)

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

    console.log('\nAll Users (After Approval):')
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
