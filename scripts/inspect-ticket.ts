
import { prisma } from '@/lib/prisma'

async function main() {
    const shortId = 'CMIYCHIM'
    const tickets = await prisma.ticket.findMany()
    const ticket = tickets.find(t => t.id.toUpperCase().startsWith(shortId))

    if (ticket) {
        console.log('Ticket Found:')
        console.log('ID:', ticket.id)
        console.log('Title:', ticket.title)
        console.log('Status:', ticket.status)
        console.log('ReporterId:', ticket.reporterId)

        const reporter = await prisma.user.findUnique({ where: { id: ticket.reporterId } })
        console.log('Reporter Name:', reporter?.name)
        console.log('Reporter Email:', reporter?.email)
        console.log('Reporter Role:', reporter?.role)
    } else {
        console.log('Ticket not found with short ID:', shortId)
    }
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect())
