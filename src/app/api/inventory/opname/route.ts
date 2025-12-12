import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { logActivity } from '@/lib/audit'

export async function GET() {
    try {
        const opnames = await prisma.stockOpname.findMany({
            include: {
                createdBy: { select: { name: true } },
                _count: { select: { items: true } }
            },
            orderBy: { date: 'desc' }
        })
        return NextResponse.json(opnames)
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch opnames' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions)
    console.log('Opname POST Session:', JSON.stringify(session, null, 2)) // DEBUG

    if (!session || (session.user.role !== 'MANAGER' && session.user.role !== 'SUPER_ADMIN')) {
        console.log('Unauthorized Opname Attempt. Role:', session?.user?.role) // DEBUG
        return NextResponse.json({ error: `Unauthorized. Your role is: ${session?.user?.role || 'None'}` }, { status: 403 })
    }

    try {
        const { notes } = await request.json()

        // 1. Create Opname Header
        const opname = await prisma.stockOpname.create({
            data: {
                notes,
                createdById: session.user.id,
                status: 'IN_PROGRESS'
            }
        })

        // 2. Snapshot Current Inventory (SKIPPED for Spot Check)
        // We start with 0 items and add them manually.

        await logActivity(session.user.id, 'CREATE_OPNAME', `Started Stock Opname #${opname.id}`)

        return NextResponse.json(opname)


    } catch (error) {
        console.error('Failed to create opname', error)
        return NextResponse.json({ error: 'Failed to create opname' }, { status: 500 })
    }
}
