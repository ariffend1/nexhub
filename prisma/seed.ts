import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    const password = await hash('123456', 12)

    console.log('Seeding NexHub v4.3.0 modules...')

    const today = new Date()
    const nextWeek = new Date()
    nextWeek.setDate(today.getDate() + 7)

    // 1. Ensure core users exist
    const manager = await prisma.user.upsert({
        where: { email: 'manager@ithub.com' },
        update: {},
        create: {
            id: 'user-manager-001',
            email: 'manager@ithub.com',
            name: 'Manager Test',
            password,
            role: 'MANAGER',
            department: 'IT Infrastructure',
        },
    })

    const admin = await prisma.user.upsert({
        where: { email: 'admin@ithub.com' },
        update: {},
        create: {
            id: 'user-admin-001',
            email: 'admin@ithub.com',
            name: 'Admin Test',
            password,
            role: 'ADMIN',
            department: 'Management',
        },
    })

    const technician = await prisma.user.upsert({
        where: { email: 'tech@ithub.com' },
        update: {},
        create: {
            id: 'user-tech-001',
            email: 'tech@ithub.com',
            name: 'Teknisi Test',
            password,
            role: 'TECHNICIAN',
            department: 'IT Support',
        },
    })

    // ...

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

    const schedule1 = await prisma.maintenanceSchedule.upsert({
        where: { id: 'seed-schedule-01' },
        update: {},
        create: {
            id: 'seed-schedule-01',
            assetId: server1.id,
            title: 'Server Clean-up & Dusting',
            description: 'General cleaning of server hardware and checking fans.',
            frequency: 'MONTHLY',
            scheduledDate: nextWeek,
            notifyDaysBefore: 3,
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

    // 6. Seed Directory Entries (New Module) - DISABLED (Model missing)
    /*
    console.log('Seeding Directory Entries...')
    const directoryData = [
        { type: 'IP_ADDRESS', value: '192.168.1.10', name: 'Printer Lobby', location: 'Lobby Utama', description: 'HP LaserJet Pro' },
        { type: 'IP_ADDRESS', value: '192.168.1.254', name: 'Gateway Utama', location: 'Server Room', description: 'Mikrotik CCR' },
        { type: 'PHONE_EXTENSION', value: '101', name: 'Resepsionis', location: 'Lobby', description: 'Emergency Call' },
        { type: 'PHONE_EXTENSION', value: '205', name: 'Pak Budi (HRD)', location: 'Lt. 2', description: 'Head of HR' },
        { type: 'WIFI_ACCOUNT', value: 'Guest_WiFi', name: 'Tamu Kantor', location: 'All Area', description: 'Voucher: Tamu2024' },
    ]

    for (const entry of directoryData) {
        await prisma.directoryEntry.create({
            data: {
                type: entry.type as any,
                value: entry.value,
                name: entry.name,
                location: entry.location,
                description: entry.description,
                isPublic: true
            }
        })
    }
    console.log('✓ Directory seeded')
    */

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
