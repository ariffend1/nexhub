import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET() {
    try {
        // 1. Get all distinct asset types currently in use
        const assets = await prisma.asset.findMany({
            select: {
                type: true
            },
            distinct: ['type']
        })

        const usedTypes = assets.map(a => a.type).filter(Boolean)

        // 2. Get all existing MasterData categories
        const masterCategories = await prisma.masterData.findMany({
            where: {
                category: 'ASSET_CATEGORY'
            },
            select: {
                name: true
            }
        })

        const existingTypes = new Set(masterCategories.map(mc => mc.name))

        // 3. Identify missing types
        const missingTypes = usedTypes.filter(type => !existingTypes.has(type))

        const results = []

        // 4. Insert missing types
        for (const type of missingTypes) {
            try {
                const created = await prisma.masterData.create({
                    data: {
                        category: 'ASSET_CATEGORY',
                        name: type
                    }
                })
                results.push({ type, status: 'ADDED', id: created.id })
            } catch (error) {
                results.push({ type, status: 'FAILED', error: String(error) })
            }
        }

        return NextResponse.json({
            message: 'Legacy category fix completed',
            summary: {
                totalUsedTypes: usedTypes.length,
                existingMasterTypes: existingTypes.size,
                missingTypesCount: missingTypes.length,
                typesAdded: results.filter(r => r.status === 'ADDED').map(r => r.type),
                failures: results.filter(r => r.status === 'FAILED')
            },
            details: results
        })

    } catch (error) {
        return NextResponse.json({ error: String(error) }, { status: 500 })
    }
}
