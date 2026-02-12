const { PrismaClient } = require('@prisma/client')

// Hardcoded connection string to localhost:5433 as discovered
const prisma = new PrismaClient({
    datasources: {
        db: {
            url: 'postgresql://nexhub:nexhub_password@localhost:5433/nexhub?schema=public'
        }
    }
})

async function main() {
    console.log('🚀 Starting Component System Test (5 Iterations)...\n')

    let parentId, childId, userId

    try {
        // 1. Setup Data
        console.log('📝 Setting up test data...')

        // precise timestamp for unique serials
        const ts = Date.now()

        // Get an admin user for "performedBy"
        const admin = await prisma.user.findFirst({
            where: { role: { in: ['ADMIN', 'SUPER_ADMIN', 'MANAGER'] } }
        })

        if (!admin) {
            throw new Error('No admin user found to perform actions')
        }
        userId = admin.id
        console.log(`👤 Using user: ${admin.name} (${admin.role})`)

        // Create Parent Asset
        const parent = await prisma.asset.create({
            data: {
                name: `Test Parent PC ${ts}`,
                type: 'PC',
                serialNumber: `TEST-PARENT-${ts}`,
                location: 'IT Lab',
                status: 'AVAILABLE'
            }
        })
        parentId = parent.id
        console.log(`🖥️ Created Parent: ${parent.name}`)

        // Create Child Asset
        const child = await prisma.asset.create({
            data: {
                name: `Test RAM ${ts}`,
                type: 'Components',
                serialNumber: `TEST-CHILD-${ts}`,
                location: 'IT Lab',
                status: 'AVAILABLE'
            }
        })
        childId = child.id
        console.log(`💾 Created Child: ${child.name}`)

        console.log('\n--- 🔄 Starting 5 Cycles ---\n')

        // 2. Loop 5 times
        for (let i = 1; i <= 5; i++) {
            console.log(`\n🔹 Cycle ${i}/5`)

            // --- A. DATA LINKING ---
            console.log(`   [Link] Linking component...`)
            await prisma.$transaction([
                prisma.asset.update({
                    where: { id: childId },
                    data: { parentAssetId: parentId }
                }),
                prisma.assetComponentHistory.create({
                    data: {
                        assetId: parentId,
                        componentId: childId,
                        action: 'LINKED',
                        performedById: userId,
                        note: `Test Cycle ${i} - Link`
                    }
                })
            ])

            // Verify Link
            const childCheck = await prisma.asset.findUnique({ where: { id: childId }, include: { parentAsset: true } })
            if (childCheck.parentAssetId !== parentId) throw new Error('Link failed: parentId mismatch')
            console.log(`   ✅ Linked. Parent is ${childCheck.parentAsset.name}`)


            // --- B. MAINTENANCE LOG ---
            console.log(`   [Log] Adding maintenance log...`)
            await prisma.assetMaintenanceLog.create({
                data: {
                    assetId: parentId,
                    itemName: 'Test Mouse',
                    action: 'REPLACED',
                    reason: `Test Cycle ${i}`,
                    cost: 50000,
                    loggedById: userId
                }
            })
            console.log(`   ✅ Log added.`)


            // --- C. DATA UNLINKING ---
            console.log(`   [Unlink] Unlinking component...`)
            await prisma.$transaction([
                prisma.asset.update({
                    where: { id: childId },
                    data: { parentAssetId: null }
                }),
                prisma.assetComponentHistory.create({
                    data: {
                        assetId: parentId,
                        componentId: childId,
                        action: 'UNLINKED',
                        performedById: userId,
                        note: `Test Cycle ${i} - Unlink`
                    }
                })
            ])

            // Verify Unlink
            const childCheck2 = await prisma.asset.findUnique({ where: { id: childId } })
            if (childCheck2.parentAssetId !== null) throw new Error('Unlink failed: parentId not null')
            console.log(`   ✅ Unlinked.`)

            // Wait a bit to verify timestamps order if needed
            await new Promise(r => setTimeout(r, 500))
        }

        console.log('\n✅ All 5 cycles completed successfully!')

    } catch (error) {
        console.error('\n❌ Test Failed with error:', JSON.stringify(error, null, 2))
        console.error('Stack:', error.stack)
    } finally {
        // 3. Cleanup
        if (parentId || childId) {
            console.log('\n🧹 Cleaning up test data...')

            try {
                // Delete histories first due to foreign keys
                if (parentId && childId) {
                    await prisma.assetComponentHistory.deleteMany({
                        where: {
                            OR: [
                                { assetId: parentId },
                                { componentId: childId }
                            ]
                        }
                    })
                }

                if (parentId) {
                    await prisma.assetMaintenanceLog.deleteMany({
                        where: { assetId: parentId }
                    })
                }

                // Unlink child before deleting (just in case)
                if (childId) {
                    await prisma.asset.update({
                        where: { id: childId },
                        data: { parentAssetId: null }
                    }).catch(() => { })

                    await prisma.asset.delete({ where: { id: childId } })
                }

                if (parentId) await prisma.asset.delete({ where: { id: parentId } })

                console.log('✨ Cleanup complete.')
            } catch (cleanupError) {
                console.error('⚠️ Cleanup failed:', cleanupError.message)
            }
        }
        await prisma.$disconnect()
    }
}

main()
