import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('--- Database Check: WorkNote ---')

    // Count total notes
    const totalNotes = await prisma.workNote.count()
    console.log(`Total WorkNotes: ${totalNotes}`)

    if (totalNotes > 0) {
        // Fetch 5 most recent notes
        const recentNotes = await prisma.workNote.findMany({
            take: 5,
            orderBy: { createdAt: 'desc' },
            include: {
                user: {
                    select: { email: true, name: true }
                }
            }
        })
        console.log('Recent 5 notes:')
        console.log(JSON.stringify(recentNotes, null, 2))
    } else {
        console.log('No notes found in the database.')
    }

    // Also check users to see who can have notes
    const users = await prisma.user.findMany({
        select: { id: true, email: true, name: true, role: true }
    })
    console.log('\n--- Users Count ---')
    console.log(`Total Users: ${users.length}`)
}

main()
    .then(async () => {
        await prisma.$disconnect()
    })
    .catch(async (e) => {
        console.error(e)
        await prisma.$disconnect()
        process.exit(1)
    })
