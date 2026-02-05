const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function checkDatabase() {
    console.log('\n🔍 Checking Database Content...\n')

    try {
        // 1. Check Users
        const users = await prisma.user.findMany({
            select: { email: true, name: true, role: true, isApproved: true }
        })
        console.log(`👤 Found ${users.length} Users:`)
        users.forEach(u => console.log(`   - ${u.email} (${u.role}) [${u.isApproved ? 'Approved' : 'Pending'}]`))

        // 2. Check Assets
        const assetCount = await prisma.asset.count()
        console.log(`\n📦 Total Assets: ${assetCount}`)

        // 3. Check Inventory
        const inventoryCount = await prisma.inventory.count()
        console.log(`\n📋 Total Inventory Items: ${inventoryCount}`)

        // 4. Check Feature Flags
        const settings = await prisma.systemSettings.findMany()
        console.log(`\n⚙️  System Settings: ${settings.length} items found`)

    } catch (e) {
        console.error('\n❌ Database Connection Failed:', e.message)
    } finally {
        await prisma.$disconnect()
    }
}

checkDatabase()
