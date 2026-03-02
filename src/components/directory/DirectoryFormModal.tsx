"use client"

import { useState, useEffect } from "react"
import { X } from "lucide-react"
import { toast } from "sonner"

interface DirectoryCategory {
    id: string
    name: string
    icon: string
    color: string
    visibility?: string
}

interface DirectoryEntry {
    id: string
    categoryId: string
    category: DirectoryCategory
    value: string
    name: string
    location?: string
    description?: string
}

interface DirectoryFormModalProps {
    isOpen: boolean
    onClose: () => void
    onSuccess: () => void
    editEntry?: DirectoryEntry | null
    categories: DirectoryCategory[]
}

export default function DirectoryFormModal({ isOpen, onClose, onSuccess, editEntry, categories }: DirectoryFormModalProps) {
    const isEdit = !!editEntry
    const [loading, setLoading] = useState(false)
    const [form, setForm] = useState({
        categoryId: '',
        value: '',
        name: '',
        location: '',
        description: '',
    })

    useEffect(() => {
        if (editEntry) {
            setForm({
                categoryId: editEntry.categoryId,
                value: editEntry.value,
                name: editEntry.name,
                location: editEntry.location || '',
                description: editEntry.description || '',
            })
        } else {
            const firstValidCat = categories.find(c => c.id !== 'VIRTUAL_EMPLOYEE_CAT')
            setForm({
                categoryId: firstValidCat ? firstValidCat.id : '',
                value: '',
                name: '',
                location: '',
                description: '',
            })
        }
    }, [editEntry, isOpen, categories])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!form.categoryId || !form.value.trim() || !form.name.trim()) {
            toast.error("Kategori, Value, dan Name wajib diisi")
            return
        }

        setLoading(true)
        try {
            const url = isEdit ? `/api/directory/${editEntry!.id}` : '/api/directory'
            const method = isEdit ? 'PUT' : 'POST'

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            })

            if (!res.ok) {
                const err = await res.json()
                throw new Error(err.error || 'Request failed')
            }

            toast.success(isEdit ? 'Entry berhasil diupdate!' : 'Entry baru berhasil ditambah!')
            onSuccess()
            onClose()
        } catch (error: any) {
            toast.error(error.message || 'Gagal menyimpan data')
        } finally {
            setLoading(false)
        }
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

            {/* Modal */}
            <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
                    <h2 className="text-lg font-semibold text-slate-900">
                        {isEdit ? '✏️ Edit Entry' : '➕ Tambah Entry Baru'}
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-1 rounded-md hover:bg-slate-200 transition-colors"
                    >
                        <X className="w-5 h-5 text-slate-500" />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {/* Category */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Kategori *</label>
                        <select
                            value={form.categoryId}
                            onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                            className="w-full px-3 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-slate-700 bg-white"
                        >
                            <option value="" disabled>Pilih kategori...</option>
                            {categories.filter(c => c.id !== 'VIRTUAL_EMPLOYEE_CAT').map((cat) => (
                                <option key={cat.id} value={cat.id}>{cat.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Value */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Value (IP / Extension / Akun) *</label>
                        <input
                            type="text"
                            value={form.value}
                            onChange={(e) => setForm({ ...form, value: e.target.value })}
                            placeholder="Contoh: 192.168.1.100 atau 205"
                            className="w-full px-3 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-slate-700 placeholder-slate-400"
                            required
                        />
                    </div>

                    {/* Name */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Nama / Owner *</label>
                        <input
                            type="text"
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            placeholder="Contoh: Printer Lantai 2"
                            className="w-full px-3 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-slate-700 placeholder-slate-400"
                            required
                        />
                    </div>

                    {/* Location */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Lokasi</label>
                        <input
                            type="text"
                            value={form.location}
                            onChange={(e) => setForm({ ...form, location: e.target.value })}
                            placeholder="Contoh: Server Room, Lt. 2"
                            className="w-full px-3 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-slate-700 placeholder-slate-400"
                        />
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Keterangan</label>
                        <input
                            type="text"
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                            placeholder="Contoh: HP LaserJet Pro"
                            className="w-full px-3 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-slate-700 placeholder-slate-400"
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 transition-colors"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-1 px-4 py-2.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? 'Menyimpan...' : (isEdit ? 'Update' : 'Simpan')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
