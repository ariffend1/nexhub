import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST() {
    console.log('Production Holiday Sync Triggered')
    const years = [2024, 2025]
    const results: { year: number; status: string; count?: number; message?: string }[] = []

    try {
        for (const year of years) {
            console.log(`Fetching holidays for year ${year}...`)
            const response = await fetch(`https://dayoffapi.vercel.app/api/v1/holidays?year=${year}`)
            const data = await response.json()

            if (!data || !Array.isArray(data)) {
                results.push({ year, status: 'error', message: 'Invalid data format' })
                continue
            }

            let count = 0
            for (const holiday of data) {
                // Parse date without dayjs
                const date = new Date(holiday.date)
                date.setHours(0, 0, 0, 0)

                const name = String(holiday.name || 'Unknown Holiday')
                const isNational = holiday.is_national === true || holiday.is_national === 'true'

                await prisma.holiday.upsert({
                    where: {
                        date_name: {
                            date,
                            name
                        }
                    },
                    update: {
                        year,
                        isNational,
                        isCutiBersama: name.toLowerCase().includes('cuti bersama'),
                        source: 'dayoffapi'
                    },
                    create: {
                        date,
                        name,
                        year,
                        isNational,
                        isCutiBersama: name.toLowerCase().includes('cuti bersama'),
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
        console.error('Production sync failed:', error)
        return NextResponse.json({ success: false, error: errorMessage }, { status: 500 })
    }
}
