import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

interface HariLiburItem {
    holiday_date: string
    holiday_name: string
    is_national_holiday: boolean
}

// GET: Fetch holidays for a given year
export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url)
        const year = searchParams.get('year') || new Date().getFullYear().toString()
        const month = searchParams.get('month')
        const includeCutiBersama = searchParams.get('cutiBersama') !== 'false'

        // Build where clause
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const where: Record<string, any> = {
            year: parseInt(year),
            isEnabled: true
        }

        if (!includeCutiBersama) {
            where.isCutiBersama = false
        }

        if (month) {
            const startDate = new Date(parseInt(year), parseInt(month) - 1, 1)
            const endDate = new Date(parseInt(year), parseInt(month), 0)
            where.date = {
                gte: startDate,
                lte: endDate
            }
        }

        const holidays = await prisma.holiday.findMany({
            where,
            orderBy: { date: 'asc' }
        })

        return NextResponse.json(holidays)
    } catch (error) {
        console.error('Failed to fetch holidays:', error)
        return NextResponse.json({ error: 'Failed to fetch holidays' }, { status: 500 })
    }
}

// POST: Sync holidays from api-harilibur.vercel.app
export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Only MANAGER, ADMIN, SUPER_ADMIN can sync
        if (!['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(session.user.role as string)) {
            return NextResponse.json({ error: 'Only managers can sync holidays' }, { status: 403 })
        }

        const body = await request.json()
        const { year } = body

        if (!year) {
            return NextResponse.json({ error: 'Year is required' }, { status: 400 })
        }

        // Fetch holidays from api-harilibur.vercel.app
        const response = await fetch(`https://api-harilibur.vercel.app/api?year=${year}`)

        if (!response.ok) {
            throw new Error('Failed to fetch from api-harilibur')
        }

        const holidays: HariLiburItem[] = await response.json()

        // Upsert holidays into database
        let synced = 0
        for (const holiday of holidays) {
            const date = new Date(holiday.holiday_date)

            await prisma.holiday.upsert({
                where: {
                    date_name: {
                        date,
                        name: holiday.holiday_name
                    }
                },
                update: {
                    isNational: holiday.is_national_holiday,
                    updatedAt: new Date()
                },
                create: {
                    name: holiday.holiday_name,
                    date,
                    year: parseInt(year),
                    isNational: holiday.is_national_holiday,
                    isCutiBersama: holiday.holiday_name.toLowerCase().includes('cuti bersama'),
                    source: 'api-harilibur'
                }
            })
            synced++
        }

        return NextResponse.json({
            success: true,
            synced,
            year,
            message: `Synced ${synced} holidays for ${year}`
        })
    } catch (error) {
        console.error('Failed to sync holidays:', error)
        return NextResponse.json({ error: 'Failed to sync holidays' }, { status: 500 })
    }
}

// PATCH: Toggle holiday settings (enable/disable cuti bersama, etc.)
export async function PATCH(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Only MANAGER, ADMIN, SUPER_ADMIN can update
        if (!['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(session.user.role as string)) {
            return NextResponse.json({ error: 'Only managers can update holidays' }, { status: 403 })
        }

        const body = await request.json()
        const { id, isEnabled, isCutiBersama } = body

        if (!id) {
            return NextResponse.json({ error: 'Holiday ID is required' }, { status: 400 })
        }

        const updates: Record<string, boolean> = {}
        if (typeof isEnabled === 'boolean') updates.isEnabled = isEnabled
        if (typeof isCutiBersama === 'boolean') updates.isCutiBersama = isCutiBersama

        const updated = await prisma.holiday.update({
            where: { id },
            data: updates
        })

        return NextResponse.json(updated)
    } catch (error) {
        console.error('Failed to update holiday:', error)
        return NextResponse.json({ error: 'Failed to update holiday' }, { status: 500 })
    }
}
