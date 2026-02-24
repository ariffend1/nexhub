import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    const users = await prisma.user.findMany({
        select: {
            email: true,
            role: true,
            isApproved: true,
            isBlocked: true
        }
    })

    console.log(`Total users found: ${users.length}`)
    users.forEach(u => {
        console.log(`- ${u.email} | ${u.role} | Approved: ${u.isApproved} | Blocked: ${u.isBlocked}`)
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
