"use client"

import { useState } from "react"
import { X, Plus, Trash2, Folder, Save } from "lucide-react"
import { toast } from "sonner"

interface DirectoryCategory {
    id: string
    name: string
    icon: string
    color: string
    order: number
    visibility: string
    _count?: { entries: number }
}

interface DirectoryCategoryManagerProps {
    isOpen: boolean
    onClose: () => void
    categories: DirectoryCategory[]
    onUpdate: () => void
}

export default function DirectoryCategoryManager({ isOpen, onClose, categories, onUpdate }: DirectoryCategoryManagerProps) {
    const [loading, setLoading] = useState(false)
    const [newCategory, setNewCategory] = useState({ name: '', visibility: 'PUBLIC', color: '#6B7280' })

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!newCategory.name.trim()) return

        setLoading(true)
        try {
            const res = await fetch('/api/directory/categories', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newCategory),
            })

            if (!res.ok) {
                const text = await res.text()
                let data
                try {
                    data = JSON.parse(text)
                } catch {
                    data = { error: text || 'Unknown error' }
                }
                throw new Error(data.error || 'Failed to create category')
            }

            toast.success('Category created')
            setNewCategory({ name: '', visibility: 'PUBLIC', color: '#6B7280' })
            onUpdate()
        } catch (error: any) {
            console.error('Create category error:', error)
            toast.error(error.message || 'Failed to create category')
        } finally {
            setLoading(false)
        }
    }

    const handleDelete = async (id: string, count: number) => {
        if (count > 0) {
            toast.error('Cannot delete category with entries')
            return
        }
        if (!confirm('Delete this category?')) return

        try {
            const res = await fetch(`/api/directory/categories/${id}`, { method: 'DELETE' })
            if (!res.ok) throw new Error('Failed to delete')

            toast.success('Category deleted')
            onUpdate()
        } catch (error) {
            toast.error('Failed to delete category')
        }
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-2xl mx-4 overflow-hidden flex flex-col max-h-[90vh]">
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
                    <h2 className="text-lg font-semibold text-slate-900">Manage Categories</h2>
                    <button onClick={onClose}><X className="w-5 h-5 text-slate-500" /></button>
                </div>

                <div className="p-6 overflow-y-auto flex-1 space-y-6">
                    {/* Create Form */}
                    <form onSubmit={handleCreate} className="flex gap-3 items-end bg-slate-50 p-4 rounded-lg border border-slate-200">
                        <div className="flex-1">
                            <label className="text-xs font-semibold text-slate-500 uppercase">New Category Name</label>
                            <input
                                type="text"
                                value={newCategory.name}
                                onChange={e => setNewCategory({ ...newCategory, name: e.target.value })}
                                className="w-full mt-1 px-3 py-2 rounded border border-slate-300"
                                placeholder="e.g. Finance Servers"
                            />
                        </div>
                        <div className="w-32">
                            <label className="text-xs font-semibold text-slate-500 uppercase">Visibility</label>
                            <select
                                value={newCategory.visibility}
                                onChange={e => setNewCategory({ ...newCategory, visibility: e.target.value })}
                                className="w-full mt-1 px-3 py-2 rounded border border-slate-300"
                            >
                                <option value="PUBLIC">Public</option>
                                <option value="INTERNAL">Internal</option>
                            </select>
                        </div>
                        <div className="w-12">
                            <label className="text-xs font-semibold text-slate-500 uppercase">Color</label>
                            <input
                                type="color"
                                value={newCategory.color}
                                onChange={e => setNewCategory({ ...newCategory, color: e.target.value })}
                                className="w-full mt-1 h-10 rounded border border-slate-300 p-1 bg-white cursor-pointer"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={loading || !newCategory.name}
                            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 h-[42px] flex items-center gap-2"
                        >
                            <Plus className="w-4 h-4" /> Add
                        </button>
                    </form>

                    {/* List */}
                    <div className="space-y-2">
                        {categories.map(cat => (
                            <div key={cat.id} className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-lg shadow-sm">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500" style={{ backgroundColor: cat.color + '20' }}>
                                        <Folder className="w-4 h-4" style={{ color: cat.color }} />
                                    </div>
                                    <div>
                                        <p className="font-medium text-slate-900">{cat.name}</p>
                                        <div className="flex items-center gap-2 text-xs">
                                            <span className={`px-1.5 py-0.5 rounded ${cat.visibility === 'INTERNAL' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>
                                                {cat.visibility}
                                            </span>
                                            <span className="text-slate-400">• {cat._count?.entries || 0} entries</span>
                                        </div>
                                    </div>
                                </div>
                                {cat.id !== 'VIRTUAL_EMPLOYEE_CAT' ? (
                                    <button
                                        onClick={() => handleDelete(cat.id, cat._count?.entries || 0)}
                                        className={`p-2 rounded-lg transition-colors ${(cat._count?.entries || 0) > 0
                                            ? 'text-slate-300 cursor-not-allowed'
                                            : 'text-slate-400 hover:text-red-600 hover:bg-red-50'
                                            }`}
                                        title={(cat._count?.entries || 0) > 0 ? "Cannot delete non-empty category" : "Delete"}
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                ) : (
                                    <div className="w-8 h-8"></div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}
