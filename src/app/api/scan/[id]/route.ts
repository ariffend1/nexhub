import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const id = params.id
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
    } catch (error) {
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
