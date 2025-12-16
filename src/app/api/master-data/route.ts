import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') // This maps to 'category' in DB

    try {
        let data
        if (type) {
            // Fetch items for a specific category
            data = await prisma.masterData.findMany({
                where: { category: type.toUpperCase() },
                orderBy: { name: 'asc' }
            })
        } else {
            // Fetch all categories (distinct)
            const categories = await prisma.masterData.findMany({
                distinct: ['category'],
                select: { category: true },
                orderBy: { category: 'asc' }
            })
            data = categories.map(c => c.category)
        }
        return NextResponse.json(data)
    } catch {
        console.error('Failed to fetch master data:')
        return NextResponse.json({ error: 'Failed to fetch data' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session || (session.user.role !== 'MANAGER' && session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { type, name } = await request.json()

    if (!type || !name) {
        return NextResponse.json({ error: 'Type (Category) and Name are required' }, { status: 400 })
    }

    try {
        const data = await prisma.masterData.create({
            data: {
                category: type.toUpperCase(),
                name
            }
        })
        return NextResponse.json(data)
    } catch {
        console.error('Failed to create master data:')
        return NextResponse.json({ error: 'Failed to create data' }, { status: 500 })
    }
}

export async function DELETE(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session || (session.user.role !== 'MANAGER' && session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
        return NextResponse.json({ error: 'ID is required' }, { status: 400 })
    }

    try {
        // 1. Get the item to check its name and category
        const item = await prisma.masterData.findUnique({ where: { id } })
        if (!item) {
            return NextResponse.json({ error: 'Item not found' }, { status: 404 })
        }

        const { name, category } = item

        // 2. Check Asset Dependencies
        // Assets use Master Data for: brand, type, location
        // We need to check if any asset uses this 'name' in the corresponding field

        let assetCount = 0
        if (category === 'BRAND') {
            assetCount = await prisma.asset.count({ where: { brand: name } })
        } else if (category === 'ASSET_TYPE') {
            assetCount = await prisma.asset.count({ where: { type: name } })
        } else if (category === 'LOCATION') {
            assetCount = await prisma.asset.count({ where: { location: name } })
        }

        if (assetCount > 0) {
            return NextResponse.json({
                error: `Cannot delete '${name}': Used by ${assetCount} assets.`
            }, { status: 400 })
        }

        // 3. Check Inventory Dependencies
        // Inventory uses Master Data for: location
        if (category === 'LOCATION') {
            const inventoryCount = await prisma.inventory.count({ where: { location: name } })
            if (inventoryCount > 0) {
                return NextResponse.json({
                    error: `Cannot delete '${name}': Used by ${inventoryCount} inventory items.`
                }, { status: 400 })
            }
        }

        // 4. Safe to delete
        await prisma.masterData.delete({ where: { id } })
        return NextResponse.json({ success: true })
    } catch {
        console.error('Failed to delete master data:')
        return NextResponse.json({ error: 'Failed to delete data' }, { status: 500 })
    }
}
