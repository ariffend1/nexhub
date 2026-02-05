const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function verifyLogin() {
    const email = 'support@nexhub.id'
    const password = 'nexhub-secure-root-2025'

    console.log(`\n🔐 Verifying login for: ${email}`)

    const user = await prisma.user.findUnique({
        where: { email }
    })

    if (!user) {
        console.log('❌ User not found!')
        return
    }

    console.log(`✅ User found: ${user.name} (${user.role})`)
    console.log(`   isApproved: ${user.isApproved}`)
    console.log(`   isBlocked: ${user.isBlocked}`)
    console.log(`   Password hash (first 30 chars): ${user.password?.substring(0, 30)}...`)

    // Test password
    const isMatch = await bcrypt.compare(password, user.password)

    if (isMatch) {
        console.log('\n✅ PASSWORD MATCHES! Login should work.')
    } else {
        console.log('\n❌ PASSWORD DOES NOT MATCH!')
        console.log('   Re-hashing password now...')

        const newHash = await bcrypt.hash(password, 10)
        await prisma.user.update({
            where: { email },
            data: { password: newHash }
        })
        console.log('   ✅ Password updated. Try logging in again.')
    }

    await prisma.$disconnect()
}

verifyLogin()
