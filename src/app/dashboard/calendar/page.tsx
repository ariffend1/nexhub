'use client'

import { useState, useEffect } from 'react'
import { Calendar, dayjsLocalizer, SlotInfo } from 'react-big-calendar'
import dayjs from 'dayjs'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Plus, RefreshCw } from 'lucide-react'
import 'react-big-calendar/lib/css/react-big-calendar.css'
import { HelpButton } from '@/components/HelpButton'

const localizer = dayjsLocalizer(dayjs)

interface CalendarEvent {
    id: string
    title: string
    start: Date
    end: Date
    allDay: boolean
    type: 'TASK' | 'TICKET' | 'HOLIDAY' | 'MAINTENANCE'
    status: string
    isNational?: boolean
    isCutiBersama?: boolean
    assetId?: string
}

interface Holiday {
    id: string
    name: string
    date: string
    isNational: boolean
    isCutiBersama: boolean
}

export default function CalendarPage() {
    const { data: session } = useSession()
    const router = useRouter()
    const [events, setEvents] = useState<CalendarEvent[]>([])
    const [loading, setLoading] = useState(true)
    const [showCutiBersama, setShowCutiBersama] = useState(true)
    const [syncing, setSyncing] = useState(false)

    useEffect(() => {
        if (session?.user?.role === 'EMPLOYEE') {
            router.push('/dashboard')
            return
        }
        fetchAllEvents()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [session, router, showCutiBersama])

    async function fetchAllEvents() {
        setLoading(true)
        try {
            // Fetch calendar events (tasks & tickets)
            const eventsRes = await fetch('/api/calendar')
            const eventsData = await eventsRes.json()

            // Fetch holidays
            const year = new Date().getFullYear()
            const holidaysRes = await fetch(`/api/holidays?year=${year}&cutiBersama=${showCutiBersama}`)
            const holidaysData = await holidaysRes.json()

            // Parse events
            const parsedEvents: CalendarEvent[] = eventsData.map((event: CalendarEvent) => ({
                ...event,
                start: new Date(event.start),
                end: new Date(event.end)
            }))

            // Parse holidays
            const holidayEvents: CalendarEvent[] = Array.isArray(holidaysData) ? holidaysData.map((holiday: Holiday) => ({
                id: holiday.id,
                title: `🇮🇩 ${holiday.name}`,
                start: new Date(holiday.date),
                end: new Date(holiday.date),
                allDay: true,
                type: 'HOLIDAY' as const,
                status: holiday.isNational ? 'NATIONAL' : 'CUTI_BERSAMA',
                isNational: holiday.isNational,
                isCutiBersama: holiday.isCutiBersama
            })) : []

            setEvents([...parsedEvents, ...holidayEvents])
        } catch {
            console.error('Failed to fetch events')
        } finally {
            setLoading(false)
        }
    }

    async function syncHolidays() {
        setSyncing(true)
        try {
            const year = new Date().getFullYear()
            const res = await fetch('/api/holidays', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ year })
            })

            if (res.ok) {
                const result = await res.json()
                alert(`Synced ${result.synced} holidays for ${year}`)
                fetchAllEvents()
            } else {
                alert('Failed to sync holidays')
            }
        } catch {
            alert('Failed to sync holidays')
        } finally {
            setSyncing(false)
        }
    }

    const eventStyleGetter = (event: CalendarEvent) => {
        let backgroundColor = '#3b82f6' // blue-500 default

        if (event.type === 'HOLIDAY') {
            backgroundColor = event.isCutiBersama ? '#8b5cf6' : '#dc2626' // purple for cuti bersama, red for national
            return {
                style: {
                    backgroundColor,
                    borderRadius: '6px',
                    opacity: 0.9,
                    color: 'white',
                    border: '0px',
                    display: 'block',
                    fontWeight: '600'
                }
            }
        }

        if (event.type === 'TICKET') {
            if (event.status === 'RESOLVED' || event.status === 'CLOSED') {
                backgroundColor = '#10b981' // green-500
            } else {
                backgroundColor = '#ef4444' // red-500
            }
        } else if (event.type === 'TASK') {
            if (event.status === 'DONE') {
                backgroundColor = '#10b981' // green-500
            } else {
                backgroundColor = '#f59e0b' // amber-500
            }
        } else if (event.type === 'MAINTENANCE') {
            if (event.status === 'COMPLETED') {
                backgroundColor = '#10b981' // green-500
            } else {
                backgroundColor = '#f97316' // orange-500
            }
        }

        return {
            style: {
                backgroundColor,
                borderRadius: '6px',
                opacity: 0.8,
                color: 'white',
                border: '0px',
                display: 'block',
                cursor: 'pointer'
            }
        }
    }

    // Handle event click - navigate to detail
    const handleSelectEvent = (event: CalendarEvent) => {
        if (event.type === 'HOLIDAY') {
            // Just show info for holidays
            alert(`${event.title}\n${event.isNational ? 'Libur Nasional' : 'Cuti Bersama'}`)
            return
        }
        if (event.type === 'TICKET') {
            router.push(`/dashboard/tickets/${event.id}`)
        } else if (event.type === 'TASK') {
            router.push('/dashboard/tasks')
        } else if (event.type === 'MAINTENANCE' && event.assetId) {
            router.push(`/dashboard/assets/${event.assetId}`)
        }
    }

    // Handle slot select - prompt to create task
    const handleSelectSlot = (slotInfo: SlotInfo) => {
        const date = dayjs(slotInfo.start).format('YYYY-MM-DD')
        if (confirm(`Create a new task for ${dayjs(slotInfo.start).format('MMM D, YYYY')}?`)) {
            router.push(`/dashboard/tasks?date=${date}`)
        }
    }

    const canSync = session?.user?.role === 'MANAGER' || session?.user?.role === 'SUPER_ADMIN'

    return (
        <div className="h-[calc(100vh-100px)] flex flex-col space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <div className="flex items-center gap-2">
                        <h1 className="text-3xl font-bold text-slate-900">Schedule</h1>
                        <HelpButton pageKey="calendar" />
                    </div>
                    <p className="text-slate-500 mt-1">Timeline of tasks, tickets, and Indonesian holidays.</p>
                </div>
                <div className="flex gap-4 items-center flex-wrap">
                    {canSync && (
                        <button
                            onClick={syncHolidays}
                            disabled={syncing}
                            className="flex items-center rounded-xl bg-slate-100 px-4 py-2 text-slate-700 font-medium hover:bg-slate-200 transition-all disabled:opacity-50"
                        >
                            <RefreshCw className={`mr-2 h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
                            {syncing ? 'Syncing...' : 'Sync Holidays'}
                        </button>
                    )}
                    <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={showCutiBersama}
                            onChange={(e) => setShowCutiBersama(e.target.checked)}
                            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        Show Cuti Bersama
                    </label>
                    <button
                        onClick={() => router.push('/dashboard/tasks')}
                        className="flex items-center rounded-xl bg-blue-600 px-4 py-2 text-white font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/30"
                    >
                        <Plus className="mr-2 h-4 w-4" />
                        New Task
                    </button>
                </div>
            </div>

            {/* Legend */}
            <div className="flex gap-6 flex-wrap">
                <div className="flex items-center text-sm text-slate-600">
                    <span className="w-3 h-3 rounded-full bg-amber-500 mr-2"></span>
                    Pending Task
                </div>
                <div className="flex items-center text-sm text-slate-600">
                    <span className="w-3 h-3 rounded-full bg-red-500 mr-2"></span>
                    Open Ticket
                </div>
                <div className="flex items-center text-sm text-slate-600">
                    <span className="w-3 h-3 rounded-full bg-green-500 mr-2"></span>
                    Completed
                </div>
                <div className="flex items-center text-sm text-slate-600">
                    <span className="w-3 h-3 rounded-full bg-red-600 mr-2"></span>
                    🇮🇩 Libur Nasional
                </div>
                {showCutiBersama && (
                    <div className="flex items-center text-sm text-slate-600">
                        <span className="w-3 h-3 rounded-full bg-purple-500 mr-2"></span>
                        🇮🇩 Cuti Bersama
                    </div>
                )}
                <div className="flex items-center text-sm text-slate-600">
                    <span className="w-3 h-3 rounded-full bg-orange-500 mr-2"></span>
                    Maintenance
                </div>
            </div>

            <div className="flex-1 bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
                {loading ? (
                    <div className="h-full flex items-center justify-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                    </div>
                ) : (
                    <Calendar
                        localizer={localizer}
                        events={events}
                        startAccessor="start"
                        endAccessor="end"
                        style={{ height: '100%' }}
                        eventPropGetter={eventStyleGetter}
                        views={['month', 'week', 'day', 'agenda']}
                        selectable
                        onSelectEvent={handleSelectEvent}
                        onSelectSlot={handleSelectSlot}
                        popup
                        tooltipAccessor={(event) => `${event.title} (${event.type})`}
                    />
                )}
            </div>
        </div>
    )
}

