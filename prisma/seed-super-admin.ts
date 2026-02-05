const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function main() {
    console.log('🌱 Starting Super Admin Seeding...')

    // 1. Create/Update Super Admin Account
    const hashedPassword = await bcrypt.hash('nexhub-secure-root-2025', 10)

    const superAdmin = await prisma.user.upsert({
        where: { email: 'support@nexhub.id' },
        update: {
            role: 'SUPER_ADMIN',
            // Password IS updated here to ensure we can login
            password: hashedPassword,
        },
        create: {
            id: `super_admin_${Date.now()}`,
            email: 'support@nexhub.id',
            name: 'NexHub Super Admin',
            password: hashedPassword,
            role: 'SUPER_ADMIN',
            isApproved: true,
            isBlocked: false,
            updatedAt: new Date(),
        },
    })

    console.log(`✅ Super Admin ready: ${superAdmin.email}`)

    // 2. Set Default Branding
    const defaultSettings = [
        { key: 'companyName', value: 'NexHub Corp' },
        { key: 'companyAddress', value: 'Headquarters' },
        { key: 'companyPhone', value: '(021) 000-0000' },
        { key: 'companyEmail', value: 'admin@nexhub.id' },
        { key: 'appName', value: 'NexHub' },
        { key: 'licenseTier', value: 'STANDARD' }, // STANDARD or PRO
        // Feature Flags
        { key: 'ENABLE_ASSET_MANAGEMENT', value: 'true' },
        { key: 'ENABLE_TICKET_CREATION', value: 'true' },
        { key: 'ENABLE_KNOWLEDGE_BASE', value: 'true' },
        { key: 'ENABLE_INVENTORY', value: 'true' },
        { key: 'ENABLE_TASK_MANAGEMENT', value: 'true' },
        { key: 'MAINTENANCE_MODE', value: 'false' },
    ]

    for (const setting of defaultSettings) {
        await prisma.systemSettings.upsert({
            where: { key: setting.key },
            update: {}, // Don't overwrite existing settings
            create: {
                key: setting.key,
                value: setting.value,
            },
        })
    }

    console.log('✅ Default System Settings and Feature Flags seeded.')
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
