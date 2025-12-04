'use client'

import { useState, useEffect } from 'react'
import { Plus, CheckSquare, Calendar, User } from 'lucide-react'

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

export default function TasksPage() {
    const [tasks, setTasks] = useState<Task[]>([])
    const [loading, setLoading] = useState(true)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [newChecklistItems, setNewChecklistItems] = useState<string[]>([])
    const [checklistItemInput, setChecklistItemInput] = useState('')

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

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold text-slate-900">Tasks & Projects</h1>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 transition-colors"
                >
                    <Plus className="mr-2 h-4 w-4" />
                    New Task
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {loading ? (
                    <p>Loading tasks...</p>
                ) : tasks.length === 0 ? (
                    <p className="text-slate-500">No tasks found.</p>
                ) : (
                    tasks.map((task) => (
                        <div key={task.id} className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <span className={`px-2 py-1 rounded text-xs font-bold uppercase tracking-wide 
                    ${task.type === 'PROJECT' ? 'bg-purple-100 text-purple-800' :
                                            task.type === 'MAINTENANCE' ? 'bg-orange-100 text-orange-800' :
                                                'bg-blue-100 text-blue-800'}`}>
                                        {task.type}
                                    </span>
                                    <h3 className="text-xl font-bold text-slate-900 mt-2">{task.title}</h3>
                                </div>
                                <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">
                                    {task.status}
                                </span>
                            </div>

                            <p className="text-slate-600 mb-4">{task.description}</p>

                            {/* Checklists */}
                            {task.checklists.length > 0 && (
                                <div className="mb-4 space-y-2">
                                    <h4 className="text-sm font-semibold text-slate-700 uppercase tracking-wider">Checklist</h4>
                                    {task.checklists.map((item) => (
                                        <div key={item.id} className="flex items-center group">
                                            <input
                                                type="checkbox"
                                                checked={item.isCompleted}
                                                readOnly
                                                className="h-4 w-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                                            />
                                            <span className={`ml-3 text-sm ${item.isCompleted ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
                                                {item.content}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="flex items-center justify-between pt-4 border-t border-slate-100 text-sm text-slate-500">
                                <div className="flex items-center">
                                    <User className="w-4 h-4 mr-2" />
                                    {task.assignee?.name || 'Unassigned'}
                                </div>
                                {task.dueDate && (
                                    <div className="flex items-center">
                                        <Calendar className="w-4 h-4 mr-2" />
                                        {new Date(task.dueDate).toLocaleDateString()}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Create Task Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
                        <h2 className="text-xl font-bold mb-4">Create New Task</h2>
                        <form onSubmit={async (e) => {
                            e.preventDefault()
                            const formData = new FormData(e.currentTarget)
                            const data = {
                                ...Object.fromEntries(formData),
                                checklists: newChecklistItems
                            }
                            await fetch('/api/tasks', {
                                method: 'POST',
                                body: JSON.stringify(data),
                            })
                            setIsModalOpen(false)
                            setNewChecklistItems([])
                            fetchTasks()
                        }}>
                            <div className="space-y-4">
                                <input name="title" placeholder="Task Title" required className="w-full border p-2 rounded text-slate-900" />
                                <textarea name="description" placeholder="Description" className="w-full border p-2 rounded h-20 text-slate-900" />
                                <div className="grid grid-cols-2 gap-4">
                                    <select name="type" className="w-full border p-2 rounded text-slate-900">
                                        <option value="TODO">To-Do</option>
                                        <option value="PROJECT">Project</option>
                                        <option value="MAINTENANCE">Maintenance</option>
                                    </select>
                                    <input type="date" name="dueDate" className="w-full border p-2 rounded text-slate-900" />
                                </div>

                                {/* Checklist Builder */}
                                <div className="border p-4 rounded bg-slate-50">
                                    <label className="block text-sm font-medium text-slate-700 mb-2">Checklist Items</label>
                                    <div className="flex gap-2 mb-2">
                                        <input
                                            value={checklistItemInput}
                                            onChange={(e) => setChecklistItemInput(e.target.value)}
                                            placeholder="Add item..."
                                            className="flex-1 border p-2 rounded text-sm text-slate-900"
                                        />
                                        <button type="button" onClick={handleAddChecklistItem} className="px-3 py-2 bg-slate-200 rounded text-sm hover:bg-slate-300">Add</button>
                                    </div>
                                    <ul className="space-y-1">
                                        {newChecklistItems.map((item, idx) => (
                                            <li key={idx} className="text-sm text-slate-600 flex items-center">
                                                <CheckSquare className="w-3 h-3 mr-2" /> {item}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                            <div className="mt-6 flex justify-end gap-2">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-slate-600">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded">Create Task</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
