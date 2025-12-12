import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('Starting Ticket Refinement Verification...')

    // 1. Test Ticket Creation with Validation
    console.log('\n1. Testing Ticket Creation Validation...')
    try {
        // @ts-ignore - Intentional missing fields
        await prisma.ticket.create({
            data: {
                priority: 'HIGH'
            }
        })
        console.error('❌ Failed: Should have thrown error for missing title/description (Prisma level check)')
    } catch (e) {
        console.log('✅ Success: Prisma caught missing required fields')
    }

    // 2. Create a Valid Ticket
    console.log('\n2. Creating a Valid Ticket...')
    const user = await prisma.user.findFirst()
    if (!user) {
        console.error('❌ No user found to create ticket')
        return
    }

    const ticket = await prisma.ticket.create({
        data: {
            title: 'Verification Ticket',
            description: 'Testing refinement changes',
            priority: 'HIGH',
            reporterId: user.id,
            status: 'OPEN'
        }
    })
    console.log(`✅ Ticket created: ${ticket.id}`)

    // 3. Test Status Transition
    console.log('\n3. Testing Status Transition...')
    const updatedTicket = await prisma.ticket.update({
        where: { id: ticket.id },
        data: {
            status: 'IN_PROGRESS',
            assignedAt: new Date()
        }
    })

    if (updatedTicket.status === 'IN_PROGRESS') {
        console.log('✅ Status updated to IN_PROGRESS')
    } else {
        console.error('❌ Failed to update status')
    }

    // 4. Test Attachment Association (Mock)
    console.log('\n4. Testing Attachment Association...')
    const attachment = await prisma.attachment.create({
        data: {
            fileName: 'test-log.txt',
            fileUrl: '/uploads/test-log.txt',
            fileType: 'text/plain',
            fileSize: 1024,
            ticketId: ticket.id
        }
    })
    console.log(`✅ Attachment added: ${attachment.id}`)

    // 5. Cleanup
    console.log('\n5. Cleaning up...')
    await prisma.attachment.delete({ where: { id: attachment.id } })
    await prisma.ticket.delete({ where: { id: ticket.id } })
    console.log('✅ Cleanup complete')
}

main()
    .catch(e => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
