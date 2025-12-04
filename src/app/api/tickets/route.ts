import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'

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

        // In a real app, we would enforce auth here
        // if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        const json = await request.json()

        // For MVP demo without login, we might need a fallback reporterId
        // In production, use session.user.id
        const reporterId = (session?.user as any)?.id || 'demo-user-id'

        // Create a dummy user if not exists for demo purposes (REMOVE IN PROD)
        if (reporterId === 'demo-user-id') {
            await prisma.user.upsert({
                where: { email: 'demo@ithub.com' },
                update: {},
                create: { email: 'demo@ithub.com', name: 'Demo User', role: 'EMPLOYEE', password: 'demo' }
            })
        }

        const ticket = await prisma.ticket.create({
            data: {
                ...json,
                reporter: { connect: { email: 'demo@ithub.com' } } // Hardcoded for MVP demo if no session
            }
        })
        return NextResponse.json(ticket)
    } catch (error) {
        console.error(error)
        return NextResponse.json({ error: 'Failed to create ticket' }, { status: 500 })
    }
}
