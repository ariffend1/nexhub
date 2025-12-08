import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { logActivity } from '@/lib/audit'

export async function GET() {
    try {
        const tickets = await prisma.ticket.findMany({
            include: {
                reporter: { select: { name: true, email: true } },
                assignee: { select: { name: true, email: true } },
                asset: { select: { name: true, serialNumber: true } }
            },
            orderBy: { createdAt: 'desc' }
        })
        return NextResponse.json(tickets)
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch tickets' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        const json = await request.json()

        // For MVP demo without login, we might need a fallback reporterId
        // In production, use session.user.id
        const userEmail = session?.user?.email || 'demo@ithub.com'

        // Create a dummy user if not exists for demo purposes (REMOVE IN PROD)
        if (userEmail === 'demo@ithub.com') {
            await prisma.user.upsert({
                where: { email: 'demo@ithub.com' },
                update: {},
                create: { email: 'demo@ithub.com', name: 'Demo User', role: 'EMPLOYEE', password: 'demo' }
            })
        }

        const ticket = await prisma.ticket.create({
            data: {
                ...json,
                reporter: { connect: { email: userEmail } }
            }
        })

        // Log activity
        if (session?.user) {
            await logActivity((session.user as any).id, 'CREATE_TICKET', `Created ticket ${ticket.title}`)
        }

        return NextResponse.json(ticket)
    } catch (error) {
        console.error(error)
        return NextResponse.json({ error: 'Failed to create ticket' }, { status: 500 })
    }
}

export async function PUT(request: Request) {
    try {
        const json = await request.json()
        const { id, ...data } = json

        if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

        const ticket = await prisma.ticket.update({
            where: { id },
            data
        })

        // Log activity
        const session = await getServerSession(authOptions)
        if (session?.user) {
            await logActivity((session.user as any).id, 'UPDATE_TICKET', `Updated ticket ${ticket.title}`)
        }

        return NextResponse.json(ticket)
    } catch (error) {
        return NextResponse.json({ error: 'Failed to update ticket' }, { status: 500 })
    }
}

export async function DELETE(request: Request) {
    try {
        const { searchParams } = new URL(request.url)
        const id = searchParams.get('id')

        if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

        const ticket = await prisma.ticket.delete({
            where: { id }
        })

        // Log activity
        const session = await getServerSession(authOptions)
        if (session?.user) {
            await logActivity((session.user as any).id, 'DELETE_TICKET', `Deleted ticket ${ticket.title}`)
        }

        return NextResponse.json({ success: true })
    } catch (error) {
        return NextResponse.json({ error: 'Failed to delete ticket' }, { status: 500 })
    }
}
