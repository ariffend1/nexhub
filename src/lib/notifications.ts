import { prisma } from './prisma'
import { sendEmail, EmailTemplates } from './email'
import { pusherServer } from './pusher'

type NotificationType =
    | 'TICKET_NEW'
    | 'TICKET_ASSIGNED'
    | 'STATUS_CHANGE'
    | 'COMMENT_NEW'
    | 'SLA_WARNING'
    | 'USER_REGISTERED'
    | 'STOCK_ALERT'

interface CreateNotificationParams {
    userId: string
    title: string
    message: string
    type: NotificationType
    link?: string
}

/**
 * Create a notification for a user
 */
export async function createNotification(params: CreateNotificationParams) {
    const notification = await prisma.notification.create({
        data: {
            userId: params.userId,
            title: params.title,
            message: params.message,
            type: params.type,
            link: params.link
        }
    })

    // Trigger Pusher for real-time notification
    try {
        const { PUSHER_CHANNELS } = await import('./pusher')
        await pusherServer.trigger(`user-notification-${params.userId}`, 'new-notification', notification)

        // Also trigger dashboard update if it's a notification that impacts dashboard stats
        await pusherServer.trigger(PUSHER_CHANNELS.DASHBOARD, 'dashboard-update', {
            type: 'NOTIFICATION_CREATED',
            notificationType: params.type
        })
    } catch (error) {
        console.error('Failed to trigger pusher for notification:', error)
    }

    return notification
}

/**
 * Create notifications for multiple users
 */
export async function createNotifications(
    userIds: string[],
    data: Omit<CreateNotificationParams, 'userId'>
) {
    // Instead of createMany, we use map/Promise.all to ensure each triggers Pusher
    return Promise.all(
        userIds.map(userId => createNotification({ ...data, userId }))
    )
}

/**
 * Notify all users with specific roles
 */
export async function notifyByRole(
    roles: string[],
    data: Omit<CreateNotificationParams, 'userId'>
) {
    const users = await prisma.user.findMany({
        where: {
            role: { in: roles as never[] },
            isBlocked: false,
            isApproved: true
        },
        select: { id: true }
    })

    if (users.length === 0) return

    return createNotifications(users.map(u => u.id), data)
}

/**
 * Clean up old notifications (older than 90 days)
 */
export async function cleanupOldNotifications() {
    const ninetyDaysAgo = new Date()
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90)

    return prisma.notification.deleteMany({
        where: {
            createdAt: { lt: ninetyDaysAgo }
        }
    })
}

/**
 * Send SLA warning notification
 */
export async function sendSlaWarning(ticketId: string, ticketNumber: string, assigneeId: string) {
    // Notify assignee
    await createNotification({
        userId: assigneeId,
        title: 'SLA Warning',
        message: `Ticket #${ticketNumber} is approaching SLA deadline`,
        type: 'SLA_WARNING',
        link: `/dashboard/tickets?id=${ticketId}`
    })

    // Notify managers
    await notifyByRole(['MANAGER', 'ADMIN', 'SUPER_ADMIN'], {
        title: 'SLA Escalation',
        message: `Ticket #${ticketNumber} is at risk of breaching SLA`,
        type: 'SLA_WARNING',
        link: `/dashboard/tickets?id=${ticketId}`
    })
}

/**
 * Send new ticket notification
 */
export async function sendNewTicketNotification(
    ticketId: string,
    ticketNumber: string,
    title: string,
    priority: string
) {
    // Notify all technicians and managers
    await notifyByRole(['TECHNICIAN', 'MANAGER', 'ADMIN', 'SUPER_ADMIN'], {
        title: `New ${priority} Ticket`,
        message: `#${ticketNumber}: ${title}`,
        type: 'TICKET_NEW',
        link: `/dashboard/tickets?id=${ticketId}`
    })
}

/**
 * Send ticket assigned notification
 */
