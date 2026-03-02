import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

// GET: Get single stock request
export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const stockRequest = await prisma.stockRequest.findUnique({
            where: { id: params.id },
            include: {
                inventory: true,
                requestedBy: { select: { id: true, name: true, email: true } },
                approvedBy: { select: { id: true, name: true } },
            }
        })

        if (!stockRequest) {
            return NextResponse.json({ error: 'Permintaan tidak ditemukan' }, { status: 404 })
        }

        return NextResponse.json(stockRequest)
    } catch (error) {
        console.error('Error fetching stock request:', error)
        return NextResponse.json({ error: 'Gagal memuat data' }, { status: 500 })
    }
}

// PATCH: Update stock request (approve/reject/order/receive)
export async function PATCH(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const body = await request.json()
        const { action, rejectionReason, notes } = body

        const existingRequest = await prisma.stockRequest.findUnique({
            where: { id: params.id },
            include: { inventory: true, requestedBy: true }
        })

        if (!existingRequest) {
            return NextResponse.json({ error: 'Permintaan tidak ditemukan' }, { status: 404 })
        }

        // Manager+ actions
        const managerRoles = ['MANAGER', 'ADMIN', 'SUPER_ADMIN']
        const isManager = managerRoles.includes(session.user.role)

        if (action === 'APPROVE') {
            if (!isManager) {
                return NextResponse.json({ error: 'Hanya Manager yang bisa approve' }, { status: 403 })
            }
            if (existingRequest.status !== 'PENDING') {
                return NextResponse.json({ error: 'Hanya permintaan PENDING yang bisa di-approve' }, { status: 400 })
            }

            // For RESTOCK with existing inventory, check if stock is still available
            // If item doesn't exist (NEW_ITEM), we need to create PurchaseRequest

            const updated = await prisma.stockRequest.update({
                where: { id: params.id },
                data: {
                    status: 'APPROVED',
                    approvedById: session.user.id,
                    approvedAt: new Date(),
                    notes: notes || null,
                }
            })

            // If NEW_ITEM or item needs ordering, create PurchaseRequest
            if (existingRequest.type === 'NEW_ITEM' ||
                (existingRequest.inventory && existingRequest.inventory.quantity < existingRequest.quantity)) {

                await prisma.purchaseRequest.create({
                    data: {
                        title: `Permintaan Stok: ${existingRequest.itemName}`,
                        description: existingRequest.reason,
                        itemName: existingRequest.itemName,
                        quantity: existingRequest.quantity,
                        estimatedCost: existingRequest.estimatedPrice,
                        status: 'PENDING',
                        requestedById: existingRequest.requestedById,
                    }
                })

                // Update stock request to ORDERED
                await prisma.stockRequest.update({
                    where: { id: params.id },
                    data: { status: 'ORDERED', orderedAt: new Date() }
                })
            }

            // Notify requester
            await prisma.notification.create({
                data: {
                    userId: existingRequest.requestedById,
                    title: 'Permintaan Stok Disetujui',
                    message: `Permintaan stok ${existingRequest.requestNumber} telah disetujui`,
                    type: 'STATUS_CHANGE',
                }
            })

            return NextResponse.json(updated)
        }

        if (action === 'REJECT') {
            if (!isManager) {
                return NextResponse.json({ error: 'Hanya Manager yang bisa reject' }, { status: 403 })
            }
            if (existingRequest.status !== 'PENDING') {
                return NextResponse.json({ error: 'Hanya permintaan PENDING yang bisa di-reject' }, { status: 400 })
            }

            const updated = await prisma.stockRequest.update({
                where: { id: params.id },
                data: {
                    status: 'REJECTED',
                    approvedById: session.user.id,
                    approvedAt: new Date(),
                    rejectionReason: rejectionReason || 'Ditolak oleh manager',
                }
            })

            // Notify requester
            await prisma.notification.create({
                data: {
                    userId: existingRequest.requestedById,
                    title: 'Permintaan Stok Ditolak',
                    message: `Permintaan stok ${existingRequest.requestNumber} ditolak: ${rejectionReason || 'Tidak ada alasan'}`,
                    type: 'STATUS_CHANGE',
                }
            })

            return NextResponse.json(updated)
        }

        if (action === 'RECEIVED') {
            const allowedRoles = ['TECHNICIAN', 'MANAGER', 'ADMIN', 'SUPER_ADMIN']
            if (!allowedRoles.includes(session.user.role)) {
                return NextResponse.json({ error: 'Tidak punya akses' }, { status: 403 })
            }
            if (!['APPROVED', 'ORDERED'].includes(existingRequest.status)) {
                return NextResponse.json({ error: 'Hanya permintaan APPROVED/ORDERED yang bisa di-received' }, { status: 400 })
            }

            // If it's a RESTOCK, update inventory quantity
            if (existingRequest.type === 'RESTOCK' && existingRequest.inventoryId) {
                await prisma.inventory.update({
                    where: { id: existingRequest.inventoryId },
                    data: {
                        quantity: { increment: existingRequest.quantity }
                    }
                })

                // Log inventory transaction
                const inventory = existingRequest.inventory!
                await prisma.inventoryTransaction.create({
                    data: {
                        type: 'IN',
                        quantity: existingRequest.quantity,
                        previousQty: inventory.quantity,
                        newQty: inventory.quantity + existingRequest.quantity,
                        notes: `Restock dari ${existingRequest.requestNumber}`,
                        referenceId: existingRequest.id,
                        inventoryId: existingRequest.inventoryId,
                        userId: session.user.id,
                    }
                })
            }

            // If it's NEW_ITEM, create new inventory item
            if (existingRequest.type === 'NEW_ITEM') {
                await prisma.inventory.create({
                    data: {
                        name: existingRequest.itemName,
                        description: existingRequest.itemDescription,
                        sku: `SKU-${Date.now()}`, // Generate SKU
                        quantity: existingRequest.quantity,
                        unit: 'pcs',
                    }
                })
            }

            const updated = await prisma.stockRequest.update({
                where: { id: params.id },
                data: {
                    status: 'RECEIVED',
                    receivedAt: new Date(),
                    notes: notes || null,
                }
            })

            // Notify requester
            await prisma.notification.create({
                data: {
                    userId: existingRequest.requestedById,
                    title: 'Stok Sudah Diterima',
                    message: `Item untuk ${existingRequest.requestNumber} sudah diterima dan masuk inventory`,
                    type: 'STOCK_ALERT',
                }
            })

            return NextResponse.json(updated)
        }

        return NextResponse.json({ error: 'Action tidak valid' }, { status: 400 })
    } catch (error) {
        console.error('Error updating stock request:', error)
        return NextResponse.json({ error: 'Gagal memperbarui permintaan' }, { status: 500 })
    }
}
