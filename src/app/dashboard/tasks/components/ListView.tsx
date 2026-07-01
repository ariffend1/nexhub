'use client'

import { useState } from 'react'
import { ChevronDown, ChevronRight, Calendar, CheckSquare, Trash2 } from 'lucide-react'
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

interface ListViewProps {
    tasks: Task[]
    onSelectTask: (task: Task) => void
    onUpdateStatus: (taskId: string, status: string) => void
    onDeleteTask: (taskId: string) => void
    isEditable: boolean
}

const STATUS_GROUPS = [
    { status: 'TODO', label: 'To Do', dotColor: 'bg-slate-400', bannerColor: 'bg-slate-500/10' },
    { status: 'IN_PROGRESS', label: 'In Progress', dotColor: 'bg-blue-500', bannerColor: 'bg-blue-500/10' },
    { status: 'REVIEW', label: 'Review', dotColor: 'bg-purple-500', bannerColor: 'bg-purple-500/10' },
    { status: 'DONE', label: 'Done', dotColor: 'bg-emerald-500', bannerColor: 'bg-emerald-500/10' }
]

const PRIORITY_CONFIG: Record<string, { color: string, label: string, bg: string }> = {
    'CRITICAL': { color: 'text-red-600 dark:text-red-400', label: 'Critical', bg: 'bg-red-50 dark:bg-red-950/30' },
    'HIGH': { color: 'text-orange-600 dark:text-orange-400', label: 'High', bg: 'bg-orange-50 dark:bg-orange-950/30' },
    'MEDIUM': { color: 'text-blue-600 dark:text-blue-400', label: 'Medium', bg: 'bg-blue-50 dark:bg-blue-950/30' },
    'LOW': { color: 'text-slate-600 dark:text-slate-400', label: 'Low', bg: 'bg-slate-50 dark:bg-slate-900/30' }
}

