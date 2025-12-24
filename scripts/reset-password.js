const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

async function createOrResetAdmin() {
    const prisma = new PrismaClient()

    try {
        const hash = await bcrypt.hash('admin123', 10)

        // Try to find existing user
        const existing = await prisma.user.findUnique({
            where: { email: 'admin@nexhub.com' }
        })

        if (existing) {
            // Update password
            await prisma.user.update({
                where: { email: 'admin@nexhub.com' },
                data: { password: hash }
            })
            console.log('✅ Password reset successful for admin@nexhub.com')
        } else {
            // Create new admin user
            await prisma.user.create({
                data: {
                    email: 'admin@nexhub.com',
                    name: 'Admin',
                    password: hash,
                    role: 'ADMIN',
                    isApproved: true
                }
            })
            console.log('✅ Created new admin user: admin@nexhub.com')
        }
    } catch (error) {
        console.error('❌ Error:', error.message)
    } finally {
        await prisma.$disconnect()
    }
}

createOrResetAdmin()
