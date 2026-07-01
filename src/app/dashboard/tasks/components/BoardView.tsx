'use client'

import { useState, useRef, useEffect } from 'react'
import { Plus, MoreHorizontal, ArrowUpDown, ArrowUp, ArrowDown, Trash2, Calendar, CheckSquare, MessageSquare, AlertCircle } from 'lucide-react'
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

interface BoardViewProps {
    tasks: Task[]
    onSelectTask: (task: Task) => void
    onUpdateStatus: (taskId: string, status: string) => void
    onDeleteTask: (taskId: string) => void
    onAddTask: (title: string, status: string) => void
    isEditable: boolean
}

const COLUMNS = [
    { status: 'TODO', label: 'To Do', color: 'border-slate-500', dotColor: 'bg-slate-400', bannerColor: 'bg-slate-500/10' },
    { status: 'IN_PROGRESS', label: 'In Progress', color: 'border-blue-500', dotColor: 'bg-blue-500', bannerColor: 'bg-blue-500/10' },
    { status: 'REVIEW', label: 'Review', color: 'border-purple-500', dotColor: 'bg-purple-500', bannerColor: 'bg-purple-500/10' },
    { status: 'DONE', label: 'Done', color: 'border-emerald-500', dotColor: 'bg-emerald-500', bannerColor: 'bg-emerald-500/10' }
]

const PRIORITY_LEVELS: Record<string, number> = {
    'CRITICAL': 0,
    'HIGH': 1,
    'MEDIUM': 2,
    'LOW': 3
}

const PRIORITY_CONFIG: Record<string, { color: string, label: string, bg: string }> = {
    'CRITICAL': { color: 'text-red-600 dark:text-red-400', label: 'Critical', bg: 'bg-red-50 dark:bg-red-950/30' },
    'HIGH': { color: 'text-orange-600 dark:text-orange-400', label: 'High', bg: 'bg-orange-50 dark:bg-orange-950/30' },
    'MEDIUM': { color: 'text-blue-600 dark:text-blue-400', label: 'Medium', bg: 'bg-blue-50 dark:bg-blue-950/30' },
    'LOW': { color: 'text-slate-600 dark:text-slate-400', label: 'Low', bg: 'bg-slate-50 dark:bg-slate-900/30' }
}

