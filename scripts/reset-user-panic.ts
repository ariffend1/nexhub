
import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    const email = 'pandaan.agus@gmail.com'
    const newPassword = 'nexhub123'

    console.log(`Resetting password for ${email}...`)

    const hashedPassword = await hash(newPassword, 12)

    try {
        const user = await prisma.user.update({
            where: { email },
            data: {
                password: hashedPassword,
                // Ensure role is MANAGER so they can login to standard dashboard
                // If they were SUPER_ADMIN, they can't login to standard dashboard
                role: 'MANAGER',
                isApproved: true
            }
        })
        console.log(`SUCCESS: Password reset to '${newPassword}'`)
        console.log(`User Role set to: ${user.role}`)
    } catch (e) {
        console.error("FAILED to reset password:", e)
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
