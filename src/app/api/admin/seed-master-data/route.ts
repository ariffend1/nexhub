import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function POST(_request: Request) {
    const session = await getServerSession(authOptions)

    // Auth check - Only Admin or Super Admin can seed
    if (!session || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        console.log('User initiated Master Data seeding...')

        // Remove the block containing asset count and deleteMany as we want this function to just "fill in the blanks"

        const brands = [
            'HP', 'Dell', 'Lenovo', 'Apple', 'Samsung',
            'Asus', 'Acer', 'Microsoft', 'Cisco', 'Ubiquiti',
            'Logitech', 'Canon', 'Epson', 'ViewSonic', 'LG'
        ]

        const types = [
            'Laptop', 'Desktop', 'Server', 'Monitor', 'Printer',
            'Switch', 'Router', 'Access Point', 'Tablet', 'Smartphone',
            'Camera', 'Projector', 'UPS', 'Scanner', 'Keyboard/Mouse'
        ]

        const locations = [
            'Server Room', 'Warehouse A', 'Warehouse B', 'IT Room',
            'Office HQ', 'Reception', 'Meeting Room 1', 'Meeting Room 2',
            'Finance Office', 'HR Office', 'Marketing Office', 'Pantry'
        ]

        const vendors = [
            'Bhinneka', 'Astrindo', 'Synnex', 'Ingram Micro', 'Datascrip',
            'Metrodata', 'TI Smart', 'Point'
        ]

        const categories = [
            'Spare Parts', 'Tools', 'Consumables', 'Office Supplies',
            'Networking', 'Computing', 'Peripherals'
        ]

        const allData = [
            ...brands.map(name => ({ category: 'BRAND', name })),
            ...types.map(name => ({ category: 'ASSET_TYPE', name })),
            ...locations.map(name => ({ category: 'LOCATION', name })),
            ...vendors.map(name => ({ category: 'VENDOR', name })),
            ...categories.map(name => ({ category: 'CATEGORY', name })),
        ]

        console.log(`Inserting ${allData.length} default items...`)

        // Batch create
        await prisma.masterData.createMany({
            data: allData.map(item => ({
                category: item.category.toUpperCase(),
                name: item.name
            })),
            skipDuplicates: true
        })

        return NextResponse.json({
            success: true,
            message: `Successfully seeded ${allData.length} items.`
        })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('Seeding Error:', error)
        return NextResponse.json({ error: `Seeding failed: ${errorMessage}` }, { status: 500 })
    }
}
