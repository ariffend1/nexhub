import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(req.url)
        const serial = searchParams.get('serial')

        if (!serial) {
            return NextResponse.json({ error: 'Serial number is required' }, { status: 400 })
        }

        const asset = await prisma.asset.findFirst({
            where: {
                OR: [
                    { serialNumber: { equals: serial, mode: 'insensitive' } },
                    { serialNumber: { contains: serial, mode: 'insensitive' } },
                ]
            },
            select: {
                id: true,
                name: true,
                serialNumber: true,
                type: true,
                status: true,
                location: true,
            }
        })

        if (!asset) {
            return NextResponse.json({ error: 'Asset not found', serial }, { status: 404 })
        }

        return NextResponse.json(asset)
    } catch (error) {
        console.error('Asset lookup failed:', error)
        return NextResponse.json({ error: 'Lookup failed' }, { status: 500 })
    }
}
