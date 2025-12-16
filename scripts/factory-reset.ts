const { PrismaClient } = require('@prisma/client')
const readline = require('readline')

const prisma = new PrismaClient()

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
})

async function factoryReset() {
    console.log('⚠️  WARNING: THIS WILL WIPE ALL DATA (TRANSACTIONS, TICKETS, INVENTORY)! ⚠️')
    console.log('Only Super Admin account and System Settings will be preserved.')

    rl.question('Are you sure? Type "RESET" to confirm: ', async (answer) => {
        if (answer !== 'RESET') {
            console.log('Aborted.')
            process.exit(0)
        }

        console.log('\n🧹 Starting Factory Reset...')

        try {
            // 1. Transaction Data (Deepest first)
            console.log('Deleting Transactions & Requests...')
            await prisma.stockOpnameItem.deleteMany()
            await prisma.stockOpname.deleteMany()
            await prisma.inventoryTransaction.deleteMany()
            await prisma.stockAdjustmentRequest.deleteMany()
            await prisma.partRequest.deleteMany()
            await prisma.purchaseRequest.deleteMany()

            // 2. Work Items
            console.log('Deleting Tickets & Tasks...')
            await prisma.attachment.deleteMany()
            await prisma.checklist.deleteMany()
            await prisma.comment.deleteMany() // Comments on tickets
            await prisma.notification.deleteMany() // User notifications
            await prisma.ticket.deleteMany()
            await prisma.task.deleteMany()

            // 3. Inventory & Assets
            console.log('Deleting Inventory & Assets...')
            await prisma.inventory.deleteMany()
            await prisma.asset.deleteMany()

            // 4. Knowledge Base
            console.log('Deleting Knowledge Base...')
            await prisma.article.deleteMany()

            // 5. Master Data
            console.log('Deleting Master Data (Locations, Categories, etc)...')
            await prisma.masterData.deleteMany()
            await prisma.category.deleteMany()
            await prisma.location.deleteMany()

            // 6. Audit Logs
            console.log('Cleaning Audit Logs...')
            await prisma.auditLog.deleteMany()

            // 7. Users (Keep SUPER_ADMIN)
            console.log('Cleaning Users (Preserving SUPER_ADMIN)...')
            const superAdmins = await prisma.user.findMany({ where: { role: 'SUPER_ADMIN' } })
            const superAdminIds = superAdmins.map(u => u.id)

            const deletedUsers = await prisma.user.deleteMany({
                where: {
                    NOT: {
                        role: 'SUPER_ADMIN'
                    }
                }
            })
            console.log(`Deleted ${deletedUsers.count} users.`)

            console.log('\n✅ FACTORY RESET COMPLETE!')
            console.log(`Preserved ${superAdmins.length} Super Admin(s).`)
            console.log('System is ready for new client handover.')

        } catch (error) {
            console.error('❌ Reset Failed:', error)
        } finally {
            await prisma.$disconnect()
            process.exit(0)
        }
    })
}

factoryReset()
