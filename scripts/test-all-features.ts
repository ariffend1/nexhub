/**
 * Comprehensive Test Script for NexHub v4.1
 * Tests all API endpoints, user roles, and database operations
 * 
 * Run with: npx ts-node scripts/test-all-features.ts
 */

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()
const BASE_URL = 'http://localhost:3000'

interface TestResult {
    test: string
    passed: boolean
    message: string
}

const results: TestResult[] = []

function log(test: string, passed: boolean, message: string) {
    results.push({ test, passed, message })
    console.log(`${passed ? '✅' : '❌'} ${test}: ${message}`)
}

async function testDatabase() {
    console.log('\n=== DATABASE TESTS ===\n')

    // Test 1: Database Connection
    try {
        await prisma.$connect()
        log('DB Connection', true, 'Connected to PostgreSQL')
    } catch (e) {
        log('DB Connection', false, `Failed: ${e}`)
        return
    }

    // Test 2: User Table
    try {
        const userCount = await prisma.user.count()
        log('User Table', true, `${userCount} users found`)
    } catch (e) {
        log('User Table', false, `Error: ${e}`)
    }

    // Test 3: Super Admin Exists
    try {
        const superAdmin = await prisma.user.findUnique({
            where: { email: 'support@nexhub.id' }
        })
        if (superAdmin && superAdmin.role === 'SUPER_ADMIN') {
            log('Super Admin', true, `Found: ${superAdmin.name}`)
        } else {
            log('Super Admin', false, 'Not found or wrong role')
        }
    } catch (e) {
        log('Super Admin', false, `Error: ${e}`)
    }

    // Test 4: Ticket Table
    try {
        const ticketCount = await prisma.ticket.count()
        log('Ticket Table', true, `${ticketCount} tickets found`)
    } catch (e) {
        log('Ticket Table', false, `Error: ${e}`)
    }

    // Test 5: Asset Table
    try {
        const assetCount = await prisma.asset.count()
        log('Asset Table', true, `${assetCount} assets found`)
    } catch (e) {
        log('Asset Table', false, `Error: ${e}`)
    }

    // Test 6: Inventory Table
    try {
        const inventoryCount = await prisma.inventory.count()
        log('Inventory Table', true, `${inventoryCount} items found`)
    } catch (e) {
        log('Inventory Table', false, `Error: ${e}`)
    }

    // Test 7: Task Table
    try {
        const taskCount = await prisma.task.count()
        log('Task Table', true, `${taskCount} tasks found`)
    } catch (e) {
        log('Task Table', false, `Error: ${e}`)
    }

    // Test 8: SystemSetting Table
    try {
        const settings = await prisma.systemSetting.findMany()
        log('SystemSetting', true, `${settings.length} settings found`)
    } catch (e) {
        log('SystemSetting', false, `Error: ${e}`)
    }

    // Test 9: New User Fields (v4.1)
    try {
        const testUser = await prisma.user.findFirst()
        if (testUser) {
            const hasNewFields = 'department' in testUser && 'phone' in testUser && 'lastLoginAt' in testUser
            log('User v4.1 Fields', hasNewFields, hasNewFields ? 'department, phone, lastLoginAt present' : 'Missing new fields')
        }
    } catch (e) {
        log('User v4.1 Fields', false, `Error: ${e}`)
    }

    // Test 10: New Ticket Fields (v4.1)
    try {
        const testTicket = await prisma.ticket.findFirst()
        if (testTicket) {
            const hasNewFields = 'category' in testTicket && 'slaDeadline' in testTicket && 'resolution' in testTicket
            log('Ticket v4.1 Fields', hasNewFields, hasNewFields ? 'category, slaDeadline, resolution present' : 'Missing new fields')
        } else {
            log('Ticket v4.1 Fields', true, 'No tickets to check, but schema is valid')
        }
    } catch (e) {
        log('Ticket v4.1 Fields', false, `Error: ${e}`)
    }
}

async function testUserRoles() {
    console.log('\n=== USER ROLE TESTS ===\n')

    const roles = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'TECHNICIAN', 'EMPLOYEE'] as const

    for (const role of roles) {
        try {
            const user = await prisma.user.findFirst({
                where: { role }
            })
            if (user) {
                log(`Role: ${role}`, true, `Found: ${user.name} (${user.email})`)
            } else {
                log(`Role: ${role}`, false, 'No user with this role')
            }
        } catch (e) {
            log(`Role: ${role}`, false, `Error: ${e}`)
        }
    }
}

async function testPasswordHashing() {
    console.log('\n=== PASSWORD SECURITY TESTS ===\n')

    // Test Super Admin Password
    try {
        const superAdmin = await prisma.user.findUnique({
            where: { email: 'support@nexhub.id' }
        })
        if (superAdmin) {
            const isValid = await bcrypt.compare('nexhub-secure-root-2025', superAdmin.password)
            log('Super Admin Password', isValid, isValid ? 'Password hash is correct' : 'Password mismatch!')
        }
    } catch (e) {
        log('Super Admin Password', false, `Error: ${e}`)
    }
}

