import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { logActivity } from '@/lib/audit'
import { checkAndAlertLowStock } from '@/lib/inventory/alerts'

export const dynamic = 'force-dynamic'

export async function GET() {
    try {
        const requests = await prisma.stockAdjustmentRequest.findMany({
            include: {
                inventory: { select: { name: true, sku: true, unit: true } },
                requestedBy: { select: { name: true } },
                approvedBy: { select: { name: true } }
            },
            orderBy: { createdAt: 'desc' }
        })
        return NextResponse.json(requests)
    } catch {
        return NextResponse.json({ error: 'Failed to fetch requests' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    try {
        const { inventoryId, type, quantity, reason } = await request.json()

        const adjustment = await prisma.stockAdjustmentRequest.create({
            data: {
                inventoryId,
                type, // IN or OUT
                quantity: parseInt(quantity),
                reason,
                requestedById: session.user.id,
                status: 'PENDING'
            }
        })

        return NextResponse.json(adjustment)
    } catch {
        console.error('Failed to create adjustment request')
        return NextResponse.json({ error: 'Failed to create request' }, { status: 500 })
    }
}

export async function PUT(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session || (session.user.role !== 'MANAGER' && session.user.role !== 'SUPER_ADMIN' && session.user.role !== 'ADMIN')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    try {
        const { id, status } = await request.json() // status: APPROVED or REJECTED

        if (status === 'APPROVED') {
            // 1. Get Request
            const req = await prisma.stockAdjustmentRequest.findUnique({
                where: { id },
                include: { inventory: true }
            })
            if (!req) return NextResponse.json({ error: 'Request not found' }, { status: 404 })

            // 2. Calculate New Qty
            const change = req.type === 'IN' ? req.quantity : -req.quantity
            const newQty = req.inventory.quantity + change

            if (newQty < 0) {
                return NextResponse.json({ error: 'Insufficient stock for this adjustment' }, { status: 400 })
            }

            // 3. Transaction: Update Inventory + Log Transaction + Update Request
            await prisma.$transaction([
                prisma.inventory.update({
                    where: { id: req.inventoryId },
                    data: { quantity: newQty }
                }),
                prisma.inventoryTransaction.create({
                    data: {
                        type: req.type,
                        quantity: change,
                        previousQty: req.inventory.quantity,
                        newQty: newQty,
                        notes: `Adjustment Approved: ${req.reason}`,
                        referenceId: req.id,
                        inventoryId: req.inventoryId,
                        userId: session.user.id
                    }
                }),
                prisma.stockAdjustmentRequest.update({
                    where: { id },
                    data: { status: 'APPROVED', approvedById: session.user.id }
                })
            ])

            // Check for low stock alert
            await checkAndAlertLowStock(req.inventoryId)

            await logActivity(session.user.id, 'APPROVE_ADJUSTMENT', `Approved stock adjustment for ${req.inventory.name}`)
        } else {
            // Reject
            await prisma.stockAdjustmentRequest.update({
                where: { id },
                data: { status: 'REJECTED', approvedById: session.user.id }
            })
        }

        return NextResponse.json({ success: true })
    } catch {
        console.error('Failed to update adjustment')
        return NextResponse.json({ error: 'Failed to update request' }, { status: 500 })
    }
}
