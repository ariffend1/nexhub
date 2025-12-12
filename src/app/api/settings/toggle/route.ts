import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { logActivity } from '@/lib/audit'

export async function GET() {
    try {
        const settings = await prisma.systemSetting.findMany()
        // Convert array to object for easier frontend consumption
        const settingsMap = settings.reduce((acc, curr) => {
            acc[curr.key] = curr.value === 'true'
            return acc
        }, {} as Record<string, boolean>)

        return NextResponse.json(settingsMap)
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions)

    // STRICT: Only SUPER_ADMIN can toggle features
    if (!session || session.user.role !== 'SUPER_ADMIN') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    try {
        const { key, enabled } = await request.json()
        const value = String(enabled)

        await prisma.systemSetting.upsert({
            where: { key },
            update: { value },
            create: { key, value }
        })

        // Log activity
        await logActivity(
            session.user.id,
            'UPDATE_SYSTEM',
            `Feature Toggle: ${key} -> ${enabled ? 'ON' : 'OFF'}`
        )

        return NextResponse.json({ success: true, key, enabled })
    } catch (error) {
        return NextResponse.json({ error: 'Failed to update setting' }, { status: 500 })
    }
}