export default function ListView({ tasks, onSelectTask, onUpdateStatus, onDeleteTask, isEditable }: ListViewProps) {
    const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

    const toggleCollapse = (status: string) => {
        setCollapsed(prev => ({ ...prev, [status]: !prev[status] }))
    }

    const handleCheckboxClick = (e: React.MouseEvent, task: Task) => {
        e.stopPropagation()
        if (task.status === 'DONE') {
            onUpdateStatus(task.id, 'TODO')
        } else {
            onUpdateStatus(task.id, 'DONE')
        }
    }

    return (
        <div className="flex-1 overflow-y-auto pr-1 h-full max-h-[75vh]">
            <table className="w-full border-collapse text-left text-xs font-semibold text-slate-500 dark:text-slate-400">
                <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 uppercase tracking-wider text-[10px]">
                        <th className="w-12 pb-3 pl-4"></th>
                        <th className="pb-3 pr-4">Task Name</th>
                        <th className="w-32 pb-3 pr-4">Type</th>
                        <th className="w-32 pb-3 pr-4">Assignee</th>
                        <th className="w-28 pb-3 pr-4">Priority</th>
                        <th className="w-32 pb-3 pr-4">Due Date</th>
                        <th className="w-32 pb-3 pr-4">Checklist / Parts</th>
                        {isEditable && <th className="w-16 pb-3 pr-4 text-center">Actions</th>}
                    </tr>
                </thead>
                <tbody>
                    {STATUS_GROUPS.map(group => {
                        const groupTasks = tasks.filter(t => t.status === group.status)
                        const isCollapsed = collapsed[group.status]

                        return (
                            <tr key={group.status} className="border-none">
                                <td colSpan={isEditable ? 8 : 7} className="p-0">
                                    <div className="w-full mt-4">
                                        {/* Status Group Header Button */}
                                        <button
                                            onClick={() => toggleCollapse(group.status)}
                                            className="flex w-full items-center gap-2 rounded-xl bg-slate-100/60 dark:bg-slate-900/40 hover:bg-slate-200/50 dark:hover:bg-slate-800/40 px-4 py-2.5 text-left border border-slate-200/60 dark:border-slate-800/80 transition-colors shadow-2xs"
                                        >
                                            {isCollapsed ? <ChevronRight size={14} className="text-slate-400" /> : <ChevronDown size={14} className="text-slate-400" />}
                                            <span className={cn("w-2 h-2 rounded-full", group.dotColor)} />
                                            <span className="text-sm font-bold text-slate-800 dark:text-slate-100">{group.label}</span>
                                            <span className="rounded-full bg-white dark:bg-slate-800/80 border border-slate-200/50 dark:border-slate-700/60 px-2 py-0.5 text-[10px] font-extrabold text-slate-500 dark:text-slate-400">
                                                {groupTasks.length}
                                            </span>
                                        </button>

                                        {/* Collapsible content */}
                                        {!isCollapsed && (
                                            <div className="w-full overflow-hidden mt-1.5 rounded-xl border border-slate-200/40 dark:border-slate-800/40 bg-white/30 dark:bg-[#13151b]/10 backdrop-blur-xs">
                                                <table className="w-full border-collapse">
                                                    <tbody>
                                                        {groupTasks.length === 0 ? (
                                                            <tr>
                                                                <td colSpan={isEditable ? 8 : 7} className="py-4 text-center text-xs text-slate-400 dark:text-slate-500 font-semibold italic">
                                                                    No tasks in this status
                                                                </td>
                                                            </tr>
                                                        ) : (
                                                            groupTasks.map(task => {
                                                                const completed = task.checklists.filter(c => c.isCompleted).length
                                                                const total = task.checklists.length
                                                                const priority = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.MEDIUM

                                                                return (
                                                                    <tr
                                                                        key={task.id}
                                                                        onClick={() => onSelectTask(task)}
                                                                        className="group cursor-pointer border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-all duration-150"
                                                                    >
                                                                        {/* Complete Checkbox */}
                                                                        <td className="py-3.5 pl-4 w-12" onClick={e => e.stopPropagation()}>
                                                                            <button
                                                                                onClick={e => handleCheckboxClick(e, task)}
                                                                                className={cn(
                                                                                    "flex h-5 w-5 items-center justify-center rounded-lg border transition-all duration-200 shadow-2xs hover:scale-105",
                                                                                    task.status === 'DONE'
                                                                                        ? "border-emerald-500 bg-emerald-500 text-white"
                                                                                        : "border-slate-300 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-400"
                                                                                )}
                                                                            >
                                                                                {task.status === 'DONE' && (
                                                                                    <svg className="h-3 w-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                                                                    </svg>
                                                                                )}
                                                                            </button>
                                                                        </td>

                                                                        {/* Title & Desc */}
                                                                        <td className="py-3.5 pr-4 max-w-[280px]">
                                                                            <div className="flex flex-col">
                                                                                <span className={cn(
                                                                                    "text-sm font-bold text-slate-800 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors",
                                                                                    task.status === 'DONE' && "text-slate-400 dark:text-slate-600 line-through"
                                                                                )}>
                                                                                    {task.title}
                                                                                </span>
                                                                                {task.description && (
                                                                                    <span className="text-xs text-slate-400 dark:text-slate-500 line-clamp-1 mt-0.5">
                                                                                        {task.description}
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                        </td>

                                                                        {/* Type */}
                                                                        <td className="py-3.5 pr-4">
                                                                            <span className={cn(
                                                                                "text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-md tracking-wider shadow-2xs border",
                                                                                task.type === 'MAINTENANCE' ? 'bg-amber-100 text-amber-700 border-amber-200/30 dark:bg-amber-900/35 dark:text-amber-300' :
                                                                                    task.type === 'PROJECT' ? 'bg-indigo-100 text-indigo-700 border-indigo-200/30 dark:bg-indigo-900/35 dark:text-indigo-300' :
                                                                                        'bg-sky-100 text-sky-700 border-sky-200/30 dark:bg-sky-900/35 dark:text-sky-300'
                                                                            )}>
                                                                                {task.type}
                                                                            </span>
                                                                        </td>

                                                                        {/* Assignee */}
                                                                        <td className="py-3.5 pr-4">
                                                                            {task.assignee ? (
                                                                                <div className="flex items-center gap-2">
                                                                                    <div className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-[10px] font-bold ring-2 ring-white dark:ring-slate-900">
                                                                                        {task.assignee.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().substring(0, 2)}
                                                                                    </div>
                                                                                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 truncate max-w-[90px]">{task.assignee.name}</span>
                                                                                </div>
                                                                            ) : (
                                                                                <span className="text-xs text-slate-400 italic">Unassigned</span>
                                                                            )}
                                                                        </td>

                                                                        {/* Priority */}
                                                                        <td className="py-3.5 pr-4">
                                                                            <span className={cn("text-[10px] py-0.5 px-2 font-extrabold rounded-md shadow-2xs border border-transparent", priority.color, priority.bg)}>
                                                                                {priority.label}
                                                                            </span>
                                                                        </td>

                                                                        {/* Due Date */}
                                                                        <td className="py-3.5 pr-4">
                                                                            {task.dueDate ? (
                                                                                <span className={cn(
                                                                                    "flex items-center gap-1 text-xs",
                                                                                    dayjs(task.dueDate).isBefore(dayjs(), 'day') && task.status !== 'DONE'
                                                                                        ? 'text-red-500 font-bold bg-red-500/10 px-1.5 py-0.5 rounded-md'
                                                                                        : 'text-slate-500 dark:text-slate-400'
                                                                                )}>
                                                                                    <Calendar size={12} />
                                                                                    {dayjs(task.dueDate).format('DD MMM YYYY')}
                                                                                </span>
                                                                            ) : (
                                                                                <span className="text-slate-400">-</span>
                                                                            )}
                                                                        </td>

                                                                        {/* Checklist / Parts */}
                                                                        <td className="py-3.5 pr-4">
                                                                            <div className="flex items-center gap-3">
                                                                                {total > 0 && (
                                                                                    <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400 font-semibold" title="Checklist items completed">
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
                                                                        </td>

                                                                        {/* Actions */}
                                                                        {isEditable && (
                                                                            <td className="py-3.5 pr-4 text-center" onClick={e => e.stopPropagation()}>
                                                                                <button
                                                                                    onClick={() => onDeleteTask(task.id)}
                                                                                    className="rounded-md p-1.5 text-slate-400 hover:bg-red-500/10 hover:text-red-500 transition-colors"
                                                                                    title="Delete Task"
                                                                                >
                                                                                    <Trash2 size={14} />
                                                                                </button>
                                                                            </td>
                                                                        )}
                                                                    </tr>
                                                                )
                                                            })
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        )
                    })}
                </tbody>
            </table>
        </div>
    )
}
