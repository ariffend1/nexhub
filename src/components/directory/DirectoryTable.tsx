"use client"

import { useState, useEffect, useRef } from "react"
import { motion } from "framer-motion"
import { toast } from "sonner"
import {
    Monitor, Phone, Wifi, Server, Mail, MoreHorizontal, Folder, Settings,
    Search, Copy, MapPin, Plus, Pencil, Trash2, ChevronDown, Check, ExternalLink, Users
} from "lucide-react"
import DirectoryFormModal from "./DirectoryFormModal"
import DeleteConfirmModal from "./DeleteConfirmModal"
import DirectoryCategoryManager from "./DirectoryCategoryManager"

interface DirectoryCategory {
    id: string
    name: string
    icon: string
    color: string
    order: number
    visibility: string
    _count?: { entries: number }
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

interface DirectoryTableProps {
    userRole?: string
}

const ADMIN_ROLES = ['MANAGER', 'ADMIN', 'SUPER_ADMIN']

const ICON_MAP: Record<string, React.ComponentType<any>> = {
    monitor: Monitor,
    phone: Phone,
    wifi: Wifi,
    server: Server,
    mail: Mail,
    'more-horizontal': MoreHorizontal,
    folder: Folder,
    users: Users,
}

function CategoryIcon({ iconName, color, size = 16 }: { iconName: string; color: string; size?: number }) {
    const IconComponent = ICON_MAP[iconName] || Folder
    return <IconComponent style={{ color }} width={size} height={size} />
}

export default function DirectoryTable({ userRole }: DirectoryTableProps) {
    const [entries, setEntries] = useState<DirectoryEntry[]>([])
    const [categories, setCategories] = useState<DirectoryCategory[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")
    const [selectedCategoryId, setSelectedCategoryId] = useState<string>("ALL")
    const [dropdownOpen, setDropdownOpen] = useState(false)
    const dropdownRef = useRef<HTMLDivElement>(null)

    // Modal states
    const [showFormModal, setShowFormModal] = useState(false)
    const [editEntry, setEditEntry] = useState<DirectoryEntry | null>(null)
    const [showDeleteModal, setShowDeleteModal] = useState(false)
    const [deleteTarget, setDeleteTarget] = useState<DirectoryEntry | null>(null)

    const canEdit = userRole ? ADMIN_ROLES.includes(userRole) : false

    // Close dropdown when clicking outside
    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setDropdownOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    useEffect(() => {
        fetchCategories()
    }, [])

    useEffect(() => {
        fetchData()
    }, [selectedCategoryId])

    const fetchCategories = async () => {
        try {
            const res = await fetch('/api/directory/categories')
            if (res.ok) {
                const data = await res.json()
                setCategories(data)
            }
        } catch (error) {
            console.error("Failed to fetch categories", error)
        }
    }

    const fetchData = async () => {
        setLoading(true)
        try {
            const url = new URL('/api/directory', window.location.origin)
            if (selectedCategoryId !== "ALL") url.searchParams.set('categoryId', selectedCategoryId)

            const res = await fetch(url.toString())
            if (res.ok) {
                const data = await res.json()
                setEntries(data)
            }
        } catch (error) {
            console.error("Failed to fetch directory", error)
            toast.error("Gagal memuat data directory")
        } finally {
            setLoading(false)
        }
    }

    const copyToClipboard = (text: string, label: string) => {
        navigator.clipboard.writeText(text)
        toast.success(`${label} disalin ke clipboard!`)
    }

    const handleAdd = () => {
        setEditEntry(null)
        setShowFormModal(true)
    }

    const handleEdit = (entry: DirectoryEntry) => {
        setEditEntry(entry)
        setShowFormModal(true)
    }

    const handleDelete = (entry: DirectoryEntry) => {
        setDeleteTarget(entry)
        setShowDeleteModal(true)
    }

    const [showCategoryManager, setShowCategoryManager] = useState(false)

    // ... (existing handlers)

    const handleManageCategories = () => {
        setShowCategoryManager(true)
    }

    const handleRefresh = () => {
        fetchData()
        fetchCategories()
    }

    // Client-side filtering for instant search
    const filteredEntries = entries.filter(entry =>
        entry.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.value.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (entry.location && entry.location.toLowerCase().includes(searchQuery.toLowerCase()))
    )

    const selectedCategoryName = selectedCategoryId === "ALL"
        ? "Semua Kategori"
        : categories.find(c => c.id === selectedCategoryId)?.name || "Semua Kategori"

    return (
        <div className="space-y-6">
            {/* Search & Filter Header */}
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between bg-white p-4 rounded-lg shadow-sm border border-slate-200">

                {/* Search Bar */}
                <div className="relative w-full md:w-96">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                    <input
                        type="text"
                        placeholder="Cari IP, Nama, atau Lokasi..."
                        className="w-full pl-10 pr-4 py-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-slate-700 placeholder-slate-400 transition-all shadow-sm"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        autoFocus
                    />
                </div>

                <div className="flex gap-2 items-center w-full md:w-auto">
                    {/* Category Dropdown */}
                    <div className="relative" ref={dropdownRef}>
                        <button
                            onClick={() => setDropdownOpen(!dropdownOpen)}
                            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition-all whitespace-nowrap shadow-sm ${selectedCategoryId !== "ALL"
                                ? "bg-blue-50 border-blue-300 text-blue-700"
                                : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                                }`}
                        >
                            <Folder className="w-4 h-4" />
                            {selectedCategoryName}
                            <ChevronDown className={`w-4 h-4 transition-transform ${dropdownOpen ? "rotate-180" : ""}`} />
                        </button>

                        {/* Dropdown Popup */}
                        {dropdownOpen && (
                            <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200 z-50 overflow-hidden">
                                <div className="p-1.5">
                                    {/* All */}
                                    <button
                                        onClick={() => { setSelectedCategoryId("ALL"); setDropdownOpen(false) }}
                                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${selectedCategoryId === "ALL"
                                            ? "bg-blue-50 text-blue-700 font-medium"
                                            : "text-slate-700 hover:bg-slate-50"
                                            }`}
                                    >
                                        <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center">
                                            <Folder className="w-3.5 h-3.5 text-slate-500" />
                                        </div>
                                        <span className="flex-1 text-left">Semua Kategori</span>
                                        {selectedCategoryId === "ALL" && <Check className="w-4 h-4 text-blue-600" />}
                                    </button>

                                    <div className="border-t border-slate-100 my-1" />

                                    {/* Categories */}
                                    {categories.map((cat) => (
                                        <button
                                            key={cat.id}
                                            onClick={() => { setSelectedCategoryId(cat.id); setDropdownOpen(false) }}
                                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${selectedCategoryId === cat.id
                                                ? "bg-blue-50 text-blue-700 font-medium"
                                                : "text-slate-700 hover:bg-slate-50"
                                                }`}
                                        >
                                            <div
                                                className="w-6 h-6 rounded-full flex items-center justify-center"
                                                style={{ backgroundColor: cat.color + '20' }}
                                            >
                                                <CategoryIcon iconName={cat.icon} color={cat.color} size={14} />
                                            </div>
                                            <span className="flex-1 text-left">{cat.name}</span>
                                            {cat._count && (
                                                <span className="text-xs text-slate-400">{cat._count.entries}</span>
                                            )}
                                            {selectedCategoryId === cat.id && <Check className="w-4 h-4 text-blue-600" />}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Add Button */}
                    {canEdit && (
                        <>
                            <button
                                onClick={() => setShowCategoryManager(true)}
                                className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors shadow-sm whitespace-nowrap bg-white"
                            >
                                <Settings className="w-4 h-4" />
                                Categories
                            </button>
                            <button
                                onClick={handleAdd}
                                className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors shadow-md whitespace-nowrap"
                            >
                                <Plus className="w-4 h-4" />
                                Tambah
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Data Table */}
            <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 border-b border-slate-200">
                        <tr>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Kategori</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Value</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Name / Owner</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider hidden md:table-cell">Location</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {loading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <tr key={i} className="animate-pulse">
                                    <td className="px-6 py-4"><div className="h-4 w-8 bg-slate-200 rounded" /></td>
                                    <td className="px-6 py-4"><div className="h-4 w-24 bg-slate-200 rounded" /></td>
                                    <td className="px-6 py-4"><div className="h-4 w-32 bg-slate-200 rounded" /></td>
                                    <td className="px-6 py-4 hidden md:table-cell"><div className="h-4 w-20 bg-slate-200 rounded" /></td>
                                    <td className="px-6 py-4" />
                                </tr>
                            ))
                        ) : filteredEntries.length > 0 ? (
                            filteredEntries.map((entry) => (
                                <motion.tr
                                    key={entry.id}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="hover:bg-blue-50/50 transition-colors group cursor-default"
                                >
                                    <td className="px-6 py-4 align-middle">
                                        <div className="flex items-center gap-2">
                                            <div
                                                className="w-8 h-8 rounded-full flex items-center justify-center border transition-colors"
                                                style={{
                                                    backgroundColor: (entry.category?.color || '#6B7280') + '15',
                                                    borderColor: (entry.category?.color || '#6B7280') + '30',
                                                }}
                                            >
                                                <CategoryIcon
                                                    iconName={entry.category?.icon || 'folder'}
                                                    color={entry.category?.color || '#6B7280'}
                                                />
                                            </div>
                                            <span className="text-xs text-slate-500 hidden lg:inline">{entry.category?.name}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 align-middle">
                                        <span className="font-mono text-slate-900 font-medium bg-slate-100 px-2 py-1 rounded text-sm group-hover:bg-blue-100 group-hover:text-blue-800 transition-colors">
                                            {entry.value}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 align-middle">
                                        <div className="flex flex-col">
                                            <span className="text-slate-900 font-medium">{entry.name}</span>
                                            {entry.description && (
                                                <span className="text-xs text-slate-500">{entry.description}</span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 align-middle hidden md:table-cell">
                                        {entry.location && (
                                            <div className="flex items-center text-slate-500 text-sm">
                                                <MapPin className="w-3 h-3 mr-1" />
                                                {entry.location}
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 align-middle text-right">
                                        <div className="flex items-center justify-end gap-1">
                                            <button
                                                onClick={() => copyToClipboard(entry.value, entry.name)}
                                                className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-all active:scale-95"
                                                title="Copy to Clipboard"
                                            >
                                                <Copy className="w-4 h-4" />
                                            </button>
                                            {canEdit && entry.categoryId !== 'VIRTUAL_EMPLOYEE_CAT' && (
                                                <>
                                                    <button
                                                        onClick={() => handleEdit(entry)}
                                                        className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-full transition-all active:scale-95"
                                                        title="Edit Entry"
                                                    >
                                                        <Pencil className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(entry)}
                                                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-all active:scale-95"
                                                        title="Hapus Entry"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </motion.tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                                    Tidak ada data ditemukan.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="text-center text-xs text-slate-400 mt-4">
                Menampilkan {filteredEntries.length} entries
            </div>

            {/* Modals */}
            <DirectoryFormModal
                isOpen={showFormModal}
                onClose={() => { setShowFormModal(false); setEditEntry(null) }}
                onSuccess={handleRefresh}
                editEntry={editEntry}
                categories={categories}
            />

            <DirectoryCategoryManager
                isOpen={showCategoryManager}
                onClose={() => setShowCategoryManager(false)}
                categories={categories}
                onUpdate={handleRefresh}
            />

            {deleteTarget && (
                <DeleteConfirmModal
                    isOpen={showDeleteModal}
                    onClose={() => { setShowDeleteModal(false); setDeleteTarget(null) }}
                    onSuccess={handleRefresh}
                    entryId={deleteTarget.id}
                    entryName={deleteTarget.name}
                />
            )}
        </div>
    )
}
