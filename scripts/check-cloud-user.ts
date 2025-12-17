const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function main() {
    console.log('🔍 Checking for Super Admin in Database...')
    const user = await prisma.user.findUnique({
        where: { email: 'support@nexhub.id' },
    })

    if (user) {
        console.log('✅ User FOUND:')
        console.log(`- ID: ${user.id}`)
        console.log(`- Email: ${user.email}`)
        console.log(`- Role: ${user.role}`)
        console.log(`- Hash Exists: ${!!user.password}`)
        console.log(`- Is Approved: ${user.isApproved}`)
    } else {
        console.log('❌ User NOT FOUND in this database.')
    }
}

main()
    .catch((e) => console.error(e))
    .finally(async () => await prisma.$disconnect())
