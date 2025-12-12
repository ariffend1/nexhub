import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    const email = 'manager@ithub.com'
    const user = await prisma.user.findUnique({
        where: { email }
    })

    if (!user) {
        console.log(`User ${email} not found!`)
    } else {
        console.log(`User: ${user.email}`)
        console.log(`Role: ${user.role}`)
        console.log(`Is Approved: ${user.isApproved}`)
    }
}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect()
    })
