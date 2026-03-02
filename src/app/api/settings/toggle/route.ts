import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { logActivity } from '@/lib/audit'

export const dynamic = 'force-dynamic'

// Define all menu items with their keys
const MENU_KEYS = [
    'dashboard', 'analytics', 'calendar', 'assets', 'tickets', 'tasks',
    'equipment-checkout', 'maintenance', 'kb', 'inventory',
    'purchase-requests', 'master-data', 'settings'
]

// Role hierarchy for delegation
const ROLE_HIERARCHY: Record<string, string[]> = {
    'SUPER_ADMIN': ['ADMIN', 'MANAGER', 'TECHNICIAN', 'EMPLOYEE'],
    'ADMIN': ['MANAGER', 'TECHNICIAN', 'EMPLOYEE'],
    'MANAGER': ['TECHNICIAN', 'EMPLOYEE'],
    'TECHNICIAN': [],
    'EMPLOYEE': []
}

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url)
        const role = searchParams.get('role')

        if (role) {
            // Return menu permissions for specific role
            const permissions = await prisma.menuPermission.findMany({
                where: { role: role as 'ADMIN' | 'MANAGER' | 'TECHNICIAN' | 'EMPLOYEE' }
            })

            // Convert to map with defaults (all enabled if not set)
            const permissionMap: Record<string, boolean> = {}
            MENU_KEYS.forEach(key => {
                const found = permissions.find(p => p.menuKey === key)
                permissionMap[key] = found?.isEnabled ?? true // Default enabled
            })

            return NextResponse.json(permissionMap)
        }

        // Original behavior: return global system settings
        const settings = await prisma.systemSetting.findMany()
        const settingsMap = settings.reduce((acc, curr) => {
            acc[curr.key] = curr.value === 'true'
            return acc
        }, {} as Record<string, boolean>)

        return NextResponse.json(settingsMap)
    } catch (error) {
        console.error('Failed to fetch settings:', error)
        return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions)

    if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    const userRole = session.user.role

    try {
        const body = await request.json()

        // Check if this is a menu permission update (has menuKey and role)
        if (body.menuKey && body.role) {
            const { menuKey, role, isEnabled } = body

            // Validate role hierarchy - user can only update roles below them
            const allowedRoles = ROLE_HIERARCHY[userRole] || []
            if (!allowedRoles.includes(role) && userRole !== 'SUPER_ADMIN') {
                return NextResponse.json({
                    error: 'You can only modify permissions for roles below your level'
                }, { status: 403 })
            }

            // Upsert menu permission
            await prisma.menuPermission.upsert({
                where: {
                    menuKey_role: { menuKey, role }
                },
                update: { isEnabled },
                create: { menuKey, role, isEnabled }
            })

            // Log activity
            await logActivity(
                session.user.id,
                'UPDATE_PERMISSION',
                `Menu Permission: ${menuKey} for ${role} -> ${isEnabled ? 'ON' : 'OFF'}`
            )

            return NextResponse.json({ success: true, menuKey, role, isEnabled })
        }

        // Original behavior: update system setting (only SUPER_ADMIN)
        if (userRole !== 'SUPER_ADMIN') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
        }

        const { key, enabled } = body
        const value = String(enabled)

        await prisma.systemSetting.upsert({
            where: { key },
            update: { value },
            create: { key, value }
        })

        await logActivity(
            session.user.id,
            'UPDATE_SYSTEM',
            `Feature Toggle: ${key} -> ${enabled ? 'ON' : 'OFF'}`
        )

        return NextResponse.json({ success: true, key, enabled })
    } catch (error) {
        console.error('Failed to update setting:', error)
        return NextResponse.json({ error: 'Failed to update setting' }, { status: 500 })
    }
}
