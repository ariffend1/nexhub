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
    const count = await prisma.replacementRequest.count()
    return `REP-${String(count + 1).padStart(4, '0')}`
}

// GET: List replacement requests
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
    const assetId = searchParams.get('assetId')
    const ticketId = searchParams.get('ticketId')

    try {
        const requests = await prisma.replacementRequest.findMany({
            where: {
                ...(status && { status: status as 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED' }),
                ...(assetId && { assetId }),
                ...(ticketId && { ticketId }),
            },
            include: {
                asset: { select: { id: true, name: true, serialNumber: true, type: true } },
                ticket: { select: { id: true, ticketNumber: true, title: true } },
                requestedBy: { select: { id: true, name: true } },
                approvedBy: { select: { id: true, name: true } },
                newAsset: { select: { id: true, name: true, serialNumber: true } },
            },
            orderBy: { requestedAt: 'desc' }
        })

        return cachedResponse(requests, { revalidate: 60 })
    } catch (error) {
        console.error('Error fetching replacement requests:', error)
        return NextResponse.json({ error: 'Gagal memuat data' }, { status: 500 })
    }
}

// POST: Create new replacement request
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
        const { assetId, ticketId, reason, reasonDetails, urgency } = body

        if (!assetId || !reason) {
            return NextResponse.json({ error: 'Asset dan alasan wajib diisi' }, { status: 400 })
        }

        // Check asset exists
        const asset = await prisma.asset.findUnique({ where: { id: assetId } })
        if (!asset) {
            return NextResponse.json({ error: 'Asset tidak ditemukan' }, { status: 404 })
        }

        // Check if ticket exists (if provided)
        if (ticketId) {
            const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } })
            if (!ticket) {
                return NextResponse.json({ error: 'Tiket tidak ditemukan' }, { status: 404 })
            }
        }

        // Check for existing pending request on same asset
        const existingRequest = await prisma.replacementRequest.findFirst({
            where: {
                assetId,
                status: { in: ['PENDING', 'APPROVED'] }
            }
        })
        if (existingRequest) {
            return NextResponse.json({ error: 'Sudah ada permintaan penggantian yang pending untuk aset ini' }, { status: 400 })
        }

        const requestNumber = await generateRequestNumber()

        const newRequest = await prisma.replacementRequest.create({
            data: {
                requestNumber,
                assetId,
                ticketId: ticketId || null,
                reason: reason as 'BROKEN' | 'WORN_OUT' | 'OBSOLETE' | 'UPGRADE' | 'OTHER',
                reasonDetails: reasonDetails || null,
                urgency: urgency || 'MEDIUM',
                requestedById: session.user.id,
            },
            include: {
                asset: { select: { id: true, name: true, serialNumber: true } },
                requestedBy: { select: { id: true, name: true } },
            }
        })

        // Create notification for managers via central notification system
        await notifyByRole(['MANAGER', 'ADMIN', 'SUPER_ADMIN'], {
            title: 'Permintaan Penggantian Baru',
            message: `${session.user.name} mengajukan penggantian aset "${asset.name}" (${requestNumber})`,
            type: 'TICKET_NEW',
            link: '/dashboard/replacement-requests'
        })

        // Also trigger general dashboard update
        await pusherServer.trigger(PUSHER_CHANNELS.DASHBOARD, 'dashboard-update', {
            type: 'REPLACEMENT_REQUEST_CREATED',
            requestNumber
        }).catch(err => console.error('Pusher trigger error:', err))

        return NextResponse.json(newRequest, { status: 201 })
    } catch (error) {
        console.error('Error creating replacement request:', error)
        return NextResponse.json({ error: 'Gagal membuat permintaan' }, { status: 500 })
    }
}
