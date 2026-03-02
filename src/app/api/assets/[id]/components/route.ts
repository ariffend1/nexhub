import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

// GET: Fetch component history for an asset
export async function GET(
    req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const history = await prisma.assetComponentHistory.findMany({
            where: {
                OR: [
                    { assetId: params.id },       // As Parent
                    { componentId: params.id }     // As Child
                ]
            },
            include: {
                asset: { select: { name: true, serialNumber: true } },
                component: { select: { name: true, serialNumber: true, type: true } },
                performedBy: { select: { name: true } }
            },
            orderBy: { createdAt: 'desc' }
        })

        return NextResponse.json(history)
    } catch (error) {
        console.error('Failed to fetch component history:', error)
        return NextResponse.json({ error: 'Failed to fetch history' }, { status: 500 })
    }
}

// POST: Link a component to this asset
export async function POST(
    req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Only TECHNICIAN, MANAGER, SUPER_ADMIN can link components
        if (!['TECHNICIAN', 'MANAGER', 'SUPER_ADMIN'].includes(session.user.role as string)) {
            return NextResponse.json({ error: 'Not authorized' }, { status: 403 })
        }

        const { componentId, note } = await req.json()

        if (!componentId) {
            return NextResponse.json({ error: 'Component ID required' }, { status: 400 })
        }

        // Verify component exists and is not already linked
        const component = await prisma.asset.findUnique({
            where: { id: componentId }
        })

        if (!component) {
            return NextResponse.json({ error: 'Component not found' }, { status: 404 })
        }

        if (component.parentAssetId) {
            return NextResponse.json({ error: 'Component is already linked to another asset' }, { status: 400 })
        }

        if (component.id === params.id) {
            return NextResponse.json({ error: 'Cannot link asset to itself' }, { status: 400 })
        }

        // Transaction: Update component parentID + Create History
        await prisma.$transaction([
            prisma.asset.update({
                where: { id: componentId },
                data: { parentAssetId: params.id }
            }),
            prisma.assetComponentHistory.create({
                data: {
                    assetId: params.id,
                    componentId: componentId,
                    action: 'LINKED',
                    performedById: session.user.id as string,
                    note: note || 'Component linked'
                }
            })
        ])

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Failed to link component:', error)
        return NextResponse.json({ error: 'Failed to link component' }, { status: 500 })
    }
}

// DELETE: Unlink a component from this asset
export async function DELETE(
    req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Only TECHNICIAN, MANAGER, SUPER_ADMIN can unlink components
        if (!['TECHNICIAN', 'MANAGER', 'SUPER_ADMIN'].includes(session.user.role as string)) {
            return NextResponse.json({ error: 'Not authorized' }, { status: 403 })
        }

        const { searchParams } = new URL(req.url)
        const componentId = searchParams.get('componentId')

        let note = ''
        try {
            const body = await req.json()
            note = body.note
        } catch {
            // Body might be empty for DELETE
        }

        if (!componentId) {
            return NextResponse.json({ error: 'Component ID required' }, { status: 400 })
        }

        // Verify component is actually linked to this asset
        const component = await prisma.asset.findUnique({
            where: { id: componentId }
        })

        if (!component || component.parentAssetId !== params.id) {
            return NextResponse.json({ error: 'Component is not linked to this asset' }, { status: 400 })
        }

        // Transaction: Clear parentID + Create History
        await prisma.$transaction([
            prisma.asset.update({
                where: { id: componentId },
                data: { parentAssetId: null }
            }),
            prisma.assetComponentHistory.create({
                data: {
                    assetId: params.id,
                    componentId: componentId,
                    action: 'UNLINKED',
                    performedById: session.user.id as string,
                    note: note || 'Component unlinked'
                }
            })
        ])

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Failed to unlink component:', error)
        return NextResponse.json({ error: 'Failed to unlink component' }, { status: 500 })
    }
}
