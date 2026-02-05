import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    const password = await hash('123456', 12)

    console.log('Seeding NexHub v4.3.0 modules...')

    // 1. Ensure core users exist
    const manager = await prisma.user.upsert({
        where: { email: 'manager@ithub.com' },
        update: {},
        create: {
            email: 'manager@ithub.com',
            name: 'Manager Test',
            password,
            role: 'MANAGER',
            department: 'IT Infrastructure',
        },
    })

    const technician = await prisma.user.upsert({
        where: { email: 'tech@ithub.com' },
        update: {},
        create: {
            email: 'tech@ithub.com',
            name: 'Teknisi Test',
            password,
            role: 'TECHNICIAN',
            department: 'IT Support',
        },
    })

    // 1.5. Seed Master Data for dropdowns
    const masterDataItems = [
        // Brands
        { category: 'BRAND', name: 'Dell' },
        { category: 'BRAND', name: 'HP' },
        { category: 'BRAND', name: 'Lenovo' },
        { category: 'BRAND', name: 'Apple' },
        { category: 'BRAND', name: 'Asus' },
        { category: 'BRAND', name: 'Acer' },
        { category: 'BRAND', name: 'Fluke' },
        { category: 'BRAND', name: 'Makita' },
        { category: 'BRAND', name: 'Cisco' },
        { category: 'BRAND', name: 'Ubiquiti' },
        // Asset Types
        { category: 'ASSET_TYPE', name: 'Laptop' },
        { category: 'ASSET_TYPE', name: 'Desktop' },
        { category: 'ASSET_TYPE', name: 'Server' },
        { category: 'ASSET_TYPE', name: 'Monitor' },
        { category: 'ASSET_TYPE', name: 'Printer' },
        { category: 'ASSET_TYPE', name: 'Network Equipment' },
        { category: 'ASSET_TYPE', name: 'Tool' },
        { category: 'ASSET_TYPE', name: 'UPS' },
        // Locations
        { category: 'LOCATION', name: 'IT Storage Lab' },
        { category: 'LOCATION', name: 'Maintenance Room' },
        { category: 'LOCATION', name: 'Data Center B-01' },
        { category: 'LOCATION', name: 'Warehouse A' },
        { category: 'LOCATION', name: 'Office Floor 1' },
        { category: 'LOCATION', name: 'Office Floor 2' },
        { category: 'LOCATION', name: 'Server Room' },
        // Categories (for Inventory/Stock)
        { category: 'CATEGORY', name: 'Cabling' },
        { category: 'CATEGORY', name: 'Spare Parts' },
        { category: 'CATEGORY', name: 'Consumables' },
        { category: 'CATEGORY', name: 'Networking' },
        { category: 'CATEGORY', name: 'Storage' },
    ]

    for (const item of masterDataItems) {
        await prisma.masterData.upsert({
            where: { category_name: { category: item.category, name: item.name } },
            update: {},
            create: { category: item.category, name: item.name },
        })
    }
    console.log('✓ Master Data seeded')


    // 2. Add some Assets for Checkout & Maintenance
    const tool1 = await prisma.asset.upsert({
        where: { serialNumber: 'TL-FLUKE-001' },
        update: {},
        create: {
            name: 'Fluke Network Tester',
            brand: 'Fluke',
            type: 'Tool',
            serialNumber: 'TL-FLUKE-001',
            location: 'IT Storage Lab',
            status: 'AVAILABLE',
            purchaseDate: new Date('2023-01-15'),
            price: 15000000,
        },
    })

    const tool2 = await prisma.asset.upsert({
        where: { serialNumber: 'TL-MAKITA-002' },
        update: {},
        create: {
            name: 'Makita Cordless Drill',
            brand: 'Makita',
            type: 'Tool',
            serialNumber: 'TL-MAKITA-002',
            location: 'Maintenance Room',
            status: 'AVAILABLE',
            purchaseDate: new Date('2023-06-20'),
            price: 2500000,
        },
    })

    const server1 = await prisma.asset.upsert({
        where: { serialNumber: 'SRV-DELL-P01' },
        update: {},
        create: {
            name: 'Production Server A1',
            brand: 'Dell',
            type: 'Server',
            serialNumber: 'SRV-DELL-P01',
            location: 'Data Center B-01',
            status: 'IN_USE',
            hostname: 'prod-srv-a1',
            ipAddress: '10.0.1.10',
        },
    })

    // 3. Add Inventory for Checkout
    const part1 = await prisma.inventory.upsert({
        where: { sku: 'CBL-CAT6-100' },
        update: {},
        create: {
            name: 'UTP Cat6 Cable',
            sku: 'CBL-CAT6-100',
            description: '100m Roll Cat6 Blue',
            quantity: 10,
            unit: 'roll',
            minStock: 2,
            location: 'Warehouse A',
        },
    })

    const part2 = await prisma.inventory.upsert({
        where: { sku: 'RJ45-PAND-001' },
        update: {},
        create: {
            name: 'RJ45 Connector Panduit',
            sku: 'RJ45-PAND-001',
            description: 'Panduit Cat6 Connectors (100pcs/box)',
            quantity: 50,
            unit: 'box',
            minStock: 10,
            location: 'Warehouse A',
        },
    })

    // 4. Add Maintenance Schedules
    const today = new Date()
    const nextWeek = new Date()
    nextWeek.setDate(today.getDate() + 7)

    const schedule1 = await prisma.maintenanceSchedule.create({
        data: {
            assetId: server1.id,
            title: 'Server Clean-up & Dusting',
            description: 'General cleaning of server hardware and checking fans.',
            frequency: 'MONTHLY',
            scheduledDate: nextWeek,
            notifyDaysBefore: 3,
        },
    })

    const schedule2 = await prisma.maintenanceSchedule.upsert({
        where: { id: 'seed-overdue-maint' },
        update: {},
        create: {
            id: 'seed-overdue-maint',
            assetId: server1.id,
            title: 'Firmware Update',
            description: 'Update BIOS and iDRAC firmware to latest stable version.',
            frequency: 'QUARTERLY',
            scheduledDate: new Date(today.getTime() - 86400000 * 2), // 2 days ago (Overdue)
            notifyDaysBefore: 7,
        },
    })

    // 5. Add a Sample Equipment Checkout
    const checkout1 = await prisma.equipmentCheckout.upsert({
        where: { checkoutNumber: 'CHK-20251219-001' },
        update: {},
        create: {
            checkoutNumber: 'CHK-20251219-001',
            technicianId: technician.id,
            purpose: 'Emergency Server Maintenance at Warehouse A',
            status: 'CHECKED_OUT',
            approvalStatus: 'NOT_REQUIRED',
            checkoutTime: new Date(today.getTime() - 3600000 * 4), // 4 hours ago
            expectedReturn: new Date(today.getTime() + 3600000 * 4), // 4 hours from now
            items: {
                create: [
                    {
                        assetId: tool1.id,
                        scannedOut: true,
                        scannedOutAt: new Date(today.getTime() - 3600000 * 4),
                    },
                    {
                        inventoryId: part2.id,
                        quantity: 1,
                        scannedOut: true,
                    }
                ]
            }
        },
    })

    console.log('Seeding completed successfully!')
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
