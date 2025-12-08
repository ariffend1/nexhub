const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
    console.log('Start seeding analytics data...')

    // Get Users
    const manager = await prisma.user.findUnique({ where: { email: 'manager@ithub.com' } })
    const tech = await prisma.user.findUnique({ where: { email: 'tech@ithub.com' } })
    const employee = await prisma.user.findUnique({ where: { email: 'user@ithub.com' } })

    if (!manager || !tech || !employee) {
        console.error('Please run the basic seed first to create users.')
        return
    }

    // 1. Create Assets
    const assetStatuses = ['AVAILABLE', 'IN_USE', 'BROKEN', 'MAINTENANCE', 'RETIRED']
    const assetTypes = ['Laptop', 'Monitor', 'Server', 'Printer', 'Mouse']

    for (let i = 0; i < 15; i++) {
        const status = assetStatuses[Math.floor(Math.random() * assetStatuses.length)]
        const type = assetTypes[Math.floor(Math.random() * assetTypes.length)]

        await prisma.asset.create({
            data: {
                name: `${type} ${100 + i}`,
                brand: 'Generic',
                type: type,
                serialNumber: `SN-${Math.random().toString(36).substring(7).toUpperCase()}`,
                location: 'Office A',
                status: status,
            }
        })
    }
    console.log('Created 15 Assets')

    // 2. Create Tickets (Past 7 Days)
    const ticketStatuses = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']

    for (let i = 0; i < 30; i++) {
        const status = ticketStatuses[Math.floor(Math.random() * ticketStatuses.length)]
        const daysAgo = Math.floor(Math.random() * 10)
        const date = new Date()
        date.setDate(date.getDate() - daysAgo)

        await prisma.ticket.create({
            data: {
                title: `Issue #${i + 1}`,
                description: 'Something is not working properly.',
                status: status,
                priority: 'MEDIUM',
                reporterId: employee.id,
                assigneeId: Math.random() > 0.5 ? tech.id : null,
                createdAt: date,
                updatedAt: date
            }
        })
    }
    console.log('Created 30 Tickets')

    // 3. Create Tasks (Specific Types)
    const taskTypes = ['PROJECT', 'TODO', 'MAINTENANCE']
    const taskStatuses = ['TODO', 'IN_PROGRESS', 'DONE']

    for (const type of taskTypes) {
        for (let i = 0; i < 5; i++) {
            const status = taskStatuses[Math.floor(Math.random() * taskStatuses.length)]
            const daysFromNow = Math.floor(Math.random() * 14) - 3 // Mix of past and future
            const date = new Date()
            date.setDate(date.getDate() + daysFromNow)

            await prisma.task.create({
                data: {
                    title: `${type} Task #${i + 1} - ${status}`,
                    description: `Dummy ${type} task description.`,
                    type: type,
                    status: status,
                    priority: 'MEDIUM',
                    assigneeId: tech.id,
                    dueDate: date
                }
            })
        }
    }
    console.log('Created 15 Tasks (5 Project, 5 Todo, 5 Maintenance)')

    console.log('Seeding finished.')
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
