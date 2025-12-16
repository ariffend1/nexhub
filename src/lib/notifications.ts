import { prisma } from './prisma'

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
    return prisma.notification.create({
        data: {
            userId: params.userId,
            title: params.title,
            message: params.message,
            type: params.type,
            link: params.link
        }
    })
}

/**
 * Create notifications for multiple users
 */
export async function createNotifications(
    userIds: string[],
    data: Omit<CreateNotificationParams, 'userId'>
) {
    return prisma.notification.createMany({
        data: userIds.map(userId => ({
            userId,
            title: data.title,
            message: data.message,
            type: data.type,
            link: data.link
        }))
    })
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
    assigneeId: string
) {
    await createNotification({
        userId: assigneeId,
        title: 'Ticket Assigned',
        message: `Ticket #${ticketNumber} has been assigned to you`,
        type: 'TICKET_ASSIGNED',
        link: `/dashboard/tickets?id=${ticketId}`
    })
}

/**
 * Send low stock alert
 */
export async function sendLowStockAlert(itemName: string, currentQty: number, minStock: number) {
    await notifyByRole(['MANAGER', 'ADMIN', 'SUPER_ADMIN'], {
        title: 'Low Stock Alert',
        message: `${itemName} is low: ${currentQty} left (min: ${minStock})`,
        type: 'STOCK_ALERT',
        link: '/dashboard/inventory'
    })
}
