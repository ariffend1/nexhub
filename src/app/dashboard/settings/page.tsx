'use client'

import { useState, useEffect } from 'react'
import { User, Shield, Activity, Save, Plus, Database, Cpu, Building, Lock, Clock, MessageSquare, FolderOpen, Pencil, Trash2, GripVertical } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { HelpButton } from '@/components/HelpButton'

interface UserData {
    id: string
    name: string
    email: string
    role: string
    isApproved: boolean
    isBlocked: boolean
}



interface AuditLogData {
    id: string
    action: string
    details: string
    createdAt: string
    user: {
        name: string
    } | null
}

export default function SettingsPage() {
    const { data: session } = useSession()
    const [activeTab, setActiveTab] = useState('profile')

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-3">
                <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">Settings</h1>
                <HelpButton pageKey="settings" />
            </div>

            <div className="flex gap-6">
                {/* Sidebar Settings Menu */}
                <div className="w-64 flex-shrink-0">
                    <div className="bg-white dark:bg-slate-800/50 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                        <nav className="flex flex-col">
                            <button
                                onClick={() => setActiveTab('profile')}
                                className={`flex items-center px-4 py-3 text-sm font-medium ${activeTab === 'profile' ? 'bg-cyan-50 dark:bg-cyan-950/30 text-cyan-600 dark:text-cyan-400 border-l-4 border-cyan-600 dark:border-cyan-500' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                    }`}
                            >
                                <User className="w-5 h-5 mr-3" />
                                Profile
                            </button>
                            {session?.user?.role !== 'EMPLOYEE' && (
                                <>
                                    {(session?.user?.role === 'MANAGER' || session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN') && (
                                        <button
                                            onClick={() => setActiveTab('admin')}
                                            className={`flex items-center px-4 py-3 text-sm font-medium ${activeTab === 'admin' ? 'bg-cyan-50 dark:bg-cyan-950/30 text-cyan-600 dark:text-cyan-400 border-l-4 border-cyan-600 dark:border-cyan-500' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                                }`}
                                        >
                                            <Shield className="w-5 h-5 mr-3" />
                                            User Access Control
                                        </button>
                                    )}

                                </>
                            )}
                            {(session?.user?.role === 'MANAGER' || session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN') && (
                                <>
                                    <button
                                        onClick={() => setActiveTab('audit')}
                                        className={`flex items-center px-4 py-3 text-sm font-medium ${activeTab === 'audit' ? 'bg-cyan-50 dark:bg-cyan-950/30 text-cyan-600 dark:text-cyan-400 border-l-4 border-cyan-600 dark:border-cyan-500' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                            }`}
                                    >
                                        <Activity className="w-5 h-5 mr-3" />
                                        Audit Logs
                                    </button>
                                    <button
                                        onClick={() => setActiveTab('system')}
                                        className={`flex items-center px-4 py-3 text-sm font-medium ${activeTab === 'system' ? 'bg-cyan-50 dark:bg-cyan-950/30 text-cyan-600 dark:text-cyan-400 border-l-4 border-cyan-600 dark:border-cyan-500' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                            }`}
                                    >
                                        <Shield className="w-5 h-5 mr-3" />
                                        System
                                    </button>
                                </>
                            )}
                            {session?.user?.role === 'SUPER_ADMIN' && (
                                <button
                                    onClick={() => setActiveTab('branding')}
                                    className={`flex items-center px-4 py-3 text-sm font-medium ${activeTab === 'branding' ? 'bg-cyan-50 dark:bg-cyan-950/30 text-cyan-600 dark:text-cyan-400 border-l-4 border-cyan-600 dark:border-cyan-500' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                        }`}
                                >
                                    <Building className="w-5 h-5 mr-3" />
                                    Company Branding
                                </button>
                            )}
                            {session?.user?.role === 'SUPER_ADMIN' && (
                                <button
                                    onClick={() => setActiveTab('features')}
                                    className={`flex items-center px-4 py-3 text-sm font-medium ${activeTab === 'features' ? 'bg-cyan-50 dark:bg-cyan-950/30 text-cyan-600 dark:text-cyan-400 border-l-4 border-cyan-600 dark:border-cyan-500' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                        }`}
                                >
                                    <Cpu className="w-5 h-5 mr-3" />
                                    Feature Control
                                </button>
                            )}
                            {(session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN') && (
                                <button
                                    onClick={() => setActiveTab('sla')}
                                    className={`flex items-center px-4 py-3 text-sm font-medium ${activeTab === 'sla' ? 'bg-cyan-50 dark:bg-cyan-950/30 text-cyan-600 dark:text-cyan-400 border-l-4 border-cyan-600 dark:border-cyan-500' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                        }`}
                                >
                                    <Clock className="w-5 h-5 mr-3" />
                                    SLA Settings
                                </button>
                            )}
                            {(session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN') && (
                                <button
                                    onClick={() => setActiveTab('chatbot')}
                                    className={`flex items-center px-4 py-3 text-sm font-medium ${activeTab === 'chatbot' ? 'bg-cyan-50 dark:bg-cyan-950/30 text-cyan-600 dark:text-cyan-400 border-l-4 border-cyan-600 dark:border-cyan-500' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                        }`}
                                >
                                    <MessageSquare className="w-5 h-5 mr-3" />
                                    Chat Integration
                                </button>
                            )}
                            {(session?.user?.role === 'MANAGER' || session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN') && (
                                <button
                                    onClick={() => setActiveTab('directory-categories')}
                                    className={`flex items-center px-4 py-3 text-sm font-medium ${activeTab === 'directory-categories' ? 'bg-cyan-50 dark:bg-cyan-950/30 text-cyan-600 dark:text-cyan-400 border-l-4 border-cyan-600 dark:border-cyan-500' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                        }`}
                                >
                                    <FolderOpen className="w-5 h-5 mr-3" />
                                    Directory Categories
                                </button>
                            )}
                        </nav>
                    </div>
                </div>

                {/* Content Area */}
                <div className="flex-1">
                    {activeTab === 'profile' && <ProfileSettings />}
                    {activeTab === 'admin' && <AdminSettings />}
                    {activeTab === 'audit' && (session?.user?.role === 'MANAGER' || session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN') && <AuditLogSettings />}
                    {activeTab === 'system' && (session?.user?.role === 'MANAGER' || session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN') && <SystemSettings />}
                    {activeTab === 'branding' && session?.user?.role === 'SUPER_ADMIN' && <CompanyBranding />}
                    {activeTab === 'features' && session?.user?.role === 'SUPER_ADMIN' && <FeatureControl />}
                    {activeTab === 'sla' && (session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN') && <SLASettings />}
                    {activeTab === 'chatbot' && (session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN') && <ChatIntegrationSettings />}
                    {activeTab === 'directory-categories' && (session?.user?.role === 'MANAGER' || session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN') && <DirectoryCategorySettings />}
                </div>
            </div>
        </div>
    )
}

function ProfileSettings() {
    const { data: session } = useSession()
    const [isLoading, setIsLoading] = useState(false)
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setIsLoading(true)
        setMessage(null)
        const formData = new FormData(e.currentTarget)
        const name = formData.get('name')
        const currentPassword = formData.get('currentPassword')
        const newPassword = formData.get('newPassword')

        // Validate password change
        if (newPassword && !currentPassword) {
            setMessage({ type: 'error', text: 'Current password is required to change password' })
            setIsLoading(false)
            return
        }

        try {
            const res = await fetch('/api/profile', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name,
                    ...(newPassword && { currentPassword, newPassword })
                }),
            })
            const data = await res.json()
            if (res.ok) {
                setMessage({ type: 'success', text: 'Profile updated successfully!' })
                // Clear password fields
                const form = e.currentTarget
                form.querySelector<HTMLInputElement>('input[name="currentPassword"]')!.value = ''
                form.querySelector<HTMLInputElement>('input[name="newPassword"]')!.value = ''
            } else {
                setMessage({ type: 'error', text: data.error || 'Failed to update profile' })
            }
        } catch {
            setMessage({ type: 'error', text: 'Something went wrong' })
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 space-y-6">
            <h2 className="text-xl font-bold text-slate-900">Profile Settings</h2>

            {message && (
                <div className={`p-3 rounded-lg text-sm ${message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                    {message.text}
                </div>
            )}

            <div className="flex items-center gap-6">
                <div className="relative group">
                    <div className="h-24 w-24 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 overflow-hidden border-4 border-white shadow-lg">
                        {(session?.user as { profilePhoto?: string })?.profilePhoto ? (
                            <img
                                src={(session?.user as { profilePhoto?: string }).profilePhoto}
                                alt="Profile"
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <User className="w-12 h-12" />
                        )}
                    </div>
                    <label className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                        <span className="text-white text-xs font-medium">Change</span>
                        <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                                const file = e.target.files?.[0]
                                if (!file) return

                                const formData = new FormData()
                                formData.append('file', file)

                                try {
                                    const res = await fetch('/api/profile/photo', {
                                        method: 'POST',
                                        body: formData
                                    })
                                    if (res.ok) {
                                        setMessage({ type: 'success', text: 'Photo updated! Refresh to see changes.' })
                                    } else {
                                        setMessage({ type: 'error', text: 'Failed to upload photo' })
                                    }
                                } catch {
                                    setMessage({ type: 'error', text: 'Upload failed' })
                                }
                            }}
                        />
                    </label>
                </div>
                <div>
                    <p className="font-bold text-lg text-slate-900">{session?.user?.name || 'Unknown'}</p>
                    <p className="text-sm text-slate-500">{session?.user?.email}</p>
                    <p className="text-xs text-slate-400 mt-1 uppercase font-medium">{(session?.user as { role?: string })?.role || 'USER'}</p>
                </div>
            </div>
            <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                        <input name="name" type="text" defaultValue={session?.user?.name || ''} className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                        <input name="email" type="email" defaultValue={session?.user?.email || ''} disabled className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-500 bg-slate-50 cursor-not-allowed" />
                        <p className="text-xs text-slate-400 mt-1">Email cannot be changed</p>
                    </div>
                </div>

                <div className="border-t border-slate-200 mt-6 pt-6">
                    <h3 className="text-lg font-semibold text-slate-900 mb-4">Change Password</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Current Password</label>
                            <input name="currentPassword" type="password" placeholder="Required to change password" className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">New Password</label>
                            <input name="newPassword" type="password" placeholder="Leave blank to keep current" className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900" />
                        </div>
                    </div>
                </div>

                <div className="pt-6">
                    <button disabled={isLoading} className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50">
                        <Save className="w-4 h-4 mr-2" />
                        {isLoading ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </form>
        </div>
    )
}

function AdminSettings() {
    const { data: session } = useSession()
    const [users, setUsers] = useState<UserData[]>([])
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [loadingUserId, setLoadingUserId] = useState<string | null>(null)
    const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null)
    const [showArchived, setShowArchived] = useState(false)

    const currentUserRole = (session?.user as { role?: string })?.role

    useEffect(() => {
        async function fetchUsers() {
            const res = await fetch('/api/users')
            const data = await res.json()
            setUsers(data)
        }
        fetchUsers()
    }, [])

    async function refreshUsers() {
        const res = await fetch('/api/users')
        const data = await res.json()
        setUsers(data)
    }

    async function handleRoleChange(userId: string, newRole: string) {
        setUpdatingRoleId(userId)
        try {
            await fetch(`/api/users/${userId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ role: newRole })
            })
            await refreshUsers()
        } catch (error) {
            console.error('Failed to update role', error)
            alert('Failed to update role')
        } finally {
            setUpdatingRoleId(null)
        }
    }

    async function handleApprove(userId: string) {
        setLoadingUserId(userId)
        try {
            await fetch(`/api/users/${userId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ isApproved: true })
            })
            await refreshUsers()
        } finally {
            setLoadingUserId(null)
        }
    }

    async function handleBlock(userId: string, email: string) {
        if (!confirm(`Are you sure you want to deactivate (archive) user ${email}? Use "Show Archived" to restore them later.`)) return
        setLoadingUserId(userId)
        try {
            await fetch(`/api/users/${userId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ isBlocked: true })
            })
            await refreshUsers()
        } finally {
            setLoadingUserId(null)
        }
    }

    async function handleUnblock(userId: string) {
        setLoadingUserId(userId)
        try {
            await fetch(`/api/users/${userId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ isBlocked: false })
            })
            await refreshUsers()
        } finally {
            setLoadingUserId(null)
        }
    }

    // Check if current user can edit role of target user
    const canEditRole = (targetRole: string) => {
        if (currentUserRole === 'SUPER_ADMIN') return targetRole !== 'SUPER_ADMIN'
        if (currentUserRole === 'ADMIN') return !['SUPER_ADMIN', 'ADMIN'].includes(targetRole)
        return false
    }

    // Available roles based on current user
    const getAvailableRoles = () => {
        const baseRoles = ['EMPLOYEE', 'TECHNICIAN', 'MANAGER']
        if (currentUserRole === 'SUPER_ADMIN') return [...baseRoles, 'ADMIN']
        return baseRoles
    }

    const filteredUsers = users.filter(user => showArchived ? true : !user.isBlocked)

    return (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 space-y-6">
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                    <h2 className="text-xl font-bold text-slate-900">User Access Control</h2>
                    <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none bg-slate-50 px-3 py-1.5 rounded-md border border-slate-200 hover:bg-slate-100 transition-colors">
                        <input
                            type="checkbox"
                            checked={showArchived}
                            onChange={(e) => setShowArchived(e.target.checked)}
                            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        Show Archived
                    </label>
                </div>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm flex items-center hover:bg-blue-700 transition-colors"
                >
                    <Plus className="w-4 h-4 mr-2" />
                    Add User
                </button>
            </div>

            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200">
                    <thead>
                        <tr>
                            <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase">User</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase">Role</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase">Status</th>
                            <th className="px-4 py-2 text-right text-xs font-medium text-slate-500 uppercase">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                        {filteredUsers.length === 0 ? (
                            <tr>
                                <td colSpan={4} className="px-4 py-8 text-center text-slate-500 italic">
                                    No users found. {showArchived ? '' : 'Try checking "Show Archived".'}
                                </td>
                            </tr>
                        ) : filteredUsers.map(user => {
                            const getStatus = () => {
                                if (user.isBlocked) return { label: 'ARCHIVED', color: 'bg-slate-100 text-slate-500 border border-slate-200' }
                                if (!user.isApproved) return { label: 'PENDING', color: 'bg-yellow-100 text-yellow-800 border border-yellow-200' }
                                return { label: 'ACTIVE', color: 'bg-green-100 text-green-800 border border-green-200' }
                            }
                            const status = getStatus()
                            const isLoading = loadingUserId === user.id
                            const isUpdatingRole = updatingRoleId === user.id

                            return (
                                <tr key={user.id} className={user.isBlocked ? 'bg-slate-50/50' : ''}>
                                    <td className="px-4 py-3">
                                        <div className={`text-sm font-medium ${user.isBlocked ? 'text-slate-500' : 'text-slate-900'}`}>{user.name || 'No Name'}</div>
                                        <div className="text-sm text-slate-500">{user.email}</div>
                                    </td>
                                    <td className="px-4 py-3">
                                        {canEditRole(user.role) && !user.isBlocked ? (
                                            <select
                                                value={user.role}
                                                onChange={(e) => handleRoleChange(user.id, e.target.value)}
                                                disabled={isUpdatingRole}
                                                className={`px-2 py-1 text-xs font-semibold rounded border border-slate-300 bg-white text-slate-700 cursor-pointer hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isUpdatingRole ? 'opacity-50 cursor-wait' : ''}`}
                                            >
                                                {getAvailableRoles().map(role => (
                                                    <option key={role} value={role}>{role}</option>
                                                ))}
                                            </select>
                                        ) : (
                                            <span className={`px-2 py-1 text-xs font-semibold rounded bg-slate-100 text-slate-700 ${user.isBlocked ? 'opacity-50' : ''}`}>{user.role}</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${status.color}`}>
                                            {status.label}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right text-sm font-medium space-x-2">
                                        {!user.isApproved && (
                                            <button
                                                onClick={() => handleApprove(user.id)}
                                                disabled={isLoading}
                                                className={`text-green-600 hover:text-green-900 ${isLoading ? 'opacity-50 cursor-wait' : ''}`}
                                            >
                                                {isLoading ? 'Approving...' : 'Approve'}
                                            </button>
                                        )}
                                        {user.isApproved && !user.isBlocked && (
                                            <button
                                                onClick={() => handleBlock(user.id, user.email)}
                                                disabled={isLoading}
                                                className={`text-slate-500 hover:text-red-600 transition-colors ${isLoading ? 'opacity-50 cursor-wait' : ''}`}
                                                title="Deactivate / Archive User"
                                            >
                                                {isLoading ? 'Archiving...' : 'Deactivate'}
                                            </button>
                                        )}
                                        {user.isBlocked && (
                                            <button
                                                onClick={() => handleUnblock(user.id)}
                                                disabled={isLoading}
                                                className={`text-blue-600 hover:text-blue-800 ${isLoading ? 'opacity-50 cursor-wait' : ''}`}
                                                title="Restore / Activate User"
                                            >
                                                {isLoading ? 'Restoring...' : 'Activate'}
                                            </button>
                                        )}
                                        {!user.isBlocked && (
                                            <button
                                                onClick={async () => {
                                                    const newPass = prompt('Enter new password (or leave blank for auto-generated):')
                                                    if (newPass === null) return
                                                    const res = await fetch(`/api/users/${user.id}`, {
                                                        method: 'POST',
                                                        headers: { 'Content-Type': 'application/json' },
                                                        body: JSON.stringify({ action: 'reset-password', newPassword: newPass || undefined })
                                                    })
                                                    const data = await res.json()
                                                    if (data.temporaryPassword) {
                                                        alert(`Password reset! Temporary: ${data.temporaryPassword}`)
                                                    } else {
                                                        alert('Password reset successfully!')
                                                    }
                                                }}
                                                className="text-orange-600 hover:text-orange-900"
                                            >
                                                Reset PW
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>

            {/* Add User Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
                    <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md border border-slate-100">
                        <h2 className="text-xl font-bold text-slate-900 mb-6">Add New User</h2>
                        <form onSubmit={async (e) => {
                            e.preventDefault()
                            const formData = new FormData(e.currentTarget)
                            const data = Object.fromEntries(formData)
                            await fetch('/api/users', {
                                method: 'POST',
                                body: JSON.stringify(data),
                            })
                            setIsModalOpen(false)
                            refreshUsers()
                        }}>
                            <div className="space-y-4">
                                <input name="name" placeholder="Full Name" required className="w-full border p-2 rounded text-slate-900" />
                                <input name="email" type="email" placeholder="Email" required className="w-full border p-2 rounded text-slate-900" />
                                <input name="password" type="password" placeholder="Password" required className="w-full border p-2 rounded text-slate-900" />
                                <select name="role" className="w-full border p-2 rounded text-slate-900">
                                    <option value="EMPLOYEE">Employee</option>
                                    <option value="TECHNICIAN">Technician</option>
                                    <option value="MANAGER">Manager</option>
                                    {session?.user?.role === 'SUPER_ADMIN' && <option value="ADMIN">Admin</option>}
                                </select>
                            </div>
                            <div className="mt-6 flex justify-end gap-2">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-slate-600">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded">Create User</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

function AuditLogSettings() {
    const [logs, setLogs] = useState<AuditLogData[]>([])
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        async function fetchLogs() {
            try {
                const res = await fetch('/api/audit')
                if (res.ok) {
                    const data = await res.json()
                    setLogs(data)
                }
            } catch {
                console.error('Failed to fetch audit logs')
            } finally {
                setIsLoading(false)
            }
        }
        fetchLogs()
    }, [])

    return (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-xl font-bold text-slate-900">Audit Logs</h2>
                    <p className="text-sm text-slate-500">Showing last 100 activities.</p>
                </div>
                <button className="flex items-center px-3 py-2 bg-slate-100 text-slate-600 rounded-md text-sm hover:bg-slate-200">
                    <Database className="w-4 h-4 mr-2" />
                    View Archives
                </button>
            </div>

            <div className="space-y-4 max-h-[600px] overflow-y-auto">
                {isLoading ? (
                    <div className="text-center py-8 text-slate-500">Loading logs...</div>
                ) : logs.length === 0 ? (
                    <div className="text-center py-8 text-slate-500">No activity logs found.</div>
                ) : (
                    logs.map(log => (
                        <div key={log.id} className="flex items-start p-3 bg-slate-50 rounded-lg border border-slate-100">
                            <div className={`mt-1 p-1.5 rounded-full mr-3 
                  ${log.action.includes('DELETE') ? 'bg-red-100 text-red-600' :
                                    log.action.includes('CREATE') ? 'bg-green-100 text-green-600' :
                                        log.action.includes('UPDATE') ? 'bg-blue-100 text-blue-600' :
                                            'bg-slate-100 text-slate-600'}`}>
                                <Activity className="w-4 h-4" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="font-semibold text-slate-900">{log.action}</span>
                                    <span className="text-sm text-slate-500">by {log.user?.name || 'Unknown'}</span>
                                </div>
                                <p className="text-sm text-slate-600">{log.details}</p>
                                <p className="text-xs text-slate-400 mt-1">
                                    {new Date(log.createdAt).toLocaleString()}
                                </p>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    )
}

function SystemSettings() {
    const { data: session } = useSession()
    const [maintenanceMode, setMaintenanceMode] = useState(false)
    const [adminMaintenanceAccess, setAdminMaintenanceAccess] = useState(false)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        async function fetchSettings() {
            try {
                const res = await fetch('/api/settings/maintenance')
                const data = await res.json()
                setMaintenanceMode(data.enabled)

                // Fetch feature toggle for admin maintenance access
                const resFeatures = await fetch('/api/settings/toggle')
                const dataFeatures = await resFeatures.json()
                setAdminMaintenanceAccess(dataFeatures['ENABLE_ADMIN_MAINTENANCE'] ?? false)
            } catch {
                console.error('Failed to fetch settings')
            } finally {
                setIsLoading(false)
            }
        }
        fetchSettings()
    }, [])

    async function toggleMaintenance() {
        if (session?.user?.role === 'ADMIN' && !adminMaintenanceAccess) {
            alert('Access Denied: You need permission from Root to change Maintenance Mode.')
            return
        }

        if (!confirm(`Are you sure you want to ${maintenanceMode ? 'DISABLE' : 'ENABLE'} Maintenance Mode?`)) return

        try {
            const res = await fetch('/api/settings/maintenance', {
                method: 'POST',
                body: JSON.stringify({ enabled: !maintenanceMode }),
            })
            if (res.ok) {
                setMaintenanceMode(!maintenanceMode)
                alert(`Maintenance Mode ${!maintenanceMode ? 'ENABLED' : 'DISABLED'}`)
            }
        } catch {
            alert('Failed to update maintenance mode')
        }
    }

    async function handleExportPDF() {
        try {
            const res = await fetch('/api/reports/export?format=json')
            const tickets = await res.json()
            const { generatePDFReport } = await import('@/utils/pdfGenerator')
            await generatePDFReport(tickets)
        } catch {
            console.error('Failed to export PDF')
            alert('Failed to generate PDF report')
        }
    }

    if (isLoading) return <div>Loading...</div>

    return (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 space-y-6">
            <h2 className="text-xl font-bold text-slate-900">System Settings</h2>

            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200">
                <div>
                    <h3 className="font-bold text-slate-900">Maintenance Mode</h3>
                    <p className="text-sm text-slate-500">
                        When enabled, only Managers can access the system. All other users will see a maintenance page.
                    </p>
                </div>
                <button
                    onClick={toggleMaintenance}
                    disabled={session?.user?.role === 'ADMIN' && !adminMaintenanceAccess}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${maintenanceMode ? 'bg-red-600' : 'bg-slate-200'} ${session?.user?.role === 'ADMIN' && !adminMaintenanceAccess ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                    <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${maintenanceMode ? 'translate-x-6' : 'translate-x-1'
                            }`}
                    />
                </button>
            </div>
            {session?.user?.role === 'ADMIN' && !adminMaintenanceAccess && (
                <div className="mx-4 -mt-4 mb-4 p-3 bg-yellow-50 text-yellow-700 text-sm rounded-lg flex items-center">
                    <Shield className="w-4 h-4 mr-2" />
                    Maintenance Mode control is currently locked by Root.
                </div>
            )}

            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200">
                <div>
                    <h3 className="font-bold text-slate-900">Export Data</h3>
                    <p className="text-sm text-slate-500">
                        Download all ticket data as a CSV or PDF file for reporting and analysis.
                    </p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => window.open('/api/reports/export', '_blank')}
                        className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                    >
                        <Save className="w-4 h-4 mr-2" />
                        CSV
                    </button>
                    <button
                        onClick={handleExportPDF}
                        className="flex items-center px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                    >
                        <Save className="w-4 h-4 mr-2" />
                        PDF
                    </button>
                </div>
            </div>
        </div>
    )
}

function FeatureControl() {
    const { data: session } = useSession()
    const [features, setFeatures] = useState<Record<string, boolean>>({})
    const [menuPermissions, setMenuPermissions] = useState<Record<string, boolean>>({})
    const [selectedRole, setSelectedRole] = useState<string>('EMPLOYEE')
    const [isLoading, setIsLoading] = useState(true)
    const [expandedCategories, setExpandedCategories] = useState<string[]>(['system', 'ticketing', 'reporting', 'access'])

    const userRole = session?.user?.role || 'EMPLOYEE'

    const manageableRoles = userRole === 'SUPER_ADMIN'
        ? ['EMPLOYEE', 'TECHNICIAN', 'MANAGER', 'ADMIN']
        : userRole === 'ADMIN'
            ? ['EMPLOYEE', 'TECHNICIAN', 'MANAGER']
            : []

    useEffect(() => {
        fetchFeatures()
    }, [])

    useEffect(() => {
        if (selectedRole) {
            fetchMenuPermissions(selectedRole)
        }

    }, [selectedRole])

    async function fetchFeatures() {
        try {
            const res = await fetch('/api/settings/toggle')
            const data = await res.json()
            setFeatures(data)
        } catch {
            console.error('Failed to fetch features')
        } finally {
            setIsLoading(false)
        }
    }

    async function fetchMenuPermissions(role: string) {
        try {
            const res = await fetch(`/api/settings/toggle?role=${role}`)
            const data = await res.json()
            setMenuPermissions(data)
        } catch {
            console.error('Failed to fetch menu permissions')
        }
    }

    async function toggleFeature(key: string, currentValue: boolean) {
        setFeatures(prev => ({ ...prev, [key]: !currentValue }))
        try {
            await fetch('/api/settings/toggle', {
                method: 'POST',
                body: JSON.stringify({ key, enabled: !currentValue })
            })
        } catch {
            setFeatures(prev => ({ ...prev, [key]: currentValue }))
            alert('Failed to update feature toggle')
        }
    }

    async function toggleMenuPermission(menuKey: string, currentValue: boolean) {
        setMenuPermissions(prev => ({ ...prev, [menuKey]: !currentValue }))
        try {
            await fetch('/api/settings/toggle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ menuKey, role: selectedRole, isEnabled: !currentValue })
            })
        } catch {
            setMenuPermissions(prev => ({ ...prev, [menuKey]: currentValue }))
            alert('Failed to update menu permission')
        }
    }

    const toggleCategory = (category: string) => {
        setExpandedCategories(prev =>
            prev.includes(category)
                ? prev.filter(c => c !== category)
                : [...prev, category]
        )
    }

    // Grouped feature categories
    const featureCategories = [
        {
            id: 'system',
            name: '🖥️ System Control',
            description: 'Core system settings and maintenance',
            color: 'bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700',
            features: [
                { key: 'MAINTENANCE_MODE', label: 'Maintenance Mode', description: 'Lock system for all users except Admins/Managers.' },
                { key: 'ENABLE_ADMIN_MAINTENANCE', label: 'Admin Maintenance Access', description: 'Allow Admins to toggle Maintenance Mode.' },
                { key: 'ENABLE_NOTIFICATIONS', label: 'Notification Center', description: 'Enable system-wide notification center and history.' },
            ]
        },
        {
            id: 'ticketing',
            name: '🎫 Support & Ticketing',
            description: 'Ticket and helpdesk features',
            color: 'bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700',
            features: [
                { key: 'ENABLE_TICKET_CREATION', label: 'Ticket Creation', description: 'Allow users to create new tickets.' },
                { key: 'ENABLE_TICKET_TEMPLATES', label: 'Ticket Templates', description: 'Show quick templates in Ticket creation modal.' },
                { key: 'ENABLE_AUTO_ASSIGN', label: 'Auto-Assignment', description: 'Auto-assign tickets to least busy technician.' },
                { key: 'ENABLE_CHAT_SYSTEM', label: 'Chat System', description: 'Enable in-app chat for helpdesk support.' },
            ]
        },
        {
            id: 'reporting',
            name: '📊 Data & Reporting',
            description: 'Export and print capabilities',
            color: 'bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700',
            features: [
                { key: 'ENABLE_EXPORT', label: 'Export Data', description: 'Allow users to export data to Excel/CSV files.' },
                { key: 'ENABLE_PRINT', label: 'Print Reports', description: 'Allow users to print reports and documents.' },
                { key: 'ENABLE_OPNAME_PRINT', label: 'Print Opname', description: 'Allow Managers to print Stock Opname reports.' },
            ]
        },
        {
            id: 'access',
            name: '🔐 Module Access',
            description: 'Control access to major modules',
            color: 'bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700',
            features: [
                { key: 'ENABLE_USER_MANAGEMENT', label: 'User Management', description: 'Allow Managers to access User Management.' },
                { key: 'ENABLE_INVENTORY', label: 'Inventory System', description: 'Show Inventory menu and features.' },
                { key: 'ENABLE_PURCHASE_REQUESTS', label: 'Purchase Requests', description: 'Show Purchase Request menu and features.' },
            ]
        }
    ]

    // Grouped menu structure matching new Sidebar
    const menuGroups = [
        {
            name: 'Core',
            items: [
                { key: 'dashboard', label: 'Dashboard', icon: '📊' },
                { key: 'analytics', label: 'Analytics', icon: '📈' },
                { key: 'calendar', label: 'Calendar', icon: '📅' },
            ]
        },
        {
            name: 'Support',
            items: [
                { key: 'tickets', label: 'Tickets', icon: '🎫' },
                { key: 'tasks', label: 'Tasks', icon: '✅' },
                { key: 'chat', label: 'Chat Management', icon: '💬' },
            ]
        },
        {
            name: 'Assets',
            items: [
                { key: 'asset-list', label: 'Daftar Aset', icon: '📦' },
                { key: 'checkouts', label: 'Checkouts', icon: '📲' },
                { key: 'maintenance', label: 'Maintenance', icon: '🔧' },
            ]
        },
        {
            name: 'Inventory',
            items: [
                { key: 'stock', label: 'Stok Barang', icon: '📦' },
                { key: 'request-stock', label: 'Request Stock', icon: '📋' },
                { key: 'request-replacement', label: 'Request Penggantian', icon: '🔄' },
            ]
        },
        {
            name: 'Procurement',
            items: [
                { key: 'purchase-requests', label: 'Purchase Requests', icon: '🛒' },
                { key: 'goods-receipt', label: 'Goods Receipt', icon: '📥' },
            ]
        },
        {
            name: 'System',
            items: [
                { key: 'kb', label: 'Knowledge Base', icon: '📚' },
                { key: 'master-data', label: 'Master Data', icon: '🗄️' },
                { key: 'settings', label: 'Settings', icon: '⚙️' },
            ]
        }
    ]

    if (isLoading) return <div>Loading features...</div>

    return (
        <div className="space-y-6">
            {/* Grouped Feature Toggles */}
            <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-purple-100 text-purple-600 rounded-lg">
                        <Cpu className="w-6 h-6" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-slate-900">Feature Control Board</h2>
                        <p className="text-sm text-slate-500">Master switches organized by category.</p>
                    </div>
                </div>

                <div className="space-y-4">
                    {featureCategories.map((category) => (
                        <div key={category.id} className={`rounded-lg border ${category.color} overflow-hidden`}>
                            <button
                                onClick={() => toggleCategory(category.id)}
                                className="w-full flex items-center justify-between p-4 hover:bg-white/50 transition-colors"
                            >
                                <div>
                                    <h3 className="font-bold text-slate-900">{category.name}</h3>
                                    <p className="text-sm text-slate-500">{category.description}</p>
                                </div>
                                <span className="text-slate-400">{expandedCategories.includes(category.id) ? '▼' : '▶'}</span>
                            </button>
                            {expandedCategories.includes(category.id) && (
                                <div className="border-t border-slate-200 bg-white/50 p-4 space-y-3">
                                    {category.features.map((feature) => {
                                        const activeState = feature.key === 'MAINTENANCE_MODE'
                                            ? (features['MAINTENANCE_MODE'] || false)
                                            : (features[feature.key] ?? true)

                                        return (
                                            <div key={feature.key} className="flex items-center justify-between p-3 bg-white rounded-lg border border-slate-100">
                                                <div>
                                                    <h4 className="font-medium text-slate-900 text-sm">{feature.label}</h4>
                                                    <p className="text-xs text-slate-500">{feature.description}</p>
                                                </div>
                                                <button
                                                    onClick={() => toggleFeature(feature.key, activeState)}
                                                    className={`relative inline-flex h-6 w-10 items-center rounded-full transition-colors ${activeState ? 'bg-purple-600' : 'bg-slate-300'}`}
                                                >
                                                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${activeState ? 'translate-x-5' : 'translate-x-1'}`} />
                                                </button>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* Role-Based Menu Permissions */}
            {manageableRoles.length > 0 && (
                <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 space-y-6">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                                <Shield className="w-6 h-6" />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-slate-900">Menu Permissions</h2>
                                <p className="text-sm text-slate-500">Control which menus are visible for each role.</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-slate-600">View as:</span>
                            <select
                                value={selectedRole}
                                onChange={(e) => setSelectedRole(e.target.value)}
                                className="border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium text-slate-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            >
                                {manageableRoles.map((role) => (
                                    <option key={role} value={role}>{role}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {menuGroups.map((group) => (
                            <div key={group.name} className="space-y-2">
                                <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">{group.name}</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                    {group.items.map((menu) => {
                                        const isEnabled = menuPermissions[menu.key] ?? true

                                        return (
                                            <div
                                                key={menu.key}
                                                className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${isEnabled
                                                    ? 'bg-slate-50 border-slate-200 hover:border-blue-200'
                                                    : 'bg-red-50 border-red-200'
                                                    }`}
                                            >
                                                <div className="flex items-center gap-2">
                                                    <span className="text-lg">{menu.icon}</span>
                                                    <span className={`font-medium text-sm ${isEnabled ? 'text-slate-900' : 'text-red-600'}`}>
                                                        {menu.label}
                                                    </span>
                                                </div>
                                                <button
                                                    onClick={() => toggleMenuPermission(menu.key, isEnabled)}
                                                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${isEnabled ? 'bg-blue-600' : 'bg-slate-300'}`}
                                                >
                                                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${isEnabled ? 'translate-x-4' : 'translate-x-1'}`} />
                                                </button>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-100">
                        <p className="text-sm text-blue-700">
                            <strong>Note:</strong> Menu yang di-hide tidak akan tampil di sidebar untuk role <strong>{selectedRole}</strong>.
                        </p>
                    </div>
                </div>
            )}
        </div>
    )
}


function CompanyBranding() {
    const [settings, setSettings] = useState({
        companyName: '',
        companyAddress: '',
        companyPhone: '',
        companyEmail: ''
    })
    const [licenseInfo, setLicenseInfo] = useState({
        tier: 'STANDARD',
        clientName: '',
        expiry: '',
        key: 'DEMO-KEY'
    })
    const [machineId, setMachineId] = useState<string>('')
    const [inputLicenseKey, setInputLicenseKey] = useState('')

    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

    useEffect(() => {
        async function loadData() {
            try {
                // Fetch Settings
                const resSettings = await fetch('/api/settings')
                const data = await resSettings.json()

                setSettings({
                    companyName: data.companyName || '',
                    companyAddress: data.companyAddress || '',
                    companyPhone: data.companyPhone || '',
                    companyEmail: data.companyEmail || ''
                })

                setLicenseInfo({
                    tier: data.licenseTier || 'STANDARD',
                    clientName: data.licenseClientName || '',
                    expiry: data.licenseExpiry || '',
                    key: data.licenseKey || ''
                })

                // Fetch Machine ID
                const resMachine = await fetch('/api/system-info')
                if (resMachine.ok) {
                    const machineData = await resMachine.json()
                    setMachineId(machineData.machineId || 'UNKNOWN')
                }

            } catch {
                console.error('Failed to load data')
            } finally {
                setIsLoading(false)
            }
        }
        loadData()
    }, [])

    async function handleActivate() {
        if (!inputLicenseKey) return
        setIsSaving(true)
        try {
            const res = await fetch('/api/settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ licenseKey: inputLicenseKey })
            })

            if (res.ok) {
                setMessage({ type: 'success', text: 'License Activated Successfully! reloading...' })
                setTimeout(() => window.location.reload(), 1500)
            } else {
                const data = await res.json()
                setMessage({ type: 'error', text: data.error || 'Activation Failed' })
            }
        } catch (e) {
            setMessage({ type: 'error', text: 'Activation Error' })
        } finally {
            setIsSaving(false)
        }
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        if (licenseInfo.tier !== 'PRO') return

        setIsSaving(true)
        setMessage(null)

        try {
            const res = await fetch('/api/settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(settings)
            })

            if (res.ok) {
                setMessage({ type: 'success', text: 'Company branding updated successfully!' })
            } else {
                const data = await res.json()
                setMessage({ type: 'error', text: data.error || 'Failed to update settings' })
            }
        } catch {
            setMessage({ type: 'error', text: 'Something went wrong' })
        } finally {
            setIsSaving(false)
        }
    }

    if (isLoading) return <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">Loading...</div>

    return (
        <div className="space-y-6">
            {/* License Information Card */}
            <div className={`p-6 rounded-lg border ${licenseInfo.tier === 'PRO' ? 'bg-indigo-50 border-purple-200' : 'bg-slate-50 border-slate-200'}`}>
                <div className="flex justify-between items-start mb-4">
                    <div>
                        <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                            <Shield className="w-5 h-5" />
                            License Status: {licenseInfo.tier}
                        </h3>
                        {licenseInfo.tier === 'PRO' && (
                            <p className="text-sm text-purple-700 mt-1">Licensed to: <strong>{licenseInfo.clientName}</strong></p>
                        )}
                    </div>
                    <div className="text-right">
                        <span className="text-xs uppercase text-slate-500 font-semibold tracking-wider">Machine Hardware ID</span>
                        <div className="bg-white border border-slate-200 px-3 py-1 rounded font-mono text-sm text-slate-600 mt-1 select-all">
                            {machineId}
                        </div>
                    </div>
                </div>

                {/* Activation Input */}
                <div className="mt-4 bg-white p-4 rounded-lg border border-slate-200">
                    <label className="block text-sm font-medium text-slate-700 mb-2">Activate / Update License Key</label>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            placeholder="Paste your License Key here..."
                            className="flex-1 border border-slate-300 rounded-md px-3 py-2 text-sm font-mono"
                            value={inputLicenseKey}
                            onChange={(e) => setInputLicenseKey(e.target.value)}
                        />
                        <button
                            onClick={handleActivate}
                            disabled={isSaving || !inputLicenseKey}
                            className="bg-purple-600 text-white px-4 py-2 rounded-md font-medium text-sm hover:bg-purple-700 disabled:opacity-50"
                        >
                            {isSaving ? 'Verifying...' : 'Activate'}
                        </button>
                    </div>
                </div>
            </div>

            {/* Branding Form */}
            <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 space-y-6 relative">
                {!isLoading && licenseInfo.tier !== 'PRO' && (
                    <div className="absolute inset-0 bg-white/50 backdrop-blur-[1px] z-10 flex items-center justify-center rounded-lg">
                        <div className="bg-white p-6 rounded-lg shadow-md border border-blue-100 text-center max-w-sm mx-4">
                            <Lock className="w-8 h-8 text-blue-500 mx-auto mb-3" />
                            <h3 className="font-bold text-slate-900 mb-2">Custom Branding Locked</h3>
                            <p className="text-sm text-slate-500 mb-4">Upgrade to PRO license to customize your company details on reports.</p>
                        </div>
                    </div>
                )}

                <div>
                    <h2 className="text-xl font-bold text-slate-900">Company Branding</h2>
                    <p className="text-sm text-slate-500 mt-1">
                        Configure your company information. This will be used in all printed reports and documents.
                    </p>
                </div>

                {message && (
                    <div className={`p-3 rounded-lg text-sm ${message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                        {message.text}
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-slate-700 mb-1">Company Name</label>
                        <input name="companyName" required
                            value={settings.companyName}
                            onChange={e => setSettings({ ...settings, companyName: e.target.value })}
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900"
                            placeholder="e.g. Acme Corp"
                        />
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
                        <textarea name="companyAddress" required
                            value={settings.companyAddress}
                            onChange={e => setSettings({ ...settings, companyAddress: e.target.value })}
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900"
                            rows={3}
                            placeholder="Full company address"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                        <input name="companyPhone" type="tel" required
                            value={settings.companyPhone}
                            onChange={e => setSettings({ ...settings, companyPhone: e.target.value })}
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900"
                            placeholder="+62..."
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                        <input name="companyEmail" type="email" required
                            value={settings.companyEmail}
                            onChange={e => setSettings({ ...settings, companyEmail: e.target.value })}
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900"
                            placeholder="contact@company.com"
                        />
                    </div>
                </div>

                <div className="pt-4 border-t border-slate-200">
                    <button type="button" onClick={(e) => handleSubmit(e as any)} disabled={isSaving || licenseInfo.tier !== 'PRO'} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center">
                        <Save className="w-4 h-4 mr-2" />
                        Save Branding
                    </button>
                </div>
            </form>
        </div>
    )
}

function SLASettings() {
    const [settings, setSettings] = useState({
        slaHigh: 2,
        slaMedium: 4,
        slaLow: 24,
        slaMode: '24_7',
        workHoursStart: 8,
        workHoursEnd: 17,
        warningThreshold: 75,
        escalationThreshold: 90,
        enableAutoAssign: false,
        autoAssignMaxLoad: 10
    })
    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

    useEffect(() => {
        async function fetchSlaSettings() {
            try {
                const res = await fetch('/api/settings/sla')
                if (res.ok) {
                    const data = await res.json()
                    setSettings({
                        slaHigh: data.slaHigh || 2,
                        slaMedium: data.slaMedium || 4,
                        slaLow: data.slaLow || 24,
                        slaMode: data.slaMode || '24_7',
                        workHoursStart: data.workHoursStart || 8,
                        workHoursEnd: data.workHoursEnd || 17,
                        warningThreshold: data.warningThreshold || 75,
                        escalationThreshold: data.escalationThreshold || 90,
                        enableAutoAssign: data.enableAutoAssign !== false,
                        autoAssignMaxLoad: data.autoAssignMaxLoad || 10
                    })
                }
            } catch {
                console.error('Failed to fetch SLA settings')
            } finally {
                setIsLoading(false)
            }
        }
        fetchSlaSettings()
    }, [])

    async function handleSave() {
        setIsSaving(true)
        setMessage(null)
        try {
            const res = await fetch('/api/settings/sla', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(settings)
            })
            if (res.ok) {
                setMessage({ type: 'success', text: 'SLA settings saved successfully!' })
            } else {
                setMessage({ type: 'error', text: 'Failed to save SLA settings' })
            }
        } catch {
            setMessage({ type: 'error', text: 'Something went wrong' })
        } finally {
            setIsSaving(false)
        }
    }

    if (isLoading) return <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">Loading SLA settings...</div>

    return (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 space-y-6">
            <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                    <Clock className="w-6 h-6" />
                </div>
                <div>
                    <h2 className="text-xl font-bold text-slate-900">SLA Configuration</h2>
                    <p className="text-sm text-slate-500">Set response time targets for different priority levels.</p>
                </div>
            </div>

            {message && (
                <div className={`p-3 rounded-lg text-sm ${message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                    {message.text}
                </div>
            )}

            {/* Priority SLA Times */}
            <div className="space-y-4">
                <h3 className="font-bold text-slate-900">Response Time by Priority</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 bg-red-50 dark:bg-red-950/30 rounded-lg border border-red-200 dark:border-red-900/50">
                        <label className="block text-sm font-bold text-red-700 dark:text-red-400 mb-2">HIGH / CRITICAL</label>
                        <div className="flex items-center gap-2">
                            <input
                                type="number"
                                min="1"
                                max="24"
                                value={settings.slaHigh}
                                onChange={e => setSettings({ ...settings, slaHigh: parseInt(e.target.value) || 2 })}
                                className="w-20 border border-red-300 dark:border-red-800 dark:bg-slate-800 rounded-md px-3 py-2 text-slate-900 dark:text-slate-100 text-center"
                            />
                            <span className="text-sm text-red-600 dark:text-red-400">hours</span>
                        </div>
                    </div>
                    <div className="p-4 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-900/50">
                        <label className="block text-sm font-bold text-amber-700 dark:text-amber-400 mb-2">MEDIUM</label>
                        <div className="flex items-center gap-2">
                            <input
                                type="number"
                                min="1"
                                max="48"
                                value={settings.slaMedium}
                                onChange={e => setSettings({ ...settings, slaMedium: parseInt(e.target.value) || 4 })}
                                className="w-20 border border-amber-300 dark:border-amber-800 dark:bg-slate-800 rounded-md px-3 py-2 text-slate-900 dark:text-slate-100 text-center"
                            />
                            <span className="text-sm text-amber-600 dark:text-amber-400">hours</span>
                        </div>
                    </div>
                    <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 rounded-lg border border-emerald-200 dark:border-emerald-900/50">
                        <label className="block text-sm font-bold text-emerald-700 dark:text-emerald-400 mb-2">LOW</label>
                        <div className="flex items-center gap-2">
                            <input
                                type="number"
                                min="1"
                                max="168"
                                value={settings.slaLow}
                                onChange={e => setSettings({ ...settings, slaLow: parseInt(e.target.value) || 24 })}
                                className="w-20 border border-emerald-300 dark:border-emerald-800 dark:bg-slate-800 rounded-md px-3 py-2 text-slate-900 dark:text-slate-100 text-center"
                            />
                            <span className="text-sm text-emerald-600 dark:text-emerald-400">hours</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* SLA Mode */}
            <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                <h3 className="font-bold text-slate-900 dark:text-slate-100">SLA Calculation Mode</h3>
                <div className="flex gap-4">
                    <label className={`flex-1 p-4 rounded-lg border cursor-pointer transition-all ${settings.slaMode === '24_7' ? 'bg-cyan-50 dark:bg-cyan-950/30 border-cyan-500 dark:border-cyan-700 ring-2 ring-cyan-200 dark:ring-cyan-900/50' : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'}`}>
                        <input
                            type="radio"
                            name="slaMode"
                            value="24_7"
                            checked={settings.slaMode === '24_7'}
                            onChange={e => setSettings({ ...settings, slaMode: e.target.value })}
                            className="sr-only"
                        />
                        <div className="font-bold text-slate-900 dark:text-slate-100">24/7 Mode</div>
                        <div className="text-sm text-slate-500 dark:text-slate-400">SLA runs continuously, every hour counts.</div>
                    </label>
                    <label className={`flex-1 p-4 rounded-lg border cursor-pointer transition-all ${settings.slaMode === 'WORK_HOURS' ? 'bg-cyan-50 dark:bg-cyan-950/30 border-cyan-500 dark:border-cyan-700 ring-2 ring-cyan-200 dark:ring-cyan-900/50' : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'}`}>
                        <input
                            type="radio"
                            name="slaMode"
                            value="WORK_HOURS"
                            checked={settings.slaMode === 'WORK_HOURS'}
                            onChange={e => setSettings({ ...settings, slaMode: e.target.value })}
                            className="sr-only"
                        />
                        <div className="font-bold text-slate-900 dark:text-slate-100">Work Hours Mode</div>
                        <div className="text-sm text-slate-500 dark:text-slate-400">SLA only counts during business hours.</div>
                    </label>
                </div>
            </div>

            {/* Work Hours Config */}
            {settings.slaMode === 'WORK_HOURS' && (
                <div className="space-y-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <h4 className="font-medium text-slate-900">Business Hours Configuration</h4>
                    <div className="flex gap-4 items-center">
                        <div>
                            <label className="block text-sm text-slate-600 mb-1">Start Time</label>
                            <input
                                type="number"
                                min="0"
                                max="23"
                                value={settings.workHoursStart}
                                onChange={e => setSettings({ ...settings, workHoursStart: parseInt(e.target.value) || 8 })}
                                className="w-20 border border-slate-300 rounded-md px-3 py-2 text-slate-900 text-center"
                            />
                            <span className="text-xs text-slate-400 ml-1">:00</span>
                        </div>
                        <span className="text-slate-400 mt-6">to</span>
                        <div>
                            <label className="block text-sm text-slate-600 mb-1">End Time</label>
                            <input
                                type="number"
                                min="1"
                                max="24"
                                value={settings.workHoursEnd}
                                onChange={e => setSettings({ ...settings, workHoursEnd: parseInt(e.target.value) || 17 })}
                                className="w-20 border border-slate-300 rounded-md px-3 py-2 text-slate-900 text-center"
                            />
                            <span className="text-xs text-slate-400 ml-1">:00</span>
                        </div>
                    </div>
                </div>
            )}

            {/* Alert Thresholds */}
            <div className="space-y-4 pt-4 border-t border-slate-200">
                <h3 className="font-bold text-slate-900">Alert Thresholds</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-900/50">
                        <label className="block text-sm font-bold text-amber-700 dark:text-amber-400 mb-2">Warning Alert</label>
                        <div className="flex items-center gap-2">
                            <input
                                type="number"
                                min="50"
                                max="95"
                                value={settings.warningThreshold}
                                onChange={e => setSettings({ ...settings, warningThreshold: parseInt(e.target.value) || 75 })}
                                className="w-20 border border-amber-300 dark:border-amber-800 dark:bg-slate-800 rounded-md px-3 py-2 text-slate-900 dark:text-slate-100 text-center"
                            />
                            <span className="text-sm text-amber-600 dark:text-amber-400">% of SLA time</span>
                        </div>
                        <p className="text-xs text-amber-600 dark:text-amber-500 mt-1">Yellow warning badge appears</p>
                    </div>
                    <div className="p-4 bg-red-50 dark:bg-red-950/30 rounded-lg border border-red-200 dark:border-red-900/50">
                        <label className="block text-sm font-bold text-red-700 dark:text-red-400 mb-2">Escalation Alert</label>
                        <div className="flex items-center gap-2">
                            <input
                                type="number"
                                min="75"
                                max="99"
                                value={settings.escalationThreshold}
                                onChange={e => setSettings({ ...settings, escalationThreshold: parseInt(e.target.value) || 90 })}
                                className="w-20 border border-red-300 dark:border-red-800 dark:bg-slate-800 rounded-md px-3 py-2 text-slate-900 dark:text-slate-100 text-center"
                            />
                            <span className="text-sm text-red-600 dark:text-red-400">% of SLA time</span>
                        </div>
                        <p className="text-xs text-red-600 dark:text-red-500 mt-1">Notification sent to Manager</p>
                    </div>
                </div>
            </div>

            {/* Save Button */}
            <div className="pt-4 border-t border-slate-200">
                <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center"
                >
                    <Save className="w-4 h-4 mr-2" />
                    {isSaving ? 'Saving...' : 'Save SLA Settings'}
                </button>
            </div>
        </div>
    )
}

// Chat Integration Settings Component
function ChatIntegrationSettings() {
    const [telegramEnabled, setTelegramEnabled] = useState(false)
    const [whatsappEnabled, setWhatsappEnabled] = useState(false)
    const [telegramToken, setTelegramToken] = useState('')
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        fetchSettings()
    }, [])

    async function fetchSettings() {
        try {
            const res = await fetch('/api/settings/chat-integration')
            if (res.ok) {
                const data = await res.json()
                setTelegramEnabled(data.TELEGRAM_ENABLED === 'true')
                setWhatsappEnabled(data.WHATSAPP_ENABLED === 'true')
                setTelegramToken(data.TELEGRAM_BOT_TOKEN || '')
            }
        } catch (err) {
            console.error('Failed to fetch chat settings', err)
        } finally {
            setLoading(false)
        }
    }

    async function handleToggle(key: string, value: boolean) {
        setSaving(true)
        try {
            await fetch('/api/settings/chat-integration', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ key, value: value ? 'true' : 'false' })
            })
            if (key === 'TELEGRAM_ENABLED') setTelegramEnabled(value)
            if (key === 'WHATSAPP_ENABLED') setWhatsappEnabled(value)
        } catch (err) {
            console.error('Failed to toggle setting', err)
        } finally {
            setSaving(false)
        }
    }

    async function handleSaveToken() {
        setSaving(true)
        try {
            await fetch('/api/settings/chat-integration', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ key: 'TELEGRAM_BOT_TOKEN', value: telegramToken })
            })
            alert('Token saved!')
        } catch (err) {
            console.error('Failed to save token', err)
        } finally {
            setSaving(false)
        }
    }

    const webhookUrl = typeof window !== 'undefined' ? `${window.location.origin}/api/chat/webhook/telegram` : ''

    if (loading) {
        return <div className="p-6 text-center text-slate-500">Loading...</div>
    }

    return (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 space-y-6">
            <div>
                <h2 className="text-lg font-semibold text-slate-900 mb-2">Chat Integration Settings</h2>
                <p className="text-sm text-slate-500">Kelola integrasi chat bot untuk Telegram dan WhatsApp.</p>
            </div>

            {/* Telegram Section */}
            <div className="border border-slate-200 rounded-lg p-4 space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                            <MessageSquare className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="font-medium text-slate-900">Telegram Bot</h3>
                            <p className="text-xs text-slate-500">Terima tiket via Telegram Bot</p>
                        </div>
                    </div>
                    <button
                        onClick={() => handleToggle('TELEGRAM_ENABLED', !telegramEnabled)}
                        disabled={saving}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${telegramEnabled ? 'bg-blue-600' : 'bg-slate-200'}`}
                    >
                        <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${telegramEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                </div>

                {telegramEnabled && (
                    <div className="space-y-3 pt-3 border-t border-slate-100">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Bot Token</label>
                            <div className="flex gap-2">
                                <input
                                    type="password"
                                    value={telegramToken}
                                    onChange={(e) => setTelegramToken(e.target.value)}
                                    placeholder="123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
                                    className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                                />
                                <button
                                    onClick={handleSaveToken}
                                    disabled={saving}
                                    className="px-3 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50"
                                >
                                    <Save className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Webhook URL</label>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={webhookUrl}
                                    readOnly
                                    className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 text-slate-600"
                                />
                                <button
                                    onClick={() => navigator.clipboard.writeText(webhookUrl)}
                                    className="px-3 py-2 bg-slate-100 text-slate-700 text-sm rounded-lg hover:bg-slate-200"
                                >
                                    Copy
                                </button>
                            </div>
                            <p className="text-xs text-slate-500 mt-1">Set URL ini di Telegram BotFather: /setwebhook</p>
                        </div>
                    </div>
                )}
            </div>

            {/* WhatsApp Section */}
            <div className="border border-slate-200 rounded-lg p-4 space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                            <MessageSquare className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="font-medium text-slate-900">WhatsApp Bot</h3>
                            <p className="text-xs text-slate-500">Terima tiket via WhatsApp (Coming Soon)</p>
                        </div>
                    </div>
                    <button
                        onClick={() => handleToggle('WHATSAPP_ENABLED', !whatsappEnabled)}
                        disabled={saving}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${whatsappEnabled ? 'bg-green-600' : 'bg-slate-200'}`}
                    >
                        <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${whatsappEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                </div>

                {whatsappEnabled && (
                    <div className="pt-3 border-t border-slate-100">
                        <p className="text-sm text-amber-600 bg-amber-50 px-3 py-2 rounded-lg">
                            ⚠️ Fitur WhatsApp memerlukan server Node.js terpisah dengan library Baileys. Setup akan diinformasikan setelah active.
                        </p>
                    </div>
                )}
            </div>
        </div>
    )
}

// Directory Category Management
interface DirCategory {
    id: string
    name: string
    icon: string
    color: string
    order: number
    visibility: string
    _count?: { entries: number }
}

const ICON_OPTIONS = [
    { value: 'monitor', label: '🖥️ Monitor' },
    { value: 'phone', label: '📞 Phone' },
    { value: 'wifi', label: '📶 WiFi' },
    { value: 'server', label: '🗄️ Server' },
    { value: 'mail', label: '✉️ Mail' },
    { value: 'folder', label: '📁 Folder' },
    { value: 'more-horizontal', label: '⋯ Other' },
    { value: 'printer', label: '🖨️ Printer' },
    { value: 'hard-drive', label: '💾 Storage' },
    { value: 'globe', label: '🌐 Web' },
    { value: 'shield', label: '🛡️ Security' },
    { value: 'key', label: '🔑 Key' },
]

const COLOR_OPTIONS = [
    '#3B82F6', '#22C55E', '#F97316', '#A855F7', '#EF4444',
    '#06B6D4', '#EC4899', '#F59E0B', '#6366F1', '#6B7280',
]

function DirectoryCategorySettings() {
    const [categories, setCategories] = useState<DirCategory[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [showAddForm, setShowAddForm] = useState(false)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [saving, setSaving] = useState(false)

    // Add form state
    const [newName, setNewName] = useState('')
    const [newIcon, setNewIcon] = useState('folder')
    const [newColor, setNewColor] = useState('#3B82F6')
    const [newVisibility, setNewVisibility] = useState('PUBLIC')

    // Edit form state
    const [editName, setEditName] = useState('')
    const [editIcon, setEditIcon] = useState('')
    const [editColor, setEditColor] = useState('')
    const [editVisibility, setEditVisibility] = useState('PUBLIC')

    useEffect(() => { fetchCategories() }, [])

    async function fetchCategories() {
        try {
            const res = await fetch('/api/directory/categories')
            if (res.ok) {
                const data = await res.json()
                setCategories(data)
            }
        } catch {
            console.error('Failed to fetch categories')
        } finally {
            setIsLoading(false)
        }
    }

    async function handleAdd() {
        if (!newName.trim()) return
        setSaving(true)
        try {
            const res = await fetch('/api/directory/categories', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: newName.trim(), icon: newIcon, color: newColor, visibility: newVisibility })
            })
            if (!res.ok) {
                const err = await res.json()
                alert(err.error || 'Gagal menambah kategori')
                return
            }
            setNewName('')
            setNewIcon('folder')
            setNewColor('#3B82F6')
            setNewVisibility('PUBLIC')
            setShowAddForm(false)
            await fetchCategories()
        } catch {
            alert('Gagal menambah kategori')
        } finally {
            setSaving(false)
        }
    }

    function startEdit(cat: DirCategory) {
        setEditingId(cat.id)
        setEditName(cat.name)
        setEditIcon(cat.icon)
        setEditColor(cat.color)
        setEditVisibility(cat.visibility || 'PUBLIC')
    }

    async function handleUpdate() {
        if (!editingId || !editName.trim()) return
        setSaving(true)
        try {
            const res = await fetch(`/api/directory/categories/${editingId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: editName.trim(), icon: editIcon, color: editColor, visibility: editVisibility })
            })
            if (!res.ok) {
                const err = await res.json()
                alert(err.error || 'Gagal update kategori')
                return
            }
            setEditingId(null)
            await fetchCategories()
        } catch {
            alert('Gagal update kategori')
        } finally {
            setSaving(false)
        }
    }

    async function handleDelete(cat: DirCategory) {
        if (cat.name === 'Lainnya') {
            alert('Kategori "Lainnya" tidak bisa dihapus')
            return
        }
        const count = cat._count?.entries || 0
        const msg = count > 0
            ? `Hapus "${cat.name}"? ${count} entry akan dipindahkan ke "Lainnya".`
            : `Hapus kategori "${cat.name}"?`
        if (!confirm(msg)) return

        try {
            const res = await fetch(`/api/directory/categories/${cat.id}`, { method: 'DELETE' })
            if (!res.ok) {
                const err = await res.json()
                alert(err.error || 'Gagal menghapus')
                return
            }
            await fetchCategories()
        } catch {
            alert('Gagal menghapus kategori')
        }
    }

    if (isLoading) return <div className="text-center py-8 text-slate-500">Loading...</div>

    return (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-xl font-bold text-slate-900">Directory Categories</h2>
                    <p className="text-sm text-slate-500">Kelola kategori untuk IT Directory</p>
                </div>
                <button
                    onClick={() => setShowAddForm(!showAddForm)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm flex items-center hover:bg-blue-700 transition-colors"
                >
                    <Plus className="w-4 h-4 mr-2" />
                    Tambah Kategori
                </button>
            </div>

            {/* Add Form */}
            {showAddForm && (
                <div className="p-4 bg-blue-50 rounded-xl border border-blue-200 space-y-3">
                    <h3 className="text-sm font-semibold text-blue-900">Kategori Baru</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <input
                            type="text"
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            placeholder="Nama kategori..."
                            className="w-full px-3 py-2 rounded-lg border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 bg-white"
                        />
                        <select
                            value={newIcon}
                            onChange={(e) => setNewIcon(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 bg-white"
                        >
                            {ICON_OPTIONS.map(opt => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                        </select>
                        <div className="flex gap-4 items-center">
                            <div className="flex-1 flex gap-1 items-center flex-wrap">
                                {COLOR_OPTIONS.map(c => (
                                    <button
                                        key={c}
                                        onClick={() => setNewColor(c)}
                                        className={`w-7 h-7 rounded-full border-2 transition-all ${newColor === c ? 'border-slate-900 scale-110' : 'border-transparent hover:scale-105'}`}
                                        style={{ backgroundColor: c }}
                                        title={c}
                                    />
                                ))}
                            </div>
                            <div className="flex bg-white rounded-lg border border-blue-200 p-1 shrink-0">
                                <button
                                    onClick={() => setNewVisibility('PUBLIC')}
                                    className={`px-3 py-1 text-xs rounded-md transition-colors ${newVisibility === 'PUBLIC' ? 'bg-blue-100 text-blue-700 font-bold' : 'text-slate-500 hover:text-blue-600'}`}
                                >
                                    Public
                                </button>
                                <button
                                    onClick={() => setNewVisibility('INTERNAL')}
                                    className={`px-3 py-1 text-xs rounded-md transition-colors ${newVisibility === 'INTERNAL' ? 'bg-amber-100 text-amber-700 font-bold' : 'text-slate-500 hover:text-amber-600'}`}
                                >
                                    Internal
                                </button>
                            </div>
                        </div>
                    </div>
                    <div className="flex gap-2 justify-end">
                        <button onClick={() => setShowAddForm(false)} className="px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Batal</button>
                        <button onClick={handleAdd} disabled={saving || !newName.trim()} className="px-4 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
                            {saving ? 'Menyimpan...' : 'Simpan'}
                        </button>
                    </div>
                </div>
            )}

            {/* Category List */}
            <div className="space-y-2">
                {categories.map((cat, index) => (
                    <div key={cat.id} className="flex items-center gap-3 p-3 rounded-lg border border-slate-100 hover:border-slate-200 hover:bg-slate-50/50 transition-colors group">

                        {/* Order number */}
                        <span className="text-xs text-slate-400 font-mono w-6 text-center">{index + 1}</span>

                        {/* Icon badge */}
                        <div
                            className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                            style={{ backgroundColor: cat.color + '20' }}
                        >
                            <span className="text-lg">{ICON_OPTIONS.find(i => i.value === cat.icon)?.label.split(' ')[0] || '📁'}</span>
                        </div>

                        {editingId === cat.id ? (
                            /* Edit Mode */
                            <div className="flex-1 flex flex-col md:flex-row gap-2">
                                <input
                                    type="text"
                                    value={editName}
                                    onChange={(e) => setEditName(e.target.value)}
                                    className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-slate-700"
                                />
                                <select
                                    value={editIcon}
                                    onChange={(e) => setEditIcon(e.target.value)}
                                    className="px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-slate-700"
                                >
                                    {ICON_OPTIONS.map(opt => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                                <div className="flex gap-1 items-center">
                                    {COLOR_OPTIONS.map(c => (
                                        <button
                                            key={c}
                                            onClick={() => setEditColor(c)}
                                            className={`w-6 h-6 rounded-full border-2 transition-all ${editColor === c ? 'border-slate-900 scale-110' : 'border-transparent'}`}
                                            style={{ backgroundColor: c }}
                                        />
                                    ))}
                                </div>
                                <div className="flex bg-slate-100 rounded-lg p-1">
                                    <button
                                        onClick={() => setEditVisibility('PUBLIC')}
                                        className={`px-2 py-1 text-[10px] rounded-md transition-colors ${editVisibility === 'PUBLIC' ? 'bg-white shadow text-slate-900 font-bold' : 'text-slate-500 hover:text-slate-700'}`}
                                    >
                                        Public
                                    </button>
                                    <button
                                        onClick={() => setEditVisibility('INTERNAL')}
                                        className={`px-2 py-1 text-[10px] rounded-md transition-colors ${editVisibility === 'INTERNAL' ? 'bg-amber-100 text-amber-700 font-bold' : 'text-slate-500 hover:text-amber-600'}`}
                                    >
                                        Internal
                                    </button>
                                </div>
                                <div className="flex gap-1">
                                    <button onClick={() => setEditingId(null)} className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg">Batal</button>
                                    <button onClick={handleUpdate} disabled={saving} className="px-3 py-1.5 text-xs bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
                                        {saving ? '...' : 'Simpan'}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            /* View Mode */
                            <>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <div className="font-medium text-slate-900">{cat.name}</div>
                                        {cat.visibility === 'INTERNAL' && (
                                            <span className="px-1.5 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-700 rounded border border-amber-200">INTERNAL</span>
                                        )}
                                    </div>
                                    <div className="text-xs text-slate-500">
                                        {cat._count?.entries || 0} entries
                                        <span className="mx-1">·</span>
                                        <span className="inline-block w-2.5 h-2.5 rounded-full align-middle mr-1" style={{ backgroundColor: cat.color }} />
                                        {cat.color}
                                    </div>
                                </div>
                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                        onClick={() => startEdit(cat)}
                                        className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                                        title="Edit"
                                    >
                                        <Pencil className="w-4 h-4" />
                                    </button>
                                    {cat.name !== 'Lainnya' && (
                                        <button
                                            onClick={() => handleDelete(cat)}
                                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                            title="Hapus"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                ))}
            </div>

            <div className="text-xs text-slate-400 text-center pt-2">
                Total {categories.length} kategori. Kategori &quot;Lainnya&quot; adalah fallback dan tidak bisa dihapus.
            </div>
        </div>
    )
}
