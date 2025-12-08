import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { logActivity } from '@/lib/audit'
import { Prisma } from '@prisma/client'
import { sendEmail } from '@/lib/email'

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    try {
        if (id) {
            const ticket = await prisma.ticket.findUnique({
                where: { id },
                include: {
                    reporter: { select: { name: true, email: true } },
                    assignee: { select: { id: true, name: true, email: true } },
                    asset: { select: { name: true, serialNumber: true } }
                }
            })
            return NextResponse.json(ticket)
        }

        const tickets = await prisma.ticket.findMany({
            include: {
                reporter: { select: { name: true, email: true } },
                assignee: { select: { id: true, name: true, email: true } },
                asset: { select: { name: true, serialNumber: true } }
            },
            orderBy: { createdAt: 'desc' }
        })
        return NextResponse.json(tickets)
    } catch {
        return NextResponse.json({ error: 'Failed to fetch tickets' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const json = await request.json()

        // Get current user session
        const session = await getServerSession(authOptions)
        let reporterId = ''

        if (session?.user?.email) {
            const user = await prisma.user.findUnique({ where: { email: session.user.email } })
            if (user) reporterId = user.id
        }

        // Fallback to demo user if no session (for testing) or user not found
        if (!reporterId) {
            const demoUser = await prisma.user.findUnique({ where: { email: 'demo@ithub.com' } })
            if (demoUser) reporterId = demoUser.id
        }

        const ticket = await prisma.ticket.create({
            data: {
                ...json,
                reporterId
            }
        })

        // Notify Assignee if present
        if (json.assigneeId) {
            await prisma.notification.create({
                data: {
                    userId: json.assigneeId,
                    title: 'New Ticket Assigned',
                    message: `You have been assigned to ticket: ${ticket.title}`,
                    link: `/dashboard/tickets?id=${ticket.id}`
                }
            })
        }

        if (session?.user) {
            // Fetch user ID since session might not have it directly typed yet
            const user = await prisma.user.findUnique({ where: { email: session.user.email! } })
            if (user) {
                await logActivity(user.id, 'CREATE_TICKET', `Created ticket ${ticket.title}`)

                // Send Email to Reporter
                await sendEmail({
                    to: user.email,
                    subject: `[NexIT] Ticket Created: ${ticket.title}`,
                    html: `<p>Hi ${user.name},</p><p>Your ticket has been created successfully.</p><p><strong>Title:</strong> ${ticket.title}</p><p><strong>ID:</strong> ${ticket.id}</p>`
                })
            }
        }

        return NextResponse.json(ticket)
    } catch {
        return NextResponse.json({ error: 'Failed to create ticket' }, { status: 500 })
    }
}

export async function PUT(request: Request) {
    try {
        const json = await request.json()
        const { id, ...data } = json

        if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

        // Prepare update data
        const updateData: Prisma.TicketUpdateInput = { ...data }

        // RBAC: Only TECHNICIAN or MANAGER can update status
        if (data.status) {
            const session = await getServerSession(authOptions)
            const userRole = session?.user?.role
            if (userRole !== 'TECHNICIAN' && userRole !== 'MANAGER') {
                return NextResponse.json({ error: 'Unauthorized: Only Technicians can update status' }, { status: 403 })
            }
        }

        // If assigning a user, set assignedAt
        if (data.assigneeId) {
            updateData.assignedAt = new Date()
        }

        // If resolving/closing, set resolvedAt
        if (data.status === 'RESOLVED' || data.status === 'CLOSED') {
            updateData.resolvedAt = new Date()
        }

        const ticket = await prisma.ticket.update({
            where: { id },
            data: updateData
        })

        // Notify Assignee if changed
        if (data.assigneeId) {
            await prisma.notification.create({
                data: {
                    userId: data.assigneeId,
                    title: 'Ticket Assigned',
                    message: `You have been assigned to ticket: ${ticket.title}`,
                    link: `/dashboard/tickets?id=${ticket.id}`
                }
            })
        }

        // Notify Reporter if status changed
        if (data.status) {
            await prisma.notification.create({
                data: {
                    userId: ticket.reporterId,
                    title: 'Ticket Status Updated',
                    message: `Ticket "${ticket.title}" is now ${data.status}`,
                    link: `/dashboard/tickets?id=${ticket.id}`
                }
            })

            // Send Email to Reporter
            const reporter = await prisma.user.findUnique({ where: { id: ticket.reporterId } })
            if (reporter) {
                await sendEmail({
                    to: reporter.email,
                    subject: `[NexIT] Ticket Update: ${ticket.title}`,
                    html: `<p>Hi ${reporter.name},</p><p>Your ticket status has been updated to <strong>${data.status}</strong>.</p><p><strong>Title:</strong> ${ticket.title}</p>`
                })
            }
        }

        // Log activity
        const session = await getServerSession(authOptions)
        if (session?.user?.email) {
            // Fetch user ID since session might not have it directly typed yet
            const user = await prisma.user.findUnique({ where: { email: session.user.email } })
            if (user) {
                await logActivity(user.id, 'UPDATE_TICKET', `Updated ticket ${ticket.title}`)
            }
        }

        return NextResponse.json(ticket)
    } catch {
        return NextResponse.json({ error: 'Failed to update ticket' }, { status: 500 })
    }
}

export async function DELETE(request: Request) {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

    try {
        const ticket = await prisma.ticket.delete({
            where: { id }
        })

        // Log activity
        const session = await getServerSession(authOptions)
        if (session?.user?.email) {
            const user = await prisma.user.findUnique({ where: { email: session.user.email } })
            if (user) {
                await logActivity(user.id, 'DELETE_TICKET', `Deleted ticket ${ticket.title}`)
            }
        }

        return NextResponse.json({ success: true })
    } catch {
        return NextResponse.json({ error: 'Failed to delete ticket' }, { status: 500 })
    }
}
