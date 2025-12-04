'use client'

import { useState } from 'react'
import { User, Shield, Database, Activity, Save, AlertTriangle } from 'lucide-react'

export default function SettingsPage() {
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
                            <button
                                onClick={() => setActiveTab('admin')}
                                className={`flex items-center px-4 py-3 text-sm font-medium ${activeTab === 'admin' ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600' : 'text-slate-600 hover:bg-slate-50'
                                    }`}
                            >
                                <Shield className="w-5 h-5 mr-3" />
                                User Access Control
                            </button>
                            <button
                                onClick={() => setActiveTab('master')}
                                className={`flex items-center px-4 py-3 text-sm font-medium ${activeTab === 'master' ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600' : 'text-slate-600 hover:bg-slate-50'
                                    }`}
                            >
                                <Database className="w-5 h-5 mr-3" />
                                Master Data
                            </button>
                            <button
                                onClick={() => setActiveTab('audit')}
                                className={`flex items-center px-4 py-3 text-sm font-medium ${activeTab === 'audit' ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600' : 'text-slate-600 hover:bg-slate-50'
                                    }`}
                            >
                                <Activity className="w-5 h-5 mr-3" />
                                Audit Logs
                            </button>
                        </nav>
                    </div>
                </div>

                {/* Content Area */}
                <div className="flex-1">
                    {activeTab === 'profile' && <ProfileSettings />}
                    {activeTab === 'admin' && <AdminSettings />}
                    {activeTab === 'master' && <MasterDataSettings />}
                    {activeTab === 'audit' && <AuditLogSettings />}
                </div>
            </div>
        </div>
    )
}

function ProfileSettings() {
    return (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 space-y-6">
            <h2 className="text-xl font-bold text-slate-900">Profile Settings</h2>
            <div className="flex items-center gap-4">
                <div className="h-20 w-20 rounded-full bg-slate-200 flex items-center justify-center text-slate-500">
                    <User className="w-10 h-10" />
                </div>
                <button className="px-4 py-2 bg-white border border-slate-300 rounded-md text-sm font-medium text-slate-700 hover:bg-slate-50">
                    Change Photo
                </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                    <input type="text" defaultValue="Demo User" className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                    <input type="email" defaultValue="demo@nexit.com" className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">New Password</label>
                    <input type="password" placeholder="Leave blank to keep current" className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900" />
                </div>
            </div>
            <div className="pt-4">
                <button className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                    <Save className="w-4 h-4 mr-2" />
                    Save Changes
                </button>
            </div>
        </div>
    )
}

function AdminSettings() {
    const users = [
        { id: 1, name: 'John Doe', email: 'john@nexit.com', role: 'TECHNICIAN', status: 'ACTIVE' },
        { id: 2, name: 'Jane Smith', email: 'jane@nexit.com', role: 'EMPLOYEE', status: 'PENDING' },
        { id: 3, name: 'Bob Wilson', email: 'bob@nexit.com', role: 'EMPLOYEE', status: 'BLOCKED' },
    ]

    return (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-slate-900">User Access Control</h2>
                <button className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm">Add User</button>
            </div>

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
                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                  ${user.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
                                        user.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                                            'bg-red-100 text-red-800'}`}>
                                    {user.status}
                                </span>
                            </td>
                            <td className="px-4 py-3 text-right text-sm font-medium space-x-2">
                                {user.status === 'PENDING' && (
                                    <button className="text-green-600 hover:text-green-900">Approve</button>
                                )}
                                {user.status !== 'BLOCKED' ? (
                                    <button className="text-red-600 hover:text-red-900">Block</button>
                                ) : (
                                    <button className="text-blue-600 hover:text-blue-900">Unblock</button>
                                )}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}

function MasterDataSettings() {
    return (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 space-y-6">
            <h2 className="text-xl font-bold text-slate-900">Master Data</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="border border-slate-200 rounded-lg p-4">
                    <h3 className="font-semibold mb-3">Locations</h3>
                    <ul className="space-y-2 text-sm text-slate-600 mb-4">
                        <li>Head Office - Server Room</li>
                        <li>Head Office - Lobby</li>
                        <li>Warehouse A</li>
                    </ul>
                    <button className="text-sm text-blue-600 hover:underline">+ Add Location</button>
                </div>
                <div className="border border-slate-200 rounded-lg p-4">
                    <h3 className="font-semibold mb-3">Asset Categories</h3>
                    <ul className="space-y-2 text-sm text-slate-600 mb-4">
                        <li>Laptop</li>
                        <li>Server</li>
                        <li>Networking</li>
                        <li>Peripherals</li>
                    </ul>
                    <button className="text-sm text-blue-600 hover:underline">+ Add Category</button>
                </div>
            </div>
        </div>
    )
}

function AuditLogSettings() {
    const logs = [
        { id: 1, action: 'LOGIN', user: 'John Doe', details: 'Logged in from IP 192.168.1.1', time: '2 mins ago' },
        { id: 2, action: 'CREATE_TICKET', user: 'Jane Smith', details: 'Created ticket #T-1023', time: '1 hour ago' },
        { id: 3, action: 'DELETE_ASSET', user: 'Admin', details: 'Deleted asset A-001 (Broken Monitor)', time: '3 hours ago' },
    ]

    return (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-xl font-bold text-slate-900">Audit Logs</h2>
                    <p className="text-sm text-slate-500">Showing last 6 months. Older logs are archived.</p>
                </div>
                <button className="flex items-center px-3 py-2 bg-slate-100 text-slate-600 rounded-md text-sm hover:bg-slate-200">
                    <Database className="w-4 h-4 mr-2" />
                    View Archives
                </button>
            </div>

            <div className="space-y-4">
                {logs.map(log => (
                    <div key={log.id} className="flex items-start p-3 bg-slate-50 rounded-lg border border-slate-100">
                        <div className={`mt-1 p-1.5 rounded-full mr-3 
              ${log.action === 'DELETE_ASSET' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                            <Activity className="w-4 h-4" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="font-semibold text-slate-900">{log.action}</span>
                                <span className="text-sm text-slate-500">by {log.user}</span>
                            </div>
                            <p className="text-sm text-slate-600">{log.details}</p>
                            <p className="text-xs text-slate-400 mt-1">{log.time}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
