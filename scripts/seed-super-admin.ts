
import { prisma } from '@/lib/prisma'
import { hash } from 'bcryptjs'

async function main() {
    const email = 'root@ithub.com'
    const password = 'supersecretpassword' // Change this in production!
    const hashedPassword = await hash(password, 10)

    const user = await prisma.user.upsert({
        where: { email },
        update: {
            role: 'SUPER_ADMIN',
            isApproved: true,
            password: hashedPassword
        },
        create: {
            email,
            name: 'System Root',
            password: hashedPassword,
            role: 'SUPER_ADMIN',
            isApproved: true
        },
    })

    console.log(`SUPER_ADMIN created/updated: ${user.email}`)
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect())
