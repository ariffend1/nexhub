'use client'

import { useState, useEffect } from 'react'
import { Calendar, ChevronLeft, ChevronRight, Info, ArrowLeft } from 'lucide-react'
import { useRouter } from 'next/navigation'
import dayjs from 'dayjs'
import 'dayjs/locale/id'

dayjs.locale('id')

interface Holiday {
    id: string
    name: string
    date: string
    year: number
    isNational: boolean
    isCutiBersama: boolean
}

export default function HolidaysPage() {
    const router = useRouter()
    const [year, setYear] = useState(new Date().getFullYear())
    const [holidays, setHolidays] = useState<Holiday[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchHolidays()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [year])

    async function fetchHolidays() {
        setLoading(true)
        try {
            const res = await fetch(`/api/holidays?year=${year}`)
            const data = await res.json()
            setHolidays(data)
        } catch {
            console.error('Failed to fetch holidays')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => router.back()}
                        className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
                    >
                        <ArrowLeft className="w-6 h-6 text-slate-600" />
                    </button>
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Public Holidays</h1>
                        <p className="text-slate-500">View Indonesian national holidays and cuti bersama.</p>
                    </div>
                </div>

                <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-sm">
                    <button
                        onClick={() => setYear(year - 1)}
                        className="p-2 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-slate-900 transition-colors"
                    >
                        <ChevronLeft className="w-5 h-5" />
                    </button>
                    <span className="px-4 font-bold text-slate-900">{year}</span>
                    <button
                        onClick={() => setYear(year + 1)}
                        className="p-2 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-slate-900 transition-colors"
                    >
                        <ChevronRight className="w-5 h-5" />
                    </button>
                </div>
            </div>

            <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 flex items-start gap-3">
                <Info className="w-5 h-5 text-blue-600 mt-0.5" />
                <div className="text-sm text-blue-800">
                    <p className="font-bold">SLA Consideration</p>
                    <p className="opacity-80">Tickets and tasks falling on these dates will have their deadlines adjusted according to company policy.</p>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="divide-y divide-slate-100">
                    {loading ? (
                        <div className="p-12 text-center text-slate-400 flex flex-col items-center gap-3">
                            <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin" />
                            <p>Loading holidays...</p>
                        </div>
                    ) : holidays.length === 0 ? (
                        <div className="p-12 text-center text-slate-400 flex flex-col items-center gap-3">
                            <Calendar className="w-12 h-12 opacity-20" />
                            <p>No holidays found for {year}. Try syncing data.</p>
                            <button
                                onClick={() => router.push('/dashboard/settings/master-data')}
                                className="text-blue-600 font-bold hover:underline"
                            >
                                Sync from Settings
                            </button>
                        </div>
                    ) : (
                        holidays.map((holiday) => (
                            <div key={holiday.id} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between group">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-slate-100 rounded-xl flex flex-col items-center justify-center text-slate-600">
                                        <span className="text-[10px] font-bold uppercase">{dayjs(holiday.date).format('MMM')}</span>
                                        <span className="text-lg font-bold leading-tight">{dayjs(holiday.date).format('DD')}</span>
                                    </div>
                                    <div>
                                        <div className="font-bold text-slate-900">{holiday.name}</div>
                                        <div className="text-xs text-slate-500 uppercase tracking-widest font-medium">
                                            {holiday.isCutiBersama ? 'Cuti Bersama' : 'Libur Nasional'}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className="text-xs text-slate-400 font-medium">{dayjs(holiday.date).format('dddd')}</span>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    )
}
