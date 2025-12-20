import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url)
        const year = searchParams.get('year') || new Date().getFullYear().toString()

        const holidays = await prisma.holiday.findMany({
            where: {
                year: parseInt(year),
                isEnabled: true
            },
            orderBy: {
                date: 'asc'
            }
        })

        return NextResponse.json(holidays)
    } catch (error) {
        console.error('Failed to fetch holidays:', error)
        return NextResponse.json({ error: 'Failed to fetch holidays' }, { status: 500 })
    }
}
