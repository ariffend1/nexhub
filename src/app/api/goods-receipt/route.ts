import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { cachedResponse } from '@/lib/cache-response'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// Get all goods receipts
export async function GET() {
    const session = await getServerSession(authOptions)
    if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const receipts = await prisma.goodsReceipt.findMany({
            orderBy: { createdAt: 'desc' }
        })
        return cachedResponse(receipts, { revalidate: 60 })
    } catch (error) {
        console.error('Error fetching goods receipts:', error)
        return NextResponse.json({ error: 'Failed to fetch goods receipts' }, { status: 500 })
    }
}

// Generate receipt number
function generateReceiptNumber(): string {
    const now = new Date()
    const date = now.toISOString().slice(0, 10).replace(/-/g, '')
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0')
    return `GR-${date}-${random}`
}

// Create new goods receipt (receive items from purchase request)
export async function POST(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const data = await request.json()
        const {
            purchaseRequestId,
            itemName,
            quantityOrdered,
            quantityReceived,
            destinationType,
            inventoryId,
            condition,
            notes,
            assetSerialNumber,
            assetLocation
        } = data

        // Validate required fields
        if (!purchaseRequestId || !itemName || !quantityReceived || !destinationType) {
            return NextResponse.json(
                { error: 'Purchase Request ID, Item Name, Quantity, and Destination required' },
                { status: 400 }
            )
        }

        // Validate Purchase Request exists
        const purchaseRequest = await prisma.purchaseRequest.findUnique({
            where: { id: purchaseRequestId }
        })

        if (!purchaseRequest) {
            return NextResponse.json({ error: 'Purchase Request not found' }, { status: 404 })
        }

        // Start transaction
        const result = await prisma.$transaction(async (tx) => {
            let assetId = null

            // If destination is INVENTORY, update stock
            if (destinationType === 'INVENTORY' && inventoryId) {
                await tx.inventory.update({
                    where: { id: inventoryId },
                    data: {
                        quantity: { increment: quantityReceived }
                    }
                })

                // Create inventory transaction
                const inventory = await tx.inventory.findUnique({ where: { id: inventoryId } })
                if (inventory) {
                    await tx.inventoryTransaction.create({
                        data: {
                            inventoryId,
                            type: 'IN',
                            quantity: quantityReceived,
                            previousQty: inventory.quantity - quantityReceived,
                            newQty: inventory.quantity,
                            notes: `Goods Receipt from PR: ${purchaseRequest.title}`,
                            referenceId: purchaseRequestId,
                            userId: session.user.id
                        }
                    })
                }
            }

            // If destination is ASSET, create new asset
            if (destinationType === 'ASSET') {
                const newAsset = await tx.asset.create({
                    data: {
                        name: itemName,
                        type: 'Equipment', // Default type
                        serialNumber: assetSerialNumber || `SN-${Date.now()}`,
                        location: assetLocation || 'Warehouse',
                        status: 'AVAILABLE'
                    }
                })
                assetId = newAsset.id
            }

            // Create goods receipt record
            const receipt = await tx.goodsReceipt.create({
                data: {
                    receiptNumber: generateReceiptNumber(),
                    purchaseRequestId,
                    itemName,
                    quantityOrdered: quantityOrdered || quantityReceived,
                    quantityReceived,
                    destinationType,
                    inventoryId: destinationType === 'INVENTORY' ? inventoryId : null,
                    assetId,
                    receivedById: session.user.id,
                    condition: condition || 'GOOD',
                    notes,
                    assetSerialNumber: destinationType === 'ASSET' ? assetSerialNumber : null,
                    assetLocation: destinationType === 'ASSET' ? assetLocation : null
                }
            })

            // Update Purchase Request status to RECEIVED
            await tx.purchaseRequest.update({
                where: { id: purchaseRequestId },
                data: { status: 'RECEIVED' }
            })

            return receipt
        })

        return NextResponse.json(result)
    } catch (error) {
        console.error('Error creating goods receipt:', error)
        return NextResponse.json({ error: 'Failed to create goods receipt' }, { status: 500 })
    }
}
