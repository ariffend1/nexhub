
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('Start seeding Master Data...')

    // Clear existing data to avoid duplicates/conflicts for this demo
    await prisma.masterData.deleteMany({})
    console.log('Cleared existing Master Data.')

    const brands = [
        'HP', 'Dell', 'Lenovo', 'Apple', 'Samsung',
        'Cisco', 'Ubiquiti', 'Logitech', 'Canon', 'Epson'
    ]

    const types = [
        'Laptop', 'Desktop', 'Server', 'Monitor', 'Printer',
        'Switch', 'Router', 'Access Point', 'Tablet', 'Smartphone'
    ]

    const locations = [
        'Server Room', 'Warehouse A', 'Warehouse B', 'Office 101', 'Office 102',
        'Meeting Room', 'Reception', 'IT Lab', 'Pantry', 'Lobby'
    ]

    const vendors = [
        'Bhinneka', 'Astrindo', 'Synnex', 'Ingram Micro', 'Datascrip'
    ]

    const allData = [
        ...brands.map(name => ({ category: 'BRAND', name })),
        ...types.map(name => ({ category: 'ASSET_TYPE', name })),
        ...locations.map(name => ({ category: 'LOCATION', name })),
        ...vendors.map(name => ({ category: 'VENDOR', name })),
    ]

    console.log(`Preparing to insert ${allData.length} items...`)

    for (const item of allData) {
        await prisma.masterData.create({
            data: item
        })
    }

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
