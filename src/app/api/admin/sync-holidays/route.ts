import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import dayjs from 'dayjs'

export async function POST() {
    console.log('Production Holiday Sync Header Triggered')
    const years = [2024, 2025]
    const results = []

    try {
        for (const year of years) {
            console.log(`Fetching holidays for year ${year}...`)
            const response = await fetch(`https://dayoffapi.vercel.app/api/v1/holidays?year=${year}`)
            const data = await response.json()

            if (!data || !Array.isArray(data)) {
                results.push({ year, status: 'error', message: 'Invalid data format' })
                continue
            }

            for (const holiday of data) {
                const date = dayjs(holiday.date).startOf('day').toDate()

                await prisma.holiday.upsert({
                    where: {
                        date_name: {
                            date,
                            name: holiday.name
                        }
                    },
                    update: {
                        year,
                        isNational: holiday.is_national,
                        isCutiBersama: holiday.name.toLowerCase().includes('cuti bersama'),
                        source: 'dayoffapi'
                    },
                    create: {
                        date,
                        name: holiday.name,
                        year,
                        isNational: holiday.is_national,
                        isCutiBersama: holiday.name.toLowerCase().includes('cuti bersama'),
                        source: 'dayoffapi'
                    }
                })
            }
            results.push({ year, status: 'success', count: data.length })
        }

        return NextResponse.json({ success: true, results })
    } catch (error: any) {
        console.error('Production sync failed:', error)
        return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }
}
