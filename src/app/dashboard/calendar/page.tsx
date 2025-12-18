'use client'

import { useState, useEffect } from 'react'
import { Calendar, dayjsLocalizer, SlotInfo } from 'react-big-calendar'
import dayjs from 'dayjs'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Plus } from 'lucide-react'
import 'react-big-calendar/lib/css/react-big-calendar.css'

const localizer = dayjsLocalizer(dayjs)

interface CalendarEvent {
    id: string
    title: string
    start: Date
    end: Date
    allDay: boolean
    type: 'TASK' | 'TICKET'
    status: string
}

export default function CalendarPage() {
    const { data: session } = useSession()
    const router = useRouter()
    const [events, setEvents] = useState<CalendarEvent[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (session?.user?.role === 'EMPLOYEE') {
            router.push('/dashboard')
            return
        }
        fetchEvents()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [session, router])

    async function fetchEvents() {
        try {
            const res = await fetch('/api/calendar')
            const data = await res.json()

            // Convert strings to Date objects
            const parsedEvents = data.map((event: any) => ({
                ...event,
                start: new Date(event.start),
                end: new Date(event.end)
            }))

            setEvents(parsedEvents)
        } catch {
            console.error('Failed to fetch events')
        } finally {
            setLoading(false)
        }
    }

    const eventStyleGetter = (event: CalendarEvent) => {
        let backgroundColor = '#3b82f6' // blue-500 default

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
        if (event.type === 'TICKET') {
            router.push(`/dashboard/tickets/${event.id}`)
        } else if (event.type === 'TASK') {
            // For now, go to tasks page (could add task detail later)
            router.push('/dashboard/tasks')
        }
    }

    // Handle slot select - prompt to create task
    const handleSelectSlot = (slotInfo: SlotInfo) => {
        const date = dayjs(slotInfo.start).format('YYYY-MM-DD')
        if (confirm(`Create a new task for ${dayjs(slotInfo.start).format('MMM D, YYYY')}?`)) {
            router.push(`/dashboard/tasks?date=${date}`)
        }
    }

    return (
        <div className="h-[calc(100vh-100px)] flex flex-col space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">Schedule</h1>
                    <p className="text-slate-500 mt-1">Timeline of tasks and tickets. Click date to add, click event to view.</p>
                </div>
                <div className="flex gap-4 items-center">
                    <button
                        onClick={() => router.push('/dashboard/tasks')}
                        className="flex items-center rounded-xl bg-blue-600 px-4 py-2 text-white font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/30"
                    >
                        <Plus className="mr-2 h-4 w-4" />
                        New Task
                    </button>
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
