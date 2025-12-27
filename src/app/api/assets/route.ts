import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { cachedResponse } from '@/lib/cache-response'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { logActivity } from '@/lib/audit'

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url)
        const id = searchParams.get('id')
        const serial = searchParams.get('serial')

        // Lookup by ID
        if (id) {
            const asset = await prisma.asset.findUnique({
                where: { id }
            })
            if (!asset) return NextResponse.json({ error: 'Asset not found' }, { status: 404 })
            return NextResponse.json(asset)
        }

        // Lookup by serial number (for QR scanning)
        if (serial) {
            const assets = await prisma.asset.findMany({
                where: {
                    OR: [
                        { serialNumber: { contains: serial, mode: 'insensitive' } },
                        { id: serial }
                    ]
                }
            })
            return NextResponse.json(assets)
        }

        const assets = await prisma.asset.findMany({
            orderBy: { createdAt: 'desc' }
        })
        // Disable cache for assets to ensure immediate updates
        return cachedResponse(assets, { revalidate: 0 })
    } catch {
        return NextResponse.json({ error: 'Failed to fetch assets' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const json = await request.json()
        const asset = await prisma.asset.create({
            data: json
        })

        // Log activity
        const session = await getServerSession(authOptions)
        if (session?.user) {
            await logActivity((session.user as any).id, 'CREATE_ASSET', `Created asset ${asset.name}`)
        }

        return NextResponse.json(asset)
    } catch (error: any) {
        console.error('Asset Create Error:', error)
        // Log to audit for debugging
        try {
            const session = await getServerSession(authOptions)
            if (session?.user) {
                await logActivity((session.user as any).id, 'ERROR_CREATE_ASSET', `Failed to create asset: ${error.message}`)
            }
        } catch { }

        return NextResponse.json({ error: `Failed to create asset: ${error.message}` }, { status: 500 })
    }
}

export async function PUT(request: Request) {
    try {
        const json = await request.json()
        const { id, ...data } = json

        if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

        const asset = await prisma.asset.update({
            where: { id },
            data
        })

        // Log activity
        const session = await getServerSession(authOptions)
        if (session?.user) {
            await logActivity((session.user as any).id, 'UPDATE_ASSET', `Updated asset ${asset.name}`)
        }

        return NextResponse.json(asset)
    } catch {
        return NextResponse.json({ error: 'Failed to update asset' }, { status: 500 })
    }
}

export async function DELETE(request: Request) {
    try {
        const { searchParams } = new URL(request.url)
        const id = searchParams.get('id')

        if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

        const asset = await prisma.asset.delete({
            where: { id }
        })

        // Log activity
        const session = await getServerSession(authOptions)
        if (session?.user) {
            await logActivity((session.user as any).id, 'DELETE_ASSET', `Deleted asset ${asset.name}`)
        }

        return NextResponse.json({ success: true })
    } catch {
        return NextResponse.json({ error: 'Failed to delete asset' }, { status: 500 })
    }
}
