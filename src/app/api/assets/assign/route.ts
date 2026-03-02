import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

// GET: List assignment requests (for Manager approval page)
export async function GET(request: NextRequest) {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only TECHNICIAN+ can view
    const allowedRoles = ['TECHNICIAN', 'MANAGER', 'ADMIN', 'SUPER_ADMIN']
    if (!allowedRoles.includes(session.user.role)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') // PENDING_APPROVAL, ACTIVE, RETURNED, REJECTED
    const assetId = searchParams.get('assetId')

    try {
        const assignments = await prisma.assignedAsset.findMany({
            where: {
                ...(status && { status: status as 'PENDING_APPROVAL' | 'ACTIVE' | 'RETURNED' | 'REJECTED' }),
                ...(assetId && { assetId }),
            },
            include: {
                asset: {
                    select: { id: true, name: true, serialNumber: true, type: true }
                },
                user: {
                    select: { id: true, name: true, email: true }
                },
                approvedBy: {
                    select: { id: true, name: true }
                }
            },
            orderBy: { createdAt: 'desc' }
        })

        return NextResponse.json(assignments)
    } catch (error) {
        console.error('Error fetching assignments:', error)
        return NextResponse.json({ error: 'Failed to fetch assignments' }, { status: 500 })
    }
}

// POST: Create new assignment request (by Technician)
export async function POST(request: NextRequest) {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only TECHNICIAN+ can create assignments
    const allowedRoles = ['TECHNICIAN', 'MANAGER', 'ADMIN', 'SUPER_ADMIN']
    if (!allowedRoles.includes(session.user.role)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    try {
        const data = await request.json()
        const { assetId, userId, assigneeName, purpose, location } = data

        // Validate required fields
        if (!assetId || !assigneeName) {
            return NextResponse.json({ error: 'Asset ID and Assignee Name are required' }, { status: 400 })
        }

        // Check if asset exists
        const asset = await prisma.asset.findUnique({ where: { id: assetId } })
        if (!asset) {
            return NextResponse.json({ error: 'Asset not found' }, { status: 404 })
        }

        // Check if asset already has an ACTIVE or PENDING assignment
        const existingAssignment = await prisma.assignedAsset.findFirst({
            where: {
                assetId,
                status: { in: ['PENDING_APPROVAL', 'ACTIVE'] }
            }
        })

        if (existingAssignment) {
            return NextResponse.json({
                error: 'Asset already has an active or pending assignment'
            }, { status: 400 })
        }

        // Create new assignment request
        const assignment = await prisma.assignedAsset.create({
            data: {
                assetId,
                userId: userId || null,
                assigneeName,
                purpose: purpose || null,
                location: location || null,
                status: 'PENDING_APPROVAL',
                assignedById: session.user.id,
                requestedAt: new Date()
            },
            include: {
                asset: { select: { name: true, serialNumber: true } },
                user: { select: { name: true, email: true } }
            }
        })

        // Create notification for Managers
        const managers = await prisma.user.findMany({
            where: { role: { in: ['MANAGER', 'ADMIN', 'SUPER_ADMIN'] }, isBlocked: false },
            select: { id: true }
        })

        for (const manager of managers) {
            await prisma.notification.create({
                data: {
                    userId: manager.id,
                    title: 'New Asset Assignment Request',
                    message: `${session.user.name} requests to assign "${asset.name}" to ${assigneeName}`,
                    type: 'TICKET_NEW',
                    link: `/dashboard/assets/assignments`
                }
            })
        }

        return NextResponse.json(assignment, { status: 201 })
    } catch (error) {
        console.error('Error creating assignment:', error)
        return NextResponse.json({ error: 'Failed to create assignment' }, { status: 500 })
    }
}
