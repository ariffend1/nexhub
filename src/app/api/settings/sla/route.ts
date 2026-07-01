import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// SLA setting keys (includes auto-assignment settings)
const SLA_KEYS = [
    'SLA_HIGH',
    'SLA_MEDIUM',
    'SLA_LOW',
    'SLA_MODE',
    'WORK_HOURS_START',
    'WORK_HOURS_END',
    'SLA_WARNING_THRESHOLD',
    'SLA_ESCALATION_THRESHOLD',
    'ENABLE_AUTO_ASSIGN',
    'AUTO_ASSIGN_MAX_LOAD'
]

export async function GET() {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const settings = await prisma.systemSettings.findMany({
            where: { key: { in: SLA_KEYS } }
        })

        const result: Record<string, number | string | boolean> = {
            slaHigh: 8,
            slaMedium: 24,
            slaLow: 48,
            slaMode: '24_7',
            workHoursStart: 8,
            workHoursEnd: 17,
            warningThreshold: 75,
            escalationThreshold: 90,
            enableAutoAssign: false,
            autoAssignMaxLoad: 10
        }

        settings.forEach(s => {
            switch (s.key) {
                case 'SLA_HIGH':
                    result.slaHigh = parseInt(s.value) || 8
                    break
                case 'SLA_MEDIUM':
                    result.slaMedium = parseInt(s.value) || 24
                    break
                case 'SLA_LOW':
                    result.slaLow = parseInt(s.value) || 48
                    break
                case 'SLA_MODE':
                    result.slaMode = s.value || '24_7'
                    break
                case 'WORK_HOURS_START':
                    result.workHoursStart = parseInt(s.value) || 8
                    break
                case 'WORK_HOURS_END':
                    result.workHoursEnd = parseInt(s.value) || 17
                    break
                case 'SLA_WARNING_THRESHOLD':
                    result.warningThreshold = parseInt(s.value) || 75
                    break
                case 'SLA_ESCALATION_THRESHOLD':
                    result.escalationThreshold = parseInt(s.value) || 90
                    break
                case 'ENABLE_AUTO_ASSIGN':
                    result.enableAutoAssign = s.value === 'true'
                    break
                case 'AUTO_ASSIGN_MAX_LOAD':
                    result.autoAssignMaxLoad = parseInt(s.value) || 10
                    break
            }
        })

        return NextResponse.json(result)
    } catch {
        console.error('Failed to fetch SLA settings:')
        return NextResponse.json({ error: 'Failed to fetch SLA settings' }, { status: 500 })
    }
}

export async function POST(request: NextRequest) {
    const session = await getServerSession(authOptions)
    const role = (session?.user as { role?: string })?.role

    if (!role || !['ADMIN', 'SUPER_ADMIN'].includes(role)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    try {
        const body = await request.json()
        const {
            slaHigh,
            slaMedium,
            slaLow,
            slaMode,
            workHoursStart,
            workHoursEnd,
            warningThreshold,
            escalationThreshold,
            enableAutoAssign,
            autoAssignMaxLoad
        } = body

        // Upsert all settings
        const updates = [
            { key: 'SLA_HIGH', value: String(slaHigh || 8) },
            { key: 'SLA_MEDIUM', value: String(slaMedium || 24) },
            { key: 'SLA_LOW', value: String(slaLow || 48) },
            { key: 'SLA_MODE', value: slaMode || '24_7' },
            { key: 'WORK_HOURS_START', value: String(workHoursStart || 8) },
            { key: 'WORK_HOURS_END', value: String(workHoursEnd || 17) },
            { key: 'SLA_WARNING_THRESHOLD', value: String(warningThreshold || 75) },
            { key: 'SLA_ESCALATION_THRESHOLD', value: String(escalationThreshold || 90) },
            { key: 'ENABLE_AUTO_ASSIGN', value: String(enableAutoAssign !== false) },
            { key: 'AUTO_ASSIGN_MAX_LOAD', value: String(autoAssignMaxLoad || 10) }
        ]

        for (const { key, value } of updates) {
            await prisma.systemSettings.upsert({
                where: { key },
                update: { value },
                create: { key, value }
            })
        }

        return NextResponse.json({ success: true })
    } catch {
        console.error('Failed to save SLA settings:')
        return NextResponse.json({ error: 'Failed to save SLA settings' }, { status: 500 })
    }
}
