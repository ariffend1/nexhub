'use client'

import { useState, useEffect } from 'react'
import { User, Shield, Activity, Save, Plus, Database, ToggleLeft, ToggleRight, Cpu } from 'lucide-react'
import { useSession } from 'next-auth/react'

interface UserData {
    id: string
    name: string
    email: string
    role: string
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
                                    {(session?.user?.role === 'MANAGER' || session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN') && (
                                        <button
                                            onClick={() => setActiveTab('admin')}
                                            className={`flex items-center px-4 py-3 text-sm font-medium ${activeTab === 'admin' ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600' : 'text-slate-600 hover:bg-slate-50'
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
                            {session?.user?.role === 'SUPER_ADMIN' && (
                                <button
                                    onClick={() => setActiveTab('features')}
                                    className={`flex items-center px-4 py-3 text-sm font-medium ${activeTab === 'features' ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600' : 'text-slate-600 hover:bg-slate-50'
                                        }`}
                                >
                                    <Cpu className="w-5 h-5 mr-3" />
                                    Feature Control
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
                    {activeTab === 'features' && session?.user?.role === 'SUPER_ADMIN' && <FeatureControl />}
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
    const { data: session } = useSession()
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
            } catch (error) {
                console.error('Failed to fetch settings', error)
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
    const [features, setFeatures] = useState<Record<string, boolean>>({})
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        fetchFeatures()
    }, [])

    async function fetchFeatures() {
        try {
            const res = await fetch('/api/settings/toggle')
            const data = await res.json()
            setFeatures(data)
        } catch (error) {
            console.error('Failed to fetch features', error)
        } finally {
            setIsLoading(false)
        }
    }

    async function toggleFeature(key: string, currentValue: boolean) {
        // Optimistic update
        setFeatures(prev => ({ ...prev, [key]: !currentValue }))

        try {
            await fetch('/api/settings/toggle', {
                method: 'POST',
                body: JSON.stringify({ key, enabled: !currentValue })
            })
        } catch (error) {
            console.error('Failed to toggle feature', error)
            // Revert on error
            setFeatures(prev => ({ ...prev, [key]: currentValue }))
            alert('Failed to update feature toggle')
        }
    }

    const featureList = [
        { key: 'MAINTENANCE_MODE', label: 'Maintenance Mode', description: 'Lock system for all users except Admins/Managers.' },
        { key: 'ENABLE_TICKET_CREATION', label: 'Ticket Creation', description: 'Allow users to create new tickets.' },
        { key: 'ENABLE_INVENTORY', label: 'Inventory System', description: 'Show Inventory menu and features.' },
        { key: 'ENABLE_PURCHASE_REQUESTS', label: 'Purchase Requests', description: 'Show Purchase Request menu and features.' },
        { key: 'ENABLE_USER_MANAGEMENT', label: 'User Management', description: 'Allow Managers to access User Management.' },
        { key: 'ENABLE_OPNAME_PRINT', label: 'Print Opname', description: 'Allow Managers to print Stock Opname reports.' },
        { key: 'ENABLE_ADMIN_MAINTENANCE', label: 'Admin Maintenance Access', description: 'Allow Admins to toggle Maintenance Mode.' },
    ]

    if (isLoading) return <div>Loading features...</div>

    return (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 space-y-6">
            <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-purple-100 text-purple-600 rounded-lg">
                    <Cpu className="w-6 h-6" />
                </div>
                <div>
                    <h2 className="text-xl font-bold text-slate-900">Feature Control Board</h2>
                    <p className="text-sm text-slate-500">Master switches to enable or disable system capabilities instantly.</p>
                </div>
            </div>

            <div className="grid gap-4">
                {featureList.map((feature) => {
                    // Special case for Maintenance Mode: Default false, others Default true
                    const activeState = feature.key === 'MAINTENANCE_MODE'
                        ? (features['MAINTENANCE_MODE'] || false)
                        : (features[feature.key] ?? true)

                    return (
                        <div key={feature.key} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200 hover:border-purple-200 transition-colors">
                            <div>
                                <h3 className="font-bold text-slate-900">{feature.label}</h3>
                                <p className="text-sm text-slate-500">{feature.description}</p>
                            </div>
                            <button
                                onClick={() => toggleFeature(feature.key, activeState)}
                                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 ${activeState ? 'bg-purple-600' : 'bg-slate-300'}`}
                            >
                                <span
                                    className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${activeState ? 'translate-x-6' : 'translate-x-1'}`}
                                />
                            </button>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
