const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function seedMasterData() {
    console.log('🌱 Seeding Master Data...')

    const masterData = [
        // BRAND
        { category: 'BRAND', name: 'Apple' },
        { category: 'BRAND', name: 'Dell' },
        { category: 'BRAND', name: 'HP' },
        { category: 'BRAND', name: 'Lenovo' },
        { category: 'BRAND', name: 'ASUS' },
        { category: 'BRAND', name: 'Acer' },
        { category: 'BRAND', name: 'Microsoft' },
        { category: 'BRAND', name: 'Samsung' },
        { category: 'BRAND', name: 'LG' },
        { category: 'BRAND', name: 'Logitech' },
        { category: 'BRAND', name: 'Cisco' },
        { category: 'BRAND', name: 'TP-Link' },

        // ASSET_TYPE
        { category: 'ASSET_TYPE', name: 'Laptop' },
        { category: 'ASSET_TYPE', name: 'Desktop' },
        { category: 'ASSET_TYPE', name: 'Monitor' },
        { category: 'ASSET_TYPE', name: 'Printer' },
        { category: 'ASSET_TYPE', name: 'Server' },
        { category: 'ASSET_TYPE', name: 'Router' },
        { category: 'ASSET_TYPE', name: 'Switch' },
        { category: 'ASSET_TYPE', name: 'Access Point' },
        { category: 'ASSET_TYPE', name: 'UPS' },
        { category: 'ASSET_TYPE', name: 'Projector' },
        { category: 'ASSET_TYPE', name: 'Tablet' },
        { category: 'ASSET_TYPE', name: 'Phone' },

        // LOCATION
        { category: 'LOCATION', name: 'Kantor Pusat' },
        { category: 'LOCATION', name: 'Lantai 1' },
        { category: 'LOCATION', name: 'Lantai 2' },
        { category: 'LOCATION', name: 'Lantai 3' },
        { category: 'LOCATION', name: 'Ruang Meeting A' },
        { category: 'LOCATION', name: 'Ruang Meeting B' },
        { category: 'LOCATION', name: 'Ruang Server' },
        { category: 'LOCATION', name: 'Gudang IT' },
        { category: 'LOCATION', name: 'Resepsionis' },
        { category: 'LOCATION', name: 'Warehouse' },

        // CATEGORY (for Stock Request)
        { category: 'CATEGORY', name: 'Hardware' },
        { category: 'CATEGORY', name: 'Software' },
        { category: 'CATEGORY', name: 'Network' },
        { category: 'CATEGORY', name: 'Peripherals' },
        { category: 'CATEGORY', name: 'Consumables' },
        { category: 'CATEGORY', name: 'Spare Parts' },
        { category: 'CATEGORY', name: 'Cables' },
        { category: 'CATEGORY', name: 'Storage' },
        { category: 'CATEGORY', name: 'Accessories' },
    ]

    let created = 0
    let skipped = 0

    for (const item of masterData) {
        // Check if exists
        const existing = await prisma.masterData.findFirst({
            where: { category: item.category, name: item.name }
        })

        if (existing) {
            skipped++
            continue
        }

        await prisma.masterData.create({ data: item })
        created++
    }

    console.log(`✅ Created: ${created} items`)
    console.log(`⏭️  Skipped (already exists): ${skipped} items`)
    console.log('🎉 Done!')

    await prisma.$disconnect()
}

seedMasterData().catch(console.error)
