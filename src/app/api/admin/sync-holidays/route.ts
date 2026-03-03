import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

// DayOff API actual response format
interface HolidayApiResponse {
    tanggal: string  // "2024-01-1" format
    tanggal_display: string
    keterangan: string
    is_cuti: boolean
}

// GET: Test if API is reachable
export async function GET() {
    try {
        const count = await prisma.holiday.count()
        return NextResponse.json({
            status: 'ok',
            holidayCount: count,
            timestamp: new Date().toISOString()
        })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        return NextResponse.json({ status: 'error', error: errorMessage }, { status: 500 })
    }
}

// POST: Sync holidays from external API
export async function POST() {
    const years = [2024, 2025, 2026]
    const results: { year: number; status: string; count?: number; message?: string }[] = []

    try {
        for (const year of years) {
            // Fetch from external API
            const apiUrl = `https://dayoffapi.vercel.app/api?year=${year}`
            const response = await fetch(apiUrl)

            if (!response.ok) {
                results.push({ year, status: 'error', message: `Fetch failed: ${response.status}` })
                continue
            }

            const data: HolidayApiResponse[] = await response.json()

            if (!data || !Array.isArray(data)) {
                results.push({ year, status: 'error', message: 'Invalid data format' })
                continue
            }

            // Delete existing holidays for this year first
            await prisma.holiday.deleteMany({
                where: { year }
            })

            // Create all holidays for this year
            let count = 0
            for (const holiday of data) {
                // Parse date - format is "2024-01-1" (may be missing leading zero)
                const dateParts = holiday.tanggal.split('-')
                const dateStr = `${dateParts[0]}-${dateParts[1].padStart(2, '0')}-${dateParts[2].padStart(2, '0')}`
                const date = new Date(dateStr)
                date.setHours(0, 0, 0, 0)

                const name = String(holiday.keterangan || 'Unknown Holiday')
                const isCutiBersama = holiday.is_cuti === true

                await prisma.holiday.create({
                    data: {
                        date,
                        name,
                        year,
                        isNational: !isCutiBersama, // National holidays are NOT cuti bersama
                        isCutiBersama,
                        source: 'dayoffapi'
                    }
                })
                count++
            }

            results.push({ year, status: 'success', count })
        }

        return NextResponse.json({ success: true, results })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        const errorStack = error instanceof Error ? error.stack : undefined
        console.error('Production sync failed:', error)
        return NextResponse.json({
            success: false,
            error: errorMessage,
            stack: errorStack
        }, { status: 500 })
    }
}
