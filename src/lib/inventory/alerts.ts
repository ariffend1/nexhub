import { prisma } from '@/lib/prisma'

export async function checkAndAlertLowStock(inventoryId: string) {
    try {
        const item = await prisma.inventory.findUnique({
            where: { id: inventoryId }
        })

        if (!item) return

        if (item.quantity <= item.minStock) {
            // Find managers to notify
            const managers = await prisma.user.findMany({
                where: {
                    role: { in: ['MANAGER', 'SUPER_ADMIN'] },
                    isBlocked: false,
                    isApproved: true
                }
            })

            const message = `Inventory item "${item.name}" is low on stock (${item.quantity} ${item.unit} remaining). Min stock: ${item.minStock}.`
            const link = `/dashboard/inventory`

            // Create notification for each manager
            // We could optimize to check if a recent unread notification exists to avoid spam
            // But for now, we'll just create it.

            await prisma.notification.createMany({
                data: managers.map(manager => ({
                    userId: manager.id,
                    title: `Low Stock Alert: ${item.name}`,
                    message,
                    type: 'STOCK_ALERT',
                    link,
                    isRead: false
                }))
            })

            console.log(`Low stock alert triggered for ${item.name} (${item.quantity} <= ${item.minStock})`)
        }
    } catch (error) {
        console.error('Failed to check low stock alert:', error)
    }
}