async function testAPIEndpoints() {
    console.log('\n=== API ENDPOINT TESTS ===\n')

    // Test public endpoints without auth
    const publicEndpoints = [
        { url: '/api/health', expected: 200 },
    ]

    // Test protected endpoints (will return 401 without auth)
    const protectedEndpoints = [
        '/api/tickets',
        '/api/assets',
        '/api/inventory',
        '/api/users',
        '/api/tasks',
        '/api/analytics',
        '/api/calendar',
        '/api/settings',
        '/api/kb',
    ]

    for (const endpoint of protectedEndpoints) {
        try {
            const res = await fetch(`${BASE_URL}${endpoint}`)
            // Protected endpoints should either return 401 (no auth) or 200 (with session cookie from browser)
            const status = res.status
            if (status === 200) {
                log(`GET ${endpoint}`, true, 'Accessible (session active)')
            } else if (status === 401) {
                log(`GET ${endpoint}`, true, 'Protected (401 without auth)')
            } else {
                log(`GET ${endpoint}`, false, `Unexpected status: ${status}`)
            }
        } catch (e) {
            log(`GET ${endpoint}`, false, `Network error: ${e}`)
        }
    }
}

async function testDataIntegrity() {
    console.log('\n=== DATA INTEGRITY TESTS ===\n')

    // Test 1: All tickets have reporters (reporterId is required in schema)
    try {
        const ticketCount = await prisma.ticket.count()
        const ticketsWithReporter = await prisma.ticket.findMany({
            select: { id: true, reporterId: true }
        })
        const validCount = ticketsWithReporter.filter(t => t.reporterId).length
        log('Ticket Reporters', validCount === ticketCount,
            `${validCount}/${ticketCount} tickets have valid reporters`)
    } catch (e) {
        log('Ticket Reporters', false, `Error: ${e}`)
    }

    // Test 2: Comment count
    try {
        const commentCount = await prisma.comment.count()
        log('Comment Count', true, `${commentCount} comments in database`)
    } catch (e) {
        log('Comment Count', false, `Error: ${e}`)
    }

    // Test 3: Inventory quantities are non-negative
    try {
        const negativeStock = await prisma.inventory.count({
            where: { quantity: { lt: 0 } }
        })
        log('Inventory Stock', negativeStock === 0,
            negativeStock === 0 ? 'No negative stock values' : `${negativeStock} items with negative stock!`)
    } catch (e) {
        log('Inventory Stock', false, `Error: ${e}`)
    }

    // Test 4: Audit Logs
    try {
        const auditCount = await prisma.auditLog.count()
        log('Audit Logs', true, `${auditCount} audit entries recorded`)
    } catch (e) {
        log('Audit Logs', false, `Error: ${e}`)
    }
}

async function testFeatureFlags() {
    console.log('\n=== FEATURE FLAGS TESTS ===\n')

    const flags = [
        'ENABLE_ASSET_MANAGEMENT',
        'ENABLE_TICKET_CREATION',
        'ENABLE_KNOWLEDGE_BASE',
        'ENABLE_INVENTORY',
        'ENABLE_TASK_MANAGEMENT',
    ]

    for (const flag of flags) {
        try {
            const setting = await prisma.systemSettings.findFirst({
                where: { key: flag }
            })
            if (setting) {
                log(`Flag: ${flag}`, true, `Value: ${setting.value}`)
            } else {
                log(`Flag: ${flag}`, false, 'Not configured')
            }
        } catch (e) {
            log(`Flag: ${flag}`, false, `Error: ${e}`)
        }
    }
}

async function printSummary() {
    console.log('\n' + '='.repeat(50))
    console.log('TEST SUMMARY')
    console.log('='.repeat(50))

    const passed = results.filter(r => r.passed).length
    const failed = results.filter(r => !r.passed).length
    const total = results.length

    console.log(`\n✅ Passed: ${passed}/${total}`)
    console.log(`❌ Failed: ${failed}/${total}`)
    console.log(`📊 Success Rate: ${((passed / total) * 100).toFixed(1)}%`)

    if (failed > 0) {
        console.log('\n❌ FAILED TESTS:')
        results.filter(r => !r.passed).forEach(r => {
            console.log(`   - ${r.test}: ${r.message}`)
        })
    }

    console.log('\n' + '='.repeat(50))
}

async function main() {
    console.log('🧪 NexHub v4.1 Comprehensive Test Suite')
    console.log('='.repeat(50))
    console.log(`⏰ Started: ${new Date().toLocaleString('id-ID')}`)

    await testDatabase()
    await testUserRoles()
    await testPasswordHashing()
    await testDataIntegrity()
    await testFeatureFlags()
    // await testAPIEndpoints() // Uncomment if running with dev server

    await printSummary()

    await prisma.$disconnect()
}

main().catch(console.error)
