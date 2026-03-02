import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

interface SystemSetting {
    key: string
    value: string
}

// GET: Fetch chat integration settings
export async function GET() {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user || !['ADMIN', 'SUPER_ADMIN'].includes(session.user.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
        }

        const settings = await prisma.systemSetting.findMany({
            where: {
                key: {
                    in: ['TELEGRAM_ENABLED', 'WHATSAPP_ENABLED', 'TELEGRAM_BOT_TOKEN']
                }
            }
        })

        const result: Record<string, string> = {}
        settings.forEach((s: SystemSetting) => {
            // Mask token for security
            if (s.key === 'TELEGRAM_BOT_TOKEN' && s.value) {
                result[s.key] = s.value.substring(0, 10) + '***'
            } else {
                result[s.key] = s.value
            }
        })

        return NextResponse.json(result)
    } catch (error) {
        console.error('Failed to fetch chat settings:', error)
        return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 })
    }
}

// POST: Update a chat integration setting
export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user || !['ADMIN', 'SUPER_ADMIN'].includes(session.user.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
        }

        const { key, value } = await req.json()

        if (!key || value === undefined) {
            return NextResponse.json({ error: 'Missing key or value' }, { status: 400 })
        }

        // Validate allowed keys
        const allowedKeys = ['TELEGRAM_ENABLED', 'WHATSAPP_ENABLED', 'TELEGRAM_BOT_TOKEN']
        if (!allowedKeys.includes(key)) {
            return NextResponse.json({ error: 'Invalid setting key' }, { status: 400 })
        }

        await prisma.systemSetting.upsert({
            where: { key },
            update: { value },
            create: { key, value }
        })

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Failed to update chat setting:', error)
        return NextResponse.json({ error: 'Failed to update setting' }, { status: 500 })
    }
}
