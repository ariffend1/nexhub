import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { cachedResponse } from '@/lib/cache-response'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const bundle = searchParams.get('bundle') === 'true'

    try {
        if (bundle) {
            // Fetch ALL data at once for "Sat-Set" mode
            const allData = await prisma.masterData.findMany({
                orderBy: { name: 'asc' }
            })

            const categories = Array.from(new Set(allData.map(d => d.category))).sort()
            const itemsByCategory: Record<string, any[]> = {}

            categories.forEach(cat => {
                itemsByCategory[cat] = allData.filter(d => d.category === cat)
            })

            return cachedResponse({ categories, items: itemsByCategory }, { revalidate: 10 })
        }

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
        return cachedResponse(data, { revalidate: 10 })
    } catch (error) {
        console.error('Failed to fetch master data:', error)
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
        const existing = await prisma.masterData.findFirst({
            where: {
                category: type.toUpperCase(),
                name: {
                    equals: name.trim(),
                    mode: 'insensitive'
                }
            }
        })

        if (existing) {
            return NextResponse.json({ error: `Item '${existing.name}' sudah ada di kategori ini.` }, { status: 400 })
        }

        const data = await prisma.masterData.create({
            data: {
                category: type.toUpperCase(),
                name: name.trim()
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
    const category = searchParams.get('category') // For deleting entire category

    // Delete entire category
    if (category) {
        try {
            // Check dependencies first
            const items = await prisma.masterData.findMany({ where: { category: category.toUpperCase() } })

            for (const item of items) {
                const { name, category: cat } = item

                // Check Asset Dependencies
                if (cat === 'BRAND') {
                    const count = await prisma.asset.count({ where: { brand: name } })
                    if (count > 0) {
                        return NextResponse.json({
                            error: `Tidak bisa hapus: '${name}' digunakan oleh ${count} aset.`
                        }, { status: 400 })
                    }
                } else if (cat === 'ASSET_TYPE') {
                    const count = await prisma.asset.count({ where: { type: name } })
                    if (count > 0) {
                        return NextResponse.json({
                            error: `Tidak bisa hapus: '${name}' digunakan oleh ${count} aset.`
                        }, { status: 400 })
                    }
                } else if (cat === 'LOCATION') {
                    const assetCount = await prisma.asset.count({ where: { location: name } })
                    const invCount = await prisma.inventory.count({ where: { location: name } })
                    if (assetCount > 0 || invCount > 0) {
                        return NextResponse.json({
                            error: `Tidak bisa hapus: '${name}' digunakan oleh ${assetCount} aset dan ${invCount} inventory.`
                        }, { status: 400 })
                    }
                } else if (cat === 'CATEGORY') {
                    // Check if category is used by StockRequest
                    const stockCount = await prisma.stockRequest.count({ where: { category: name } })
                    if (stockCount > 0) {
                        return NextResponse.json({
                            error: `Tidak bisa hapus: '${name}' digunakan oleh ${stockCount} permintaan stok.`
                        }, { status: 400 })
                    }
                }
            }

            // Safe to delete all items in this category
            const result = await prisma.masterData.deleteMany({ where: { category: category.toUpperCase() } })
            return NextResponse.json({ success: true, deleted: result.count })
        } catch {
            console.error('Failed to delete category:')
            return NextResponse.json({ error: 'Gagal menghapus kategori' }, { status: 500 })
        }
    }

    // Delete single item by ID
    if (!id) {
        return NextResponse.json({ error: 'ID atau category diperlukan' }, { status: 400 })
    }

    try {
        // 1. Get the item to check its name and category
        const item = await prisma.masterData.findUnique({ where: { id } })
        if (!item) {
            return NextResponse.json({ error: 'Item tidak ditemukan' }, { status: 404 })
        }

        const { name, category: cat } = item

        // 2. Check Asset Dependencies
        let assetCount = 0
        if (cat === 'BRAND') {
            assetCount = await prisma.asset.count({ where: { brand: name } })
        } else if (cat === 'ASSET_TYPE') {
            assetCount = await prisma.asset.count({ where: { type: name } })
        } else if (cat === 'LOCATION') {
            assetCount = await prisma.asset.count({ where: { location: name } })
        }

        if (assetCount > 0) {
            return NextResponse.json({
                error: `Tidak bisa hapus '${name}': Digunakan oleh ${assetCount} aset.`
            }, { status: 400 })
        }

        // 3. Check Inventory Dependencies
        if (cat === 'LOCATION') {
            const inventoryCount = await prisma.inventory.count({ where: { location: name } })
            if (inventoryCount > 0) {
                return NextResponse.json({
                    error: `Tidak bisa hapus '${name}': Digunakan oleh ${inventoryCount} inventory.`
                }, { status: 400 })
            }
        }

        // 4. Safe to delete
        await prisma.masterData.delete({ where: { id } })
        return NextResponse.json({ success: true })
    } catch {
        console.error('Failed to delete master data:')
        return NextResponse.json({ error: 'Gagal menghapus data' }, { status: 500 })
    }
}

