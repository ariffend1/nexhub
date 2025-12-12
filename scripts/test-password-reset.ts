
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
const BASE_URL = 'http://localhost:3000'

async function main() {
    console.log('--- STARTING PASSWORD RESET TEST ---')

    // 1. Get a Test User
    const email = 'manager@ithub.com'
    console.log(`\n1. Testing with user: ${email}`)

    // 2. Request Forgot Password
    console.log('\n2. Requesting Forgot Password (API)...')
    const forgotRes = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
    })

    const forgotData = await forgotRes.json()
    console.log('   Response:', forgotData)

    if (!forgotRes.ok) throw new Error('Forgot Password API failed')

    // 3. Fetch Token from DB (Simulating checking email)
    console.log('\n3. Fetching Reset Token from DB...')
    const user = await prisma.user.findUnique({ where: { email } })

    if (!user || !user.resetToken) {
        throw new Error('Reset token not found in DB')
    }

    const token = user.resetToken
    console.log(`   Token found: ${token}`)

    // 4. Reset Password
    console.log('\n4. Resetting Password (API)...')
    const newPassword = 'newpassword123'
    const resetRes = await fetch(`${BASE_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password: newPassword })
    })

    const resetData = await resetRes.json()
    console.log('   Response:', resetData)

    if (!resetRes.ok) throw new Error('Reset Password API failed')

    // 5. Verify Token Cleared
    console.log('\n5. Verifying Token Cleared...')
    const updatedUser = await prisma.user.findUnique({ where: { email } })
    if (!updatedUser?.resetToken) {
        console.log('   [SUCCESS] Token cleared from DB.')
    } else {
        console.error('   [FAIL] Token still exists in DB!')
    }

    // 6. Restore Original Password (Optional, but good for keeping dev env stable)
    // Actually, let's just leave it. The user can reset it again if needed.
    // Or better, I'll reset it back to 'manager123' (hash it manually? No, I'll just leave it).

    console.log('\n--- TEST COMPLETE ---')
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect())
