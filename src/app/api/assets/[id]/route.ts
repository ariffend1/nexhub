import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

// GET: Get single asset with all details
export async function GET(
    req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const asset = await prisma.asset.findUnique({
            where: { id: params.id },
            include: {
                parentAsset: {
                    select: { id: true, name: true, serialNumber: true }
                },
                childAssets: {
                    select: { id: true, name: true, serialNumber: true, type: true, status: true }
                },
                relocationHistory: {
                    orderBy: { relocatedAt: 'desc' },
                    take: 10
                },
                maintenanceSchedules: {
                    where: { isActive: true },
                    orderBy: { scheduledDate: 'asc' }
                },
                tickets: {
                    take: 5,
                    orderBy: { createdAt: 'desc' },
                    select: { id: true, ticketNumber: true, title: true, status: true }
                }
            }
        })

        if (!asset) {
            return NextResponse.json({ error: 'Asset not found' }, { status: 404 })
        }

        return NextResponse.json(asset)
    } catch (error) {
        console.error('Failed to fetch asset:', error)
        return NextResponse.json({ error: 'Failed to fetch asset' }, { status: 500 })
    }
}

// PATCH: Update asset (including technical specs, location change with history)
export async function PATCH(
    req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Only TECHNICIAN, MANAGER, SUPER_ADMIN can update
        if (!['TECHNICIAN', 'MANAGER', 'SUPER_ADMIN'].includes(session.user.role as string)) {
            return NextResponse.json({ error: 'Not authorized' }, { status: 403 })
        }

        const body = await req.json()
        const { location: newLocation, ...updateData } = body

        // Get current asset to check location change
        const currentAsset = await prisma.asset.findUnique({
            where: { id: params.id },
            select: { location: true }
        })

        if (!currentAsset) {
            return NextResponse.json({ error: 'Asset not found' }, { status: 404 })
        }

        // If location changed, create relocation history
        if (newLocation && newLocation !== currentAsset.location) {
            await prisma.relocationHistory.create({
                data: {
                    assetId: params.id,
                    fromLocation: currentAsset.location,
                    toLocation: newLocation,
                    reason: body.relocationReason || 'Location updated',
                    relocatedById: session.user.id as string
                }
            })
            updateData.location = newLocation
        }

        // Update asset
        const updated = await prisma.asset.update({
            where: { id: params.id },
            data: updateData,
            include: {
                childAssets: {
                    select: { id: true, name: true }
                }
            }
        })

        return NextResponse.json(updated)
    } catch (error) {
        console.error('Failed to update asset:', error)
        return NextResponse.json({ error: 'Failed to update asset' }, { status: 500 })
    }
}
