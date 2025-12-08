'use client'

import { useState, useEffect } from 'react'
import { User, Shield, Database, Activity, Save, Plus, Trash2, MapPin, Tags } from 'lucide-react'
import { useSession } from 'next-auth/react'

interface UserData {
    id: string
    name: string
    email: string
    role: string
}

interface MasterData {
    id: string
    name: string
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
            <h1 className="text-3xl font-bold text-slate-900">Settings</h1>

            <div className="flex gap-6">
                {/* Sidebar Settings Menu */}
                <div className="w-64 flex-shrink-0">
                    <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
                        <nav className="flex flex-col">
                            <button
                                onClick={() => setActiveTab('profile')}
                                className={`flex items-center px-4 py-3 text-sm font-medium ${activeTab === 'profile' ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600' : 'text-slate-600 hover:bg-slate-50'
                                    }`}
                            >
                                <User className="w-5 h-5 mr-3" />
                                Profile
                            </button>
                            {session?.user?.role !== 'EMPLOYEE' && (
                                <>
                                    {session?.user?.role === 'MANAGER' && (
                                        <button
                                            onClick={() => setActiveTab('admin')}
                                            className={`flex items-center px-4 py-3 text-sm font-medium ${activeTab === 'admin' ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600' : 'text-slate-600 hover:bg-slate-50'
                                                }`}
                                        >
                                            <Shield className="w-5 h-5 mr-3" />
                                            User Access Control
                                        </button>
                                    )}
                                    <button
                                        onClick={() => setActiveTab('master')}
                                        className={`flex items-center px-4 py-3 text-sm font-medium ${activeTab === 'master' ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600' : 'text-slate-600 hover:bg-slate-50'
                                            }`}
                                    >
                                        <Database className="w-5 h-5 mr-3" />
                                        Master Data
                                    </button>
                                </>
                            )}
                            {session?.user?.role === 'MANAGER' && (
                                <>
                                    <button
                                        onClick={() => setActiveTab('audit')}
                                        className={`flex items-center px-4 py-3 text-sm font-medium ${activeTab === 'audit' ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600' : 'text-slate-600 hover:bg-slate-50'
                                            }`}
                                    >
                                        <Activity className="w-5 h-5 mr-3" />
                                        Audit Logs
                                    </button>
                                    <button
                                        onClick={() => setActiveTab('system')}
                                        className={`flex items-center px-4 py-3 text-sm font-medium ${activeTab === 'system' ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600' : 'text-slate-600 hover:bg-slate-50'
                                            }`}
                                    >
                                        <Shield className="w-5 h-5 mr-3" />
                                        System
                                    </button>
                                </>
                            )}
                        </nav>
                    </div>
                </div>

                {/* Content Area */}
                <div className="flex-1">
                    {activeTab === 'profile' && <ProfileSettings />}
                    {activeTab === 'admin' && <AdminSettings />}
                    {activeTab === 'master' && <MasterDataSettings />}
                    {activeTab === 'audit' && session?.user?.role === 'MANAGER' && <AuditLogSettings />}
                    {activeTab === 'system' && session?.user?.role === 'MANAGER' && <SystemSettings />}
                </div>
            </div>
        </div>
    )
}

