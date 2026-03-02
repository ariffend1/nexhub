import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { cachedResponse } from '@/lib/cache-response'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { logActivity } from '@/lib/audit'
import { sendLowStockAlert } from '@/lib/notifications'
import { pusherServer, PUSHER_CHANNELS } from '@/lib/pusher'

export const dynamic = 'force-dynamic'


export async function GET(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        const isManager = session?.user?.role === 'MANAGER' || session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN'

        const items = await prisma.inventory.findMany({
            where: isManager ? {} : {
                OR: [
                    { isVerified: true },
                    { createdById: (session?.user as any)?.id }
                ]
            },
            orderBy: { name: 'asc' }
        })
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

    const user = session.user as any
    const isTechnician = user.role === 'TECHNICIAN'

    try {
        const item = await prisma.inventory.create({
            data: {
                name: data.name,
                description: data.description,
                sku: data.sku,
                quantity: parseInt(data.quantity) || 0,
                minStock: parseInt(data.minStock) || 5,
                unit: data.unit || 'pcs',
                location: data.location,
                isVerified: !isTechnician, // Auto-verify if not technician
                createdById: user.id
            }
        })

        await logActivity(user.id, 'CREATE_INVENTORY', `Created inventory item ${item.name}`)

        if (item.quantity <= item.minStock) {
            await sendLowStockAlert(item.name, item.quantity, item.minStock)
        }

        // Real-time Dashboard Update
        await pusherServer.trigger(PUSHER_CHANNELS.DASHBOARD, 'dashboard-update', {
            type: 'INVENTORY_CREATED',
            name: item.name
        }).catch(err => console.error('Pusher trigger error:', err))

        return NextResponse.json(item)
    } catch (error: any) {
        return NextResponse.json({ error: `Failed to create item: ${error.message}` }, { status: 500 })
    }
}


export async function PUT(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const user = session.user as any
    const isManager = user.role === 'MANAGER' || user.role === 'ADMIN' || user.role === 'SUPER_ADMIN'

    const data = await request.json()
    const { id, ...updateData } = data

    if (!id) {
        return NextResponse.json({ error: 'ID is required' }, { status: 400 })
    }

    try {
        // Handle verification metadata
        if (updateData.isVerified === true) {
            if (!isManager) {
                return NextResponse.json({ error: 'Only managers can verify inventory' }, { status: 403 })
            }
            updateData.verifiedById = user.id
            updateData.verifiedAt = new Date()
        }

        const item = await prisma.inventory.update({
            where: { id },
            data: {
                name: updateData.name,
                description: updateData.description,
                sku: updateData.sku,
                quantity: updateData.quantity !== undefined ? parseInt(updateData.quantity) : undefined,
                minStock: updateData.minStock !== undefined ? parseInt(updateData.minStock) : undefined,
                unit: updateData.unit,
                location: updateData.location,
                isVerified: updateData.isVerified,
                verifiedById: updateData.verifiedById,
                verifiedAt: updateData.verifiedAt
            }
        })

        await logActivity(user.id, updateData.isVerified === true ? 'VERIFY_INVENTORY' : 'UPDATE_INVENTORY',
            `${updateData.isVerified === true ? 'Verified' : 'Updated'} inventory item ${item.name}`)

        if (item.quantity <= item.minStock) {
            await sendLowStockAlert(item.name, item.quantity, item.minStock)
        }

        // Real-time Dashboard Update
        await pusherServer.trigger(PUSHER_CHANNELS.DASHBOARD, 'dashboard-update', {
            type: 'INVENTORY_UPDATED',
            name: item.name
        }).catch(err => console.error('Pusher trigger error:', err))

        return NextResponse.json(item)
    } catch (error: any) {
        return NextResponse.json({ error: `Failed to update item: ${error.message}` }, { status: 500 })
    }
}


export async function DELETE(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const user = session.user as any
    const isManager = user.role === 'MANAGER' || user.role === 'ADMIN' || user.role === 'SUPER_ADMIN'

    if (!isManager) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
        return NextResponse.json({ error: 'ID is required' }, { status: 400 })
    }

    try {
        const item = await prisma.inventory.findUnique({
            where: { id: id }
        })

        if (!item) {
            return NextResponse.json({ error: 'Item not found' }, { status: 404 })
        }

        // Delete related records first to avoid foreign key constraints
        // We delete them because this is a hard delete of the inventory item.
        // For audit purposes in a real prod env, we might want soft delete, but here we follow the hard delete pattern.
        await prisma.inventoryTransaction.deleteMany({ where: { inventoryId: id } })
        await prisma.stockAdjustmentRequest.deleteMany({ where: { inventoryId: id } })
        await prisma.stockOpnameItem.deleteMany({ where: { inventoryId: id } })
        await prisma.partRequest.deleteMany({ where: { inventoryId: id } })
        await prisma.stockRequest.deleteMany({ where: { inventoryId: id } })

        await prisma.inventory.delete({ where: { id: id } })

        await logActivity(user.id, 'DELETE_INVENTORY', `Deleted inventory item ${item.name}`)

        // Real-time Dashboard Update
        await pusherServer.trigger(PUSHER_CHANNELS.DASHBOARD, 'dashboard-update', {
            type: 'INVENTORY_DELETED'
        }).catch(err => console.error('Pusher trigger error:', err))

        return NextResponse.json({ success: true })
    } catch (error: any) {
        return NextResponse.json({ error: `Failed to delete item: ${error.message}` }, { status: 500 })
    }
}

