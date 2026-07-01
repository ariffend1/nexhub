import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import dayjs from 'dayjs'

export const dynamic = 'force-dynamic'

// Generate checkout number: CHK-YYYYMMDD-XXX
async function generateCheckoutNumber(): Promise<string> {
    const today = dayjs().format('YYYYMMDD')
    const prefix = `CHK-${today}-`

    // Find last checkout of today
    const lastCheckout = await prisma.equipmentCheckout.findFirst({
        where: {
            checkoutNumber: {
                startsWith: prefix
            }
        },
        orderBy: {
            checkoutNumber: 'desc'
        }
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
                        // Note: These relations need to be added if we want asset/inventory details
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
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

        const body = await request.json()
        const { purpose, ticketId, taskId, items, notes, requiresApproval } = body

        if (!purpose || !items || items.length === 0) {
            return NextResponse.json({ error: 'Purpose and at least one item required' }, { status: 400 })
        }

        // Generate checkout number
        const checkoutNumber = await generateCheckoutNumber()

        // Set expected return to 5PM today
        const expectedReturn = dayjs().hour(17).minute(0).second(0).toDate()

        // Determine if approval is needed
        const needsApproval = requiresApproval === true
        const initialStatus = needsApproval ? 'PENDING_APPROVAL' : 'CHECKED_OUT'
        const approvalStatus = needsApproval ? 'PENDING' : 'NOT_REQUIRED'

        // Create checkout with items
        const checkout = await prisma.equipmentCheckout.create({
            data: {
                checkoutNumber,
                technicianId: session.user.id as string,
                purpose,
                ticketId: ticketId || null,
                taskId: taskId || null,
                status: initialStatus,
                approvalStatus,
                expectedReturn,
                checkoutTime: needsApproval ? null : new Date(),
                notes: notes || null,
                items: {
                    create: items.map((item: { assetId?: string; inventoryId?: string; quantity?: number }) => ({
                        assetId: item.assetId || null,
                        inventoryId: item.inventoryId || null,
                        quantity: item.quantity || 1,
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

        // Update asset status to DEPLOYED if not requiring approval
        if (!needsApproval) {
            const assetIds = items
                .filter((item: { assetId?: string }) => item.assetId)
                .map((item: { assetId: string }) => item.assetId)

            if (assetIds.length > 0) {
                await prisma.asset.updateMany({
                    where: { id: { in: assetIds } },
                    data: { status: 'DEPLOYED' }
                })
            }
        }

        return NextResponse.json(checkout)
    } catch (error) {
        console.error('Failed to create checkout:', error)
        return NextResponse.json({ error: 'Failed to create checkout' }, { status: 500 })
    }
}
