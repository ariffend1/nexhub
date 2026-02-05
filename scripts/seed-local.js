const { PrismaClient } = require('@prisma/client')
const { hash } = require('bcryptjs')
const { randomUUID } = require('crypto')

const prisma = new PrismaClient()

async function main() {
    console.log('🌱 Seeding Local Database...')
    const password = await hash('123456', 12)
    const rootPassword = await hash('nexhub-secure-root-2025', 12)

    // 1. Users
    const users = [
        { email: 'support@nexhub.id', name: 'Super Admin Local', role: 'SUPER_ADMIN', password: rootPassword },
        { email: 'manager@ithub.com', name: 'Manager Local', role: 'MANAGER', password },
        { email: 'tech@ithub.com', name: 'Technician Local', role: 'TECHNICIAN', password },
        { email: 'user@ithub.com', name: 'Employee Local', role: 'EMPLOYEE', password },
    ]

    for (const u of users) {
        await prisma.user.upsert({
            where: { email: u.email },
            update: {},
            create: {
                id: randomUUID(),
                email: u.email,
                name: u.name,
                password: u.password,
                role: u.role,
                isApproved: true,
                isBlocked: false,
                department: 'Local Dev Dept',
                updatedAt: new Date()
            }
        })
        console.log(`   Processed User: ${u.email}`)
    }

    // 2. Assets
    const assets = [
        { serialNumber: 'LOC-SRV-001', name: 'Local Dev Server', brand: 'Dell', type: 'Server', status: 'IN_USE', price: 50000000 },
        { serialNumber: 'LOC-TOOL-001', name: 'Local Fluke Tester', brand: 'Fluke', type: 'Tool', status: 'AVAILABLE', price: 15000000 }
    ]

    for (const a of assets) {
        await prisma.asset.upsert({
            where: { serialNumber: a.serialNumber },
            update: {},
            create: {
                id: randomUUID(),
                ...a,
                purchaseDate: new Date(),
                location: 'Local Lab',
                updatedAt: new Date()
            }
        })
    }
    console.log(`   Seeded ${assets.length} Assets`)

    // 3. Inventory
    const inventory = [
        { sku: 'LOC-CABLE-001', name: 'Local UTP Cable', quantity: 100, unit: 'roll', minStock: 10 },
        { sku: 'LOC-RJ45-001', name: 'Local RJ45 Box', quantity: 50, unit: 'box', minStock: 5 }
    ]

    for (const i of inventory) {
        await prisma.inventory.upsert({
            where: { sku: i.sku },
            update: {},
            create: {
                id: randomUUID(),
                ...i,
                location: 'Local Warehouse',
                updatedAt: new Date()
            }
        })
    }
    console.log(`   Seeded ${inventory.length} Inventory items`)

    // 4. System Settings (Default Feature Flags)
    const settings = [
        { key: 'ENABLE_ASSET_MANAGEMENT', value: 'true' },
        { key: 'ENABLE_INVENTORY', value: 'true' },
        { key: 'MAINTENANCE_MODE', value: 'false' },
        { key: 'companyName', value: 'NexHub Local' } // Required by settings page?
    ]

    for (const s of settings) {
        await prisma.systemSettings.upsert({
            where: { key: s.key },
            update: {},
            create: {
                id: randomUUID(),
                key: s.key,
                value: s.value,
                updatedAt: new Date()
            }
        })
    }
    console.log(`   Seeded System Settings`)

    console.log('✅ Local Seeding Complete!')
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
