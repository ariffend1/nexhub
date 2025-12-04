import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET() {
    try {
        const assets = await prisma.asset.findMany({
            orderBy: { createdAt: 'desc' }
        })
        return NextResponse.json(assets)
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch assets' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const json = await request.json()
        const asset = await prisma.asset.create({
            data: json
        })
        return NextResponse.json(asset)
    } catch (error) {
        return NextResponse.json({ error: 'Failed to create asset' }, { status: 500 })
    }
}