export async function sendTicketAssignedNotification(
    ticketId: string,
    ticketNumber: string,
    title: string,
    assigneeId: string
) {
    // In-app notification
    await createNotification({
        userId: assigneeId,
        title: 'Ticket Assigned',
        message: `Ticket #${ticketNumber} has been assigned to you`,
        type: 'TICKET_ASSIGNED',
        link: `/dashboard/tickets?id=${ticketId}`
    })

    // Email notification
    try {
        const user = await prisma.user.findUnique({ where: { id: assigneeId }, select: { email: true, name: true } })
        if (user?.email) {
            await sendEmail({
                to: user.email,
                subject: `[NexHub] Ticket Assigned: ${ticketNumber}`,
                html: `
                <p>Hi ${user.name},</p>
                <p>You have been assigned to a new ticket:</p>
                <div style="background-color: #f8fafc; border-radius: 12px; padding: 20px; border: 1px solid #e2e8f0;">
                    <p><strong>Ticket ID:</strong> ${ticketNumber}</p>
                    <p><strong>Title:</strong> ${title}</p>
                </div>
                <p><a href="${process.env.NEXTAUTH_URL}/dashboard/tickets?id=${ticketId}">View Ticket Details</a></p>
                `
            })
        }
    } catch (error) {
        console.error('Failed to send assignment email:', error)
    }
}

/**
 * Send low stock alert
 */
export async function sendLowStockAlert(itemName: string, currentQty: number, minStock: number) {
    const roles = ['MANAGER', 'ADMIN', 'SUPER_ADMIN']

    // In-app notification
    await notifyByRole(roles, {
        title: 'Low Stock Alert',
        message: `${itemName} is low: ${currentQty} left (min: ${minStock})`,
        type: 'STOCK_ALERT',
        link: '/dashboard/inventory'
    })

    // Email notification
    try {
        const managers = await prisma.user.findMany({
            where: {
                role: { in: roles as any },
                isBlocked: false,
                isApproved: true
            },
            select: { email: true }
        })

        const emails = managers.map(m => m.email).filter(Boolean) as string[]
        if (emails.length > 0) {
            const template = EmailTemplates.lowStock(itemName, currentQty, minStock)
            await sendEmail({
                to: emails,
                subject: template.subject,
                html: template.html
            })
        }
    } catch (error) {
        console.error('Failed to send low stock emails:', error)
    }
}

/**
 * Send PR Approval required notification
 */
export async function sendPrApprovalNotification(
    prId: string,
    itemName: string,
    quantity: number,
    requestedByName: string,
    cost: number | null
) {
    const roles = ['MANAGER', 'ADMIN', 'SUPER_ADMIN']

    // In-app notification
    await notifyByRole(roles, {
        title: 'New PR Approval Required',
        message: `${requestedByName} requested ${quantity}x ${itemName}`,
        type: 'STOCK_ALERT', // Using STOCK_ALERT as a close match or add new type
        link: '/dashboard/purchase-requests'
    })

    // Email notification
    try {
        const managers = await prisma.user.findMany({
            where: {
                role: { in: roles as any },
                isBlocked: false,
                isApproved: true
            },
            select: { email: true }
        })

        const emails = managers.map(m => m.email).filter(Boolean) as string[]
        if (emails.length > 0) {
            const formattedCost = cost ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(cost) : null
            const template = EmailTemplates.prApprovalRequired(itemName, quantity, requestedByName, formattedCost)
            await sendEmail({
                to: emails,
                subject: template.subject,
                html: template.html
            })
        }
    } catch (error) {
        console.error('Failed to send PR approval emails:', error)
    }
}

/**
 * Send notification for new comment
 */
export async function sendCommentNotification(
    ticketId: string,
    ticketNumber: string,
    commentContent: string,
    commenterName: string,
    commenterId: string
) {
    // Fetch ticket to find reporter and assignee
    const ticket = await prisma.ticket.findUnique({
        where: { id: ticketId },
        select: {
            reporterId: true,
            assigneeId: true,
            title: true
        }
    })

    if (!ticket) return

    const recipients = new Set<string>()
    if (ticket.reporterId !== commenterId) recipients.add(ticket.reporterId)
    if (ticket.assigneeId && ticket.assigneeId !== commenterId) recipients.add(ticket.assigneeId)

    if (recipients.size === 0) return

    const userIds = Array.from(recipients)

    // In-app notification
    await createNotifications(userIds, {
        title: `New Comment on #${ticketNumber}`,
        message: `${commenterName}: ${commentContent.substring(0, 50)}${commentContent.length > 50 ? '...' : ''}`,
        type: 'COMMENT_NEW',
        link: `/dashboard/tickets?id=${ticketId}`
    })

    // Optional: Email notification for comments?
    // For now stick to in-app to avoid email spam, but can be added here easily.
}
