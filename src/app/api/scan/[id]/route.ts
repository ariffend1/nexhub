import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const asset = await prisma.asset.findUnique({
            where: { id },
            select: {
                id: true,
                name: true,
                brand: true,
                type: true,
                serialNumber: true,
                location: true,
                status: true,
                updatedAt: true
            }
        })

        if (!asset) {
            return NextResponse.json({ error: 'Asset not found' }, { status: 404 })
        }

        return NextResponse.json(asset)
    } catch {
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}

