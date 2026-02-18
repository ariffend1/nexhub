// @ts-nocheck
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
    console.log('🔄 Starting Legacy Asset Category Cleanup...')

    try {
        // 1. Get all distinct asset types
        console.log('🔍 Scanning Asset table for used types...')
        const assets = await prisma.asset.findMany({
            select: { type: true },
            distinct: ['type']
        })

        const usedTypes = assets.map(a => a.type).filter(t => t) // filter null/undefined if any
        console.log(`✅ Found ${usedTypes.length} distinct asset types currently in use.`)

        // 2. Get existing MasterData categories
        console.log('🔍 fetching MasterData (ASSET_CATEGORY)...')
        const masterCategories = await prisma.masterData.findMany({
            where: { category: 'ASSET_CATEGORY' },
            select: { name: true }
        })

        const existingTypes = new Set(masterCategories.map(mc => mc.name))
        console.log(`✅ Found ${existingTypes.size} existing categories in MasterData.`)

        // 3. Identify missing types
        const missingTypes = usedTypes.filter(type => !existingTypes.has(type))

        if (missingTypes.length === 0) {
            console.log('✨ All asset types are already in MasterData. No action needed.')
            return
        }

        console.log(`⚠️ Found ${missingTypes.length} missing categories:`, missingTypes)
        console.log('🛠️ Fixing missing categories...')

        // 4. Insert missing types
        for (const type of missingTypes) {
            try {
                const created = await prisma.masterData.create({
                    data: {
                        category: 'ASSET_CATEGORY',
                        name: type
                    }
                })
                console.log(`   [ADDED] ${type} (ID: ${created.id})`)
            } catch (error) {
                console.log(`   [FAILED] ${type}:`, error.message)
            }
        }

        console.log('\n✅ Legacy Asset Category Cleanup Completed!')

    } catch (e) {
        console.error('❌ Error:', e)
    } finally {
        await prisma.$disconnect()
    }
}

main()
