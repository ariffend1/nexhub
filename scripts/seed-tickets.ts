import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('Starting ticket seed...')

    // 1. Ensure Users Exist
    const users = {
        MANAGER: await upsertUser('manager@ithub.com', 'Manager One', 'MANAGER'),
        TECHNICIAN: await upsertUser('tech@ithub.com', 'Tech One', 'TECHNICIAN'),
        EMPLOYEE: await upsertUser('employee@ithub.com', 'Employee One', 'EMPLOYEE'),
    }

    // 2. Define Ticket Distribution
    const distribution = [
        { role: 'MANAGER', count: 3 },
        { role: 'TECHNICIAN', count: 5 },
        { role: 'EMPLOYEE', count: 7 },
    ]

    for (const group of distribution) {
        const reporter = users[group.role as keyof typeof users]
        console.log(`Creating ${group.count} tickets for ${group.role}...`)

        for (let i = 0; i < group.count; i++) {
            await createTicket(reporter, group.role, i + 1)
        }
    }

    console.log('Seeding completed successfully!')
}

async function upsertUser(email: string, name: string, role: any) {
    // Simple upsert to ensure user exists
    return await prisma.user.upsert({
        where: { email },
        update: {}, // Don't update if exists
        create: {
            email,
            name,
            password: '$2b$10$EpWaTgiFbY.s/q.b/u.7.O', // dummy hash
            role,
            isApproved: true
        }
    })
}

async function createTicket(reporter: any, role: string, index: number) {
    // Generate Ticket Number Logic (Replicated from API)
    const date = new Date()
    const day = String(date.getDate()).padStart(2, '0')
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const year = String(date.getFullYear()).slice(-2)
    const datePrefix = `T-${day}${month}${year}`

    // Count existing tickets with this prefix
    const countToday = await prisma.ticket.count({
        where: {
            ticketNumber: {
                startsWith: datePrefix
            }
        }
    })

    const sequence = String(countToday + 1).padStart(3, '0')
    const ticketNumber = `${datePrefix}-${sequence}`

    await prisma.ticket.create({
        data: {
            ticketNumber,
            title: `Test Ticket ${index} by ${role}`,
            description: `Auto-generated test ticket to verify numbering. Created by ${reporter.name} (${role}).`,
            priority: 'MEDIUM',
            status: 'OPEN',
            reporterId: reporter.id
        }
    })

    console.log(`  [+] Created ${ticketNumber}`)
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
