import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

interface HolidayApiResponse {
    date: string
    name: string
    is_national?: boolean
}

export async function POST() {
    console.log('Production Holiday Sync Triggered')
    const years = [2024, 2025]
    const results: { year: number; status: string; count?: number; message?: string }[] = []

    try {
        for (const year of years) {
            console.log(`Fetching holidays for year ${year}...`)
            const response = await fetch(`https://dayoffapi.vercel.app/api/v1/holidays?year=${year}`)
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
            const holidays = data.map(holiday => {
                const date = new Date(holiday.date)
                date.setHours(0, 0, 0, 0)
                const name = String(holiday.name || 'Unknown Holiday')

                return {
                    date,
                    name,
                    year,
                    isNational: holiday.is_national === true,
                    isCutiBersama: name.toLowerCase().includes('cuti bersama'),
                    source: 'dayoffapi'
                }
            })

            await prisma.holiday.createMany({
                data: holidays,
                skipDuplicates: true
            })

            results.push({ year, status: 'success', count: holidays.length })
        }

        return NextResponse.json({ success: true, results })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('Production sync failed:', error)
        return NextResponse.json({ success: false, error: errorMessage }, { status: 500 })
    }
}

