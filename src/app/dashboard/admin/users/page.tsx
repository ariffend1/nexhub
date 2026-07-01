'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import {
    Users, Shield, CheckCircle, XCircle, Search,
    MoreVertical, Edit2, AlertTriangle, Key, UserCheck, MessageCircle, Plus, X
} from 'lucide-react'
import { toast } from 'sonner'

interface User {
    id: string
    name: string
    email: string
    role: string
    isApproved: boolean
    isBlocked: boolean
    profilePhoto: string | null
    telegramId: string | null
    createdAt: string
}

const ROLES = ['EMPLOYEE', 'TECHNICIAN', 'MANAGER', 'ADMIN', 'SUPER_ADMIN']

export default function UsersPage() {
    const { data: session } = useSession()
    const router = useRouter()
    const [users, setUsers] = useState<User[]>([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [selectedRole, setSelectedRole] = useState('ALL')

    // States for creating user
    const [isAddModalOpen, setIsAddModalOpen] = useState(false)
    const [newUserName, setNewUserName] = useState('')
    const [newUserEmail, setNewUserEmail] = useState('')
    const [newUserPassword, setNewUserPassword] = useState('')
    const [newUserRole, setNewUserRole] = useState('EMPLOYEE')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [errorMessage, setErrorMessage] = useState('')

    async function handleCreateUser(e: React.FormEvent) {
        e.preventDefault()
        if (!newUserName.trim() || !newUserEmail.trim() || !newUserPassword.trim()) {
            setErrorMessage('Semua field wajib diisi.')
            return
        }
        if (newUserPassword.length < 6) {
            setErrorMessage('Password minimal 6 karakter.')
            return
        }
        setIsSubmitting(true)
        setErrorMessage('')

        try {
            const res = await fetch('/api/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: newUserName,
                    email: newUserEmail,
                    password: newUserPassword,
                    role: newUserRole
                })
            })

            const data = await res.json()

            if (res.ok) {
                toast.success(`User ${newUserName} berhasil dibuat!`)
                setIsAddModalOpen(false)
                setNewUserName('')
                setNewUserEmail('')
                setNewUserPassword('')
                setNewUserRole('EMPLOYEE')
                fetchUsers()
            } else {
                setErrorMessage(data.error || 'Gagal membuat user')
            }
        } catch (error) {
            console.error('Failed to create user', error)
            setErrorMessage('Terjadi kesalahan jaringan')
        } finally {
            setIsSubmitting(false)
        }
    }

    useEffect(() => {
        fetchUsers()
    }, [])

    async function fetchUsers() {
        try {
            const res = await fetch('/api/users')
            const data = await res.json()
            if (Array.isArray(data)) setUsers(data)
        } catch (error) {
            console.error('Failed to fetch users', error)
        } finally {
            setLoading(false)
        }
    }

    async function handleUpdateUser(userId: string, updates: Partial<User>) {
        try {
            const res = await fetch(`/api/users/${userId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updates)
            })

            if (res.ok) {
                const updatedUser = await res.json()
                setUsers(users.map(u => u.id === userId ? { ...u, ...updatedUser } : u))
            } else {
                const err = await res.json()
                alert(`Failed to update user: ${err.error}`)
            }
        } catch (error) {
            console.error('Update failed', error)
            alert('Failed to update user')
        }
    }

    const filteredUsers = users.filter(user => {
        const matchesSearch =
            user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            user.email?.toLowerCase().includes(searchTerm.toLowerCase())

        const matchesRole = selectedRole === 'ALL' || user.role === selectedRole

        return matchesSearch && matchesRole
    })

    const getRoleBadgeColor = (role: string) => {
        switch (role) {
            case 'SUPER_ADMIN': return 'bg-purple-100 text-purple-700 border-purple-200'
            case 'ADMIN': return 'bg-indigo-100 text-indigo-700 border-indigo-200'
            case 'MANAGER': return 'bg-blue-100 text-blue-700 border-blue-200'
            case 'TECHNICIAN': return 'bg-orange-100 text-orange-700 border-orange-200'
            default: return 'bg-slate-100 text-slate-700 border-slate-200'
        }
    }

    if (loading) {
        return <div className="p-8 text-center text-slate-500">Loading users...</div>
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                        <Users className="w-6 h-6 text-blue-600" />
                        User Management
                    </h1>
                    <p className="text-slate-500 mt-1">Manage user access, roles, and approvals.</p>
                </div>
                <button
                    onClick={() => {
                        setErrorMessage('')
                        setIsAddModalOpen(true)
                    }}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-all shadow-md shadow-blue-500/10 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                >
                    <Plus className="w-4 h-4" /> Add User
                </button>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search users..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                </div>
                <div className="w-full sm:w-48">
                    <select
                        value={selectedRole}
                        onChange={(e) => setSelectedRole(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    >
                        <option value="ALL">All Roles</option>
                        {ROLES.map(role => (
                            <option key={role} value={role}>{role}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Users Table */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-slate-500 font-medium">
                            <tr>
                                <th className="px-6 py-4">User</th>
                                <th className="px-6 py-4">Role</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4">Joined</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredUsers.map((user) => (
                                <tr key={user.id} className="hover:bg-slate-50/50 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold overflow-hidden">
                                                {user.profilePhoto ? (
                                                    <img src={user.profilePhoto} alt={user.name} className="w-full h-full object-cover" />
                                                ) : (
                                                    user.name.charAt(0).toUpperCase()
                                                )}
                                            </div>
                                            <div>
                                                <div className="font-medium text-slate-900">{user.name}</div>
                                                <div className="text-xs text-slate-500">{user.email}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <select
                                            value={user.role}
                                            onChange={(e) => handleUpdateUser(user.id, { role: e.target.value })}
                                            disabled={user.role === 'SUPER_ADMIN' && session?.user?.role !== 'SUPER_ADMIN'}
                                            className={`px-2 py-1 rounded-full text-xs font-bold border-0 cursor-pointer focus:ring-2 focus:ring-offset-1 ${getRoleBadgeColor(user.role)}`}
                                        >
                                            {ROLES.map(role => (
                                                <option key={role} value={role}>{role}</option>
                                            ))}
                                        </select>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex flex-col gap-1">
                                            {user.isBlocked ? (
                                                <span className="inline-flex items-center gap-1 text-red-600 bg-red-50 px-2 py-0.5 rounded text-xs w-fit">
                                                    <XCircle className="w-3 h-3" /> Blocked
                                                </span>
                                            ) : user.isApproved ? (
                                                <span className="inline-flex items-center gap-1 text-green-600 bg-green-50 px-2 py-0.5 rounded text-xs w-fit">
                                                    <CheckCircle className="w-3 h-3" /> Active
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 text-yellow-600 bg-yellow-50 px-2 py-0.5 rounded text-xs w-fit">
                                                    <AlertTriangle className="w-3 h-3" /> Pending
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-slate-500">
                                        {new Date(user.createdAt).toLocaleDateString()}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            {!user.isApproved && !user.isBlocked && (
                                                <button
                                                    onClick={() => handleUpdateUser(user.id, { isApproved: true })}
                                                    className="p-1.5 hover:bg-green-100 text-green-600 rounded-lg transition-colors"
                                                    title="Approve User"
                                                >
                                                    <UserCheck className="w-4 h-4" />
                                                </button>
                                            )}

                                            <button
                                                onClick={() => {
                                                    const currentId = user.telegramId || '';
                                                    const newId = window.prompt(`Enter Telegram ID for ${user.name}:`, currentId);
                                                    if (newId !== null && newId !== currentId) {
                                                        handleUpdateUser(user.id, { telegramId: newId });
                                                    }
                                                }}
                                                className={`p-1.5 rounded-lg transition-colors ${user.telegramId ? 'hover:bg-blue-100 text-blue-600' : 'hover:bg-slate-100 text-slate-400'}`}
                                                title={user.telegramId ? `Linked: ${user.telegramId} (Click to change)` : "Link Telegram ID"}
                                            >
                                                <MessageCircle className="w-4 h-4" />
                                            </button>

                                            <button
                                                onClick={() => handleUpdateUser(user.id, { isBlocked: !user.isBlocked })}
                                                className={`p-1.5 rounded-lg transition-colors ${user.isBlocked
                                                    ? 'hover:bg-green-100 text-green-600'
                                                    : 'hover:bg-red-100 text-red-600'
                                                    }`}
                                                title={user.isBlocked ? "Unblock User" : "Block User"}
                                                disabled={user.role === 'SUPER_ADMIN'}
                                            >
                                                {user.isBlocked ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Add User Modal */}
            {isAddModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fadeIn">
                    <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden relative animate-scaleUp">
                        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                                <Shield className="w-5 h-5 text-blue-600" /> Tambah User Baru
                            </h3>
                            <button
                                onClick={() => setIsAddModalOpen(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleCreateUser} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Nama Lengkap</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="John Doe"
                                    value={newUserName}
                                    onChange={(e) => setNewUserName(e.target.value)}
                                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm transition-all"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Email</label>
                                <input
                                    type="email"
                                    required
                                    placeholder="john@example.com"
                                    value={newUserEmail}
                                    onChange={(e) => setNewUserEmail(e.target.value)}
                                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm transition-all"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Password</label>
                                <input
                                    type="password"
                                    required
                                    placeholder="Minimal 6 karakter"
                                    value={newUserPassword}
                                    onChange={(e) => setNewUserPassword(e.target.value)}
                                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm transition-all"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Role / Peran</label>
                                <select
                                    value={newUserRole}
                                    onChange={(e) => setNewUserRole(e.target.value)}
                                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm transition-all cursor-pointer"
                                >
                                    {ROLES.map(role => (
                                        <option key={role} value={role}>{role}</option>
                                    ))}
                                </select>
                            </div>

                            {errorMessage && (
                                <div className="bg-red-50 text-red-600 px-4 py-2.5 rounded-xl text-xs border border-red-100 flex items-center gap-1.5">
                                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                                    <span>{errorMessage}</span>
                                </div>
                            )}

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setIsAddModalOpen(false)}
                                    className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 rounded-xl transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl transition-all shadow-md shadow-blue-500/10 flex items-center justify-center cursor-pointer"
                                >
                                    {isSubmitting ? 'Membuat...' : 'Buat User'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
