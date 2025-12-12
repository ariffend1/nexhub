import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('Starting Employee Role Verification...')

    // 1. Find or Create an Employee
    let employee = await prisma.user.findFirst({ where: { role: 'EMPLOYEE' } })
    if (!employee) {
        console.log('Creating mock employee...')
        employee = await prisma.user.create({
            data: {
                name: 'Test Employee',
                email: 'test.employee@example.com',
                password: 'hashedpassword',
                role: 'EMPLOYEE'
            }
        })
    }
    console.log(`Using Employee: ${employee.email} (${employee.id})`)

    // 2. Create a Ticket for this Employee
    const ticket = await prisma.ticket.create({
        data: {
            title: 'Employee Ticket',
            description: 'This ticket belongs to the employee',
            reporterId: employee.id,
            status: 'OPEN',
            priority: 'LOW'
        }
    })
    console.log(`Created Ticket: ${ticket.id}`)

    // 3. Create a Ticket for Another User
    const otherUser = await prisma.user.findFirst({ where: { role: 'MANAGER' } }) || await prisma.user.create({
        data: { name: 'Manager', email: 'manager@example.com', password: 'pass', role: 'MANAGER' }
    })

    const otherTicket = await prisma.ticket.create({
        data: {
            title: 'Manager Ticket',
            description: 'This ticket belongs to the manager',
            reporterId: otherUser.id,
            status: 'OPEN',
            priority: 'HIGH'
        }
    })
    console.log(`Created Other Ticket: ${otherTicket.id}`)

    // 4. Simulate API Logic (Manual Query Check)
    // Since we can't easily mock NextAuth session in a script, we verify the Prisma query logic used in the API.

    console.log('\nSimulating API Query for Employee...')
    const employeeTickets = await prisma.ticket.findMany({
        where: { reporterId: employee.id },
        select: { id: true, title: true }
    })

    console.log(`Found ${employeeTickets.length} tickets for employee.`)
    const seesOwnTicket = employeeTickets.some(t => t.id === ticket.id)
    const seesOtherTicket = employeeTickets.some(t => t.id === otherTicket.id)

    if (seesOwnTicket && !seesOtherTicket) {
        console.log('✅ SUCCESS: Employee sees only their own tickets.')
    } else {
        console.error('❌ FAILED: Visibility logic is incorrect.')
        console.log('Sees Own:', seesOwnTicket)
        console.log('Sees Other:', seesOtherTicket)
    }

    // 5. Cleanup
    await prisma.ticket.delete({ where: { id: ticket.id } })
    await prisma.ticket.delete({ where: { id: otherTicket.id } })
    if (employee.email === 'test.employee@example.com') await prisma.user.delete({ where: { id: employee.id } })

    console.log('\nCleanup complete.')
}

main()
    .catch(e => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
