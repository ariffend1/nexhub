import { PrismaClient } from '@prisma/client'
import dayjs from 'dayjs'

const prisma = new PrismaClient()

async function syncHolidays(year: number) {
    console.log(`Fetching holidays for year ${year}...`)
    try {
        // Using a reliable public API for Indonesian Holidays
        const response = await fetch(`https://dayoffapi.vercel.app/api/v1/holidays?year=${year}`)
        const data = await response.json()

        if (!data || !Array.isArray(data)) {
            console.error(`Invalid data format for year ${year}`)
            return
        }

        console.log(`Found ${data.length} holidays for ${year}. Syncing to DB...`)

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

        console.log(`Successfully synced holidays for ${year}`)
    } catch (error) {
        console.error(`Failed to sync holidays for ${year}:`, error)
    }
}

async function main() {
    const years = [2024, 2025]
    for (const year of years) {
        await syncHolidays(year)
    }
    console.log('All holiday sync tasks completed.')
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
