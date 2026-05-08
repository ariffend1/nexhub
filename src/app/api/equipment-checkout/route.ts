import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import dayjs from 'dayjs'
import { z } from 'zod'
import { logActivity } from '@/lib/audit'
import { pusherServer, PUSHER_CHANNELS } from '@/lib/pusher'

export const dynamic = 'force-dynamic'

// Validation Schema
const checkoutSchema = z.object({
    purpose: z.string().min(3, 'Purpose is required'),
    ticketId: z.string().optional().nullable(),
    taskId: z.string().optional().nullable(),
    notes: z.string().optional().nullable(),
    requiresApproval: z.boolean().default(false),
    items: z.array(z.object({
        assetId: z.string().optional().nullable(),
        inventoryId: z.string().optional().nullable(),
        quantity: z.number().min(1).default(1)
    })).min(1, 'At least one item is required')
})

// Generate checkout number: CHK-YYYYMMDD-XXX
async function generateCheckoutNumber(tx?: any): Promise<string> {
    const db = tx || prisma
    const today = dayjs().format('YYYYMMDD')
    const prefix = `CHK-${today}-`

    // Find last checkout of today with a lock if possible, or just retry logic
    const lastCheckout = await db.equipmentCheckout.findFirst({
        where: {
            checkoutNumber: {
                startsWith: prefix
            }
        },
        orderBy: {
            checkoutNumber: 'desc'
        },
        select: { checkoutNumber: true }
    })

    let sequence = 1
    if (lastCheckout) {
        const lastSeq = parseInt(lastCheckout.checkoutNumber.split('-').pop() || '0')
        sequence = lastSeq + 1
    }

    return `${prefix}${sequence.toString().padStart(3, '0')}`
}

// GET: List all checkouts (with filters)
export async function GET(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const status = searchParams.get('status')
        const technicianId = searchParams.get('technicianId')
        const dateFrom = searchParams.get('dateFrom')
        const dateTo = searchParams.get('dateTo')

        // Build where clause
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const where: Record<string, any> = {}

        if (status) {
            where.status = status
        }

        if (technicianId) {
            where.technicianId = technicianId
        }

        // For TECHNICIAN role, only show their own checkouts
        if (session.user.role === 'TECHNICIAN') {
            where.technicianId = session.user.id
        }

        if (dateFrom) {
            where.createdAt = {
                ...where.createdAt,
                gte: new Date(dateFrom)
            }
        }

        if (dateTo) {
            where.createdAt = {
                ...where.createdAt,
                lte: new Date(dateTo)
            }
        }

        const checkouts = await prisma.equipmentCheckout.findMany({
            where,
            include: {
                technician: {
                    select: { id: true, name: true, email: true }
                },
                approver: {
                    select: { id: true, name: true }
                },
                items: {
                    include: {
                        asset: {
                            select: { id: true, name: true, serialNumber: true }
                        },
                        inventory: {
                            select: { id: true, name: true, sku: true }
                        }
                    }
                }
            },
            orderBy: { createdAt: 'desc' },
            take: 50 // Default limit for optimization
        })

        return NextResponse.json(checkouts)
    } catch (error) {
        console.error('Failed to fetch checkouts:', error)
        return NextResponse.json({ error: 'Failed to fetch checkouts' }, { status: 500 })
    }
}

