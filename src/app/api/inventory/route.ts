import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { cachedResponse } from '@/lib/cache-response'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(request: Request) {
    try {
        const items = await prisma.inventory.findMany({
            orderBy: { name: 'asc' }
        })
        // Cache list for 60s to reduce Function Invocations
        return cachedResponse(items, { revalidate: 60 })
    } catch {
        return NextResponse.json({ error: 'Failed to fetch inventory' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()

    // Basic validation
    if (!data.name || !data.sku) {
        return NextResponse.json({ error: 'Name and SKU are required' }, { status: 400 })
    }

    try {
        const item = await prisma.inventory.create({
            data: {
                name: data.name,
                description: data.description,
                sku: data.sku,
                quantity: parseInt(data.quantity) || 0,
                minStock: parseInt(data.minStock) || 5,
                unit: data.unit || 'pcs',
                location: data.location
            }
        })
        return NextResponse.json(item)
    } catch {
        return NextResponse.json({ error: 'Failed to create item' }, { status: 500 })
    }
}

export async function PUT(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session || (session.user.role !== 'MANAGER' && session.user.role !== 'SUPER_ADMIN')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    const data = await request.json()

    if (!data.id) {
        return NextResponse.json({ error: 'ID is required' }, { status: 400 })
    }

    try {
        const item = await prisma.inventory.update({
            where: { id: data.id },
            data: {
                name: data.name,
                description: data.description,
                sku: data.sku,
                quantity: data.quantity !== undefined ? parseInt(data.quantity) : undefined,
                minStock: data.minStock !== undefined ? parseInt(data.minStock) : undefined,
                unit: data.unit,
                location: data.location
            }
        })
        return NextResponse.json(item)
    } catch {
        return NextResponse.json({ error: 'Failed to update item' }, { status: 500 })
    }
}

export async function DELETE(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session || (session.user.role !== 'MANAGER' && session.user.role !== 'SUPER_ADMIN')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
        return NextResponse.json({ error: 'ID is required' }, { status: 400 })
    }

    try {
        await prisma.inventory.delete({ where: { id } })
        return NextResponse.json({ success: true })
    } catch {
        return NextResponse.json({ error: 'Failed to delete item' }, { status: 500 })
    }
}
