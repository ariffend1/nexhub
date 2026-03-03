import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { longCachedResponse } from '@/lib/cache-response'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url)
        const year = searchParams.get('year') || new Date().getFullYear().toString()
        const showAll = searchParams.get('all') === 'true' // Include disabled

        const holidays = await prisma.holiday.findMany({
            where: {
                year: parseInt(year),
                ...(showAll ? {} : { isEnabled: true })
            },
            orderBy: {
                date: 'asc'
            }
        })

        // Cache for 1 hour since holidays rarely change
        return longCachedResponse(holidays)
    } catch (error) {
        console.error('Failed to fetch holidays:', error)
        return NextResponse.json({ error: 'Failed to fetch holidays' }, { status: 500 })
    }
}

// POST: Create new holiday (manual entry)
export async function POST(request: Request) {
    try {
        const body = await request.json()
        const { name, date, isNational, isCutiBersama, region } = body

        if (!name || !date) {
            return NextResponse.json({ error: 'Name and date are required' }, { status: 400 })
        }

        const holidayDate = new Date(date)
        holidayDate.setHours(0, 0, 0, 0)
        const year = holidayDate.getFullYear()

        const holiday = await prisma.holiday.create({
            data: {
                name,
                date: holidayDate,
                year,
                isNational: isNational ?? true,
                isCutiBersama: isCutiBersama ?? false,
                region: region || null,
                source: 'manual',
                isEnabled: true
            }
        })

        return NextResponse.json(holiday)
    } catch (error) {
        console.error('Failed to create holiday:', error)
        return NextResponse.json({ error: 'Failed to create holiday' }, { status: 500 })
    }
}

// PATCH: Update holiday (toggle enabled, edit details)
export async function PATCH(request: Request) {
    try {
        const body = await request.json()
        const { id, name, date, isNational, isCutiBersama, isEnabled, region } = body

        if (!id) {
            return NextResponse.json({ error: 'Holiday ID is required' }, { status: 400 })
        }

        const updateData: Record<string, unknown> = {}
        if (name !== undefined) updateData.name = name
        if (date !== undefined) {
            const holidayDate = new Date(date)
            holidayDate.setHours(0, 0, 0, 0)
            updateData.date = holidayDate
            updateData.year = holidayDate.getFullYear()
        }
        if (isNational !== undefined) updateData.isNational = isNational
        if (isCutiBersama !== undefined) updateData.isCutiBersama = isCutiBersama
        if (isEnabled !== undefined) updateData.isEnabled = isEnabled
        if (region !== undefined) updateData.region = region || null

        const holiday = await prisma.holiday.update({
            where: { id },
            data: updateData
        })

        return NextResponse.json(holiday)
    } catch (error) {
        console.error('Failed to update holiday:', error)
        return NextResponse.json({ error: 'Failed to update holiday' }, { status: 500 })
    }
}

// DELETE: Remove holiday (only manual entries can be deleted)
export async function DELETE(request: Request) {
    try {
        const { searchParams } = new URL(request.url)
        const id = searchParams.get('id')

        if (!id) {
            return NextResponse.json({ error: 'Holiday ID is required' }, { status: 400 })
        }

        // Check if it's a manual entry
        const holiday = await prisma.holiday.findUnique({ where: { id } })
        if (!holiday) {
            return NextResponse.json({ error: 'Holiday not found' }, { status: 404 })
        }

        if (holiday.source !== 'manual') {
            return NextResponse.json({
                error: 'Cannot delete synced holidays. Use toggle to disable instead.'
            }, { status: 400 })
        }

        await prisma.holiday.delete({ where: { id } })

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Failed to delete holiday:', error)
        return NextResponse.json({ error: 'Failed to delete holiday' }, { status: 500 })
    }
}