function ProfileSettings() {
    const { data: session } = useSession()
    const [isLoading, setIsLoading] = useState(false)

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setIsLoading(true)
        const formData = new FormData(e.currentTarget)
        const data = Object.fromEntries(formData)

        try {
            const res = await fetch('/api/profile', {
                method: 'PUT',
                body: JSON.stringify(data),
            })
            if (res.ok) {
                alert('Profile updated successfully!')
            } else {
                alert('Failed to update profile')
            }
        } catch {
            alert('Something went wrong')
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 space-y-6">
            <h2 className="text-xl font-bold text-slate-900">Profile Settings</h2>
            <div className="flex items-center gap-4">
                <div className="h-20 w-20 rounded-full bg-slate-200 flex items-center justify-center text-slate-500">
                    <User className="w-10 h-10" />
                </div>
                <button type="button" className="px-4 py-2 bg-white border border-slate-300 rounded-md text-sm font-medium text-slate-700 hover:bg-slate-50">
                    Change Photo
                </button>
            </div>
            <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                        <input name="name" type="text" defaultValue={session?.user?.name || ''} className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                        <input name="email" type="email" defaultValue={session?.user?.email || ''} className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">New Password</label>
                        <input name="password" type="password" placeholder="Leave blank to keep current" className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900" />
                    </div>
                </div>
                <div className="pt-4">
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
    const [users, setUsers] = useState<UserData[]>([])
    const [isModalOpen, setIsModalOpen] = useState(false)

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

    return (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-slate-900">User Access Control</h2>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm flex items-center"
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
                        {users.map(user => (
                            <tr key={user.id}>
                                <td className="px-4 py-3">
                                    <div className="text-sm font-medium text-slate-900">{user.name}</div>
                                    <div className="text-sm text-slate-500">{user.email}</div>
                                </td>
                                <td className="px-4 py-3 text-sm text-slate-500">{user.role}</td>
                                <td className="px-4 py-3">
                                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                                        ACTIVE
                                    </span>
                                </td>
                                <td className="px-4 py-3 text-right text-sm font-medium space-x-2">
                                    <button className="text-blue-600 hover:text-blue-900">Edit</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Add User Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 w-full max-w-md">
                        <h2 className="text-xl font-bold mb-4">Add New User</h2>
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

function MasterDataSettings() {
    const [locations, setLocations] = useState<MasterData[]>([])
    const [categories, setCategories] = useState<MasterData[]>([])
    const [isLocModalOpen, setIsLocModalOpen] = useState(false)
    const [isCatModalOpen, setIsCatModalOpen] = useState(false)

    useEffect(() => {
        async function fetchLocations() {
            const res = await fetch('/api/master/locations')
            const data = await res.json()
            setLocations(data)
        }

        async function fetchCategories() {
            const res = await fetch('/api/master/categories')
            const data = await res.json()
            setCategories(data)
        }

        fetchLocations()
        fetchCategories()
    }, [])

    async function fetchLocations() {
        const res = await fetch('/api/master/locations')
        const data = await res.json()
        setLocations(data)
    }

    async function fetchCategories() {
        const res = await fetch('/api/master/categories')
        const data = await res.json()
        setCategories(data)
    }

    async function deleteLocation(id: string) {
        if (!confirm('Are you sure?')) return
        await fetch(`/api/master/locations?id=${id}`, { method: 'DELETE' })
        fetchLocations()
    }

    async function deleteCategory(id: string) {
        if (!confirm('Are you sure?')) return
        await fetch(`/api/master/categories?id=${id}`, { method: 'DELETE' })
        fetchCategories()
    }

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900">Master Data</h2>
                    <p className="text-slate-500 mt-1">Manage system-wide configurations and dropdown options.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Locations Card */}
                <div className="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden flex flex-col h-full">
                    <div className="p-6 border-b border-slate-200 bg-white flex justify-between items-center">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                                <MapPin className="w-5 h-5" />
                            </div>
                            <h3 className="font-bold text-slate-900">Locations</h3>
                        </div>
                        <button
                            onClick={() => setIsLocModalOpen(true)}
                            className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                        >
                            <Plus className="w-4 h-4" />
                            Add New
                        </button>
                    </div>
                    <div className="p-4 flex-1 overflow-y-auto max-h-[400px]">
                        {locations.length === 0 ? (
                            <div className="text-center py-8 text-slate-400">
                                <p>No locations added yet.</p>
                            </div>
                        ) : (
                            <ul className="space-y-2">
                                {locations.map(loc => (
                                    <li key={loc.id} className="group flex justify-between items-center p-3 bg-white rounded-xl border border-slate-100 hover:border-blue-200 hover:shadow-sm transition-all">
                                        <span className="font-medium text-slate-700">{loc.name}</span>
                                        <button
                                            onClick={() => deleteLocation(loc.id)}
                                            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                                            title="Delete Location"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>

                {/* Categories Card */}
                <div className="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden flex flex-col h-full">
                    <div className="p-6 border-b border-slate-200 bg-white flex justify-between items-center">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-purple-100 text-purple-600 rounded-lg">
                                <Tags className="w-5 h-5" />
                            </div>
                            <h3 className="font-bold text-slate-900">Categories</h3>
                        </div>
                        <button
                            onClick={() => setIsCatModalOpen(true)}
                            className="flex items-center gap-2 px-3 py-1.5 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition-colors shadow-sm"
                        >
                            <Plus className="w-4 h-4" />
                            Add New
                        </button>
                    </div>
                    <div className="p-4 flex-1 overflow-y-auto max-h-[400px]">
                        {categories.length === 0 ? (
                            <div className="text-center py-8 text-slate-400">
                                <p>No categories added yet.</p>
                            </div>
                        ) : (
                            <ul className="space-y-2">
                                {categories.map(cat => (
                                    <li key={cat.id} className="group flex justify-between items-center p-3 bg-white rounded-xl border border-slate-100 hover:border-purple-200 hover:shadow-sm transition-all">
                                        <span className="font-medium text-slate-700">{cat.name}</span>
                                        <button
                                            onClick={() => deleteCategory(cat.id)}
                                            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                                            title="Delete Category"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>

            {/* Add Location Modal */}
            {isLocModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden transform transition-all">
                        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                            <h3 className="font-bold text-slate-900">Add Location</h3>
                            <button onClick={() => setIsLocModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                                <Plus className="w-6 h-6 rotate-45" />
                            </button>
                        </div>
                        <form onSubmit={async (e) => {
                            e.preventDefault()
                            const formData = new FormData(e.currentTarget)
                            await fetch('/api/master/locations', {
                                method: 'POST',
                                body: JSON.stringify(Object.fromEntries(formData)),
                            })
                            setIsLocModalOpen(false)
                            fetchLocations()
                        }} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1.5">Location Name</label>
                                <input
                                    name="name"
                                    placeholder="E.g., Server Room A"
                                    required
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setIsLocModalOpen(false)} className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-500/30 transition-all">Add Location</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Add Category Modal */}
            {isCatModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden transform transition-all">
                        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                            <h3 className="font-bold text-slate-900">Add Category</h3>
                            <button onClick={() => setIsCatModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                                <Plus className="w-6 h-6 rotate-45" />
                            </button>
                        </div>
                        <form onSubmit={async (e) => {
                            e.preventDefault()
                            const formData = new FormData(e.currentTarget)
                            await fetch('/api/master/categories', {
                                method: 'POST',
                                body: JSON.stringify(Object.fromEntries(formData)),
                            })
                            setIsCatModalOpen(false)
                            fetchCategories()
                        }} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1.5">Category Name</label>
                                <input
                                    name="name"
                                    placeholder="E.g., Electronics"
                                    required
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all outline-none"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setIsCatModalOpen(false)} className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-purple-600 text-white font-medium rounded-xl hover:bg-purple-700 shadow-lg shadow-purple-500/30 transition-all">Add Category</button>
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
            } catch (error) {
                console.error('Failed to fetch audit logs', error)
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
    const [maintenanceMode, setMaintenanceMode] = useState(false)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        async function fetchSettings() {
            try {
                const res = await fetch('/api/settings/maintenance')
                const data = await res.json()
                setMaintenanceMode(data.enabled)
            } catch (error) {
                console.error('Failed to fetch maintenance settings', error)
            } finally {
                setIsLoading(false)
            }
        }
        fetchSettings()
    }, [])

    async function toggleMaintenance() {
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
        } catch (error) {
            alert('Failed to update maintenance mode')
        }
    }

    async function handleExportPDF() {
        try {
            const res = await fetch('/api/reports/export?format=json')
            const tickets = await res.json()
            const { generatePDFReport } = await import('@/lib/pdf-export')
            generatePDFReport(tickets)
        } catch (error) {
            console.error('Failed to export PDF', error)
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
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${maintenanceMode ? 'bg-red-600' : 'bg-slate-200'
                        }`}
                >
                    <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${maintenanceMode ? 'translate-x-6' : 'translate-x-1'
                            }`}
                    />
                </button>
            </div>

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