export default function BoardView({ tasks, onSelectTask, onUpdateStatus, onDeleteTask, onAddTask, isEditable }: BoardViewProps) {
    const [quickAddColumn, setQuickAddColumn] = useState<string | null>(null)
    const [quickAddTitle, setQuickAddTitle] = useState('')
    const [dragOverColumn, setDragOverColumn] = useState<string | null>(null)
    const [columnMenu, setColumnMenu] = useState<string | null>(null)
    const [sortMode, setSortMode] = useState<Record<string, 'default' | 'priority_asc' | 'priority_desc' | 'name_asc' | 'name_desc'>>({
        TODO: 'default', IN_PROGRESS: 'default', REVIEW: 'default', DONE: 'default'
    })
    const menuRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const handleClick = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setColumnMenu(null)
            }
        }
        document.addEventListener('mousedown', handleClick)
        return () => document.removeEventListener('mousedown', handleClick)
    }, [])

    const handleQuickAdd = (status: string) => {
        if (quickAddTitle.trim()) {
            onAddTask(quickAddTitle.trim(), status)
            setQuickAddTitle('')
            setQuickAddColumn(null)
        }
    }

    const handleDragStart = (e: React.DragEvent, taskId: string) => {
        e.dataTransfer.setData('taskId', taskId)
        e.dataTransfer.effectAllowed = 'move'
    }

    const handleDragOver = (e: React.DragEvent, status: string) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
        setDragOverColumn(status)
    }

    const handleDragLeave = () => {
        setDragOverColumn(null)
    }

    const handleDrop = (e: React.DragEvent, status: string) => {
        e.preventDefault()
        const taskId = e.dataTransfer.getData('taskId')
        if (taskId) {
            onUpdateStatus(taskId, status)
        }
        setDragOverColumn(null)
    }

    const getSortedTasks = (status: string) => {
        const t = tasks.filter(task => task.status === status)
        const mode = sortMode[status]
        if (mode === 'priority_asc') {
            return [...t].sort((a, b) => (PRIORITY_LEVELS[a.priority] ?? 2) - (PRIORITY_LEVELS[b.priority] ?? 2))
        }
        if (mode === 'priority_desc') {
            return [...t].sort((a, b) => (PRIORITY_LEVELS[b.priority] ?? 2) - (PRIORITY_LEVELS[a.priority] ?? 2))
        }
        if (mode === 'name_asc') {
            return [...t].sort((a, b) => a.title.localeCompare(b.title))
        }
        if (mode === 'name_desc') {
            return [...t].sort((a, b) => b.title.localeCompare(a.title))
        }
        return t
    }

    return (
        <div className="flex-1 flex gap-6 overflow-x-auto pb-6 pt-2 h-full">
            {COLUMNS.map(col => {
                const colTasks = getSortedTasks(col.status)
                const totalChecklist = colTasks.reduce((acc, t) => acc + t.checklists.length, 0)
                const completedChecklist = colTasks.reduce((acc, t) => acc + t.checklists.filter(c => c.isCompleted).length, 0)

                return (
                    <div
                        key={col.status}
                        className={cn(
                            "flex min-w-[310px] max-w-[360px] flex-col rounded-2xl border border-slate-200/60 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30 p-4 transition-all duration-200 h-fit max-h-full backdrop-blur-sm shadow-sm",
                            dragOverColumn === col.status ? "bg-blue-500/5 border-blue-500/30 scale-[1.01]" : ""
                        )}
                        onDragOver={e => handleDragOver(e, col.status)}
                        onDragLeave={handleDragLeave}
                        onDrop={e => handleDrop(e, col.status)}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between mb-3 px-1">
                            <div className="flex items-center gap-2">
                                <span className={cn("w-3 h-3 rounded-full", col.dotColor)} />
                                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">{col.label}</h3>
                                <span className="rounded-full bg-white dark:bg-slate-800 border border-slate-200/50 dark:border-slate-700/60 px-2 py-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 shadow-2xs">
                                    {colTasks.length}
                                </span>
                            </div>

                            <div className="flex items-center gap-1">
                                {isEditable && (
                                    <button
                                        onClick={() => setQuickAddColumn(col.status)}
                                        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 hover:text-slate-800 dark:hover:text-slate-100 transition-colors"
                                        title="Quick Add Task"
                                    >
                                        <Plus size={15} />
                                    </button>
                                )}
                                <div className="relative">
                                    <button
                                        onClick={() => setColumnMenu(columnMenu === col.status ? null : col.status)}
                                        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 hover:text-slate-800 dark:hover:text-slate-100 transition-colors"
                                        title="Sort/Options"
                                    >
                                        <MoreHorizontal size={15} />
                                    </button>
                                    {columnMenu === col.status && (
                                        <div ref={menuRef} className="absolute right-0 top-full z-20 mt-1.5 w-52 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-1.5 shadow-xl animate-in fade-in slide-in-from-top-2 duration-150">
                                            <button
                                                onClick={() => { setSortMode(prev => ({ ...prev, [col.status]: 'priority_asc' })); setColumnMenu(null) }}
                                                className="flex w-full items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-left transition-colors"
                                            >
                                                <ArrowUp size={13} className="text-red-500" /> Priority: High → Low
                                            </button>
                                            <button
                                                onClick={() => { setSortMode(prev => ({ ...prev, [col.status]: 'priority_desc' })); setColumnMenu(null) }}
                                                className="flex w-full items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-left transition-colors"
                                            >
                                                <ArrowDown size={13} className="text-blue-500" /> Priority: Low → High
                                            </button>
                                            <button
                                                onClick={() => { setSortMode(prev => ({ ...prev, [col.status]: 'name_asc' })); setColumnMenu(null) }}
                                                className="flex w-full items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-left transition-colors"
                                            >
                                                <ArrowUpDown size={13} className="text-slate-400" /> Alphabetical: A → Z
                                            </button>
                                            <button
                                                onClick={() => { setSortMode(prev => ({ ...prev, [col.status]: 'name_desc' })); setColumnMenu(null) }}
                                                className="flex w-full items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-left transition-colors"
                                            >
                                                <ArrowUpDown size={13} className="text-slate-400" /> Alphabetical: Z → A
                                            </button>
                                            <button
                                                onClick={() => { setSortMode(prev => ({ ...prev, [col.status]: 'default' })); setColumnMenu(null) }}
                                                className="flex w-full items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-left transition-colors"
                                            >
                                                <ArrowUpDown size={13} className="text-slate-400" /> Default Order
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Top border accent line */}
                        <div className={cn("mb-4 h-0.5 rounded-full", col.dotColor)} />

                        {/* Scrollable Tasks Body */}
                        <div className="flex-1 space-y-3 overflow-y-auto max-h-[55vh] pr-1.5 custom-scrollbar">
                            {colTasks.map(task => {
                                const completed = task.checklists.filter(c => c.isCompleted).length
                                const total = task.checklists.length
                                const priority = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.MEDIUM

                                return (
                                    <div
                                        key={task.id}
                                        draggable
                                        onDragStart={e => handleDragStart(e, task.id)}
                                        onClick={() => onSelectTask(task)}
                                        className="group cursor-grab active:cursor-grabbing rounded-xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-[#1a1d24] p-3.5 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md dark:shadow-none transition-all duration-200 relative"
                                    >
                                        {/* Task Type Badge */}
                                        <div className="flex items-center justify-between gap-2 mb-2">
                                            <span className={cn(
                                                "text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-md tracking-wider shadow-2xs",
                                                task.type === 'MAINTENANCE' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/35 dark:text-amber-300 border border-amber-200/30' :
                                                    task.type === 'PROJECT' ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/35 dark:text-indigo-300 border border-indigo-200/30' :
                                                        'bg-sky-100 text-sky-700 dark:bg-sky-900/35 dark:text-sky-300 border border-sky-200/30'
                                            )}>
                                                {task.type}
                                            </span>
                                            <span className={cn("badge-neon text-[9px] py-0 px-2 font-bold rounded-md", priority.color, priority.bg)}>
                                                {priority.label}
                                            </span>
                                        </div>

                                        <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-snug group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors mb-2.5">
                                            {task.title}
                                        </h4>

                                        {task.description && (
                                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-3 leading-relaxed">
                                                {task.description}
                                            </p>
                                        )}

                                        {/* Row of indicators */}
                                        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 pt-2.5 mt-2.5 text-[11px] text-slate-400 font-semibold">
                                            <div className="flex items-center gap-3">
                                                {task.dueDate && (
                                                    <span className={cn(
                                                        "flex items-center gap-1 px-1.5 py-0.5 rounded-md",
                                                        dayjs(task.dueDate).isBefore(dayjs(), 'day') && task.status !== 'DONE'
                                                            ? 'text-red-500 bg-red-500/10 font-bold'
                                                            : 'text-slate-500 dark:text-slate-400'
                                                    )}>
                                                        <Calendar size={12} />
                                                        {dayjs(task.dueDate).format('DD MMM')}
                                                    </span>
                                                )}
                                                {total > 0 && (
                                                    <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400" title="Checklist progress">
                                                        <CheckSquare size={12} className="text-slate-400" />
                                                        {completed}/{total}
                                                    </span>
                                                )}
                                                {task.PartRequest && task.PartRequest.length > 0 && (
                                                    <span className="flex items-center gap-1 bg-teal-500/10 text-teal-600 dark:text-teal-400 px-1.5 py-0.5 rounded-md font-bold" title="Allocated Spare Parts">
                                                        📦 {task.PartRequest.length}
                                                    </span>
                                                )}
                                            </div>

                                            {/* Assignee initials badge */}
                                            {task.assignee ? (
                                                <div
                                                    className="w-5 h-5 rounded-full bg-blue-500 text-white flex items-center justify-center text-[9px] font-bold ring-2 ring-white dark:ring-slate-900"
                                                    title={`Assigned to ${task.assignee.name}`}
                                                >
                                                    {task.assignee.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().substring(0, 2)}
                                                </div>
                                            ) : (
                                                <div className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 border border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center text-slate-400" title="Unassigned">
                                                    👤
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )
                            })}

                            {quickAddColumn === col.status ? (
                                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-md animate-in slide-in-from-bottom-2 duration-150">
                                    <input
                                        autoFocus
                                        value={quickAddTitle}
                                        onChange={e => setQuickAddTitle(e.target.value)}
                                        onKeyDown={e => {
                                            if (e.key === 'Enter') handleQuickAdd(col.status)
                                            if (e.key === 'Escape') { setQuickAddColumn(null); setQuickAddTitle('') }
                                        }}
                                        placeholder="Task title..."
                                        className="w-full bg-transparent text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none border border-slate-200 dark:border-slate-800 rounded-md px-2.5 py-1.5 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 transition-all mb-2"
                                    />
                                    <div className="flex gap-2 justify-end">
                                        <button
                                            onClick={() => { setQuickAddColumn(null); setQuickAddTitle('') }}
                                            className="rounded-md px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-100 transition-colors"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            onClick={() => handleQuickAdd(col.status)}
                                            className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition-colors shadow-2xs"
                                        >
                                            Add
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                isEditable && (
                                    <button
                                        onClick={() => setQuickAddColumn(col.status)}
                                        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-800/80 py-2.5 text-xs font-bold text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-900 hover:bg-blue-50/30 dark:hover:bg-blue-950/10 transition-all"
                                    >
                                        <Plus size={14} /> Add Task
                                    </button>
                                )
                            )}
                        </div>
                    </div>
                )
            })}
        </div>
    )
}
