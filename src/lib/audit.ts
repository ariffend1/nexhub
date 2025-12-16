import { prisma } from "@/lib/prisma"

export async function logActivity(userId: string, action: string, details?: string) {
    try {
        await prisma.auditLog.create({
            data: {
                userId,
                action,
                details
            }
        })
    } catch {
        console.error("Failed to create audit log:")
    }
}
