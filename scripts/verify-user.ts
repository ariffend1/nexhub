import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    const email = 'support@nexhub.id'
    console.log(`Verifying user: ${email}...`)

    const user = await prisma.user.findUnique({
        where: { email },
    })

    if (user) {
        console.log("User found:")
        console.log(`ID: ${user.id}`)
        console.log(`Role: ${user.role}`)
        console.log(`Password Hash Length: ${user.password ? user.password.length : 0}`)
        console.log(`Department: ${user.department}`)
    } else {
        console.error("User NOT found!")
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
