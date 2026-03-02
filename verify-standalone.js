const { PrismaClient } = require('@prisma/client')
const Pusher = require('pusher')
const dotenv = require('dotenv')
const path = require('path')

// Load .env
dotenv.config({ path: path.join(__dirname, '.env') })

const prisma = new PrismaClient()
const pusher = new Pusher({
    appId: process.env.PUSHER_APP_ID,
    key: process.env.NEXT_PUBLIC_PUSHER_KEY,
    secret: process.env.PUSHER_SECRET,
    cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER,
    useTLS: true,
})

async function createNotification(userId, title, message, type, link) {
    const notification = await prisma.notification.create({
        data: { userId, title, message, type, link }
    })
    try {
        await pusher.trigger(`user-notification-${userId}`, 'new-notification', notification)
        console.log(`   [Pusher] Event sent to user-notification-${userId}`)
    } catch (e) {
        console.error('   [Pusher] Error:', e.message)
    }
    return notification
}

async function main() {
    console.log('--- START NOTIFICATION TESTS (STANDALONE JS) ---')

    const employeeA = await prisma.user.findUnique({ where: { email: 'employee.a@nexhub.id' } })
    const teknisiA = await prisma.user.findUnique({ where: { email: 'teknisi.a@nexhub.id' } })
    const managerA = await prisma.user.findUnique({ where: { email: 'manager.a@nexhub.id' } })
    const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } })

    if (!employeeA || !teknisiA || !managerA || !admin) {
        throw new Error('Test users missing! Run create-test-users first.')
    }

    const ticketId = 'tst-' + Date.now()
    const ticketNumber = 'TKT-999'

    // 1. Employee creates ticket -> Notify Admin & Manager A
    console.log('\n[TEST 1] Employee A creates ticket -> Notifying Admin & Manager A...')
    await createNotification(admin.id, 'New Ticket: HIGH', `#${ticketNumber}: Internet Mati`, 'TICKET_NEW', `/dashboard/tickets?id=${ticketId}`)
    await createNotification(managerA.id, 'New Ticket: HIGH', `#${ticketNumber}: Internet Mati`, 'TICKET_NEW', `/dashboard/tickets?id=${ticketId}`)

    // 2. Admin assigns to Technician A -> Notify Technician A
    console.log('\n[TEST 2] Admin assigns ticket to Technician A -> Notifying Teknisi A...')
    await createNotification(teknisiA.id, 'Ticket Assigned', `Ticket #${ticketNumber} has been assigned to you`, 'TICKET_ASSIGNED', `/dashboard/tickets?id=${ticketId}`)

    // 3. Technician A comments -> Notify Employee A
    console.log('\n[TEST 3] Technician A adds comment -> Notifying Employee A...')
    await createNotification(employeeA.id, `New Comment on #${ticketNumber}`, 'Teknisi A: Sedang dicek kabelnya.', 'COMMENT_NEW', `/dashboard/tickets?id=${ticketId}`)

    // 4. Low Stock Alert -> Notify Manager A
    console.log('\n[TEST 4] Low Stock Alert -> Notifying Manager A & Admin...')
    await createNotification(managerA.id, 'Low Stock Alert', 'Switch 24 Port is low: 2 left (min: 5)', 'STOCK_ALERT', '/dashboard/inventory')
    await createNotification(admin.id, 'Low Stock Alert', 'Switch 24 Port is low: 2 left (min: 5)', 'STOCK_ALERT', '/dashboard/inventory')

    console.log('\n--- VERIFICATION DONE ---')
}

main().catch(console.error).finally(() => prisma.$disconnect())
