import { PrismaClient } from '@prisma/client'
import { sendNewTicketNotification, sendTicketAssignedNotification, sendCommentNotification, sendLowStockAlert } from './src/lib/notifications'

const prisma = new PrismaClient()

async function testNotifications() {
    console.log('--- START NOTIFICATION TESTS ---')

    // 1. Get Users
    const employeeA = await prisma.user.findUnique({ where: { email: 'employee.a@nexhub.id' } })
    const teknisiA = await prisma.user.findUnique({ where: { email: 'teknisi.a@nexhub.id' } })
    const managerA = await prisma.user.findUnique({ where: { email: 'manager.a@nexhub.id' } })

    if (!employeeA || !teknisiA || !managerA) {
        throw new Error('Test users missing!')
    }

    // 2. Simulate New Ticket (Employee A)
    console.log('\n[TEST 1] Creating New Ticket Notification...')
    const ticketId = 'test-ticket-' + Date.now()
    const ticketNumber = 'TKT-' + Math.floor(Math.random() * 10000)
    await sendNewTicketNotification(ticketId, ticketNumber, 'Internet Mati di Lantai 2', 'HIGH')
    console.log('✅ Action: sendNewTicketNotification called.')

    // 3. Simulate Assignment (Admin assigns to Technician A)
    console.log('\n[TEST 2] Assigning Ticket to Technician A...')
    await sendTicketAssignedNotification(ticketId, ticketNumber, 'Internet Mati di Lantai 2', teknisiA.id)
    console.log('✅ Action: sendTicketAssignedNotification called.')

    // 4. Simulate Comment (Technician A to Employee A)
    console.log('\n[TEST 3] Technician A adds a comment...')
    await sendCommentNotification(ticketId, ticketNumber, 'Mohon cek kabel LAN-nya pak.', 'Teknisi A', teknisiA.id)
    console.log('✅ Action: sendCommentNotification called.')

    // 5. Simulate Low Stock Alert
    console.log('\n[TEST 4] Simulating Low Stock Alert (Switch 24 Port)...')
    await sendLowStockAlert('Switch 24 Port', 2, 5)
    console.log('✅ Action: sendLowStockAlert called.')

    console.log('\n--- VERIFYING DATABASE RECORDS ---')
    const recentNotifications = await prisma.notification.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
            userId: true,
            title: true,
            type: true,
            user: { select: { name: true, role: true } }
        }
    })

    console.table(recentNotifications.map(n => ({
        To: `${n.user.name} (${n.user.role})`,
        Title: n.title,
        Type: n.type
    })))
}

testNotifications()
    .catch(console.error)
    .finally(() => prisma.$disconnect())
