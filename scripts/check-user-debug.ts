
import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    const email = 'pandaan.agus@gmail.com'
    console.log(`Checking user: ${email}...`)

    const user = await prisma.user.findUnique({
        where: { email },
    })

    if (user) {
        console.log("User FOUND:")
        console.log(`ID: ${user.id}`)
        console.log(`Role: ${user.role}`)
        // Mass Update for "Semua User"
        const updateResult = await prisma.user.updateMany({
            data: { isApproved: true }
        })
        console.log(`Mass Approval Complete. Updated ${updateResult.count} users to isApproved: true.`)

        // Reset password for specific user
        const newPasswordRaw = 'nexhub-password-2026'
        const newPassword = await hash(newPasswordRaw, 12)
        await prisma.user.update({
            where: { email },
            data: { password: newPassword }
        })
        console.log(`Password for ${email} reset to: ${newPasswordRaw}`)
    } else {
        console.log("User NOT FOUND in this database.")

        // List random users to identify DB
        const count = await prisma.user.count()
        console.log(`Total users in DB: ${count}`)

        const firstUsers = await prisma.user.findMany({ take: 3 })
        console.log("First 3 users:", firstUsers.map(u => u.email))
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
