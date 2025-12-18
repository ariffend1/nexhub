import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('🔍 Checking users in database...\n')

    const email = 'support@nexhub.id'

    const user = await prisma.user.findUnique({
        where: { email },
        select: {
            id: true,
            email: true,
            name: true,
            role: true,
            isApproved: true,
            createdAt: true,
        }
    })

    if (user) {
        console.log('✅ User found!')
        console.log(JSON.stringify(user, null, 2))
    } else {
        console.log(`❌ User '${email}' NOT FOUND in database!`)
        console.log('\n📋 Available users:')

        const allUsers = await prisma.user.findMany({
            select: {
                email: true,
                name: true,
                role: true,
                isApproved: true,
            }
        })

        console.table(allUsers)

        console.log('\n💡 Solution:')
        console.log('Run: npx ts-node prisma/seed-super-admin.ts')
        console.log('Or use one of the existing users above')
    }
}

main()
    .then(async () => {
        await prisma.$disconnect()
    })
    .catch(async (e) => {
        console.error('❌ Error:', e)
        await prisma.$disconnect()
        process.exit(1)
    })
