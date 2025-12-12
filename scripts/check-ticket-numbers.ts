import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    const tickets = await prisma.ticket.findMany({
        select: {
            id: true,
            ticketNumber: true,
            createdAt: true,
            title: true
        },
        orderBy: {
            createdAt: 'desc'
        }
    })

    console.log('Total Tickets:', tickets.length)
    console.log('---------------------------------------------------')
    console.log('| Created At          | Ticket Number        | Title')
    console.log('---------------------------------------------------')

    tickets.forEach(t => {
        console.log(`| ${t.createdAt.toISOString().split('T')[0]} | ${t.ticketNumber.padEnd(20)} | ${t.title.substring(0, 30)}`)
    })
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect())
