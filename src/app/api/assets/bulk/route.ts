import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

// POST: Bulk import assets from CSV/JSON data
export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Only MANAGER and above can bulk import
        const role = session.user.role
        if (!['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(role)) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        const { assets } = await request.json()

        if (!Array.isArray(assets) || assets.length === 0) {
            return NextResponse.json({ error: 'No assets provided' }, { status: 400 })
        }

        // Validate and prepare assets
        const validAssets = []
        const errors = []

        for (let i = 0; i < assets.length; i++) {
            const asset = assets[i]

            // Required fields
            if (!asset.name || !asset.type || !asset.serialNumber || !asset.location) {
                errors.push({ row: i + 1, error: 'Missing required fields (name, type, serialNumber, location)' })
                continue
            }

            // Check for duplicate serial number
            const existing = await prisma.asset.findFirst({
                where: { serialNumber: asset.serialNumber }
            })

            if (existing) {
                errors.push({ row: i + 1, error: `Serial number ${asset.serialNumber} already exists` })
                continue
            }

            validAssets.push({
                name: asset.name,
                brand: asset.brand || null,
                type: asset.type,
                serialNumber: asset.serialNumber,
                location: asset.location,
                status: asset.status || 'AVAILABLE',
                price: asset.price ? parseFloat(asset.price) : null,
                vendor: asset.vendor || null,
                purchaseDate: asset.purchaseDate ? new Date(asset.purchaseDate) : null,
                warrantyExpiry: asset.warrantyExpiry ? new Date(asset.warrantyExpiry) : null,
                // Technical specs
                ipAddress: asset.ipAddress || null,
                macAddress: asset.macAddress || null,
                hostname: asset.hostname || null,
                osVersion: asset.osVersion || null,
                processor: asset.processor || null,
                ramSize: asset.ramSize || null,
                storageSize: asset.storageSize || null,
            })
        }

        // Bulk create valid assets
        let created = 0
        if (validAssets.length > 0) {
            const result = await prisma.asset.createMany({
                data: validAssets,
                skipDuplicates: true
            })
            created = result.count
        }

        return NextResponse.json({
            success: true,
            created,
            errors: errors.length > 0 ? errors : undefined,
            message: `Successfully imported ${created} assets${errors.length > 0 ? ` with ${errors.length} errors` : ''}`
        })
    } catch (error) {
        console.error('Bulk import failed:', error)
        return NextResponse.json({ error: 'Bulk import failed' }, { status: 500 })
    }
}

// GET: Export all assets as JSON
export async function GET(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const format = searchParams.get('format') || 'json'

        const assets = await prisma.asset.findMany({
            orderBy: { createdAt: 'desc' }
        })

        if (format === 'csv') {
            // Generate CSV
            const headers = ['name', 'brand', 'type', 'serialNumber', 'location', 'status', 'price', 'vendor', 'ipAddress', 'macAddress', 'hostname', 'osVersion', 'processor', 'ramSize', 'storageSize']
            const csvRows = [headers.join(',')]

            for (const asset of assets) {
                const row = headers.map(h => {
                    const val = (asset as Record<string, unknown>)[h]
                    if (val === null || val === undefined) return ''
                    if (typeof val === 'string' && val.includes(',')) return `"${val}"`
                    return String(val)
                })
                csvRows.push(row.join(','))
            }

            const csv = csvRows.join('\n')

            return new Response(csv, {
                headers: {
                    'Content-Type': 'text/csv',
                    'Content-Disposition': `attachment; filename="nexhub-assets-${new Date().toISOString().split('T')[0]}.csv"`
                }
            })
        }

        // Default: JSON
        return NextResponse.json({
            assets,
            exportedAt: new Date().toISOString(),
            count: assets.length
        })
    } catch (error) {
        console.error('Export failed:', error)
        return NextResponse.json({ error: 'Export failed' }, { status: 500 })
    }
}
