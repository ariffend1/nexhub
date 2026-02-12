
import { PrismaClient } from '@prisma/client'
import { compare } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    const email = 'test.admin@nexhub.local'
    const user = await prisma.user.findUnique({
        where: { email }
    })

    if (!user) {
        console.log('User NOT FOUND:', email)
        return
    }

    console.log('User FOUND:', user.email)
    console.log('User Role:', user.role)
    console.log('User Approved:', user.isApproved)
    console.log('Password Hash:', user.password)

    const isValid = await compare('Start123!', user.password)
    console.log('Password Check (Start123!):', isValid)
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
