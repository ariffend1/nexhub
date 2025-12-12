
import { prisma } from '@/lib/prisma'

async function main() {
    const user = await prisma.user.findUnique({
        where: { email: 'root@ithub.com' }
    })

    if (user) {
        console.log(`✅ Super Admin Found: ${user.email} | Role: ${user.role} | Approved: ${user.isApproved}`)
    } else {
        console.log('❌ Super Admin NOT found')
    }
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect())
