'use client'

import { useState, useEffect } from 'react'
import { Plus, CheckSquare, Calendar, User, X, MoreHorizontal, LayoutGrid, List, Package, Clock, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { HelpButton } from '@/components/HelpButton'
import { DeleteButton } from './DeleteButton'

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
    dueDate: string
    createdAt: string
    assignee?: { id: string, name: string }
    assigneeId?: string
    createdBy?: { id: string, name: string }
    checklists: ChecklistItem[]
    PartRequest?: PartRequest[]
}

const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE']
const TASK_TYPES = ['ALL', 'TODO', 'PROJECT', 'MAINTENANCE']

export default function TasksPage() {
    const { data: session, status } = useSession()
    const router = useRouter()
    const [users, setUsers] = useState<{ id: string, name: string }[]>([])
    const [tasks, setTasks] = useState<Task[]>([])
    const [loading, setLoading] = useState(true)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editingTask, setEditingTask] = useState<Task | null>(null)
    const [newChecklistItems, setNewChecklistItems] = useState<string[]>([])
    const [checklistItemInput, setChecklistItemInput] = useState('')
    const [filterType, setFilterType] = useState('ALL')
    const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban')

    // Part Request State
    const [isPartRequestModalOpen, setIsPartRequestModalOpen] = useState(false)
    const [inventoryItems, setInventoryItems] = useState<any[]>([])
    const [selectedPartId, setSelectedPartId] = useState('')
    const [partQuantity, setPartQuantity] = useState(1)
    const [requestingPart, setRequestingPart] = useState(false)

    // Return/Swap State
    const [isReturnModalOpen, setIsReturnModalOpen] = useState(false)
    const [returnItemId, setReturnItemId] = useState('')
    const [returnQuantity, setReturnQuantity] = useState(1)
    const [returnCondition, setReturnCondition] = useState<'GOOD' | 'BAD' | 'REPAIR'>('GOOD')
    const [returnNotes, setReturnNotes] = useState('')
    const [isReturning, setIsReturning] = useState(false)

    useEffect(() => {
        if (status === 'authenticated') {
            fetchTasks()
            fetchUsers()
        }
    }, [status, session])

    // Effect to update editingTask when tasks list changes (to reflect added parts)
    useEffect(() => {
        if (editingTask) {
            const updatedTask = tasks.find(t => t.id === editingTask.id)
            if (updatedTask) {
                // Only update if parts or checklists changed to avoid cursor jumps in inputs
                // We'll trust that matching IDs is enough.
                setEditingTask(updatedTask)
            }
        }
    }, [tasks])

    async function fetchUsers() {
        try {
            const res = await fetch('/api/users')
            const data = await res.json()
            setUsers(Array.isArray(data) ? data : [])
        } catch {
            console.error('Failed to fetch users')
            setUsers([])
        }
    }

    async function fetchTasks() {
        try {
            const res = await fetch('/api/tasks')
            const data = await res.json()
            setTasks(Array.isArray(data) ? data : [])
        } catch {
            console.error('Failed to fetch tasks')
            setTasks([])
        } finally {
            setLoading(false)
        }
    }

    async function fetchInventory() {
        try {
            const res = await fetch('/api/inventory')
            const data = await res.json()
            setInventoryItems(Array.isArray(data) ? data : [])
        } catch {
            console.error('Failed to fetch inventory')
        }
    }

    function openPartRequestModal() {
        fetchInventory()
        setIsPartRequestModalOpen(true)
    }

    function openReturnModal() {
        fetchInventory()
        setIsReturnModalOpen(true)
    }

    async function handleRequestPart(e: React.FormEvent) {
        e.preventDefault()
        if (!selectedPartId || !editingTask) return

        setRequestingPart(true)
        try {
            const res = await fetch('/api/part-requests', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    taskId: editingTask.id,
                    inventoryId: selectedPartId,
                    quantity: partQuantity
                })
            })

            const result = await res.json()

            if (res.ok) {
                setIsPartRequestModalOpen(false)
                setSelectedPartId('')
                setPartQuantity(1)
                toast.success('Part allocated successfully')
                fetchTasks() // Refresh tasks to show updated parts usage
            } else {
                toast.error(`Failed: ${result.error}`)
            }
        } catch {
            console.error('Failed to request part')
            toast.error('Failed to request part')
        } finally {
            setRequestingPart(false)
        }
    }

    async function handleReturnPart(e: React.FormEvent) {
        e.preventDefault()
        if (!returnItemId || !editingTask) return

        setIsReturning(true)
        try {
            const res = await fetch('/api/inventory/return', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    taskId: editingTask.id,
                    inventoryId: returnItemId,
                    quantity: returnQuantity,
                    condition: returnCondition,
                    notes: returnNotes
                })
            })

            const result = await res.json()

            if (res.ok) {
                setIsReturnModalOpen(false)
                setReturnItemId('')
                setReturnQuantity(1)
                setReturnNotes('')
                toast.success(returnCondition === 'GOOD' ? 'Item Restocked' : returnCondition === 'REPAIR' ? 'Sent for Repair' : 'Item Disposed')
                fetchTasks()
            } else {
                toast.error(`Failed: ${result.error}`)
            }
        } catch {
            console.error('Failed to process return')
            toast.error('Failed to process return')
        } finally {
            setIsReturning(false)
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
        try {
            const res = await fetch(`/api/tasks?id=${id}`, { method: 'DELETE' })
            if (res.ok) {
                setTasks(tasks.filter(t => t.id !== id))
            } else {
                const error = await res.json()
                alert(`Failed to delete: ${error.error || 'Unknown error'}`)
            }
        } catch (error) {
            console.error('Failed to delete task:', error)
            alert('Failed to delete task. Please try again.')
        }
    }

    async function handleQuickStatusChange(id: string, newStatus: string) {
        try {
            setTasks(tasks.map(t => t.id === id ? { ...t, status: newStatus } : t))

            const res = await fetch('/api/tasks', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, status: newStatus })
            })

            if (!res.ok) {
                fetchTasks()
                const error = await res.json()
                alert(`Failed to update status: ${error.error || 'Unknown error'}`)
            }
        } catch (error) {
            console.error('Failed to update status:', error)
            fetchTasks()
        }
    }

    async function handleDeleteChecklistItem(taskId: string, itemId: string) {
        if (!confirm('Delete this checklist item?')) return

        setEditingTask(prev => prev ? {
            ...prev,
            checklists: prev.checklists.filter(c => c.id !== itemId)
        } : null)

        setTasks(prev => prev.map(t => {
            if (t.id === taskId) {
                return {
                    ...t,
                    checklists: t.checklists.filter(c => c.id !== itemId)
                }
            }
            return t
        }))

        try {
            await fetch('/api/tasks', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'DELETE_CHECKLIST_ITEM', checklistId: itemId })
            })
        } catch (error) {
            console.error('Failed to delete checklist item', error)
            fetchTasks()
        }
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
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
                <div>
                    <div className="flex items-center gap-2">
                        <h1 className="text-3xl font-bold tracking-tight">
                            <span className="text-slate-900 dark:text-slate-100">Tasks Board</span>
                        </h1>
                        <HelpButton pageKey="tasks" />
                    </div>
                    <p className="text-slate-500 dark:text-slate-400">Manage projects and tasks</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700">
                        {TASK_TYPES.map(type => (
                            <button
                                key={type}
                                onClick={() => setFilterType(type)}
                                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${filterType === type
                                    ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-sm border border-slate-200 dark:border-blue-500'
                                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-200'
                                    }`}
                            >
                                {type === 'ALL' ? 'All' : type.charAt(0) + type.slice(1).toLowerCase()}
                            </button>
                        ))}
                    </div>

                    <div className="flex bg-slate-100 p-1 rounded-md">
                        <button
                            onClick={() => setViewMode('kanban')}
                            className={`p-2 rounded-lg transition-all ${viewMode === 'kanban' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            <LayoutGrid className="w-5 h-5" />
                        </button>
                        <button
                            onClick={() => setViewMode('list')}
                            className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            <List className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Only Manager/Admin can create tasks */}
                    {['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(session?.user?.role || '') && (
                        <button
                            onClick={openCreateModal}
                            className="flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 transition-colors shadow-sm font-medium hover:-translate-y-0.5"
                        >
                            <Plus className="mr-2 h-4 w-4" />
                            New Task
                        </button>
                    )}
                </div>
            </div>

            {/* Content Area */}
            {viewMode === 'kanban' ? (
                /* Kanban Board */
                <div className="flex-1 overflow-x-auto pb-4">
                    <div className="flex gap-6 min-w-[1000px] h-full">
                        {TASK_STATUSES.map(status => (
                            <div key={status} className={`flex-1 min-w-[280px] flex flex-col rounded-2xl border ${getStatusColor(status)} dark:bg-slate-800/30 dark:border-slate-700/50 p-4 h-fit max-h-full backdrop-blur-sm`}>
                                <div className="flex items-center justify-between mb-4 px-1">
                                    <h3 className="font-bold text-slate-700 dark:text-slate-200 flex items-center">
                                        <span className={`w-3 h-3 rounded-full mr-2 ${status === 'TODO' ? 'bg-slate-500' :
                                            status === 'IN_PROGRESS' ? 'bg-blue-500' :
                                                status === 'REVIEW' ? 'bg-purple-500' :
                                                    'bg-emerald-500'
                                            }`} />
                                        {getStatusTitle(status)}
                                        <span className="ml-2 bg-white/70 dark:bg-slate-700 px-2 py-0.5 rounded-full text-xs text-slate-500 dark:text-slate-300 border border-slate-200/50 dark:border-slate-600">
                                            {filteredTasks.filter(t => t.status === status).length}
                                        </span>
                                    </h3>
                                    <button className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"><MoreHorizontal className="w-4 h-4" /></button>
                                </div>

                                <div className="flex-1 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
                                    {filteredTasks.filter(t => t.status === status).map(task => (
                                        <TaskCard key={task.id} task={task} onClick={() => handleEdit(task)} onDelete={handleDelete} />
                                    ))}
                                </div>

                                {/* Add Task button - only for Manager/Admin */}
                                {['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(session?.user?.role || '') && (
                                    <button
                                        onClick={() => {
                                            setEditingTask(null)
                                            setNewChecklistItems([])
                                            setIsModalOpen(true)
                                        }}
                                        className="mt-3 flex items-center justify-center py-2 rounded-md border border-dashed border-slate-300 text-slate-500 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50/50 transition-all text-sm font-medium"
                                    >
                                        <Plus className="w-4 h-4 mr-1.5" />
                                        Add Task
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            ) : (
                /* Grid/List View */
                <div className="flex-1 overflow-y-auto pb-4 pr-2 custom-scrollbar">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {filteredTasks.map(task => (
                            <TaskCard key={task.id} task={task} onClick={() => handleEdit(task)} onDelete={handleDelete} className="h-full" />
                        ))}
                        {/* Create New Task card - only for Manager/Admin */}
                        {['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(session?.user?.role || '') && (
                            <button
                                onClick={openCreateModal}
                                className="flex flex-col items-center justify-center p-6 rounded-lg border-2 border-dashed border-slate-300 text-slate-400 hover:text-blue-600 hover:border-blue-400 hover:bg-blue-50/50 transition-all group min-h-[200px]"
                            >
                                <div className="w-12 h-12 rounded-full bg-slate-100 group-hover:bg-blue-100 flex items-center justify-center mb-3 transition-colors">
                                    <Plus className="w-6 h-6" />
                                </div>
                                <span className="font-medium">Create New Task</span>
                            </button>
                        )}
                    </div>
                </div>
            )}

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

                            let res
                            try {
                                if (editingTask) {
                                    res = await fetch('/api/tasks', {
                                        method: 'PUT',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ ...data, id: editingTask.id, checklists: newChecklistItems.map(content => ({ content })) }),
                                    })
                                } else {
                                    res = await fetch('/api/tasks', {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify(data),
                                    })
                                }

                                if (!res.ok) {
                                    const errorData = await res.json()
                                    const errorMsg = errorData.details || errorData.error || 'Failed to save task'
                                    throw new Error(errorMsg)
                                }

                                setIsModalOpen(false)
                                setNewChecklistItems([])
                                fetchTasks()
                            } catch (error: any) {
                                console.error('Error saving task:', error)
                                alert(`Error: ${error.message}`)
                            }
                        }} className="p-6 space-y-5">
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Task Title</label>
                                    <input
                                        name="title"
                                        defaultValue={editingTask?.title}
                                        placeholder="E.g., Server Maintenance"
                                        required
                                        className="w-full rounded-md border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
                                    <textarea
                                        name="description"
                                        defaultValue={editingTask?.description}
                                        placeholder="Task details..."
                                        className="w-full rounded-md border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none h-24 resize-none"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Type</label>
                                        <select
                                            name="type"
                                            defaultValue={editingTask?.type}
                                            className="w-full rounded-md border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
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
                                            className="w-full rounded-md border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                        Assign To <span className="text-xs text-slate-400 font-normal">({users.length} available)</span>
                                    </label>
                                    <div className="relative">
                                        <select
                                            name="assigneeId"
                                            defaultValue={editingTask?.assigneeId || ''}
                                            className="w-full rounded-md border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none appearance-none"
                                        >
                                            <option value="">Unassigned</option>
                                            {users.map(user => (
                                                <option key={user.id} value={user.id}>{user.name}</option>
                                            ))}
                                        </select>
                                        <User className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
                                    <select
                                        name="status"
                                        defaultValue={editingTask?.status || 'TODO'}
                                        className="w-full rounded-md border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                                    >
                                        <option value="TODO">To Do</option>
                                        <option value="IN_PROGRESS">In Progress</option>
                                        <option value="REVIEW">Review</option>
                                        <option value="DONE">Done</option>
                                    </select>
                                </div>

                                {/* Checklist Builder */}
                                <div className="bg-slate-50/50 rounded-lg p-4 border border-slate-200/60">
                                    <div className="flex items-center justify-between mb-3">
                                        <label className="block text-sm font-semibold text-slate-700">Checklist</label>
                                        {/* Progress Bar for existing tasks */}
                                        {editingTask && editingTask.checklists.length > 0 && (
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs text-slate-500 font-medium">
                                                    {Math.round((editingTask.checklists.filter(c => c.isCompleted).length / editingTask.checklists.length) * 100)}%
                                                </span>
                                                <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                                    <div
                                                        className="h-full bg-green-500 rounded-full transition-all duration-500"
                                                        style={{ width: `${(editingTask.checklists.filter(c => c.isCompleted).length / editingTask.checklists.length) * 100}%` }}
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Existing Checklists (Interactive) */}
                                    {editingTask && editingTask.checklists.length > 0 && (
                                        <div className="space-y-2 mb-4">
                                            {editingTask.checklists.map(item => (
                                                <div key={item.id} className="flex items-center group bg-white p-2.5 rounded-lg border border-slate-200/60 shadow-sm hover:border-blue-300 transition-all">
                                                    <div className="relative flex items-center justify-center w-5 h-5 mr-3">
                                                        <input
                                                            type="checkbox"
                                                            checked={item.isCompleted}
                                                            onChange={(e) => handleToggleChecklist(editingTask.id, item.id, e.target.checked)}
                                                            className="peer appearance-none w-5 h-5 border-2 border-slate-300 rounded-md checked:bg-blue-500 checked:border-blue-500 transition-all cursor-pointer"
                                                        />
                                                        <CheckSquare className="w-3.5 h-3.5 text-white absolute opacity-0 peer-checked:opacity-100 pointer-events-none transition-opacity" />
                                                    </div>
                                                    <span className={`text-sm flex-1 transition-colors ${item.isCompleted ? 'text-slate-400 line-through' : 'text-slate-700 font-medium'}`}>
                                                        {item.content}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteChecklistItem(editingTask.id, item.id)}
                                                        className="text-slate-400 hover:text-red-500 hover:bg-red-50 p-1 rounded-md transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
                                                        title="Delete item"
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* New Items List */}
                                    {newChecklistItems.length > 0 && (
                                        <ul className="space-y-2 mb-3">
                                            {newChecklistItems.map((item, idx) => (
                                                <li key={idx} className="flex items-center justify-between bg-white p-2.5 rounded-lg border border-slate-200/60 shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-200">
                                                    <span className="flex items-center text-sm text-slate-700">
                                                        <div className="w-1.5 h-1.5 rounded-full bg-blue-400 mr-3" />
                                                        {item}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveNewChecklistItem(idx)}
                                                        className="text-slate-400 hover:text-red-500 hover:bg-red-50 p-1 rounded-md transition-all"
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    )}

                                    {/* Add New Item Input */}
                                    <div className="flex gap-2 relative group">
                                        <input
                                            value={checklistItemInput}
                                            onChange={(e) => setChecklistItemInput(e.target.value)}
                                            placeholder="Add a step..."
                                            className="flex-1 rounded-md border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all shadow-sm group-hover:border-slate-300"
                                            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddChecklistItem())}
                                        />
                                        <button
                                            type="button"
                                            onClick={handleAddChecklistItem}
                                            disabled={!checklistItemInput.trim()}
                                            className="px-4 py-2 bg-slate-900 text-white rounded-md hover:bg-blue-600 disabled:opacity-50 disabled:hover:bg-slate-900 transition-all shadow-sm active:scale-95"
                                        >
                                            <Plus className="w-5 h-5" />
                                        </button>
                                    </div>
                                </div>

                                {/* Spare Parts Section */}
                                {editingTask && editingTask.id && (
                                    <div className="border-t border-slate-100 pt-6">
                                        <div className="flex justify-between items-center mb-4">
                                            <h3 className="text-sm font-bold text-slate-700">Spare Parts & Consumables</h3>
                                            <div className="flex gap-2">
                                                <button
                                                    type="button"
                                                    onClick={openReturnModal}
                                                    className="text-xs font-bold px-3 py-1.5 bg-amber-50 text-amber-600 rounded-md hover:bg-amber-100 transition-colors flex items-center"
                                                >
                                                    <Clock className="w-3 h-3 mr-1" /> Return/Swap
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={openPartRequestModal}
                                                    className="text-xs font-bold px-3 py-1.5 bg-blue-50 text-blue-600 rounded-md hover:bg-blue-100 transition-colors flex items-center"
                                                >
                                                    <Plus className="w-3 h-3 mr-1" /> Add Part
                                                </button>
                                            </div>
                                        </div>

                                        {!editingTask.PartRequest || editingTask.PartRequest.length === 0 ? (
                                            <p className="text-sm text-slate-400 italic mb-4">No parts used yet.</p>
                                        ) : (
                                            <div className="space-y-2 mb-4">
                                                {editingTask.PartRequest.map((part) => (
                                                    <div key={part.id} className="flex justify-between items-center bg-slate-50 p-2 rounded-md text-sm border border-slate-100">
                                                        <div className="flex items-center gap-2">
                                                            <Package className="w-4 h-4 text-slate-400" />
                                                            <span className="font-medium text-slate-700">{part.Inventory.name}</span>
                                                            <span className="text-slate-400 text-xs">({part.Inventory.sku})</span>
                                                        </div>
                                                        <div className="font-bold text-slate-900">
                                                            {part.quantity} {part.Inventory.unit}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                            <div className="pt-2 flex justify-end gap-3">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-md transition-colors">Cancel</button>
                                <button type="submit" className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 shadow-sm transition-all">
                                    {editingTask ? 'Save Changes' : 'Create Task'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Part Request Modal */}
            {isPartRequestModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60] p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-bold text-lg text-slate-900">Request Part</h3>
                            <button onClick={() => setIsPartRequestModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleRequestPart} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Select Item</label>
                                <select
                                    value={selectedPartId}
                                    onChange={(e) => setSelectedPartId(e.target.value)}
                                    required
                                    className="w-full rounded-md border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                                >
                                    <option value="">-- Select Item --</option>
                                    {inventoryItems.map(item => (
                                        <option key={item.id} value={item.id} disabled={item.quantity <= 0}>
                                            {item.name} (Stock: {item.quantity} {item.unit})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Quantity</label>
                                <input
                                    type="number"
                                    min="1"
                                    value={partQuantity}
                                    onChange={(e) => setPartQuantity(parseInt(e.target.value))}
                                    required
                                    className="w-full rounded-md border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                                />
                            </div>
                            <div className="pt-2 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsPartRequestModalOpen(false)}
                                    className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-md transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={requestingPart}
                                    className="px-4 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 disabled:opacity-50 transition-all flex items-center"
                                >
                                    {requestingPart ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                    Confirm Request
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Return/Disposal Modal */}
            {isReturnModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[70] p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-bold text-lg text-slate-900">Return / Dispose / Service</h3>
                            <button onClick={() => setIsReturnModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleReturnPart} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Select Item used previously</label>
                                <select
                                    value={returnItemId}
                                    onChange={(e) => setReturnItemId(e.target.value)}
                                    required
                                    className="w-full rounded-md border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                                >
                                    <option value="">-- Select Item to Return --</option>
                                    {inventoryItems.map(item => (
                                        <option key={item.id} value={item.id}>
                                            {item.name} ({item.sku})
                                        </option>
                                    ))}
                                </select>
                                <p className="text-xs text-slate-500 mt-1">Select the broken part you are replacing.</p>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Condition</label>
                                <div className="grid grid-cols-3 gap-3">
                                    <label className={`cursor-pointer border rounded-lg p-3 text-center transition-all ${returnCondition === 'GOOD' ? 'border-emerald-500 bg-emerald-50 text-emerald-700 ring-1 ring-emerald-500' : 'border-slate-200 hover:border-emerald-200'}`}>
                                        <input
                                            type="radio"
                                            name="condition"
                                            value="GOOD"
                                            checked={returnCondition === 'GOOD'}
                                            onChange={() => setReturnCondition('GOOD')}
                                            className="hidden"
                                        />
                                        <span className="block font-bold text-sm">GOOD (Restock)</span>
                                        <span className="text-[10px] text-slate-500">Add back</span>
                                    </label>
                                    <label className={`cursor-pointer border rounded-lg p-3 text-center transition-all ${returnCondition === 'REPAIR' ? 'border-orange-500 bg-orange-50 text-orange-700 ring-1 ring-orange-500' : 'border-slate-200 hover:border-orange-200'}`}>
                                        <input
                                            type="radio"
                                            name="condition"
                                            value="REPAIR"
                                            checked={returnCondition === 'REPAIR'}
                                            onChange={() => setReturnCondition('REPAIR')}
                                            className="hidden"
                                        />
                                        <span className="block font-bold text-sm">REPAIR (Service)</span>
                                        <span className="text-[10px] text-slate-500">To Repair</span>
                                    </label>
                                    <label className={`cursor-pointer border rounded-lg p-3 text-center transition-all ${returnCondition === 'BAD' ? 'border-red-500 bg-red-50 text-red-700 ring-1 ring-red-500' : 'border-slate-200 hover:border-red-200'}`}>
                                        <input
                                            type="radio"
                                            name="condition"
                                            value="BAD"
                                            checked={returnCondition === 'BAD'}
                                            onChange={() => setReturnCondition('BAD')}
                                            className="hidden"
                                        />
                                        <span className="block font-bold text-sm">BAD (Dispose)</span>
                                        <span className="text-[10px] text-slate-500">Log waste</span>
                                    </label>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Quantity</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={returnQuantity}
                                        onChange={(e) => setReturnQuantity(parseInt(e.target.value))}
                                        required
                                        className="w-full rounded-md border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Notes (Optional)</label>
                                <textarea
                                    value={returnNotes}
                                    onChange={(e) => setReturnNotes(e.target.value)}
                                    placeholder="Serial number, damage details, etc."
                                    className="w-full rounded-md border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none h-20 resize-none"
                                />
                            </div>

                            <div className="pt-2 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsReturnModalOpen(false)}
                                    className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-md transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isReturning}
                                    className={`px-4 py-2 text-white font-medium rounded-md transition-all flex items-center ${returnCondition === 'GOOD' ? 'bg-emerald-600 hover:bg-emerald-700' : returnCondition === 'REPAIR' ? 'bg-orange-600 hover:bg-orange-700' : 'bg-red-600 hover:bg-red-700'}`}
                                >
                                    {isReturning ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                    Confirm {returnCondition === 'GOOD' ? 'Restock' : returnCondition === 'REPAIR' ? 'Service' : 'Disposal'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

function TaskCard({ task, onClick, onDelete, className = '' }: { task: Task, onClick: () => void, onDelete: (id: string) => void, className?: string }) {
    return (
        <div className={`bg-white dark:bg-slate-800/80 p-4 rounded-lg shadow-sm border border-slate-100 dark:border-slate-700/50 hover:shadow-md hover:-translate-y-1 transition-all group cursor-pointer flex flex-col backdrop-blur-sm ${className}`} onClick={onClick}>
            <div className="flex justify-between items-start mb-2">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${task.type === 'PROJECT' ? 'bg-purple-100 text-purple-700' :
                    task.type === 'MAINTENANCE' ? 'bg-orange-100 text-orange-700' :
                        'bg-blue-50 text-blue-700'
                    }`}>
                    {task.type}
                </span>
                <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                    <DeleteButton id={task.id} onDelete={onDelete} />
                </div>
            </div>

            <h4 className="font-semibold text-slate-800 mb-1 leading-tight">{task.title}</h4>
            {task.description && <p className="text-xs text-slate-500 line-clamp-2 mb-3 flex-1">{task.description}</p>}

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

            <div className="flex items-center justify-between pt-2 border-t border-slate-50 mt-auto">
                <div className="flex items-center text-xs text-slate-500">
                    <User className="w-3 h-3 mr-1.5 text-slate-400" />
                    {task.assignee?.name?.split(' ')[0] || 'Unassigned'}
                </div>
                <div className="flex items-center gap-2">
                    {task.dueDate && (
                        <div className={`flex items-center text-[10px] font-medium px-1.5 py-0.5 rounded ${new Date(task.dueDate) < new Date() ? 'bg-red-50 text-red-600' : 'bg-slate-50 text-slate-500'
                            }`}>
                            <Calendar className="w-3 h-3 mr-1" />
                            {new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </div>
                    )}
                </div>
            </div>
            {/* Creator info */}
            <div className="flex items-center justify-between pt-1.5 text-[10px] text-slate-400">
                <span>By: {task.createdBy?.name?.split(' ')[0] || 'System'}</span>
                <span>{new Date(task.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
            </div>
        </div>
    )
}
