'use client'

import { useState, useEffect } from 'react'
import { Calendar, momentLocalizer } from 'react-big-calendar'
import moment from 'moment'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import 'react-big-calendar/lib/css/react-big-calendar.css'
import { Activity, CheckSquare } from 'lucide-react'

const localizer = momentLocalizer(moment)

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
        } catch (error) {
            console.error('Failed to fetch events', error)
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
                display: 'block'
            }
        }
    }

    return (
        <div className="h-[calc(100vh-100px)] flex flex-col space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">Schedule</h1>
                    <p className="text-slate-500 mt-1">Timeline of tasks and tickets.</p>
                </div>
                <div className="flex gap-4">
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
                <Calendar
                    localizer={localizer}
                    events={events}
                    startAccessor="start"
                    endAccessor="end"
                    style={{ height: '100%' }}
                    eventPropGetter={eventStyleGetter}
                    views={['month', 'week', 'day', 'agenda']}
                />
            </div>
        </div>
    )
}
