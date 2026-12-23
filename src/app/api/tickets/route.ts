import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { logActivity } from '@/lib/audit'
import { Prisma } from '@prisma/client'
import { sendEmail } from '@/lib/email'
import { TicketCreateSchema, TicketUpdateSchema, validateInput } from '@/lib/validations'
import { cachedResponse } from '@/lib/cache-response'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const skip = (page - 1) * limit

    try {
        const session = await getServerSession(authOptions)
        const userRole = session?.user?.role
        const userEmail = session?.user?.email

        if (id) {
            const ticket = await prisma.ticket.findUnique({
                where: { id },
                include: {
                    reporter: { select: { name: true, email: true } },
                    assignee: { select: { id: true, name: true, email: true } },
                    asset: { select: { name: true, serialNumber: true } },
                    tasks: { select: { id: true, title: true, status: true } }
                }
            })
            return NextResponse.json(ticket)
        }

        // Role-based filtering
        let whereClause: Prisma.TicketWhereInput = {}

        if (userRole === 'EMPLOYEE' && userEmail) {
            // Employees only see their own tickets
            const user = await prisma.user.findUnique({ where: { email: userEmail } })
            if (user) {
                whereClause = { reporterId: user.id }
            }
        }
        // Managers and Technicians see all tickets (default empty whereClause)

        // Get total count for pagination
        const total = await prisma.ticket.count({ where: whereClause })

        const tickets = await prisma.ticket.findMany({
            where: whereClause,
            include: {
                reporter: { select: { name: true, email: true } },
                assignee: { select: { id: true, name: true, email: true } },
                asset: { select: { name: true, serialNumber: true } },
                tasks: { select: { id: true, title: true, status: true } }
            },
            orderBy: { createdAt: 'desc' },
            skip,
            take: limit
        })

        // Return with pagination metadata if page param is explicitly set
        if (searchParams.has('page')) {
            return NextResponse.json({
                data: tickets,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit)
                }
            })
        }

        // Default: return fresh array (no stale cache after status updates)
        return NextResponse.json(tickets, {
            headers: {
                'Cache-Control': 'no-store, max-age=0'
            }
        })
    } catch {
        console.error('Failed to fetch tickets:')
        return NextResponse.json({ error: 'Failed to fetch tickets' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const json = await request.json()

        // Zod Validation
        const validation = validateInput(TicketCreateSchema, json)
        if (!validation.success) {
            return NextResponse.json({ error: validation.error }, { status: 400 })
        }

        const { title, description, priority, assetId, type } = validation.data
        const assigneeId = json.assigneeId // Optional, not in schema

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

        if (!reporterId) {
            return NextResponse.json({ error: 'Reporter not identified. Please login.' }, { status: 401 })
        }

        // Generate Custom Ticket Number
        const date = new Date()
        const day = String(date.getDate()).padStart(2, '0')
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const year = String(date.getFullYear()).slice(-2)
        const datePrefix = `T-${day}${month}${year}`

        // Find count of tickets created today to determine sequence
        const countToday = await prisma.ticket.count({
            where: {
                ticketNumber: {
                    startsWith: datePrefix
                }
            }
        })

        const sequence = String(countToday + 1).padStart(3, '0')
        const ticketNumber = `${datePrefix}-${sequence}`

        // Calculate SLA deadline based on priority
        const { calculateSlaDeadline } = await import('@/lib/sla')
        const slaDeadline = await calculateSlaDeadline(priority || 'MEDIUM')

        let createdTicketId = ''
        const ticket = await prisma.$transaction(async (tx) => {
            const newTicket = await tx.ticket.create({
                data: {
                    ticketNumber,
                    title,
                    description,
                    priority: priority || 'MEDIUM',
                    assigneeId: assigneeId || null,
                    reporterId,
                    slaDeadline,
                    type: type || 'Incident'
                }
            })

            // Auto-assign if no assignee specified
            let finalAssigneeId = assigneeId
            if (!assigneeId) {
                const { autoAssignTicket } = await import('@/lib/autoAssign')
                const autoAssignedId = await autoAssignTicket(newTicket.id, undefined, tx)
                if (autoAssignedId) {
                    finalAssigneeId = autoAssignedId
                    // Auto-assignment logged in audit trail
                }
            }

            createdTicketId = newTicket.id
            return newTicket
        })

        // -- SIDE EFFECTS OUTSIDE TRANSACTION to prevent Timeout Rollbacks --
        try {
            const finalAssigneeId = ticket.assigneeId
            if (finalAssigneeId) {
                const { sendTicketAssignedNotification } = await import('@/lib/notifications')
                await sendTicketAssignedNotification(ticket.id, ticket.ticketNumber, ticket.title, finalAssigneeId)
            }

            const { sendNewTicketNotification } = await import('@/lib/notifications')
            await sendNewTicketNotification(ticket.id, ticket.ticketNumber, ticket.title, ticket.priority)

            const { pusherServer, PUSHER_CHANNELS } = await import('@/lib/pusher')
            await pusherServer.trigger(PUSHER_CHANNELS.DASHBOARD, 'dashboard-update', {
                type: 'TICKET_CREATED'
            })
        } catch (sideErr) {
            console.error('Non-critical side-effect failed during ticket creation:', sideErr)
        }

        try {
            if (session?.user) {
                const user = await prisma.user.findUnique({ where: { email: session.user.email! } })
                if (user) {
                    await logActivity(user.id, 'CREATE_TICKET', `Created ticket ${ticket.title}`)
                    const { EmailTemplates } = await import('@/lib/email')
                    const template = EmailTemplates.newTicket(ticket.ticketNumber, ticket.title, ticket.priority)
                    await sendEmail({
                        to: user.email,
                        subject: template.subject,
                        html: template.html
                    })
                }
            }
        } catch (emailErr) {
            console.error('Email template failure:', emailErr)
        }

        return NextResponse.json(ticket)
    } catch (error: any) {
        console.error('Error creating ticket:', error)
        return NextResponse.json(
            { error: error?.message || 'Failed to create ticket', details: error?.toString() },
            { status: 500 }
        )
    }
}

export async function PUT(request: Request) {
    try {
        const json = await request.json()
        const { id, ...data } = json

        if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

        // Prepare update data
        const updateData: Prisma.TicketUpdateInput = { ...data }

        // RBAC: Status Update Logic
        if (data.status) {
            const session = await getServerSession(authOptions)
            const userRole = session?.user?.role || 'EMPLOYEE'
            const userId = session?.user?.id

            // Fetch current ticket to check reporter, status, inProgressAt, and resolution
            const currentTicket = await prisma.ticket.findUnique({ 
                where: { id }, 
                select: { 
                    reporterId: true,
                    status: true,
                    inProgressAt: true,
                    resolution: true
                } 
            })
            if (!currentTicket) return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
            let dbUserId = userId
            if (session?.user?.email && !dbUserId) {
                const user = await prisma.user.findUnique({ where: { email: session.user.email } })
                if (user) dbUserId = user.id
            }

            // Hard check: RESOLVED or CLOSED status requires a resolution note
            if (data.status === 'RESOLVED' || data.status === 'CLOSED') {
                if (!data.resolution?.trim() && !currentTicket.resolution?.trim()) {
                    return NextResponse.json({ 
                        error: 'Catatan Resolusi (Solution) wajib diisi sebelum tiket diselesaikan.' 
                    }, { status: 400 })
                }
            }

            const isPowerUser = ['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(userRole)

            if (isPowerUser) {
                // Power users can update status freely
            } else if (userRole === 'TECHNICIAN') {
                if (data.status === 'CLOSED') {
                    return NextResponse.json({ error: 'Unauthorized: Technicians cannot close tickets. Only the Reporter or Manager can.' }, { status: 403 })
                }

                // SLA protection: Prevent technicians from transitioning OPEN/other statuses directly to RESOLVED
                // or doing IN_PROGRESS and RESOLVED nearly simultaneously
                if (data.status === 'RESOLVED') {
                    if (currentTicket.status !== 'IN_PROGRESS') {
                        if (dbUserId) {
                            await logActivity(
                                dbUserId,
                                'SLA_VIOLATION_DETECTED',
                                `Technician attempted to resolve ticket ID ${id} directly from status ${currentTicket.status} (bypassed IN_PROGRESS)`
                            )
                        }
                        return NextResponse.json({ 
                            error: 'Tiket harus diubah ke status IN_PROGRESS terlebih dahulu sebelum dapat diselesaikan (RESOLVED).' 
                        }, { status: 400 })
                    }

                    if (currentTicket.inProgressAt) {
                        const minMinutes = 5
                        const minMs = minMinutes * 60 * 1000
                        const elapsedMs = Date.now() - new Date(currentTicket.inProgressAt).getTime()
                        if (elapsedMs < minMs) {
                            const elapsedSecs = Math.floor(elapsedMs / 1000)
                            if (dbUserId) {
                                await logActivity(
                                    dbUserId,
                                    'SLA_VIOLATION_DETECTED',
                                    `Technician resolved ticket ID ${id} after only ${elapsedSecs}s in-progress (minimum ${minMinutes}m required)`
                                )
                            }
                        }
                    }
                }
            } else if (userRole === 'EMPLOYEE') {
                // Employees can ONLY close their own tickets
                if (data.status !== 'CLOSED') {
                    return NextResponse.json({ error: 'Unauthorized: Employees can only Close tickets' }, { status: 403 })
                }
                if (currentTicket.reporterId !== userId) {
                    return NextResponse.json({ error: 'Unauthorized: You can only close your own tickets' }, { status: 403 })
                }
            } else {
                // Any other role (or lack thereof)
                return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
            }
        }

        // If assigning a user, validate role hierarchy and set assignedAt
        if (data.assigneeId) {
            const session = await getServerSession(authOptions)
            const currentUserRole = session?.user?.role || 'EMPLOYEE'

            // Fetch the assignee to check their role
            const assignee = await prisma.user.findUnique({
                where: { id: data.assigneeId },
                select: { role: true }
            })

            if (!assignee) {
                return NextResponse.json({ error: 'Assignee not found' }, { status: 404 })
            }

            // RBAC: Technicians can only assign to other Technicians
            if (currentUserRole === 'TECHNICIAN') {
                if (assignee.role !== 'TECHNICIAN') {
                    return NextResponse.json({
                        error: 'Unauthorized: Technicians can only assign tickets to other Technicians'
                    }, { status: 403 })
                }
            }

            // Manager and above can assign to Technicians and Managers only (not to Employees or higher admins)
            const allowedAssigneeRoles = ['TECHNICIAN', 'MANAGER']
            if (!allowedAssigneeRoles.includes(assignee.role)) {
                return NextResponse.json({
                    error: 'Tickets can only be assigned to Technicians or Managers'
                }, { status: 403 })
            }

            updateData.assignedAt = new Date()
        }

        // If resolving/closing, set resolvedAt
        if (data.status === 'RESOLVED' || data.status === 'CLOSED') {
            updateData.resolvedAt = new Date()
        }

        // If transitioning to IN_PROGRESS, set inProgressAt
        if (data.status === 'IN_PROGRESS') {
            updateData.inProgressAt = new Date()
        }

        const ticket = await prisma.$transaction(async (tx) => {
            const updatedTicket = await tx.ticket.update({
                where: { id },
                data: updateData
            })

            // Notify Assignee if changed
            if (data.assigneeId) {
                await tx.notification.create({
                    data: {
                        userId: data.assigneeId,
                        title: 'Ticket Assigned',
                        message: `You have been assigned to ticket: ${updatedTicket.title}`,
                        link: `/dashboard/tickets?id=${updatedTicket.id}`
                    }
                })
            }

            // Notify Reporter if status changed
            if (data.status) {
                await tx.notification.create({
                    data: {
                        userId: updatedTicket.reporterId,
                        title: 'Ticket Status Updated',
                        message: `Ticket "${updatedTicket.title}" is now ${data.status}`,
                        link: `/dashboard/tickets?id=${updatedTicket.id}`
                    }
                })
            }
            return updatedTicket
        })

        // Side effects outside transaction
        if (data.status) {
            // Send Email to Reporter
            const reporter = await prisma.user.findUnique({ where: { id: ticket.reporterId } })
            if (reporter) {
                await sendEmail({
                    to: reporter.email,
                    subject: `[NexHub] Ticket Update: ${ticket.title}`,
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
        console.error('Error updating ticket:')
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
