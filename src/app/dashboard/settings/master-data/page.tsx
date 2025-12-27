'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, Trash2, Loader2, FolderPlus, Calendar, DatabaseZap } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'

interface MasterItem {
    id: string
    name: string
    category: string
}

export default function MasterDataPage() {
    const { data: session, status } = useSession()
    const router = useRouter()

    // State
    const [categories, setCategories] = useState<string[]>([])
    const [activeTab, setActiveTab] = useState<string>('')
    const [items, setItems] = useState<MasterItem[]>([])
    const [error, setError] = useState('')

    const [loading, setLoading] = useState(true)
    const [newItemName, setNewItemName] = useState('')
    const [newCategoryName, setNewCategoryName] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [isCreatingCategory, setIsCreatingCategory] = useState(false)
    const [isSeeding, setIsSeeding] = useState(false)

    // Auth check
    useEffect(() => {
        if (status === 'authenticated' &&
            session?.user?.role !== 'MANAGER' &&
            session?.user?.role !== 'ADMIN' &&
            session?.user?.role !== 'SUPER_ADMIN') {
            router.push('/dashboard')
        }
    }, [session, status, router])


    const fetchCategories = useCallback(async () => {
        try {
            const res = await fetch(`/api/master-data?t=${Date.now()}`)
            const data = await res.json()

            if (Array.isArray(data)) {
                setCategories(data)
                setError('')
                // Default to first category if exists and no active tab
                if (data.length > 0 && !activeTab) {
                    setActiveTab(data[0])
                }
            } else {
                console.error('Invalid categories data:', data)
                setCategories([])
                setError('Failed to load categories. Please restart the server.')
            }
        } catch {
            console.error('Failed to fetch categories')
            setError('Connection failed. Please restart the server.')
        }
    }, [activeTab])

    async function fetchItems(category: string) {
        setLoading(true)
        try {
            const res = await fetch(`/api/master-data?type=${category}&t=${Date.now()}`)
            const data = await res.json()
            setItems(data)
        } catch {
            console.error('Failed to fetch items')
        } finally {
            setLoading(false)
        }
    }

    // Initial load
    useEffect(() => {
        fetchCategories()
    }, [fetchCategories])

    // Fetch items when tab changes
    useEffect(() => {
        if (activeTab) {
            fetchItems(activeTab)
        }
    }, [activeTab])

    async function handleAddItem(e: React.FormEvent) {
        e.preventDefault()
        if (!newItemName.trim() || !activeTab) return

        setIsSubmitting(true)
        try {
            const res = await fetch('/api/master-data', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type: activeTab, name: newItemName })
            })

            if (res.ok) {
                setNewItemName('')
                fetchItems(activeTab)
            }
        } catch {
            console.error('Failed to add item')
        } finally {
            setIsSubmitting(false)
        }
    }

    async function handleCreateCategory(e: React.FormEvent) {
        e.preventDefault()
        if (!newCategoryName.trim()) return

        const formattedName = newCategoryName.toUpperCase().replace(/\s+/g, '_')

        if (!categories.includes(formattedName)) {
            setCategories([...categories, formattedName])
        }
        setActiveTab(formattedName)
        setNewCategoryName('')
        setIsCreatingCategory(false)
        setItems([]) // Empty list for new category
    }

    async function handleDelete(id: string) {
        if (!confirm('Hapus item ini?')) return

        try {
            const res = await fetch(`/api/master-data?id=${id}`, {
                method: 'DELETE'
            })

            if (res.ok) {
                setError('')
                fetchItems(activeTab)
            } else {
                const data = await res.json()
                if (res.status === 400 && data.error) {
                    setError(data.error)
                } else {
                    setError('Gagal menghapus item.')
                }
            }
        } catch {
            console.error('Failed to delete item')
            setError('Koneksi gagal.')
        }
    }

    async function handleDeleteCategory(cat: string) {
        if (!confirm(`Hapus kategori "${cat.replace(/_/g, ' ')}" dan semua item di dalamnya?`)) return

        try {
            const res = await fetch(`/api/master-data?category=${cat}`, {
                method: 'DELETE'
            })

            if (res.ok) {
                setError('')
                // Remove from local state
                const newCategories = categories.filter(c => c !== cat)
                setCategories(newCategories)
                // Switch to another tab if this was active
                if (activeTab === cat) {
                    setActiveTab(newCategories[0] || '')
                    setItems([])
                }
            } else {
                const data = await res.json()
                setError(data.error || 'Gagal menghapus kategori.')
            }
        } catch {
            console.error('Failed to delete category')
            setError('Koneksi gagal.')
        }
    }

    async function handleSeedDefaults() {
        if (!confirm('PENTING: Ini akan menghapus semua Master Data yang ada dan menggantinya dengan data standar (HP, Dell, Laptop, Server, dll). Lanjutkan?')) return

        setIsSeeding(true)
        setError('')
        try {
            const res = await fetch('/api/admin/seed-master-data', {
                method: 'POST'
            })

            const data = await res.json()
            if (res.ok) {
                alert(data.message || 'Master Data berhasil di-seed!')
                fetchCategories()
            } else {
                setError(data.error || 'Gagal melakukan seeding.')
            }
        } catch {
            console.error('Failed to seed master data')
            setError('Koneksi gagal saat seeding.')
        } finally {
            setIsSeeding(false)
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Master Data</h1>
                    <p className="text-slate-500 mt-1">Manage standardized data categories and items.</p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={() => router.push('/dashboard/settings/holidays')}
                        className="flex items-center px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-50 transition-all shadow-sm"
                    >
                        <Calendar className="w-4 h-4 mr-2 text-blue-600" />
                        Public Holidays
                    </button>
                    <button
                        onClick={handleSeedDefaults}
                        disabled={isSeeding}
                        className="flex items-center px-4 py-2 bg-amber-50 border border-amber-200 text-amber-700 rounded-xl text-sm font-medium hover:bg-amber-100 transition-all shadow-sm disabled:opacity-50"
                        title="Isi data awal otomatis (Brand, Type, Location)"
                    >
                        {isSeeding ? (
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                            <DatabaseZap className="w-4 h-4 mr-2 text-amber-600" />
                        )}
                        Seed Defaults
                    </button>
                    <button
                        onClick={() => setIsCreatingCategory(true)}
                        className="flex items-center px-4 py-2 bg-slate-800 text-white rounded-xl text-sm font-medium hover:bg-slate-900 transition-all shadow-lg shadow-slate-500/20"
                    >
                        <FolderPlus className="w-4 h-4 mr-2" />
                        New Category
                    </button>
                </div>
            </div>

            {/* New Category Input */}
            {isCreatingCategory && (
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm animate-in fade-in slide-in-from-top-2">
                    <form onSubmit={handleCreateCategory} className="flex gap-3">
                        <input
                            autoFocus
                            type="text"
                            value={newCategoryName}
                            onChange={(e) => setNewCategoryName(e.target.value)}
                            placeholder="Category Name (e.g., VENDOR, DEPARTMENT)..."
                            className="flex-1 rounded-lg border-slate-200 bg-slate-50 px-4 py-2 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                        />
                        <button
                            type="submit"
                            disabled={!newCategoryName.trim()}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
                        >
                            Create
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsCreatingCategory(false)}
                            className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded-lg"
                        >
                            Cancel
                        </button>
                    </form>
                </div>
            )}

            {/* Tabs */}
            <div className="flex flex-wrap gap-2 bg-slate-100 p-1.5 rounded-xl w-full overflow-x-auto">
                {error && (
                    <div className="px-4 py-2 text-sm text-red-600 bg-red-50 rounded-lg border border-red-200">
                        {error}
                    </div>
                )}
                {!error && categories.length === 0 && !isCreatingCategory && (
                    <div className="px-4 py-2 text-sm text-slate-500 italic">No categories found. Create one to start.</div>
                )}
                {categories.map((cat) => (
                    <div key={cat} className="flex items-center gap-1">
                        <button
                            onClick={() => setActiveTab(cat)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${activeTab === cat
                                ? 'bg-white text-blue-600 shadow-sm'
                                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
                                }`}
                        >
                            {cat.replace(/_/g, ' ')}
                        </button>
                        <button
                            onClick={(e) => { e.stopPropagation(); handleDeleteCategory(cat) }}
                            className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-all"
                            title={`Hapus kategori ${cat.replace(/_/g, ' ')}`}
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                        </button>
                    </div>
                ))}
            </div>

            {/* Content */}
            {activeTab && (
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 max-w-3xl">
                    <h2 className="text-lg font-bold text-slate-900 mb-4 capitalize">
                        Manage {activeTab.replace(/_/g, ' ').toLowerCase()}
                    </h2>

                    {/* Add Item Form */}
                    <form onSubmit={handleAddItem} className="flex gap-3 mb-6">
                        <input
                            type="text"
                            value={newItemName}
                            onChange={(e) => setNewItemName(e.target.value)}
                            placeholder={`Add new item to ${activeTab.replace(/_/g, ' ')}...`}
                            className="flex-1 rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                        />
                        <button
                            type="submit"
                            disabled={isSubmitting || !newItemName.trim()}
                            className="px-4 py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center"
                        >
                            {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
                            <span className="ml-2">Add</span>
                        </button>
                    </form>

                    {/* List */}
                    <div className="space-y-2">
                        {loading ? (
                            <div className="text-center py-8 text-slate-500">Loading...</div>
                        ) : items.length === 0 ? (
                            <div className="text-center py-8 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                                No items found in this category.
                            </div>
                        ) : (
                            items.map((item) => (
                                <div key={item.id} className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl hover:border-blue-200 hover:shadow-sm transition-all">
                                    <span className="font-medium text-slate-700">{item.name}</span>
                                    <button
                                        onClick={() => handleDelete(item.id)}
                                        className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                        title="Hapus"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
