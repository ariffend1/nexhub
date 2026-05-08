import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

// GET: Get single checkout by ID
export async function GET(
    req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const checkout = await prisma.equipmentCheckout.findUnique({
            where: { id: params.id },
            include: {
                technician: {
                    select: { id: true, name: true, email: true, phone: true }
                },
                approver: {
                    select: { id: true, name: true }
                },
                items: true
            }
        })

        if (!checkout) {
            return NextResponse.json({ error: 'Checkout not found' }, { status: 404 })
        }

        return NextResponse.json(checkout)
    } catch (error) {
        console.error('Failed to fetch checkout:', error)
        return NextResponse.json({ error: 'Failed to fetch checkout' }, { status: 500 })
    }
}

// PATCH: Update checkout (approve, return, mark lost, etc.)
export async function PATCH(
    req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await req.json()
        const { action, ...data } = body

        // Get current checkout
        const checkout = await prisma.equipmentCheckout.findUnique({
            where: { id: params.id },
            include: { items: true }
        })

        if (!checkout) {
            return NextResponse.json({ error: 'Checkout not found' }, { status: 404 })
        }

        // Handle different actions
        switch (action) {
            case 'APPROVE': {
                // Only MANAGER or SUPER_ADMIN can approve
                if (!['MANAGER', 'SUPER_ADMIN'].includes(session.user.role as string)) {
                    return NextResponse.json({ error: 'Only managers can approve' }, { status: 403 })
                }

                const updated = await prisma.equipmentCheckout.update({
                    where: { id: params.id },
                    data: {
                        status: 'APPROVED',
                        approvalStatus: 'APPROVED',
                        approverId: session.user.id as string,
                        approvedAt: new Date()
                    }
                })

                // Notify technician of approval
                await prisma.notification.create({
                    data: {
                        userId: checkout.technicianId,
                        title: 'Equipment Checkout Approved',
                        message: `Your equipment request ${checkout.checkoutNumber} has been approved`,
                        link: `/dashboard/equipment-checkout/${checkout.id}`
                    }
                })

                return NextResponse.json(updated)
            }

            case 'REJECT': {
                // Only MANAGER or SUPER_ADMIN can reject
                if (!['MANAGER', 'SUPER_ADMIN'].includes(session.user.role as string)) {
                    return NextResponse.json({ error: 'Only managers can reject' }, { status: 403 })
                }

                const updated = await prisma.equipmentCheckout.update({
                    where: { id: params.id },
                    data: {
                        status: 'RETURNED', // Mark as returned since nothing was checked out
                        approvalStatus: 'REJECTED',
                        approverId: session.user.id as string,
                        approvedAt: new Date(),
                        rejectionReason: data.reason || 'Rejected by manager'
                    }
                })

                // Notify technician of rejection
                await prisma.notification.create({
                    data: {
                        userId: checkout.technicianId,
                        title: 'Equipment Checkout Rejected',
                        message: `Your equipment request ${checkout.checkoutNumber} was rejected: ${data.reason || 'No reason provided'}`,
                        link: `/dashboard/equipment-checkout/${checkout.id}`
                    }
                })

                return NextResponse.json(updated)
            }

            case 'CHECKOUT': {
                // Actually check out after approval
                if (checkout.status !== 'APPROVED') {
                    return NextResponse.json({ error: 'Checkout must be approved first' }, { status: 400 })
                }

                const updated = await prisma.$transaction(async (tx) => {
                    // Update all items as scanned out
                    await tx.checkoutItem.updateMany({
                        where: { checkoutId: params.id },
                        data: {
                            scannedOut: true,
                            scannedOutAt: new Date()
                        }
                    })

                    // Update asset statuses
                    const assetIds = checkout.items
                        .filter(item => item.assetId)
                        .map(item => item.assetId as string)

                    if (assetIds.length > 0) {
                        await tx.asset.updateMany({
                            where: { id: { in: assetIds } },
                            data: { status: 'IN_USE' }
                        })
                    }

                    // Update inventory stock
                    for (const item of checkout.items) {
                        if (item.inventoryId) {
                            const invItem = await tx.inventory.findUnique({
                                where: { id: item.inventoryId }
                            })
                            if (invItem) {
                                if (invItem.quantity < item.quantity) {
                                    throw new Error(`Insufficient stock for ${invItem.name}`)
                                }

                                await tx.inventory.update({
                                    where: { id: item.inventoryId },
                                    data: { quantity: { decrement: item.quantity } }
                                })

                                await tx.inventoryTransaction.create({
                                    data: {
                                        inventoryId: item.inventoryId,
                                        userId: session.user.id as string,
                                        type: 'CHECKOUT',
                                        quantity: -item.quantity,
                                        previousQty: invItem.quantity,
                                        newQty: invItem.quantity - item.quantity,
                                        referenceId: checkout.id,
                                        notes: `Checkout ${checkout.checkoutNumber}`
                                    }
                                })
                            }
                        }
                    }

                    return await tx.equipmentCheckout.update({
                        where: { id: params.id },
                        data: {
                            status: 'CHECKED_OUT',
                            checkoutTime: new Date()
                        }
                    })
                })

                return NextResponse.json(updated)
            }

            case 'RETURN': {
                const updated = await prisma.$transaction(async (tx) => {
                    // Return all items
                    await tx.checkoutItem.updateMany({
                        where: { checkoutId: params.id },
                        data: {
                            scannedIn: true,
                            scannedInAt: new Date(),
                            conditionIn: data.condition || 'GOOD'
                        }
                    })

                    // Update asset statuses back to AVAILABLE
                    const assetIds = checkout.items
                        .filter(item => item.assetId && !item.isLost)
                        .map(item => item.assetId as string)

                    if (assetIds.length > 0) {
                        await tx.asset.updateMany({
                            where: { id: { in: assetIds } },
                            data: { status: 'AVAILABLE' }
                        })
                    }

                    // Update inventory stock (increment back)
                    for (const item of checkout.items) {
                        if (item.inventoryId && !item.scannedIn && !item.isLost) {
                            const invItem = await tx.inventory.findUnique({
                                where: { id: item.inventoryId }
                            })
                            if (invItem) {
                                await tx.inventory.update({
                                    where: { id: item.inventoryId },
                                    data: { quantity: { increment: item.quantity } }
                                })

                                await tx.inventoryTransaction.create({
                                    data: {
                                        inventoryId: item.inventoryId,
                                        userId: session.user.id as string,
                                        type: 'RETURN',
                                        quantity: item.quantity,
                                        previousQty: invItem.quantity,
                                        newQty: invItem.quantity + item.quantity,
                                        referenceId: checkout.id,
                                        notes: `Return ${checkout.checkoutNumber}`
                                    }
                                })
                            }
                        }
                    }

                    return await tx.equipmentCheckout.update({
                        where: { id: params.id },
                        data: {
                            status: 'RETURNED',
                            actualReturn: new Date(),
                            photoOnReturn: data.photoUrl || null
                        }
                    })
                })

                // Notify managers about the return
                const managers = await prisma.user.findMany({
                    where: { role: { in: ['MANAGER', 'SUPER_ADMIN'] }, isBlocked: false },
                    select: { id: true }
                })
                for (const manager of managers) {
                    await prisma.notification.create({
                        data: {
                            userId: manager.id,
                            title: 'Equipment Returned',
                            message: `Checkout ${checkout.checkoutNumber} has been fully returned`,
                            link: `/dashboard/equipment-checkout/${checkout.id}`
                        }
                    })
                }

                return NextResponse.json(updated)
            }

            case 'SCAN_RETURN_ITEM': {
                // Return single item by scan
                const { itemId, condition, notes } = data

                const itemToReturn = checkout.items.find(i => i.id === itemId)
                if (!itemToReturn) {
                    return NextResponse.json({ error: 'Item not found' }, { status: 404 })
                }

                if (itemToReturn.scannedIn) {
                    return NextResponse.json({ error: 'Item already returned' }, { status: 400 })
                }

                const updated = await prisma.$transaction(async (tx) => {
                    await tx.checkoutItem.update({
                        where: { id: itemId },
                        data: {
                            scannedIn: true,
                            scannedInAt: new Date(),
                            conditionIn: condition || 'GOOD',
                            damageNotes: notes || null
                        }
                    })

                    // Update inventory stock (increment back)
                    if (itemToReturn.inventoryId) {
                        const invItem = await tx.inventory.findUnique({
                            where: { id: itemToReturn.inventoryId }
                        })
                        if (invItem) {
                            await tx.inventory.update({
                                where: { id: itemToReturn.inventoryId },
                                data: { quantity: { increment: itemToReturn.quantity } }
                            })

                            await tx.inventoryTransaction.create({
                                data: {
                                    inventoryId: itemToReturn.inventoryId,
                                    userId: session.user.id as string,
                                    type: 'RETURN',
                                    quantity: itemToReturn.quantity,
                                    previousQty: invItem.quantity,
                                    newQty: invItem.quantity + itemToReturn.quantity,
                                    referenceId: checkout.id,
                                    notes: `Scan Return ${checkout.checkoutNumber}`
                                }
                            })
                        }
                    }

                    // Check if all items returned
                    const remainingItems = await tx.checkoutItem.count({
                        where: {
                            checkoutId: params.id,
                            scannedIn: false,
                            isLost: false
                        }
                    })

                    // Update checkout status
                    const newStatus = remainingItems === 0 ? 'RETURNED' : 'PARTIALLY_RETURNED'
                    return await tx.equipmentCheckout.update({
                        where: { id: params.id },
                        data: {
                            status: newStatus,
                            actualReturn: remainingItems === 0 ? new Date() : null
                        },
                        include: { items: true }
                    })
                })

                return NextResponse.json(updated)
            }

            case 'MARK_LOST': {
                // Mark item as lost and create ticket
                const { itemId, reason } = data

                const item = checkout.items.find(i => i.id === itemId)
                if (!item) {
                    return NextResponse.json({ error: 'Item not found' }, { status: 404 })
                }

                // Create lost equipment ticket
                const lostTicket = await prisma.ticket.create({
                    data: {
                        ticketNumber: `LOST-${Date.now()}`,
                        title: `Lost Equipment Report`,
                        description: `Equipment from checkout ${checkout.checkoutNumber} was reported lost.\n\nReason: ${reason || 'Not specified'}`,
                        status: 'OPEN',
                        priority: 'HIGH',
                        category: 'Hardware',
                        reporterId: session.user.id as string,
                        assigneeId: checkout.technicianId
                    }
                })

                // Update the item
                await prisma.checkoutItem.update({
                    where: { id: itemId },
                    data: {
                        isLost: true,
                        lostReportedAt: new Date(),
                        lostTicketId: lostTicket.id
                    }
                })

                // Update asset status if it's an asset
                if (item.assetId) {
                    await prisma.asset.update({
                        where: { id: item.assetId },
                        data: { status: 'BROKEN' } // Mark as broken/lost
                    })
                }

                // Check if all items are either returned or lost
                const pendingItems = await prisma.checkoutItem.count({
                    where: {
                        checkoutId: params.id,
                        scannedIn: false,
                        isLost: false
                    }
                })

                const updated = await prisma.equipmentCheckout.update({
                    where: { id: params.id },
                    data: {
                        status: pendingItems === 0 ? 'LOST' : 'PARTIALLY_RETURNED'
                    },
                    include: { items: true }
                })

                return NextResponse.json({ ...updated, lostTicket })
            }

            default:
                return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
        }
    } catch (error) {
        console.error('Failed to update checkout:', error)
        return NextResponse.json({ error: 'Failed to update checkout' }, { status: 500 })
    }
}

// DELETE: Cancel checkout (only if pending)
export async function DELETE(
    req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const checkout = await prisma.equipmentCheckout.findUnique({
            where: { id: params.id }
        })

        if (!checkout) {
            return NextResponse.json({ error: 'Checkout not found' }, { status: 404 })
        }

        // Can only delete pending checkouts
        if (!['PENDING_APPROVAL', 'APPROVED'].includes(checkout.status)) {
            return NextResponse.json({ error: 'Can only cancel pending or approved checkouts' }, { status: 400 })
        }

        // Only creator or manager can delete
        if (checkout.technicianId !== session.user.id && !['MANAGER', 'SUPER_ADMIN'].includes(session.user.role as string)) {
            return NextResponse.json({ error: 'Not authorized' }, { status: 403 })
        }

        await prisma.equipmentCheckout.delete({
            where: { id: params.id }
        })

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Failed to delete checkout:', error)
        return NextResponse.json({ error: 'Failed to delete checkout' }, { status: 500 })
    }
}
