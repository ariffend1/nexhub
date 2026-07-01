'use client'

import { useState, useEffect } from 'react'
import { Plus, CheckSquare, Calendar, User, X, Trash2, Edit3, Folder, List, LayoutGrid, CalendarRange, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import BoardView from './components/BoardView'
import ListView from './components/ListView'
import CalendarView from './components/CalendarView'
import TaskDetailModal from './components/TaskDetailModal'
import { cn } from '@/lib/utils'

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
    assigneeIds: string[]
    createdBy?: { id: string, name: string }
    checklists: ChecklistItem[]
    PartRequest?: PartRequest[]
    spaceId?: string
    listId?: string
}

interface TaskList {
    id: string
    name: string
    color: string
    spaceId: string
    order: number
}

interface Space {
    id: string
    name: string
    color: string
    icon: string
    order: number
    lists: TaskList[]
}

export default function TasksPage() {
    const { data: session, status } = useSession()
    const router = useRouter()

    // Space & List states
    const [spaces, setSpaces] = useState<Space[]>([])
    const [selectedSpaceId, setSelectedSpaceId] = useState<string | null>(null)
    const [selectedListId, setSelectedListId] = useState<string | null>(null)
    const [expandedSpaces, setExpandedSpaces] = useState<Record<string, boolean>>({})

    // Add Space & List states
    const [showAddSpace, setShowAddSpace] = useState(false)
    const [newSpaceName, setNewSpaceName] = useState('')
    const [showAddListForSpace, setShowAddListForSpace] = useState<string | null>(null)
    const [newListName, setNewListName] = useState('')

    // Inline edit states
    const [editingSpaceId, setEditingSpaceId] = useState<string | null>(null)
    const [editingSpaceName, setEditingSpaceName] = useState('')
    const [editingListId, setEditingListId] = useState<string | null>(null)
    const [editingListName, setEditingListName] = useState('')

    // Core Tasks & View states
    const [tasks, setTasks] = useState<Task[]>([])
    const [users, setUsers] = useState<{ id: string; name: string }[]>([])
    const [loading, setLoading] = useState(true)
    const [viewMode, setViewMode] = useState<'board' | 'list' | 'calendar'>('board')
    const [selectedTask, setSelectedTask] = useState<Task | null>(null)
    const [filterType, setFilterType] = useState('ALL')

    // Access control
    const userRole = session?.user?.role || 'EMPLOYEE'
    const isAllowed = ['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(userRole)

    // Load spaces, tasks, and users
    useEffect(() => {
        if (status === 'authenticated') {
            if (!isAllowed) {
                setLoading(false)
                return
            }
            fetchSpaces()
            fetchUsers()
        }
    }, [status, session])

    // Load tasks whenever filters or lists change
    useEffect(() => {
        if (status === 'authenticated' && isAllowed) {
            fetchTasks()
        }
    }, [selectedSpaceId, selectedListId, isAllowed])

    async function fetchSpaces() {
        try {
            const res = await fetch('/api/spaces')
            if (res.ok) {
                const data = await res.json()
                setSpaces(data)
                // Expand the first space by default if none is expanded
                if (data.length > 0 && Object.keys(expandedSpaces).length === 0) {
                    setExpandedSpaces({ [data[0].id]: true })
                }
            }
        } catch (err) {
            console.error('Failed to fetch spaces:', err)
        }
    }

    async function fetchUsers() {
        try {
            const res = await fetch('/api/users')
            if (res.ok) {
                const data = await res.json()
                setUsers(Array.isArray(data) ? data : [])
            }
        } catch (err) {
            console.error('Failed to fetch users:', err)
        }
    }

    async function fetchTasks() {
        setLoading(true)
        try {
            let url = '/api/tasks'
            const params: string[] = []
            if (selectedListId) {
                params.push(`listId=${selectedListId}`)
            } else if (selectedSpaceId) {
                params.push(`spaceId=${selectedSpaceId}`)
            }
            if (params.length > 0) {
                url += `?${params.join('&')}`
            }

            const res = await fetch(url)
            if (res.ok) {
                const data = await res.json()
                setTasks(Array.isArray(data) ? data : [])
            }
        } catch (err) {
            console.error('Failed to fetch tasks:', err)
        } finally {
            setLoading(false)
        }
    }

    // Space CRUD handlers
    const handleAddSpace = async () => {
        if (!newSpaceName.trim()) return
        try {
            const res = await fetch('/api/spaces', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: newSpaceName.trim(), color: '#6366F1', icon: '📁' })
            })
            if (res.ok) {
                const created = await res.json()
                setSpaces(prev => [...prev, created])
                setExpandedSpaces(prev => ({ ...prev, [created.id]: true }))
                setNewSpaceName('')
                setShowAddSpace(false)
                toast.success('Space created successfully')
            }
        } catch (err) {
            console.error('Failed to add space:', err)
            toast.error('Failed to create space')
        }
    }

    const handleSaveSpaceName = async (spaceId: string) => {
        if (!editingSpaceName.trim()) return
        try {
            const res = await fetch('/api/spaces', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: spaceId, name: editingSpaceName.trim() })
            })
            if (res.ok) {
                const updated = await res.json()
                setSpaces(prev => prev.map(s => s.id === spaceId ? { ...s, name: updated.name } : s))
                setEditingSpaceId(null)
                toast.success('Space renamed')
            }
        } catch (err) {
            console.error('Failed to rename space:', err)
        }
    }

    const handleDeleteSpace = async (e: React.MouseEvent, spaceId: string, name: string) => {
        e.stopPropagation()
        if (!confirm(`Are you sure you want to delete Space "${name}"? All lists and tasks inside will be deleted.`)) return
        try {
            const res = await fetch(`/api/spaces?id=${spaceId}`, { method: 'DELETE' })
            if (res.ok) {
                setSpaces(prev => prev.filter(s => s.id !== spaceId))
                if (selectedSpaceId === spaceId) {
                    setSelectedSpaceId(null)
                    setSelectedListId(null)
                }
                toast.success('Space deleted')
            }
        } catch (err) {
            console.error('Failed to delete space:', err)
        }
    }

    // List CRUD handlers
    const handleAddList = async (spaceId: string) => {
        if (!newListName.trim()) return
        try {
            const res = await fetch('/api/lists', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: newListName.trim(), spaceId, color: '#3B82F6' })
            })
            if (res.ok) {
                const created = await res.json()
                setSpaces(prev => prev.map(s => s.id === spaceId ? { ...s, lists: [...(s.lists || []), created] } : s))
                setNewListName('')
                setShowAddListForSpace(null)
                toast.success('List created successfully')
            }
        } catch (err) {
            console.error('Failed to add list:', err)
            toast.error('Failed to create list')
        }
    }

    const handleSaveListName = async (listId: string, spaceId: string) => {
        if (!editingListName.trim()) return
        try {
            const res = await fetch('/api/lists', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: listId, name: editingListName.trim() })
            })
            if (res.ok) {
                const updated = await res.json()
                setSpaces(prev => prev.map(s => {
                    if (s.id === spaceId) {
                        return {
                            ...s,
                            lists: s.lists.map(l => l.id === listId ? { ...l, name: updated.name } : l)
                        }
                    }
                    return s
                }))
                setEditingListId(null)
                toast.success('List renamed')
            }
        } catch (err) {
            console.error('Failed to rename list:', err)
        }
    }

    const handleDeleteList = async (e: React.MouseEvent, spaceId: string, listId: string, name: string) => {
        e.stopPropagation()
        if (!confirm(`Are you sure you want to delete List "${name}"?`)) return
        try {
            const res = await fetch(`/api/lists?id=${listId}`, { method: 'DELETE' })
            if (res.ok) {
                setSpaces(prev => prev.map(s => {
                    if (s.id === spaceId) {
                        return { ...s, lists: s.lists.filter(l => l.id !== listId) }
                    }
                    return s
                }))
                if (selectedListId === listId) {
                    setSelectedListId(null)
                }
                toast.success('List deleted')
            }
        } catch (err) {
            console.error('Failed to delete list:', err)
        }
    }

    // Task CRUD callbacks
    const handleAddTask = async (title: string, status: string) => {
        let spaceId = selectedSpaceId
        let listId = selectedListId

        // Fallback to first available Space and List if none is selected
        if (!spaceId && spaces.length > 0) {
            spaceId = spaces[0].id
            if (spaces[0].lists && spaces[0].lists.length > 0) {
                listId = spaces[0].lists[0].id
            }
        }

        try {
            const res = await fetch('/api/tasks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title,
                    status,
                    type: 'TODO',
                    priority: 'MEDIUM',
                    spaceId,
                    listId
                })
            })
            if (res.ok) {
                const newTask = await res.json()
                // Format newTask to match interface details if needed
                newTask.checklists = newTask.checklists || []
                newTask.PartRequest = newTask.PartRequest || []
                setTasks(prev => [newTask, ...prev])
                toast.success('Task created successfully')
            } else {
                const err = await res.json()
                toast.error(err.error || 'Failed to create task')
            }
        } catch (err) {
            console.error('Failed to add task:', err)
        }
    }

    const handleCreateNewBlankTask = async () => {
        let spaceId = selectedSpaceId
        let listId = selectedListId

        if (!spaceId && spaces.length > 0) {
            spaceId = spaces[0].id
            if (spaces[0].lists && spaces[0].lists.length > 0) {
                listId = spaces[0].lists[0].id
            }
        }

        try {
            const res = await fetch('/api/tasks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: 'Untitled Task',
                    status: 'TODO',
                    type: 'TODO',
                    priority: 'MEDIUM',
                    spaceId,
                    listId
                })
            })
            if (res.ok) {
                const newTask = await res.json()
                newTask.checklists = newTask.checklists || []
                newTask.PartRequest = newTask.PartRequest || []
                setTasks(prev => [newTask, ...prev])
                setSelectedTask(newTask)
                toast.success('New task created')
            }
        } catch (err) {
            console.error('Failed to create blank task:', err)
        }
    }

    const handleUpdateTaskStatus = async (taskId: string, newStatus: string) => {
        try {
            // Optimistic update
            setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t))
            const res = await fetch('/api/tasks', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: taskId, status: newStatus })
            })
            if (!res.ok) {
                fetchTasks()
                toast.error('Failed to update status')
            }
        } catch (err) {
            console.error('Failed to update task status:', err)
            fetchTasks()
        }
    }

    const handleDeleteTask = async (taskId: string) => {
        if (!confirm('Are you sure you want to delete this task?')) return
        try {
            const res = await fetch(`/api/tasks?id=${taskId}`, { method: 'DELETE' })
            if (res.ok) {
                setTasks(prev => prev.filter(t => t.id !== taskId))
                toast.success('Task deleted')
            }
        } catch (err) {
            console.error('Failed to delete task:', err)
        }
    }

    const handleModalUpdateTask = (updatedTask: Task) => {
        setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t))
        setSelectedTask(updatedTask)
    }

    // Filtering logic
    const displayedTasks = filterType === 'ALL' 
        ? tasks 
        : tasks.filter(t => t.type === filterType)

    // Render access denied for regular employees/technicians
    if (status === 'authenticated' && !isAllowed) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[75vh] px-4">
                <div className="bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-slate-800 rounded-3xl p-8 max-w-md w-full text-center shadow-xl backdrop-blur-md">
                    <div className="h-16 w-16 bg-red-100 dark:bg-red-950/30 rounded-full flex items-center justify-center mx-auto mb-6 text-red-600 dark:text-red-400">
                        <Lock size={32} />
                    </div>
                    <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-2">
                        Access Restricted
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                        Only Managers, Administrators, or Super Admins are allowed to access the Tasks Manager page.
                    </p>
                    <button
                        onClick={() => router.push('/dashboard')}
                        className="w-full rounded-xl bg-blue-600 text-white font-bold py-2.5 hover:bg-blue-750 transition-all shadow-sm"
                    >
                        Back to Dashboard
                    </button>
                </div>
            </div>
        )
    }

    if (loading && status === 'loading') {
        return (
            <div className="h-[75vh] flex items-center justify-center">
                <div className="flex flex-col items-center gap-3">
                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
                    <span className="text-xs font-semibold text-slate-400">Loading Task Manager...</span>
                </div>
            </div>
        )
    }

    return (
        <div className="h-[calc(100vh-6.5rem)] flex gap-6 overflow-hidden">
            {/* Spaces/Lists Sidebar (ClickHub style) */}
            <div className="w-64 bg-slate-50/50 dark:bg-[#111317]/50 border border-slate-200/60 dark:border-slate-800/80 rounded-2xl flex flex-col overflow-hidden backdrop-blur-md shadow-3xs">
                {/* Sidebar Header */}
                <div className="p-4 border-b border-slate-200/60 dark:border-slate-800/80 flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-450 dark:text-slate-500">
                        Spaces
                    </span>
                    <button 
                        onClick={() => setShowAddSpace(!showAddSpace)}
                        className="rounded-md p-1 hover:bg-slate-200 dark:hover:bg-slate-800/60 text-slate-500 hover:text-slate-800 dark:hover:text-slate-100 transition-colors"
                        title="Create Space"
                    >
                        <Plus size={16} />
                    </button>
                </div>

                {/* Spaces Scroll Area */}
                <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
                    {/* All Tasks quick link */}
                    <button
                        onClick={() => { setSelectedSpaceId(null); setSelectedListId(null) }}
                        className={cn(
                            "w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold transition-all duration-150",
                            (!selectedSpaceId && !selectedListId) 
                                ? "bg-blue-600 text-white shadow-2xs" 
                                : "text-slate-655 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-800/30"
                        )}
                    >
                        <CheckSquare size={14} />
                        <span>All Tasks</span>
                    </button>

                    <div className="h-px bg-slate-200/60 dark:bg-slate-800/80 my-2" />

                    {/* Inline Add Space Form */}
                    {showAddSpace && (
                        <div className="p-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900/60 space-y-2 animate-in fade-in duration-150">
                            <input
                                autoFocus
                                value={newSpaceName}
                                onChange={e => setNewSpaceName(e.target.value)}
                                onKeyDown={e => {
                                    if (e.key === 'Enter') handleAddSpace()
                                    if (e.key === 'Escape') { setShowAddSpace(false); setNewSpaceName('') }
                                }}
                                placeholder="Space name..."
                                className="w-full bg-transparent text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 focus:border-blue-500 focus:ring-0 outline-none"
                            />
                            <div className="flex justify-end gap-1.5">
                                <button
                                    onClick={() => { setShowAddSpace(false); setNewSpaceName('') }}
                                    className="text-[10px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-100 px-2 py-1"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleAddSpace}
                                    className="text-[10px] font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-2.5 py-1 shadow-3xs"
                                >
                                    Save
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Spaces Tree list */}
                    {spaces.map(space => {
                        const isExpanded = !!expandedSpaces[space.id]
                        const isSpaceSelected = selectedSpaceId === space.id && !selectedListId

                        return (
                            <div key={space.id} className="space-y-1">
                                {/* Space Header Link */}
                                <div 
                                    onClick={() => {
                                        setSelectedSpaceId(space.id)
                                        setSelectedListId(null)
                                        setExpandedSpaces(prev => ({ ...prev, [space.id]: !prev[space.id] }))
                                    }}
                                    className={cn(
                                        "group flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold cursor-pointer transition-all duration-150",
                                        isSpaceSelected 
                                            ? "bg-slate-200/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-l-2 border-blue-500" 
                                            : "text-slate-655 dark:text-slate-400 hover:bg-slate-200/40 dark:hover:bg-slate-800/20"
                                    )}
                                >
                                    <div className="flex items-center gap-2 truncate flex-1">
                                        <span className="text-sm">{space.icon}</span>
                                        {editingSpaceId === space.id ? (
                                            <input
                                                autoFocus
                                                value={editingSpaceName}
                                                onChange={e => setEditingSpaceName(e.target.value)}
                                                onClick={e => e.stopPropagation()}
                                                onBlur={() => handleSaveSpaceName(space.id)}
                                                onKeyDown={e => {
                                                    if (e.key === 'Enter') handleSaveSpaceName(space.id)
                                                    if (e.key === 'Escape') setEditingSpaceId(null)
                                                }}
                                                className="bg-transparent border-b border-blue-500 outline-none w-full"
                                            />
                                        ) : (
                                            <span className="truncate">{space.name}</span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                                        <button 
                                            onClick={() => { setEditingSpaceId(space.id); setEditingSpaceName(space.name) }}
                                            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-650"
                                        >
                                            <Edit3 size={11} />
                                        </button>
                                        <button 
                                            onClick={e => handleDeleteSpace(e, space.id, space.name)}
                                            className="p-1 rounded hover:bg-red-500/10 text-slate-400 hover:text-red-500"
                                        >
                                            <Trash2 size={11} />
                                        </button>
                                    </div>
                                </div>

                                {/* Lists inside Space */}
                                {isExpanded && (
                                    <div className="ml-5 border-l border-slate-200/60 dark:border-slate-800/80 pl-2 space-y-1">
                                        {space.lists?.map(list => {
                                            const isListSelected = selectedListId === list.id

                                            return (
                                                <div
                                                    key={list.id}
                                                    onClick={() => {
                                                        setSelectedSpaceId(space.id)
                                                        setSelectedListId(list.id)
                                                    }}
                                                    className={cn(
                                                        "group/list flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition-all duration-150",
                                                        isListSelected
                                                            ? "bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 font-extrabold"
                                                            : "text-slate-500 dark:text-slate-450 hover:bg-slate-200/30 dark:hover:bg-slate-800/10"
                                                    )}
                                                >
                                                    <div className="flex items-center gap-2 truncate flex-1">
                                                        <div className="h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: list.color }} />
                                                        {editingListId === list.id ? (
                                                            <input
                                                                autoFocus
                                                                value={editingListName}
                                                                onChange={e => setEditingListName(e.target.value)}
                                                                onClick={e => e.stopPropagation()}
                                                                onBlur={() => handleSaveListName(list.id, space.id)}
                                                                onKeyDown={e => {
                                                                    if (e.key === 'Enter') handleSaveListName(list.id, space.id)
                                                                    if (e.key === 'Escape') setEditingListId(null)
                                                                }}
                                                                className="bg-transparent border-b border-blue-500 outline-none w-full"
                                                            />
                                                        ) : (
                                                            <span className="truncate">{list.name}</span>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-1 opacity-0 group-hover/list:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                                                        <button 
                                                            onClick={() => { setEditingListId(list.id); setEditingListName(list.name) }}
                                                            className="p-0.5 rounded hover:bg-slate-250 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-650"
                                                        >
                                                            <Edit3 size={10} />
                                                        </button>
                                                        <button 
                                                            onClick={e => handleDeleteList(e, space.id, list.id, list.name)}
                                                            className="p-0.5 rounded hover:bg-red-500/10 text-slate-400 hover:text-red-500"
                                                        >
                                                            <Trash2 size={10} />
                                                        </button>
                                                    </div>
                                                </div>
                                            )
                                        })}

                                        {/* Inline Add List Form */}
                                        {showAddListForSpace === space.id ? (
                                            <div className="p-1.5 border border-slate-250 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900/40 space-y-1.5">
                                                <input
                                                    autoFocus
                                                    value={newListName}
                                                    onChange={e => setNewListName(e.target.value)}
                                                    onKeyDown={e => {
                                                        if (e.key === 'Enter') handleAddList(space.id)
                                                        if (e.key === 'Escape') { setShowAddListForSpace(null); setNewListName('') }
                                                    }}
                                                    placeholder="List name..."
                                                    className="w-full bg-transparent text-[11px] text-slate-800 dark:text-slate-100 placeholder-slate-450 border border-slate-200 dark:border-slate-800 rounded-md px-2 py-1 focus:border-blue-500 outline-none"
                                                />
                                                <div className="flex justify-end gap-1">
                                                    <button
                                                        onClick={() => { setShowAddListForSpace(null); setNewListName('') }}
                                                        className="text-[9px] font-bold text-slate-500 hover:text-slate-800 px-1.5 py-0.5"
                                                    >
                                                        Cancel
                                                    </button>
                                                    <button
                                                        onClick={() => handleAddList(space.id)}
                                                        className="text-[9px] font-bold bg-blue-600 text-white rounded px-2 py-0.5"
                                                    >
                                                        Save
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <button
                                                onClick={() => setShowAddListForSpace(space.id)}
                                                className="w-full flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-400 hover:text-blue-500 dark:hover:text-blue-450 transition-colors"
                                            >
                                                <Plus size={11} /> Add List
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
            </div>

            {/* Main Task Dashboard Panel */}
            <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/20 dark:bg-slate-950/10 border border-slate-250/50 dark:border-slate-800/80 rounded-2xl p-6 shadow-3xs backdrop-blur-md">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4 border-b border-slate-100 dark:border-slate-800/60 pb-5">
                    <div>
                        <h2 className="text-xl font-extrabold text-slate-850 dark:text-slate-100 tracking-tight flex items-center gap-2">
                            {selectedListId ? (
                                <>
                                    <List size={20} className="text-slate-400" />
                                    {spaces.flatMap(s => s.lists || []).find(l => l.id === selectedListId)?.name || 'TaskList'}
                                </>
                            ) : selectedSpaceId ? (
                                <>
                                    <Folder size={20} className="text-slate-400" />
                                    {spaces.find(s => s.id === selectedSpaceId)?.name || 'Space'}
                                </>
                            ) : (
                                <>
                                    <CheckSquare size={20} className="text-slate-400" />
                                    All Tasks
                                </>
                            )}
                        </h2>
                        <p className="text-xs text-slate-400 font-semibold mt-1">
                            {selectedListId ? 'Viewing tasks in selected task list' : selectedSpaceId ? 'Viewing tasks in selected space' : 'Viewing all tasks across all spaces'}
                        </p>
                    </div>

                    {/* View selectors & Creation tools */}
                    <div className="flex flex-col sm:flex-row items-center gap-3">
                        {/* Type Filters */}
                        <div className="flex bg-slate-100 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/80 p-0.5 rounded-xl">
                            {['ALL', 'TODO', 'PROJECT', 'MAINTENANCE'].map(type => (
                                <button
                                    key={type}
                                    onClick={() => setFilterType(type)}
                                    className={cn(
                                        "px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-150",
                                        filterType === type 
                                            ? "bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-3xs" 
                                            : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                                    )}
                                >
                                    {type === 'ALL' ? 'All' : type.charAt(0) + type.slice(1).toLowerCase()}
                                </button>
                            ))}
                        </div>

                        {/* Layout Selectors */}
                        <div className="flex bg-slate-100 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/80 p-0.5 rounded-xl">
                            <button
                                onClick={() => setViewMode('board')}
                                className={cn(
                                    "p-1.5 rounded-lg transition-all",
                                    viewMode === 'board' ? "bg-white dark:bg-blue-600 text-slate-800 dark:text-white shadow-3xs" : "text-slate-500 hover:text-slate-800"
                                )}
                                title="Board View"
                            >
                                <LayoutGrid size={15} />
                            </button>
                            <button
                                onClick={() => setViewMode('list')}
                                className={cn(
                                    "p-1.5 rounded-lg transition-all",
                                    viewMode === 'list' ? "bg-white dark:bg-blue-600 text-slate-800 dark:text-white shadow-3xs" : "text-slate-500 hover:text-slate-800"
                                )}
                                title="List View"
                            >
                                <List size={15} />
                            </button>
                            <button
                                onClick={() => setViewMode('calendar')}
                                className={cn(
                                    "p-1.5 rounded-lg transition-all",
                                    viewMode === 'calendar' ? "bg-white dark:bg-blue-600 text-slate-800 dark:text-white shadow-3xs" : "text-slate-500 hover:text-slate-800"
                                )}
                                title="Calendar View"
                            >
                                <CalendarRange size={15} />
                            </button>
                        </div>

                        {/* New Task Button */}
                        <button
                            onClick={handleCreateNewBlankTask}
                            className="flex items-center gap-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold px-4 py-2 hover:bg-blue-700 transition-all hover:scale-[1.01] shadow-2xs"
                        >
                            <Plus size={14} /> New Task
                        </button>
                    </div>
                </div>

                {/* Dynamic View Panels */}
                <div className="flex-1 overflow-hidden">
                    {loading ? (
                        <div className="h-full flex items-center justify-center">
                            <div className="flex flex-col items-center gap-2">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
                                <span className="text-xs text-slate-400 font-semibold">Updating tasks list...</span>
                            </div>
                        </div>
                    ) : viewMode === 'board' ? (
                        <BoardView
                            tasks={displayedTasks}
                            onSelectTask={setSelectedTask}
                            onUpdateStatus={handleUpdateTaskStatus}
                            onDeleteTask={handleDeleteTask}
                            onAddTask={handleAddTask}
                            isEditable={true}
                        />
                    ) : viewMode === 'list' ? (
                        <ListView
                            tasks={displayedTasks}
                            onSelectTask={setSelectedTask}
                            onUpdateStatus={handleUpdateTaskStatus}
                            onDeleteTask={handleDeleteTask}
                            isEditable={true}
                        />
                    ) : (
                        <CalendarView
                            tasks={displayedTasks}
                            onSelectTask={setSelectedTask}
                        />
                    )}
                </div>
            </div>

            {/* Task Detail Modal */}
            {selectedTask && (
                <TaskDetailModal
                    task={selectedTask}
                    onClose={() => setSelectedTask(null)}
                    onUpdateTask={handleModalUpdateTask}
                    onDeleteTask={handleDeleteTask}
                    users={users}
                    isEditable={true}
                />
            )}
        </div>
    )
}
