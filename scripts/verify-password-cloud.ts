const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function main() {
    const email = 'support@nexhub.id'
    const password = 'nexhub-secure-root-2025'

    console.log(`🔍 Verifying password for ${email}...`)

    const user = await prisma.user.findUnique({
        where: { email },
    })

    if (!user) {
        console.log('❌ User not found.')
        return
    }

    const match = await bcrypt.compare(password, user.password)

    if (match) {
        console.log('✅ Password MATCHES! The credentials are correct.')
    } else {
        console.log('❌ Password DOES NOT MATCH hash in DB.')
        console.log('Stored Hash:', user.password)
    }
}

main()
    .catch((e) => console.error(e))
    .finally(async () => await prisma.$disconnect())
