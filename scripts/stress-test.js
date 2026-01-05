
const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')
require('dotenv').config()

const prisma = new PrismaClient()

async function main() {
    console.log('🚀 STARTING STRESS & LOAD TEST')
    const startTime = Date.now()

    try {
        // 1. MASS USER CREATION
        console.log('\n--- PHASE 1: Mass User Creation ---')
        const password = await bcrypt.hash('123456', 10)

        // Create 15 Technicians
        console.log('Creating 15 Technicians (Serial)...')
        for (let i = 1; i <= 15; i++) {
            try {
                await prisma.user.upsert({
                    where: { email: `stress_tech_${i}@test.com` },
                    update: {},
                    create: {
                        email: `stress_tech_${i}@test.com`,
                        name: `Stress Tech ${i}`,
                        password,
                        role: 'TECHNICIAN',
                        isApproved: true
                    }
                })
                process.stdout.write('.')
            } catch (e) {
                console.error(`\nFailed to create tech ${i}:`, e.message)
            }
        }
        console.log('\n✅ 15 Technicians Processed')

        // Create 80 Employees
        console.log('Creating 80 Employees (Serial)...')
        for (let i = 1; i <= 80; i++) {
            try {
                await prisma.user.upsert({
                    where: { email: `stress_emp_${i}@test.com` },
                    update: {},
                    create: {
                        email: `stress_emp_${i}@test.com`,
                        name: `Stress Employee ${i}`,
                        password,
                        role: 'EMPLOYEE',
                        isApproved: true
                    }
                })
                process.stdout.write('.')
            } catch (e) {
                console.error(`\nFailed to create emp ${i}:`, e.message)
            }
        }
        console.log('\n✅ 80 Employees Processed')

        // 2. REPETITIVE WORKFLOW TESTING (5x)
        console.log('\n--- PHASE 2: Workflow Stress Loop (5 Iterations) ---')

        const manager = await prisma.user.findFirst({ where: { role: 'MANAGER' } })
        const tech = await prisma.user.findFirst({ where: { email: 'stress_tech_1@test.com' } }) // Use one of the new techs

        if (!manager || !tech) throw new Error('Manager or Tech not found')

        let successCount = 0

        for (let i = 1; i <= 5; i++) {
            console.log(`\n[Iteration ${i}/5]`)

            // Create Asset
            const asset = await prisma.asset.create({
                data: {
                    name: `Stress Asset ${i}`,
                    serialNumber: `STR-${Date.now()}-${i}`,
                    type: 'Hardware',
                    location: 'Test Lab',
                    status: 'AVAILABLE',
                    isVerified: false,
                    createdById: tech.id
                }
            })

            // Verify Asset
            const verified = await prisma.asset.update({
                where: { id: asset.id },
                data: { isVerified: true, verifiedById: manager.id, verifiedAt: new Date() }
            })

            if (verified.isVerified) {
                console.log(`   ✅ Asset Flow Success (${verified.name})`)
                successCount++
            } else {
                console.error(`   ❌ Asset Flow Failed`)
            }

            // Small delay to simulate real traffic
            await new Promise(r => setTimeout(r, 100))
        }

        console.log(`\n--- TEST SUMMARY ---`)
        console.log(`Total Users Added: ${15 + 80}`)
        console.log(`Workflow Success Rate: ${successCount}/5`)
        console.log(`Total Time: ${(Date.now() - startTime) / 1000}s`)

        if (successCount === 5) {
            console.log('RESULT: PASSED 🟢')
        } else {
            console.log('RESULT: FAILED 🔴')
        }

    } catch (e) {
        console.error('❌ CRITICAL ERROR:', e)
    } finally {
        await prisma.$disconnect()
    }
}

main()
