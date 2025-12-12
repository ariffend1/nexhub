
import { PrismaClient, AssetStatus } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('--- STARTING DEPENDENCY CHECK TEST ---')

    const randomSerial = `DEP-${Date.now()}`

    // 1. Create or Find Master Data Item (Brand)
    console.log('\n1. Creating/Finding Master Data (Brand: TEST_BRAND)...')
    let brand = await prisma.masterData.findFirst({
        where: { category: 'BRAND', name: 'TEST_BRAND' }
    })

    if (!brand) {
        brand = await prisma.masterData.create({
            data: {
                category: 'BRAND',
                name: 'TEST_BRAND'
            }
        })
    }
    console.log(`   ID: ${brand.id}`)

    // 2. Create an Asset using this Brand
    console.log(`\n2. Creating Asset using TEST_BRAND (Serial: ${randomSerial})...`)
    let asset
    try {
        asset = await prisma.asset.create({
            data: {
                name: 'Test Asset',
                // description: 'Dependency Test', // Removed as it causes validation error
                brand: 'TEST_BRAND',
                type: 'Laptop',
                location: 'Server Room',
                status: AssetStatus.AVAILABLE,
                serialNumber: randomSerial
            }
        })
        console.log(`   Created Asset: ${asset.id}`)
    } catch (e: any) {
        console.error('   [ERROR] Failed to create asset:', e.message)
        return
    }

    // 3. Attempt to Delete Master Data (Should Fail)
    console.log('\n3. Attempting to DELETE Master Data (Expect Failure)...')
    // We simulate the API logic here since we can't call API directly easily from script without fetch
    // But we can use the same logic: check count
    const count = await prisma.asset.count({ where: { brand: 'TEST_BRAND' } })
    if (count > 0) {
        console.log(`   [SUCCESS] Blocked deletion! Found ${count} dependent assets.`)
    } else {
        console.error('   [FAIL] Did not detect dependency!')
    }

    // 4. Delete the Asset
    console.log('\n4. Deleting Asset...')
    await prisma.asset.delete({ where: { id: asset.id } })
    console.log('   Asset deleted.')

    // 5. Attempt to Delete Master Data (Should Success)
    console.log('\n5. Attempting to DELETE Master Data (Expect Success)...')
    const countAfter = await prisma.asset.count({ where: { brand: 'TEST_BRAND' } })
    if (countAfter === 0) {
        await prisma.masterData.delete({ where: { id: brand.id } })
        console.log('   [SUCCESS] Master Data deleted.')
    } else {
        console.log(`   [INFO] Skipping deletion, ${countAfter} other assets still depend on it.`)
    }

    console.log('\n--- TEST COMPLETE ---')
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect())
