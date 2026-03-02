import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { cachedResponse } from '@/lib/cache-response'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
    const session = await getServerSession(authOptions)
    const allowedRoles = ['MANAGER', 'SUPER_ADMIN', 'ADMIN', 'ROOT']
    if (!session || !allowedRoles.includes(session.user.role)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const prs = await prisma.purchaseRequest.findMany({
            include: {
                requestedBy: { select: { name: true } },
                approvedBy: { select: { name: true } },
                ticket: { select: { title: true } }
            },
            orderBy: { createdAt: 'desc' }
        })
        return cachedResponse(prs, { revalidate: 60 })
    } catch {
        return NextResponse.json({ error: 'Failed to fetch purchase requests' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions)
    const allowedRoles = ['MANAGER', 'SUPER_ADMIN', 'ADMIN', 'ROOT']
    if (!session || !allowedRoles.includes(session.user.role)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()

    if (!data.itemName || !data.quantity) {
        return NextResponse.json({ error: 'Item Name and Quantity are required' }, { status: 400 })
    }

    try {
        const pr = await prisma.purchaseRequest.create({
            data: {
                title: data.title || `Purchase Request for ${data.itemName}`,
                description: data.description || '',
                itemName: data.itemName,
                quantity: parseInt(data.quantity),
                estimatedCost: data.estimatedCost ? parseFloat(data.estimatedCost) : null,
                ticketId: data.ticketId || null,
                requestedById: session.user.id,
                status: 'PENDING'
            }
        })

        // Trigger Notification
        try {
            const { sendPrApprovalNotification } = await import('@/lib/notifications')
            await sendPrApprovalNotification(
                pr.id,
                pr.itemName,
                pr.quantity,
                session.user.name || 'Unknown',
                pr.estimatedCost ? Number(pr.estimatedCost) : null
            )
        } catch (notifierError) {
            console.error('Failed to send PR status notification:', notifierError)
        }

        return NextResponse.json(pr)
    } catch (error) {
        console.error('PR creation error:', error)
        return NextResponse.json({ error: 'Failed to create purchase request' }, { status: 500 })
    }
}

export async function PUT(request: Request) {
    const session = await getServerSession(authOptions)
    const allowedRoles = ['MANAGER', 'SUPER_ADMIN', 'ADMIN', 'ROOT']
    if (!session || !allowedRoles.includes(session.user.role)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()
    const { id, status } = data

    if (!id || !status) {
        return NextResponse.json({ error: 'ID and Status are required' }, { status: 400 })
    }

    try {
        const pr = await prisma.purchaseRequest.update({
            where: { id },
            data: {
                status,
                approvedById: status === 'APPROVED' ? session.user.id : undefined
            }
        })
        return NextResponse.json(pr)
    } catch {
        return NextResponse.json({ error: 'Failed to update purchase request' }, { status: 500 })
    }
}
