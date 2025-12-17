// @ts-nocheck
const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function main() {
    console.log('🔍 Checking User "ariffendi"...')
    // Searching by name/email pattern since user didn't specify exact email
    const users = await prisma.user.findMany({
        where: {
            OR: [
                { email: { contains: 'ariffendi', mode: 'insensitive' } },
                { name: { contains: 'ariffendi', mode: 'insensitive' } }
            ]
        }
    })

    if (users.length > 0) {
        console.log(`✅ Found ${users.length} user(s):`)
        users.forEach(u => {
            console.log(`--------------------------------`)
            console.log(`Email: ${u.email}`)
            console.log(`Role: ${u.role}`)
            console.log(`Is Approved: ${u.isApproved}`)
            console.log(`Has Password: ${!!u.password}`)
        })
    } else {
        console.log('❌ User "ariffendi" NOT FOUND.')
    }
}

main()
    .catch((e) => console.error(e))
    .finally(async () => await prisma.$disconnect())
