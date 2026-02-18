
// @ts-nocheck
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

const DEFAULT_CATEGORIES = [
    'Laptop',
    'Desktop',
    'Server',
    'Monitor',
    'Printer',
    'NetworkDevice',
    'Peripheral',
    'Smartphone',
    'Tablet',
    'Software',
    'License',
    'Vehicle',
    'Furniture',
    'Tool' // Added Tool just in case
]

async function main() {
    console.log('🔍 Checking MasterData for ASSET_CATEGORY...')

    try {
        const existing = await prisma.masterData.findMany({
            where: { category: 'ASSET_CATEGORY' },
            select: { name: true }
        })

        console.log(`ℹ️ Found ${existing.length} categories:`, existing.map(e => e.name))

        const existingNames = new Set(existing.map(e => e.name))
        const toAdd = DEFAULT_CATEGORIES.filter(c => !existingNames.has(c))

        if (toAdd.length === 0) {
            console.log('✅ All default categories already exist.')
            return
        }

        console.log(`🛠️ Seeding ${toAdd.length} default categories...`)

        for (const name of toAdd) {
            await prisma.masterData.create({
                data: {
                    category: 'ASSET_CATEGORY',
                    name
                }
            })
            console.log(`   [ADDED] ${name}`)
        }

        console.log('✅ MasterData seeding completed.')

    } catch (e) {
        console.error('❌ Error:', e)
    } finally {
        await prisma.$disconnect()
    }
}

main()
