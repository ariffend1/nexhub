'use client'

import { useState, useEffect } from 'react'
import { X, Calendar, AlertCircle, Trash2, Plus, CheckSquare, Wrench, User, FileText, Package, List } from 'lucide-react'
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
    assigneeIds: string[]
    createdBy?: { id: string, name: string }
    checklists: ChecklistItem[]
    PartRequest?: PartRequest[]
    spaceId?: string
    listId?: string
}

interface InventoryItem {
    id: string
    name: string
    sku: string
    quantity: number
    unit: string
}

interface TaskDetailModalProps {
    task: Task
    onClose: () => void
    onUpdateTask: (updatedTask: Task) => void
    onDeleteTask: (taskId: string) => void
    users: { id: string, name: string }[]
    isEditable: boolean
}

const STATUS_OPTIONS = [
    { value: 'TODO', label: 'To Do', color: 'bg-slate-100 text-slate-800 dark:bg-slate-800/80 dark:text-slate-200', dotColor: 'bg-slate-400' },
    { value: 'IN_PROGRESS', label: 'In Progress', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300', dotColor: 'bg-blue-500' },
    { value: 'REVIEW', label: 'Review', color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300', dotColor: 'bg-purple-500' },
    { value: 'DONE', label: 'Done', color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300', dotColor: 'bg-emerald-500' }
]

const PRIORITY_OPTIONS = [
    { value: 'CRITICAL', label: 'Critical', color: 'text-red-600 dark:text-red-400', bg: 'bg-red-50 dark:bg-red-950/30' },
    { value: 'HIGH', label: 'High', color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-50 dark:bg-orange-950/30' },
    { value: 'MEDIUM', label: 'Medium', color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-950/30' },
    { value: 'LOW', label: 'Low', color: 'text-slate-600 dark:text-slate-400', bg: 'bg-slate-50 dark:bg-slate-900/30' }
]

const TYPE_OPTIONS = [
    { value: 'MAINTENANCE', label: 'Maintenance' },
    { value: 'PROJECT', label: 'Project' },
    { value: 'TODO', label: 'To Do' }
]

export default function TaskDetailModal({ task, onClose, onUpdateTask, onDeleteTask, users, isEditable }: TaskDetailModalProps) {
    const [editingTitle, setEditingTitle] = useState(false)
    const [titleInput, setTitleInput] = useState(task.title)
    const [editingDesc, setEditingDesc] = useState(false)
    const [descInput, setDescInput] = useState(task.description || '')
    
    // Checklist state
    const [newChecklistText, setNewChecklistText] = useState('')
    const [addingChecklist, setAddingChecklist] = useState(false)

    // Inventory & Part Request state
    const [inventory, setInventory] = useState<InventoryItem[]>([])
    const [selectedInventoryId, setSelectedInventoryId] = useState('')
    const [partQuantity, setPartQuantity] = useState(1)
    const [loadingInventory, setLoadingInventory] = useState(false)
    const [partsError, setPartsError] = useState('')
    const [allocatingPart, setAllocatingPart] = useState(false)

    // Load inventory lists
    useEffect(() => {
        const fetchInventory = async () => {
            setLoadingInventory(true)
            try {
                const res = await fetch('/api/inventory')
                if (res.ok) {
                    const data = await res.json()
                    // only verified inventory
                    setInventory(data.filter((item: any) => item.isVerified))
                }
            } catch (err) {
                console.error('Failed to load inventory:', err)
            } finally {
                setLoadingInventory(false)
            }
        }
        fetchInventory()
    }, [])

    // Synchronize title/desc states when task changes
    useEffect(() => {
        setTitleInput(task.title)
        setDescInput(task.description || '')
    }, [task])

    const handleSaveTitle = async () => {
        if (!titleInput.trim() || titleInput === task.title) {
            setEditingTitle(false)
            return
        }
        try {
            const res = await fetch('/api/tasks', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: task.id, title: titleInput.trim() })
            })
            if (res.ok) {
                const updated = await res.json()
                onUpdateTask(updated)
            }
        } catch (err) {
            console.error('Error saving title:', err)
        } finally {
            setEditingTitle(false)
        }
    }

    const handleSaveDesc = async () => {
        if (descInput === (task.description || '')) {
            setEditingDesc(false)
            return
        }
        try {
            const res = await fetch('/api/tasks', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: task.id, description: descInput.trim() })
            })
            if (res.ok) {
                const updated = await res.json()
                onUpdateTask(updated)
            }
        } catch (err) {
            console.error('Error saving description:', err)
        } finally {
            setEditingDesc(false)
        }
    }

    const handleUpdateStatus = async (status: string) => {
        try {
            const res = await fetch('/api/tasks', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: task.id, status })
            })
            if (res.ok) {
                const updated = await res.json()
                onUpdateTask(updated)
            }
        } catch (err) {
            console.error('Error updating status:', err)
        }
    }

    const handleUpdatePriority = async (priority: string) => {
        try {
            const res = await fetch('/api/tasks', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: task.id, priority })
            })
            if (res.ok) {
                const updated = await res.json()
                onUpdateTask(updated)
            }
        } catch (err) {
            console.error('Error updating priority:', err)
        }
    }

    const handleUpdateType = async (type: string) => {
        try {
            const res = await fetch('/api/tasks', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: task.id, type })
            })
            if (res.ok) {
                const updated = await res.json()
                onUpdateTask(updated)
            }
        } catch (err) {
            console.error('Error updating type:', err)
        }
    }

    const handleUpdateAssignees = async (newAssigneeIds: string[]) => {
        try {
            const res = await fetch('/api/tasks', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: task.id,
                    assigneeId: newAssigneeIds[0] || null,
                    assigneeIds: newAssigneeIds
                })
            })
            if (res.ok) {
                const updated = await res.json()
                onUpdateTask(updated)
            }
        } catch (err) {
            console.error('Error updating assignees:', err)
        }
    }

    const handleUpdateDueDate = async (dueDate: string) => {
        try {
            const res = await fetch('/api/tasks', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: task.id, dueDate: dueDate || null })
            })
            if (res.ok) {
                const updated = await res.json()
                onUpdateTask(updated)
            }
        } catch (err) {
            console.error('Error updating due date:', err)
        }
    }

    // Checklist functions
    const handleToggleChecklist = async (checklistId: string, isCompleted: boolean) => {
        try {
            const res = await fetch('/api/tasks', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ checklistId, isCompleted })
            })
            if (res.ok) {
                const updatedItem = await res.json()
                const updatedChecklists = task.checklists.map(c => 
                    c.id === checklistId ? { ...c, isCompleted: updatedItem.isCompleted } : c
                )
                onUpdateTask({ ...task, checklists: updatedChecklists })
            }
        } catch (err) {
            console.error('Error toggling checklist item:', err)
        }
    }

    const handleAddChecklist = async () => {
        if (!newChecklistText.trim()) return
        try {
            const res = await fetch('/api/tasks', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: task.id,
                    checklists: [{ content: newChecklistText.trim(), isCompleted: false }]
                })
            })
            if (res.ok) {
                const updated = await res.json()
                onUpdateTask(updated)
                setNewChecklistText('')
                setAddingChecklist(false)
            }
        } catch (err) {
            console.error('Error adding checklist item:', err)
        }
    }

    const handleDeleteChecklist = async (checklistId: string) => {
        try {
            const res = await fetch('/api/tasks', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'DELETE_CHECKLIST_ITEM', checklistId })
            })
            if (res.ok) {
                const updatedChecklists = task.checklists.filter(c => c.id !== checklistId)
                onUpdateTask({ ...task, checklists: updatedChecklists })
            }
        } catch (err) {
            console.error('Error deleting checklist item:', err)
        }
    }

    // Spare parts allocation functions
    const handleAllocatePart = async () => {
        if (!selectedInventoryId || partQuantity <= 0) return
        setPartsError('')
        setAllocatingPart(true)
        try {
            const res = await fetch('/api/part-requests', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    taskId: task.id,
                    inventoryId: selectedInventoryId,
                    quantity: partQuantity
                })
            })
            const data = await res.json()
            if (res.ok) {
                // Fetch the updated task list to display parts
                const refreshedRes = await fetch(`/api/tasks?spaceId=${task.spaceId || ''}&listId=${task.listId || ''}`)
                if (refreshedRes.ok) {
                    const tasksList = await refreshedRes.json()
                    const updatedTask = tasksList.find((t: any) => t.id === task.id)
                    if (updatedTask) {
                        onUpdateTask(updatedTask)
                    }
                }
                setSelectedInventoryId('')
                setPartQuantity(1)
            } else {
                setPartsError(data.error || 'Failed to allocate spare parts')
            }
        } catch (err) {
            console.error('Error allocating parts:', err)
            setPartsError('An error occurred. Please try again.')
        } finally {
            setAllocatingPart(false)
        }
    }

    const completedChecklistCount = task.checklists.filter(c => c.isCompleted).length
    const totalChecklistCount = task.checklists.length

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in" onClick={onClose}>
            <div 
                className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#15181f] shadow-2xl overflow-hidden animate-slide-up"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 px-6 py-4">
                    <div className="flex items-center gap-3">
                        <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            Task Detail
                        </span>
                        <span className="text-xs text-slate-400 font-semibold">
                            #{task.id.substring(0, 8)}...
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        {isEditable && (
                            <button 
                                onClick={() => { onDeleteTask(task.id); onClose() }} 
                                className="rounded-lg p-2 text-slate-400 hover:bg-red-500/10 hover:text-red-500 transition-colors"
                                title="Delete task"
                            >
                                <Trash2 size={16} />
                            </button>
                        )}
                        <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-100 transition-colors">
                            <X size={18} />
                        </button>
                    </div>
                </div>

                {/* Content body */}
                <div className="flex-1 overflow-y-auto p-6 flex flex-col lg:flex-row gap-6">
                    {/* Left: Main info */}
                    <div className="flex-1 space-y-6">
                        {/* Title */}
                        <div>
                            {editingTitle && isEditable ? (
                                <input
                                    autoFocus
                                    value={titleInput}
                                    onChange={e => setTitleInput(e.target.value)}
                                    onBlur={handleSaveTitle}
                                    onKeyDown={e => {
                                        if (e.key === 'Enter') handleSaveTitle()
                                        if (e.key === 'Escape') { setTitleInput(task.title); setEditingTitle(false) }
                                    }}
                                    className="w-full bg-transparent text-xl font-bold text-slate-800 dark:text-slate-100 outline-none border-b border-blue-500 pb-1 focus:ring-0"
                                />
                            ) : (
                                <h2 
                                    onClick={() => isEditable && setEditingTitle(true)} 
                                    className={cn(
                                        "text-xl font-bold text-slate-800 dark:text-slate-100 leading-snug",
                                        isEditable && "hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                                    )}
                                >
                                    {task.title}
                                </h2>
                            )}
                        </div>

                        {/* Description */}
                        <div className="space-y-2">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                <FileText size={13} /> Description
                            </div>
                            {editingDesc && isEditable ? (
                                <div className="space-y-2">
                                    <textarea
                                        autoFocus
                                        value={descInput}
                                        onChange={e => setDescInput(e.target.value)}
                                        rows={4}
                                        className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-3 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 transition-all"
                                        placeholder="Add description..."
                                    />
                                    <div className="flex gap-2 justify-end">
                                        <button 
                                            onClick={() => { setDescInput(task.description || ''); setEditingDesc(false) }}
                                            className="rounded-lg px-3 py-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-100 transition-colors"
                                        >
                                            Cancel
                                        </button>
                                        <button 
                                            onClick={handleSaveDesc}
                                            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 transition-colors shadow-2xs"
                                        >
                                            Save
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div 
                                    onClick={() => isEditable && setEditingDesc(true)} 
                                    className={cn(
                                        "text-sm text-slate-600 dark:text-slate-350 rounded-xl p-3.5 bg-slate-50/50 dark:bg-slate-900/20 border border-slate-200/40 dark:border-slate-800/40 leading-relaxed whitespace-pre-wrap",
                                        isEditable && "hover:bg-slate-100/50 dark:hover:bg-slate-800/20 cursor-pointer hover:border-slate-200 dark:hover:border-slate-800"
                                    )}
                                >
                                    {task.description || (isEditable ? 'Click to add description...' : 'No description')}
                                </div>
                            )}
                        </div>

                        {/* Checklist */}
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                    <CheckSquare size={13} /> Checklists 
                                    {totalChecklistCount > 0 && (
                                        <span className="ml-1 text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded-md font-bold">
                                            {completedChecklistCount}/{totalChecklistCount}
                                        </span>
                                    )}
                                </div>
                                {isEditable && !addingChecklist && (
                                    <button 
                                        onClick={() => setAddingChecklist(true)} 
                                        className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 flex items-center gap-0.5"
                                    >
                                        <Plus size={13} /> Add Item
                                    </button>
                                )}
                            </div>

                            {totalChecklistCount > 0 && (
                                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800/80 overflow-hidden">
                                    <div 
                                        className="h-full bg-emerald-500 transition-all duration-300"
                                        style={{ width: `${(completedChecklistCount / totalChecklistCount) * 100}%` }}
                                    />
                                </div>
                            )}

                            <div className="space-y-1.5">
                                {task.checklists.map(item => (
                                    <div key={item.id} className="group flex items-center gap-3 rounded-xl px-3 py-2 bg-slate-50/40 dark:bg-slate-900/10 border border-slate-200/30 dark:border-slate-850/50 hover:bg-slate-50 dark:hover:bg-slate-900/35 transition-colors">
                                        <button
                                            disabled={!isEditable}
                                            onClick={() => handleToggleChecklist(item.id, !item.isCompleted)}
                                            className={cn(
                                                "flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition-all duration-150 shadow-3xs",
                                                item.isCompleted 
                                                    ? "border-emerald-500 bg-emerald-500 text-white" 
                                                    : "border-slate-350 dark:border-slate-700 hover:border-emerald-500"
                                            )}
                                        >
                                            {item.isCompleted && (
                                                <svg className="h-2.5 w-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3.5}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                                </svg>
                                            )}
                                        </button>
                                        <span className={cn(
                                            "flex-1 text-sm font-semibold text-slate-700 dark:text-slate-300",
                                            item.isCompleted && "text-slate-400 dark:text-slate-655 line-through font-normal"
                                        )}>
                                            {item.content}
                                        </span>
                                        {isEditable && (
                                            <button 
                                                onClick={() => handleDeleteChecklist(item.id)} 
                                                className="opacity-0 group-hover:opacity-100 rounded p-1 text-slate-400 hover:bg-red-500/10 hover:text-red-500 transition-all"
                                                title="Delete checklist item"
                                            >
                                                <Trash2 size={12} />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>

                            {addingChecklist && (
                                <div className="flex items-center gap-2 mt-2">
                                    <input 
                                        autoFocus 
                                        value={newChecklistText} 
                                        onChange={e => setNewChecklistText(e.target.value)}
                                        onKeyDown={e => { 
                                            if (e.key === 'Enter') handleAddChecklist()
                                            if (e.key === 'Escape') { setAddingChecklist(false); setNewChecklistText('') }
                                        }}
                                        placeholder="Item description..." 
                                        className="flex-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-3 py-1.5 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none focus:border-blue-500" 
                                    />
                                    <button 
                                        onClick={handleAddChecklist} 
                                        className="rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 transition-colors shadow-2xs"
                                    >
                                        Add
                                    </button>
                                    <button 
                                        onClick={() => { setAddingChecklist(false); setNewChecklistText('') }} 
                                        className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-100"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Spare Parts Allocation */}
                        <div className="space-y-3 border-t border-slate-100 dark:border-slate-800/80 pt-5">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                <Package size={13} /> Spare Parts Requests
                            </div>

                            {/* List of allocated parts */}
                            <div className="space-y-2">
                                {task.PartRequest && task.PartRequest.length > 0 ? (
                                    task.PartRequest.map(part => (
                                        <div key={part.id} className="flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/30 border border-slate-200/50 dark:border-slate-800/60 rounded-xl px-4 py-2.5">
                                            <div className="flex flex-col">
                                                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                                    {part.Inventory.name}
                                                </span>
                                                <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                                                    SKU: {part.Inventory.sku}
                                                </span>
                                            </div>
                                            <span className="text-xs font-extrabold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-2.5 py-0.5 rounded-md border border-blue-200/20">
                                                {part.quantity} {part.Inventory.unit}
                                            </span>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-xs text-slate-400 dark:text-slate-500 font-semibold italic pl-1">
                                        No spare parts allocated to this task
                                    </p>
                                )}
                            </div>

                            {/* Form to request/allocate spare parts */}
                            {isEditable && (
                                <div className="mt-4 p-4 rounded-2xl bg-slate-50/40 dark:bg-slate-900/10 border border-slate-200/30 dark:border-slate-800/50 space-y-3">
                                    <h4 className="text-xs font-bold text-slate-700 dark:text-slate-350">
                                        Allocate New Spare Part
                                    </h4>
                                    <div className="flex flex-col sm:flex-row gap-3">
                                        <select
                                            value={selectedInventoryId}
                                            onChange={e => setSelectedInventoryId(e.target.value)}
                                            className="flex-1 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-slate-700 dark:text-slate-300 outline-none focus:border-blue-500"
                                            disabled={loadingInventory}
                                        >
                                            <option value="">-- Select Spare Part --</option>
                                            {inventory.map(item => (
                                                <option key={item.id} value={item.id}>
                                                    {item.name} ({item.quantity} {item.unit} available)
                                                </option>
                                            ))}
                                        </select>
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="number"
                                                min={1}
                                                value={partQuantity}
                                                onChange={e => setPartQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                                                className="w-20 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-slate-750 dark:text-slate-300 text-center outline-none focus:border-blue-500"
                                            />
                                            <button
                                                onClick={handleAllocatePart}
                                                disabled={allocatingPart || !selectedInventoryId}
                                                className="whitespace-nowrap rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 px-4 py-2 text-xs font-bold text-white transition-colors shadow-2xs"
                                            >
                                                {allocatingPart ? 'Allocating...' : 'Allocate'}
                                            </button>
                                        </div>
                                    </div>
                                    {partsError && (
                                        <div className="flex items-center gap-1 text-[11px] font-bold text-red-500 bg-red-500/10 px-3 py-1.5 rounded-lg border border-red-500/20">
                                            <AlertCircle size={12} /> {partsError}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Side: Metadata / Sidebar */}
                    <div className="w-full lg:w-64 shrink-0 space-y-5 border-t lg:border-t-0 lg:border-l border-slate-100 dark:border-slate-800/80 pt-5 lg:pt-0 lg:pl-6">
                        {/* Status */}
                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Status</label>
                            {isEditable ? (
                                <select
                                    value={task.status}
                                    onChange={e => handleUpdateStatus(e.target.value)}
                                    className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-850 bg-white dark:bg-[#1a1d24] px-3 py-2 text-slate-700 dark:text-slate-300 outline-none focus:border-blue-500 font-semibold"
                                >
                                    {STATUS_OPTIONS.map(opt => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                            ) : (
                                <div className="text-xs font-bold px-3 py-2 rounded-xl bg-slate-100/50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 border border-slate-200/40 dark:border-slate-800/50">
                                    {STATUS_OPTIONS.find(s => s.value === task.status)?.label || task.status}
                                </div>
                            )}
                        </div>

                        {/* Priority */}
                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Priority</label>
                            {isEditable ? (
                                <select
                                    value={task.priority}
                                    onChange={e => handleUpdatePriority(e.target.value)}
                                    className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-855 bg-white dark:bg-[#1a1d24] px-3 py-2 text-slate-700 dark:text-slate-300 outline-none focus:border-blue-500 font-semibold"
                                >
                                    {PRIORITY_OPTIONS.map(opt => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                            ) : (
                                <div className="text-xs font-bold px-3 py-2 rounded-xl bg-slate-100/50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 border border-slate-200/40 dark:border-slate-800/50">
                                    {PRIORITY_OPTIONS.find(p => p.value === task.priority)?.label || task.priority}
                                </div>
                            )}
                        </div>

                        {/* Type */}
                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Type</label>
                            {isEditable ? (
                                <select
                                    value={task.type}
                                    onChange={e => handleUpdateType(e.target.value)}
                                    className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-860 bg-white dark:bg-[#1a1d24] px-3 py-2 text-slate-700 dark:text-slate-300 outline-none focus:border-blue-500 font-semibold"
                                >
                                    {TYPE_OPTIONS.map(opt => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                            ) : (
                                <div className="text-xs font-bold px-3 py-2 rounded-xl bg-slate-100/50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 border border-slate-200/40 dark:border-slate-800/50">
                                    {TYPE_OPTIONS.find(t => t.value === task.type)?.label || task.type}
                                </div>
                            )}
                        </div>

                        {/* Assignee */}
                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Assignees</label>
                            
                            {/* Display pill badges of selected assignees */}
                            <div className="flex flex-wrap gap-1.5 mb-2">
                                {(task.assigneeIds || []).map(id => {
                                    const user = users.find(u => u.id === id);
                                    if (!user) return null;
                                    return (
                                        <div key={id} className="flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-300 border border-slate-200/40 dark:border-slate-700/50">
                                            <div className="flex h-4 w-4 items-center justify-center rounded-full text-[8px] font-bold text-white bg-blue-500">{user.name.charAt(0)}</div>
                                            <span className="truncate max-w-[100px]">{user.name}</span>
                                            {isEditable && (
                                                <button 
                                                    onClick={() => handleUpdateAssignees((task.assigneeIds || []).filter(a => a !== id))} 
                                                    className="text-slate-400 hover:text-red-500 transition-colors"
                                                >
                                                    <X size={10} />
                                                </button>
                                            )}
                                        </div>
                                    );
                                })}
                                {(task.assigneeIds || []).length === 0 && (
                                    <span className="text-xs text-slate-400 dark:text-slate-500 italic pl-1">Unassigned</span>
                                )}
                            </div>

                            {/* Dropdown to add a new assignee */}
                            {isEditable && (
                                <select
                                    value=""
                                    onChange={e => {
                                        if (e.target.value && !(task.assigneeIds || []).includes(e.target.value)) {
                                            handleUpdateAssignees([...(task.assigneeIds || []), e.target.value]);
                                        }
                                        e.target.value = "";
                                    }}
                                    className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-855 bg-white dark:bg-[#1a1d24] px-3 py-2 text-slate-700 dark:text-slate-300 outline-none focus:border-blue-500 font-semibold"
                                >
                                    <option value="">+ Add Assignee</option>
                                    {users.filter(u => !(task.assigneeIds || []).includes(u.id)).map(u => (
                                        <option key={u.id} value={u.id}>{u.name}</option>
                                    ))}
                                </select>
                            )}
                        </div>

                        {/* Due Date */}
                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Due Date</label>
                            {isEditable ? (
                                <input
                                    type="date"
                                    value={task.dueDate ? dayjs(task.dueDate).format('YYYY-MM-DD') : ''}
                                    onChange={e => handleUpdateDueDate(e.target.value)}
                                    className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-870 bg-white dark:bg-[#1a1d24] px-3 py-2 text-slate-700 dark:text-slate-300 outline-none focus:border-blue-500 font-semibold"
                                />
                            ) : (
                                <div className="text-xs font-bold px-3 py-2 rounded-xl bg-slate-100/50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 border border-slate-200/40 dark:border-slate-800/50 flex items-center gap-2">
                                    <Calendar size={13} className="text-slate-400" />
                                    {task.dueDate ? dayjs(task.dueDate).format('DD MMM YYYY') : 'Not set'}
                                </div>
                            )}
                        </div>

                        {/* Created By & Date Info */}
                        <div className="border-t border-slate-100 dark:border-slate-800/80 pt-4 space-y-1.5 text-[10px] text-slate-400 font-semibold">
                            <div className="flex justify-between">
                                <span>Created by</span>
                                <span className="text-slate-600 dark:text-slate-350">{task.createdBy?.name || 'System'}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>Created date</span>
                                <span className="text-slate-600 dark:text-slate-350">{dayjs(task.createdAt).format('DD MMM YYYY')}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
