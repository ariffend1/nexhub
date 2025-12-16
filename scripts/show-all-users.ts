import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    const users = await prisma.user.findMany()

    console.log(`\nTotal Users: ${users.length}`)
    console.log('\nAll Users (Raw):')
    users.forEach((user, idx) => {
        console.log(`${idx + 1}. ${user.email} - ${user.name} - ${user.role} - Approved: ${user.isApproved}`)
    })
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
