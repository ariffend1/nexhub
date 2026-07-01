'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import dayjs from 'dayjs'

interface ChecklistItem {
    id: string
    content: string
    isCompleted: boolean
}

interface PartRequest {
    id: string
    inventoryId: string
    quantity: number
    Inventory: {
        name: string
        unit: string
        sku: string
    }
}

interface Task {
    id: string
    title: string
    description: string
    type: string
    status: string
    priority: string
    dueDate?: string
    createdAt: string
    assignee?: { id: string, name: string }
    assigneeId?: string
    createdBy?: { id: string, name: string }
    checklists: ChecklistItem[]
    PartRequest?: PartRequest[]
}

interface CalendarViewProps {
    tasks: Task[]
    onSelectTask: (task: Task) => void
}

const PRIORITY_DOTS: Record<string, string> = {
    'CRITICAL': 'bg-red-500',
    'HIGH': 'bg-orange-500',
    'MEDIUM': 'bg-blue-500',
    'LOW': 'bg-slate-400'
}

export default function CalendarView({ tasks, onSelectTask }: CalendarViewProps) {
    const [currentDate, setCurrentDate] = useState(dayjs())

    // Get tasks that have a valid due date
    const datedTasks = tasks.filter(t => t.dueDate)

    // Calendar grid generation using dayjs
    const monthStart = currentDate.startOf('month')
    const monthEnd = currentDate.endOf('month')
    const startOfWeek = monthStart.startOf('week')
    const endOfWeek = monthEnd.endOf('week')

    const days: dayjs.Dayjs[] = []
    let cursor = startOfWeek
    while (cursor.isBefore(endOfWeek) || cursor.isSame(endOfWeek, 'day')) {
        days.push(cursor)
        cursor = cursor.add(1, 'day')
    }

    const getTasksForDay = (day: dayjs.Dayjs) => {
        return datedTasks.filter(t => t.dueDate && dayjs(t.dueDate).isSame(day, 'day'))
    }

    return (
        <div className="flex h-full flex-col pr-1 pb-6 max-h-[75vh]">
            {/* Header */}
            <div className="mb-6 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                    {currentDate.format('MMMM YYYY')}
                </h2>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setCurrentDate(prev => prev.subtract(1, 'month'))}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-800 dark:hover:text-slate-100 transition-colors border border-slate-200/50 dark:border-slate-800"
                    >
                        <ChevronLeft size={16} />
                    </button>
                    <button
                        onClick={() => setCurrentDate(dayjs())}
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-800 dark:hover:text-slate-100 transition-colors border border-slate-200/50 dark:border-slate-800"
                    >
                        Today
                    </button>
                    <button
                        onClick={() => setCurrentDate(prev => prev.add(1, 'month'))}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-800 dark:hover:text-slate-100 transition-colors border border-slate-200/50 dark:border-slate-800"
                    >
                        <ChevronRight size={16} />
                    </button>
                </div>
            </div>

            {/* Days of week */}
            <div className="mb-2 grid grid-cols-7 gap-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                    <div key={day} className="py-2 text-center text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        {day}
                    </div>
                ))}
            </div>

            {/* Calendar grid */}
            <div className="grid flex-1 grid-cols-7 gap-2 overflow-y-auto pr-1">
                {days.map(day => {
                    const dayTasks = getTasksForDay(day)
                    const isCurrentMonth = day.isSame(currentDate, 'month')
                    const isTodayDate = day.isSame(dayjs(), 'day')

                    return (
                        <div
                            key={day.toISOString()}
                            className={cn(
                                "min-h-[105px] rounded-2xl border p-2 transition-all duration-200 backdrop-blur-sm flex flex-col justify-between",
                                isCurrentMonth 
                                    ? "border-slate-200/60 dark:border-slate-800 bg-white/40 dark:bg-[#1a1d24]/20 hover:border-slate-300 dark:hover:border-slate-700/80" 
                                    : "border-transparent bg-transparent opacity-40",
                                isTodayDate && "border-blue-500 bg-blue-500/5 ring-1 ring-blue-500/20"
                            )}
                        >
                            {/* Date Number Label */}
                            <div className="flex items-center justify-between mb-1.5">
                                <span className={cn(
                                    "text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full",
                                    isTodayDate 
                                        ? "bg-blue-600 text-white shadow-2xs font-extrabold" 
                                        : isCurrentMonth 
                                            ? "text-slate-700 dark:text-slate-300" 
                                            : "text-slate-400"
                                )}>
                                    {day.format('d')}
                                </span>
                                {dayTasks.length > 0 && (
                                    <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500">
                                        {dayTasks.length} {dayTasks.length === 1 ? 'task' : 'tasks'}
                                    </span>
                                )}
                            </div>

                            {/* Day Tasks List */}
                            <div className="flex-1 space-y-1">
                                {dayTasks.slice(0, 3).map(task => (
                                    <button
                                        key={task.id}
                                        onClick={() => onSelectTask(task)}
                                        className="flex w-full items-center gap-1.5 rounded-lg bg-white dark:bg-[#1a1d24] hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200/50 dark:border-slate-800/80 px-1.5 py-1 text-left transition-all duration-150 shadow-3xs group hover:scale-[1.02]"
                                    >
                                        <div className={cn("h-1.5 w-1.5 shrink-0 rounded-full", PRIORITY_DOTS[task.priority] || 'bg-slate-400')} />
                                        <span className="truncate text-[10px] font-semibold text-slate-700 dark:text-slate-300 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                                            {task.title}
                                        </span>
                                    </button>
                                ))}
                                {dayTasks.length > 3 && (
                                    <span className="block text-center text-[9px] font-extrabold text-slate-400 dark:text-slate-500 py-0.5 bg-slate-100/50 dark:bg-slate-900/40 rounded-md">
                                        +{dayTasks.length - 3} more
                                    </span>
                                )}
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
