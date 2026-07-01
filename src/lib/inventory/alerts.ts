import { prisma } from '@/lib/prisma'

export async function checkAndAlertLowStock(inventoryId: string) {
    try {
        const item = await prisma.inventory.findUnique({
            where: { id: inventoryId }
        })

        if (!item) return

        if (item.quantity <= item.minStock) {
            const { sendLowStockAlert } = await import('@/lib/notifications')
            await sendLowStockAlert(item.name, item.quantity, item.minStock)
            console.log(`Low stock alert triggered for ${item.name} (${item.quantity} <= ${item.minStock})`)
        }
    } catch (error) {
        console.error('Failed to check low stock alert:', error)
    }
}
