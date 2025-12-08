const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
    const asset = await prisma.asset.findFirst()
    console.log('ASSET_ID:', asset?.id)
}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect()
    })
