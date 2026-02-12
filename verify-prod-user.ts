
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('Connecting to:', process.env.DATABASE_URL?.substring(0, 30) + '...')
    const user = await prisma.user.findUnique({
        where: { email: 'manager@ithub.com' }
    })

    if (user) {
        console.log('User found:', user.email)
        console.log('Role:', user.role)
        console.log('Approved:', user.isApproved)
        console.log('Password hash start:', user.password.substring(0, 10))
    } else {
        console.log('User NOT found')
    }
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect())
