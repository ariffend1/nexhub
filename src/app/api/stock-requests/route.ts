import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { cachedResponse } from '@/lib/cache-response'
import { notifyByRole } from '@/lib/notifications'
import { pusherServer, PUSHER_CHANNELS } from '@/lib/pusher'

export const dynamic = 'force-dynamic'

// Generate request number
async function generateRequestNumber(): Promise<string> {
    const count = await prisma.stockRequest.count()
    return `STK-${String(count + 1).padStart(4, '0')}`
}

// GET: List stock requests
export async function GET(request: NextRequest) {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only TECHNICIAN+ can view
    const allowedRoles = ['TECHNICIAN', 'MANAGER', 'ADMIN', 'SUPER_ADMIN']
    if (!allowedRoles.includes(session.user.role)) {
        return NextResponse.json({ error: 'Tidak punya akses' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const type = searchParams.get('type')
    const inventoryId = searchParams.get('inventoryId')

    try {
        const requests = await prisma.stockRequest.findMany({
            where: {
                ...(status && { status: status as 'PENDING' | 'APPROVED' | 'REJECTED' | 'ORDERED' | 'RECEIVED' }),
                ...(type && { type: type as 'RESTOCK' | 'NEW_ITEM' }),
                ...(inventoryId && { inventoryId }),
            },
            include: {
                inventory: { select: { id: true, name: true, sku: true, quantity: true } },
                requestedBy: { select: { id: true, name: true } },
                approvedBy: { select: { id: true, name: true } },
            },
            orderBy: { requestedAt: 'desc' }
        })

        return cachedResponse(requests, { revalidate: 60 })
    } catch (error) {
        console.error('Error fetching stock requests:', error)
        return NextResponse.json({ error: 'Gagal memuat data' }, { status: 500 })
    }
}

// POST: Create new stock request
export async function POST(request: NextRequest) {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only TECHNICIAN+ can create
    const allowedRoles = ['TECHNICIAN', 'MANAGER', 'ADMIN', 'SUPER_ADMIN']
    if (!allowedRoles.includes(session.user.role)) {
        return NextResponse.json({ error: 'Teknisi saja yang bisa membuat permintaan' }, { status: 403 })
    }

    try {
        const body = await request.json()
        const { type, inventoryId, itemName, itemDescription, category, quantity, estimatedPrice, reason, urgency } = body

        if (!type || !itemName || !quantity || !reason) {
            return NextResponse.json({ error: 'Type, nama item, jumlah, dan alasan wajib diisi' }, { status: 400 })
        }

        // For RESTOCK type, inventory must exist
        if (type === 'RESTOCK' && inventoryId) {
            const inventory = await prisma.inventory.findUnique({ where: { id: inventoryId } })
            if (!inventory) {
                return NextResponse.json({ error: 'Item inventory tidak ditemukan' }, { status: 404 })
            }
        }

        const requestNumber = await generateRequestNumber()

        const newRequest = await prisma.stockRequest.create({
            data: {
                requestNumber,
                type: type as 'RESTOCK' | 'NEW_ITEM',
                inventoryId: type === 'RESTOCK' ? inventoryId : null,
                itemName,
                itemDescription: itemDescription || null,
                category: category || null,
                quantity: parseInt(quantity),
                estimatedPrice: estimatedPrice ? parseFloat(estimatedPrice) : null,
                reason,
                urgency: urgency || 'MEDIUM',
                requestedById: session.user.id,
            },
            include: {
                inventory: { select: { id: true, name: true, sku: true } },
                requestedBy: { select: { id: true, name: true } },
            }
        })

        // Create notification for managers via central notification system
        await notifyByRole(['MANAGER', 'ADMIN', 'SUPER_ADMIN'], {
            title: 'Permintaan Stok Baru',
            message: `${session.user.name} mengajukan permintaan ${type === 'RESTOCK' ? 'restock' : 'item baru'}: "${itemName}" (${requestNumber})`,
            type: 'STOCK_ALERT',
            link: '/dashboard/stock-requests'
        })

        // Also trigger general dashboard update
        await pusherServer.trigger(PUSHER_CHANNELS.DASHBOARD, 'dashboard-update', {
            type: 'STOCK_REQUEST_CREATED',
            requestNumber
        }).catch(err => console.error('Pusher trigger error:', err))

        return NextResponse.json(newRequest, { status: 201 })
    } catch (error) {
        console.error('Error creating stock request:', error)
        return NextResponse.json({ error: 'Gagal membuat permintaan' }, { status: 500 })
    }
}
