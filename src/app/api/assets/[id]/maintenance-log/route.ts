import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

// GET: Fetch maintenance logs for an asset
export async function GET(
    req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const logs = await prisma.assetMaintenanceLog.findMany({
            where: { assetId: params.id },
            include: {
                loggedBy: { select: { name: true } }
            },
            orderBy: { createdAt: 'desc' }
        })

        return NextResponse.json(logs)
    } catch (error) {
        console.error('Failed to fetch maintenance logs:', error)
        return NextResponse.json({ error: 'Failed to fetch logs' }, { status: 500 })
    }
}

// POST: Add a new maintenance log entry
export async function POST(
    req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Only TECHNICIAN, MANAGER, SUPER_ADMIN
        if (!['TECHNICIAN', 'MANAGER', 'SUPER_ADMIN'].includes(session.user.role as string)) {
            return NextResponse.json({ error: 'Not authorized' }, { status: 403 })
        }

        const body = await req.json()
        const { itemName, action, reason, cost } = body

        if (!itemName || !action) {
            return NextResponse.json({ error: 'Item name and action are required' }, { status: 400 })
        }

        const log = await prisma.assetMaintenanceLog.create({
            data: {
                assetId: params.id,
                itemName,
                action, // REPLACED, ADDED, REMOVED
                reason,
                cost: cost ? parseFloat(cost) : null,
                loggedById: session.user.id as string
            }
        })

        return NextResponse.json(log)
    } catch (error) {
        console.error('Failed to add maintenance log:', error)
        return NextResponse.json({ error: 'Failed to add log' }, { status: 500 })
    }
}
