import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
    try {
        const locations = await prisma.location.findMany({
            orderBy: { name: 'asc' }
        })
        return NextResponse.json(locations)
    } catch {
        return NextResponse.json({ error: 'Failed to fetch locations' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const json = await request.json()
        const location = await prisma.location.create({
            data: json
        })
        return NextResponse.json(location)
    } catch {
        return NextResponse.json({ error: 'Failed to create location' }, { status: 500 })
    }
}

export async function DELETE(request: Request) {
    try {
        const { searchParams } = new URL(request.url)
        const id = searchParams.get('id')

        if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

        await prisma.location.delete({
            where: { id }
        })
        return NextResponse.json({ success: true })
    } catch {
        return NextResponse.json({ error: 'Failed to delete location' }, { status: 500 })
    }
}
