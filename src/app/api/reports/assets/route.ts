import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
    try {
        const session = await getServerSession(authOptions)

        // Security Check
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const allowedRoles = ['MANAGER', 'ADMIN', 'SUPER_ADMIN']
        if (!allowedRoles.includes(session.user.role as string)) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        const { searchParams } = new URL(req.url)
        const location = searchParams.get('location')
        const status = searchParams.get('status')
        const category = searchParams.get('category')

        // Build Filter
        const where: Prisma.AssetWhereInput = {}

        if (location && location !== 'ALL') {
            where.location = location
        }

        if (status && status !== 'ALL') {
            where.status = status as any
        }

        if (category && category !== 'ALL') {
            where.type = category
        }

        const dateFrom = searchParams.get('dateFrom')
        const dateTo = searchParams.get('dateTo')

        if (dateFrom || dateTo) {
            where.createdAt = {}
            if (dateFrom) where.createdAt.gte = new Date(dateFrom)
            if (dateTo) where.createdAt.lte = new Date(dateTo + 'T23:59:59Z')
        }

        // Fetch Data
        const assets = await prisma.asset.findMany({
            where,
            include: {
                assignedAssets: {
                    where: { status: 'ACTIVE' },
                    take: 1
                },
                parentAsset: {
                    select: { name: true, serialNumber: true } // Renamed relation
                }
            },
            orderBy: { createdAt: 'desc' }
        })

        // Transform Data for Report
        const reportData = assets.map(asset => {
            const assignment = asset.assignedAssets[0]

            return {
                id: asset.id,
                name: asset.name,
                serialNumber: asset.serialNumber,
                category: asset.type,
                location: asset.location,
                status: asset.status,
                assignee: assignment ? assignment.assigneeName : '-',
                purchaseDate: asset.purchaseDate ? asset.purchaseDate.toISOString().split('T')[0] : '-',
                price: asset.price ? Number(asset.price) : 0,
                parent: asset.parentAsset ? `${asset.parentAsset.name} (${asset.parentAsset.serialNumber})` : '-'
            }
        })

        return NextResponse.json(reportData)

    } catch (error) {
        console.error('Report API Error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