// POST: Create new checkout request
export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Only TECHNICIAN, MANAGER, SUPER_ADMIN can create checkouts
        if (!['TECHNICIAN', 'MANAGER', 'SUPER_ADMIN'].includes(session.user.role as string)) {
            return NextResponse.json({ error: 'Only technicians can checkout equipment' }, { status: 403 })
        }

        const json = await request.json()
        const result = checkoutSchema.safeParse(json)

        if (!result.success) {
            return NextResponse.json({ error: result.error.flatten() }, { status: 400 })
        }

        const { purpose, ticketId, taskId, items, notes, requiresApproval } = result.data

        // Determine if approval is needed
        const needsApproval = requiresApproval === true
        const initialStatus = needsApproval ? 'PENDING_APPROVAL' : 'CHECKED_OUT'
        const approvalStatus = needsApproval ? 'PENDING' : 'NOT_REQUIRED'

        // Set expected return to 5PM today
        const expectedReturn = dayjs().hour(17).minute(0).second(0).toDate()

        // Create checkout with items in a transaction
        const checkout = await prisma.$transaction(async (tx) => {
            // Generate checkout number inside transaction
            const checkoutNumber = await generateCheckoutNumber(tx)

            const newCheckout = await tx.equipmentCheckout.create({
                data: {
                    checkoutNumber,
                    technicianId: session.user.id as string,
                    purpose,
                    ticketId,
                    taskId,
                    status: initialStatus,
                    approvalStatus,
                    expectedReturn,
                    checkoutTime: needsApproval ? null : new Date(),
                    notes,
                    items: {
                        create: items.map((item) => ({
                            assetId: item.assetId,
                            inventoryId: item.inventoryId,
                            quantity: item.quantity,
                            scannedOut: !needsApproval,
                            scannedOutAt: needsApproval ? null : new Date()
                        }))
                    }
                },
                include: {
                    technician: {
                        select: { name: true }
                    },
                    items: true
                }
            })

            // Update assets and inventory if not requiring approval (direct checkout)
            if (!needsApproval) {
                // 1. Update Asset status to IN_USE
                const assetIds = items
                    .filter((item: { assetId?: string }) => item.assetId)
                    .map((item: { assetId: string }) => item.assetId)

                if (assetIds.length > 0) {
                    await tx.asset.updateMany({
                        where: { id: { in: assetIds } },
                        data: { status: 'IN_USE' }
                    })
                }

                // 2. Decrement Inventory quantity
                for (const item of items) {
                    if (item.inventoryId) {
                        const qty = Number(item.quantity) || 1
                        console.log(`📉 Decrementing stock for ${item.inventoryId} by ${qty}`)
                        const invItem = await tx.inventory.findUnique({
                            where: { id: item.inventoryId }
                        })

                        if (!invItem) {
                            console.error(`❌ Inventory item NOT FOUND: ${item.inventoryId}`)
                            throw new Error(`Inventory item not found: ${item.inventoryId}`)
                        }

                        console.log(`✅ Current stock for ${invItem.name}: ${invItem.quantity}`)
                        if (invItem.quantity < qty) {
                            throw new Error(`Insufficient stock for ${invItem.name}. Available: ${invItem.quantity}`)
                        }

                        // Decrement stock
                        await tx.inventory.update({
                            where: { id: item.inventoryId },
                            data: { quantity: { decrement: qty } }
                        })

                        // Create transaction log
                        await tx.inventoryTransaction.create({
                            data: {
                                inventoryId: item.inventoryId,
                                userId: session.user.id as string,
                                type: 'CHECKOUT',
                                quantity: -qty,
                                previousQty: invItem.quantity,
                                newQty: invItem.quantity - qty,
                                referenceId: newCheckout.id,
                                notes: `Direct Checkout ${checkoutNumber}`
                            }
                        })
                    }
                }
            }

            return newCheckout
        })

        // 4. Audit Log
        await logActivity(
            session.user.id as string,
            'CREATE_CHECKOUT',
            `Created checkout ${checkout.checkoutNumber} for ${purpose}`
        )

        // 5. Pusher Notification
        await pusherServer.trigger(PUSHER_CHANNELS.DASHBOARD, 'dashboard-update', {
            type: 'CHECKOUT_CREATED',
            checkoutNumber: checkout.checkoutNumber,
            technician: checkout.technician.name
        }).catch(err => console.error('Pusher error:', err))

        return NextResponse.json(checkout)
    } catch (error: any) {
        console.error('Failed to create checkout:', error)
        return NextResponse.json({ error: error.message || 'Failed to create checkout' }, { status: 500 })
    }
}
