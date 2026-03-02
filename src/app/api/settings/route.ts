import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { NextRequest, NextResponse } from "next/server"
import { LicenseManager } from "@/lib/license-manager"

export const dynamic = 'force-dynamic'

// GET /api/settings - Get all system settings
export async function GET() {
    try {
        const settings = await prisma.systemSetting.findMany()

        // Convert array to object for easier access
        const settingsObj: Record<string, string> = {}
        settings.forEach(s => {
            settingsObj[s.key] = s.value
        })

        return NextResponse.json(settingsObj)
    } catch {
        console.error('Failed to get settings')
        return NextResponse.json({ error: "Failed to get settings" }, { status: 500 })
    }
}

// PUT /api/settings - Update system settings (Admin/Root only)
export async function PUT(request: NextRequest) {
    const session = await getServerSession(authOptions)

    if (!session || !session.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const role = (session.user as any).role
    if (role !== 'SUPER_ADMIN' && role !== 'ADMIN') {
        return NextResponse.json({ error: "Forbidden - Admin access required" }, { status: 403 })
    }

    try {
        const json = await request.json()

        // Security: Restrict protected keys if not SUPER_ADMIN
        if (role !== 'SUPER_ADMIN') {
            const protectedKeys = ['companyName', 'companyAddress', 'companyPhone', 'companyEmail', 'appName', 'licenseTier']
            const requestedKeys = Object.keys(json)
            const hasProtectedKeys = requestedKeys.some(key =>
                protectedKeys.includes(key) || key.startsWith('ENABLE_')
            )

            if (hasProtectedKeys) {
                return NextResponse.json({ error: "Forbidden - Restricted Settings" }, { status: 403 })
            }
        }

        // Check for License Activation
        if (json.licenseKey) {
            // Verify new license
            const verification = LicenseManager.verify(json.licenseKey)

            if (!verification.valid) {
                return NextResponse.json({ error: verification.error || "Invalid License" }, { status: 400 })
            }

            // If valid, apply license details to settings
            const licenseData = verification.data!

            // Auto-update system settings based on license
            const licenseUpdates = [
                prisma.systemSetting.upsert({ where: { key: 'licenseKey' }, update: { value: json.licenseKey }, create: { key: 'licenseKey', value: json.licenseKey } }),
                prisma.systemSetting.upsert({ where: { key: 'licenseTier' }, update: { value: licenseData.tier }, create: { key: 'licenseTier', value: licenseData.tier } }),
                prisma.systemSetting.upsert({ where: { key: 'licenseClientName' }, update: { value: licenseData.clientName }, create: { key: 'licenseClientName', value: licenseData.clientName } }),
                prisma.systemSetting.upsert({ where: { key: 'licenseExpiry' }, update: { value: licenseData.expiry }, create: { key: 'licenseExpiry', value: licenseData.expiry } }),
            ]

            await Promise.all(licenseUpdates)

            // Continue to update other fields if present (e.g. initial branding)
        }

        const updates = Object.entries(json).map(([key, value]) =>
            prisma.systemSetting.upsert({
                where: { key },
                update: { value: String(value) },
                create: { key, value: String(value) }
            })
        )

        await Promise.all(updates)

        // Return updated settings
        const settings = await prisma.systemSetting.findMany()
        const settingsObj: Record<string, string> = {}
        settings.forEach(s => {
            settingsObj[s.key] = s.value
        })

        return NextResponse.json(settingsObj)
    } catch {
        console.error('Failed to update settings')
        return NextResponse.json({ error: "Failed to update settings" }, { status: 500 })
    }
}
