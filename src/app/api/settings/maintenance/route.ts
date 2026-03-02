import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { logActivity } from '@/lib/audit'

export const dynamic = 'force-dynamic'

export async function GET() {
    try {
        const setting = await prisma.systemSetting.findUnique({
            where: { key: 'MAINTENANCE_MODE' }
        })
        return NextResponse.json({ enabled: setting?.value === 'true' })
    } catch {
        return NextResponse.json({ error: 'Failed to fetch maintenance status' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session || (session.user.role !== 'MANAGER' && session.user.role !== 'SUPER_ADMIN')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const { enabled } = await request.json()
        const value = String(enabled)

        await prisma.systemSetting.upsert({
            where: { key: 'MAINTENANCE_MODE' },
            update: { value },
            create: { key: 'MAINTENANCE_MODE', value }
        })

        // Log activity
        await logActivity(
            session.user.id,
            'UPDATE_SYSTEM',
            `Maintenance Mode ${enabled ? 'ENABLED' : 'DISABLED'}`
        )

        return NextResponse.json({ success: true, enabled })
    } catch {
        return NextResponse.json({ error: 'Failed to update maintenance mode' }, { status: 500 })
    }
}
