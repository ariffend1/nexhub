import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

// GET: Get single assignment details
export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const allowedRoles = ['TECHNICIAN', 'MANAGER', 'ADMIN', 'SUPER_ADMIN']
    if (!allowedRoles.includes(session.user.role)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    try {
        const assignment = await prisma.assignedAsset.findUnique({
            where: { id: params.id },
            include: {
                asset: true,
                user: { select: { id: true, name: true, email: true, department: true } },
                approvedBy: { select: { id: true, name: true } }
            }
        })

        if (!assignment) {
            return NextResponse.json({ error: 'Assignment not found' }, { status: 404 })
        }

        return NextResponse.json(assignment)
    } catch (error) {
        console.error('Error fetching assignment:', error)
        return NextResponse.json({ error: 'Failed to fetch assignment' }, { status: 500 })
    }
}

// PATCH: Handle assignment actions (APPROVE, REJECT, RETURN)
export async function PATCH(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const data = await request.json()
        const { action, returnCondition, returnNotes, rejectReason } = data

        const assignment = await prisma.assignedAsset.findUnique({
            where: { id: params.id },
            include: { asset: true }
        })

        if (!assignment) {
            return NextResponse.json({ error: 'Assignment not found' }, { status: 404 })
        }

        switch (action) {
            case 'APPROVE': {
                // Only Manager+ can approve
                const approveRoles = ['MANAGER', 'ADMIN', 'SUPER_ADMIN']
                if (!approveRoles.includes(session.user.role)) {
                    return NextResponse.json({ error: 'Only managers can approve' }, { status: 403 })
                }

                if (assignment.status !== 'PENDING_APPROVAL') {
                    return NextResponse.json({ error: 'Assignment is not pending approval' }, { status: 400 })
                }

                // Update assignment status
                const updated = await prisma.assignedAsset.update({
                    where: { id: params.id },
                    data: {
                        status: 'ACTIVE',
                        approvedById: session.user.id,
                        approvedAt: new Date(),
                        startedAt: new Date()
                    }
                })

                // Update asset status to DEPLOYED
                await prisma.asset.update({
                    where: { id: assignment.assetId },
                    data: { status: 'DEPLOYED' }
                })

                // Notify technician who requested
                if (assignment.assignedById) {
                    await prisma.notification.create({
                        data: {
                            userId: assignment.assignedById,
                            title: 'Assignment Approved',
                            message: `Asset "${assignment.asset.name}" assignment to ${assignment.assigneeName} has been approved`,
                            type: 'STATUS_CHANGE',
                            link: `/dashboard/assets/${assignment.assetId}`
                        }
                    })
                }

                return NextResponse.json(updated)
            }

            case 'REJECT': {
                // Only Manager+ can reject
                const rejectRoles = ['MANAGER', 'ADMIN', 'SUPER_ADMIN']
                if (!rejectRoles.includes(session.user.role)) {
                    return NextResponse.json({ error: 'Only managers can reject' }, { status: 403 })
                }

                if (assignment.status !== 'PENDING_APPROVAL') {
                    return NextResponse.json({ error: 'Assignment is not pending approval' }, { status: 400 })
                }

                const rejected = await prisma.assignedAsset.update({
                    where: { id: params.id },
                    data: {
                        status: 'REJECTED',
                        approvedById: session.user.id,
                        returnNotes: rejectReason || 'Rejected by manager'
                    }
                })

                // Notify technician
                if (assignment.assignedById) {
                    await prisma.notification.create({
                        data: {
                            userId: assignment.assignedById,
                            title: 'Assignment Rejected',
                            message: `Asset "${assignment.asset.name}" assignment was rejected: ${rejectReason || 'No reason provided'}`,
                            type: 'STATUS_CHANGE',
                            link: `/dashboard/assets/${assignment.assetId}`
                        }
                    })
                }

                return NextResponse.json(rejected)
            }

            case 'RETURN': {
                // Technician+ can process return
                const returnRoles = ['TECHNICIAN', 'MANAGER', 'ADMIN', 'SUPER_ADMIN']
                if (!returnRoles.includes(session.user.role)) {
                    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
                }

                if (assignment.status !== 'ACTIVE') {
                    return NextResponse.json({ error: 'Assignment is not active' }, { status: 400 })
                }

                const returned = await prisma.assignedAsset.update({
                    where: { id: params.id },
                    data: {
                        status: 'RETURNED',
                        returnedAt: new Date(),
                        returnCondition: returnCondition || 'GOOD',
                        returnNotes: returnNotes || null
                    }
                })

                // Update asset status back to AVAILABLE
                await prisma.asset.update({
                    where: { id: assignment.assetId },
                    data: { status: 'AVAILABLE' }
                })

                // Notify managers
                const managers = await prisma.user.findMany({
                    where: { role: { in: ['MANAGER', 'ADMIN', 'SUPER_ADMIN'] }, isBlocked: false },
                    select: { id: true }
                })

                for (const manager of managers) {
                    await prisma.notification.create({
                        data: {
                            userId: manager.id,
                            title: 'Asset Returned',
                            message: `Asset "${assignment.asset.name}" has been returned by ${assignment.assigneeName}`,
                            type: 'STATUS_CHANGE',
                            link: `/dashboard/assets/${assignment.assetId}`
                        }
                    })
                }

                return NextResponse.json(returned)
            }

            default:
                return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
        }
    } catch (error) {
        console.error('Error updating assignment:', error)
        return NextResponse.json({ error: 'Failed to update assignment' }, { status: 500 })
    }
}
