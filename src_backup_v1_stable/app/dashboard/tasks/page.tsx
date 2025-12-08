'use client'

import { useState, useEffect } from 'react'
import { Plus, CheckSquare, Calendar, User, Trash2, X, Filter, MoreHorizontal } from 'lucide-react'

interface ChecklistItem {
    id: string
    content: string
    isCompleted: boolean
}

interface Task {
    id: string
    title: string
    description: string
    type: string
    status: string
    dueDate: string
    assignee?: { name: string }
    checklists: ChecklistItem[]
}

const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE']
const TASK_TYPES = ['ALL', 'TODO', 'PROJECT', 'MAINTENANCE']

export default function TasksPage() {
    const [tasks, setTasks] = useState<Task[]>([])
    const [loading, setLoading] = useState(true)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editingTask, setEditingTask] = useState<Task | null>(null)
    const [newChecklistItems, setNewChecklistItems] = useState<string[]>([])
    const [checklistItemInput, setChecklistItemInput] = useState('')
    const [filterType, setFilterType] = useState('ALL')

    useEffect(() => {
        fetchTasks()
    }, [])

    async function fetchTasks() {
        try {
            const res = await fetch('/api/tasks')
            const data = await res.json()
            setTasks(data)
        } catch (error) {
            console.error('Failed to fetch tasks', error)
        } finally {
            setLoading(false)
        }
    }

    const handleAddChecklistItem = () => {
        if (checklistItemInput.trim()) {
            setNewChecklistItems([...newChecklistItems, checklistItemInput])
            setChecklistItemInput('')
        }
    }

    const handleRemoveNewChecklistItem = (index: number) => {
        setNewChecklistItems(newChecklistItems.filter((_, i) => i !== index))
    }

    async function handleToggleChecklist(taskId: string, itemId: string, isCompleted: boolean) {
        // Optimistic update
        setTasks(tasks.map(t => {
            if (t.id === taskId) {
                return {
                    ...t,
                    checklists: t.checklists.map(c => c.id === itemId ? { ...c, isCompleted } : c)
                }
            }
            return t
        }))

        await fetch('/api/tasks', {
            method: 'PUT',
            body: JSON.stringify({ checklistId: itemId, isCompleted })
        })
    }

    async function handleDelete(id: string) {
        if (!confirm('Are you sure you want to delete this task?')) return
        await fetch(`/api/tasks?id=${id}`, { method: 'DELETE' })
        fetchTasks()
    }

    function handleEdit(task: Task) {
        setEditingTask(task)
        setNewChecklistItems([])
        setIsModalOpen(true)
    }

    function openCreateModal() {
        setEditingTask(null)
        setNewChecklistItems([])
        setIsModalOpen(true)
    }

    const filteredTasks = filterType === 'ALL'
        ? tasks
        : tasks.filter(t => t.type === filterType)

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'TODO': return 'bg-slate-100 border-slate-200'
            case 'IN_PROGRESS': return 'bg-blue-50 border-blue-200'
            case 'REVIEW': return 'bg-purple-50 border-purple-200'
            case 'DONE': return 'bg-green-50 border-green-200'
            default: return 'bg-slate-50 border-slate-200'
        }
    }

    const getStatusTitle = (status: string) => {
        switch (status) {
            case 'TODO': return 'To Do'
            case 'IN_PROGRESS': return 'In Progress'
            case 'REVIEW': return 'Review'
            case 'DONE': return 'Done'
            default: return status
        }
    }

    if (loading) {
        return (
            <div className="h-[calc(100vh-2rem)] flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        )
    }

    return (
        <div className="h-[calc(100vh-2rem)] flex flex-col">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">Tasks Board</h1>
                    <p className="text-slate-500">Manage projects and tasks</p>
                </div>
                <div className="flex gap-3">
                    <div className="relative">
                        <select
                            value={filterType}
                            onChange={(e) => setFilterType(e.target.value)}
                            className="appearance-none bg-white border border-slate-200 text-slate-700 py-2 pl-4 pr-10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer font-medium"
                        >
                            {TASK_TYPES.map(type => (
                                <option key={type} value={type}>{type === 'ALL' ? 'All Types' : type}</option>
                            ))}
                        </select>
                        <Filter className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                    </div>
                    <button
                        onClick={openCreateModal}
                        className="flex items-center rounded-xl bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30 font-medium"
                    >
                        <Plus className="mr-2 h-4 w-4" />
                        New Task
                    </button>
                </div>
            </div>

            {/* Kanban Board */}
            <div className="flex-1 overflow-x-auto pb-4">
                <div className="flex gap-6 min-w-[1000px] h-full">
                    {TASK_STATUSES.map(status => (
                        <div key={status} className={`flex-1 min-w-[280px] flex flex-col rounded-2xl border ${getStatusColor(status)} p-4 h-full`}>
                            <div className="flex items-center justify-between mb-4 px-1">
                                <h3 className="font-bold text-slate-700 flex items-center">
                                    <span className={`w-2 h-2 rounded-full mr-2 ${status === 'TODO' ? 'bg-slate-400' :
                                        status === 'IN_PROGRESS' ? 'bg-blue-500' :
                                            status === 'REVIEW' ? 'bg-purple-500' :
                                                'bg-green-500'
                                        }`} />
                                    {getStatusTitle(status)}
                                    <span className="ml-2 bg-white/50 px-2 py-0.5 rounded-full text-xs text-slate-500 border border-slate-200/50">
                                        {filteredTasks.filter(t => t.status === status).length}
                                    </span>
                                </h3>
                                <button className="text-slate-400 hover:text-slate-600"><MoreHorizontal className="w-4 h-4" /></button>
                            </div>

                            <div className="flex-1 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
                                {filteredTasks.filter(t => t.status === status).map(task => (
                                    <div key={task.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 hover:shadow-md transition-all group cursor-pointer" onClick={() => handleEdit(task)}>
                                        <div className="flex justify-between items-start mb-2">
                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${task.type === 'PROJECT' ? 'bg-purple-100 text-purple-700' :
                                                task.type === 'MAINTENANCE' ? 'bg-orange-100 text-orange-700' :
                                                    'bg-blue-50 text-blue-700'
                                                }`}>
                                                {task.type}
                                            </span>
                                            <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleDelete(task.id) }}
                                                    className="p-1 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>

                                        <h4 className="font-semibold text-slate-800 mb-1 leading-tight">{task.title}</h4>
                                        {task.description && <p className="text-xs text-slate-500 line-clamp-2 mb-3">{task.description}</p>}

                                        {/* Checklist Progress */}
                                        {task.checklists.length > 0 && (
                                            <div className="mb-3">
                                                <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1">
                                                    <span className="flex items-center"><CheckSquare className="w-3 h-3 mr-1" /> Checklist</span>
                                                    <span>{task.checklists.filter(c => c.isCompleted).length}/{task.checklists.length}</span>
                                                </div>
                                                <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                                                    <div
                                                        className="h-full bg-blue-500 rounded-full transition-all duration-500"
                                                        style={{ width: `${(task.checklists.filter(c => c.isCompleted).length / task.checklists.length) * 100}%` }}
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        <div className="flex items-center justify-between pt-2 border-t border-slate-50 mt-2">
                                            <div className="flex items-center text-xs text-slate-500">
                                                <User className="w-3 h-3 mr-1.5 text-slate-400" />
                                                {task.assignee?.name?.split(' ')[0] || 'Unassigned'}
                                            </div>
                                            {task.dueDate && (
                                                <div className={`flex items-center text-[10px] font-medium px-1.5 py-0.5 rounded ${new Date(task.dueDate) < new Date() && status !== 'DONE' ? 'bg-red-50 text-red-600' : 'bg-slate-50 text-slate-500'
                                                    }`}>
                                                    <Calendar className="w-3 h-3 mr-1" />
                                                    {new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <button
                                onClick={() => {
                                    setEditingTask(null)
                                    setNewChecklistItems([])
                                    // Pre-select status based on column
                                    // We'll need to handle this in the modal opening logic if we want to support "Add to specific column"
                                    setIsModalOpen(true)
                                }}
                                className="mt-3 flex items-center justify-center py-2 rounded-xl border border-dashed border-slate-300 text-slate-500 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50/50 transition-all text-sm font-medium"
                            >
                                <Plus className="w-4 h-4 mr-1.5" />
                                Add Task
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* Create/Edit Task Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto transform transition-all">
                        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center sticky top-0 backdrop-blur-md z-10">
                            <h2 className="text-xl font-bold text-slate-900">{editingTask ? 'Edit Task' : 'Create New Task'}</h2>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                                <Plus className="w-6 h-6 rotate-45" />
                            </button>
                        </div>

                        <form onSubmit={async (e) => {
                            e.preventDefault()
                            const formData = new FormData(e.currentTarget)
                            const data = {
                                ...Object.fromEntries(formData),
                                checklists: newChecklistItems.map(content => ({ content }))
                            }

                            if (editingTask) {
                                await fetch('/api/tasks', {
                                    method: 'PUT',
                                    body: JSON.stringify({ ...data, id: editingTask.id, checklists: newChecklistItems.map(content => ({ content })) }),
                                })
                            } else {
                                await fetch('/api/tasks', {
                                    method: 'POST',
                                    body: JSON.stringify(data),
                                })
                            }

                            setIsModalOpen(false)
                            setNewChecklistItems([])
                            fetchTasks()
                        }} className="p-6 space-y-5">
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Task Title</label>
                                    <input
                                        name="title"
                                        defaultValue={editingTask?.title}
                                        placeholder="E.g., Server Maintenance"
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
                                    <textarea
                                        name="description"
                                        defaultValue={editingTask?.description}
                                        placeholder="Task details..."
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none h-24 resize-none"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Type</label>
                                        <select
                                            name="type"
                                            defaultValue={editingTask?.type}
                                            className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                                        >
                                            <option value="TODO">To-Do</option>
                                            <option value="PROJECT">Project</option>
                                            <option value="MAINTENANCE">Maintenance</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Due Date</label>
                                        <input
                                            type="date"
                                            name="dueDate"
                                            defaultValue={editingTask?.dueDate ? new Date(editingTask.dueDate).toISOString().split('T')[0] : ''}
                                            className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
                                    <select
                                        name="status"
                                        defaultValue={editingTask?.status || 'TODO'}
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                                    >
                                        <option value="TODO">To Do</option>
                                        <option value="IN_PROGRESS">In Progress</option>
                                        <option value="REVIEW">Review</option>
                                        <option value="DONE">Done</option>
                                    </select>
                                </div>

                                {/* Checklist Builder */}
                                <div className="border border-slate-200 p-4 rounded-xl bg-slate-50/50">
                                    <label className="block text-sm font-medium text-slate-700 mb-2">Checklist Items</label>

                                    {/* Existing Checklists (Interactive) */}
                                    {editingTask && editingTask.checklists.length > 0 && (
                                        <div className="space-y-2 mb-4">
                                            {editingTask.checklists.map(item => (
                                                <div key={item.id} className="flex items-center group bg-white p-2 rounded border border-slate-100">
                                                    <input
                                                        type="checkbox"
                                                        checked={item.isCompleted}
                                                        onChange={(e) => handleToggleChecklist(editingTask.id, item.id, e.target.checked)}
                                                        className="h-4 w-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                                                    />
                                                    <span className={`ml-3 text-sm flex-1 ${item.isCompleted ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
                                                        {item.content}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    <div className="flex gap-2 mb-3">
                                        <input
                                            value={checklistItemInput}
                                            onChange={(e) => setChecklistItemInput(e.target.value)}
                                            placeholder="Add new item..."
                                            className="flex-1 rounded-lg border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                                            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddChecklistItem())}
                                        />
                                        <button type="button" onClick={handleAddChecklistItem} className="px-3 py-2 bg-slate-200 rounded-lg text-sm font-medium hover:bg-slate-300 transition-colors">Add</button>
                                    </div>

                                    {newChecklistItems.length > 0 && (
                                        <ul className="space-y-2">
                                            {newChecklistItems.map((item, idx) => (
                                                <li key={idx} className="text-sm text-slate-600 flex items-center justify-between bg-white p-2 rounded border border-slate-100">
                                                    <span className="flex items-center"><CheckSquare className="w-3 h-3 mr-2 text-blue-500" /> {item}</span>
                                                    <button type="button" onClick={() => handleRemoveNewChecklistItem(idx)} className="text-slate-400 hover:text-red-500"><X className="w-3 h-3" /></button>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            </div>
                            <div className="pt-2 flex justify-end gap-3">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors">Cancel</button>
                                <button type="submit" className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-500/30 transition-all">
                                    {editingTask ? 'Save Changes' : 'Create Task'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
