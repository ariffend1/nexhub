'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Box, Ticket, CheckSquare, LogOut, User, Settings, Calendar, BarChart2, Book, Package, ShoppingCart, Database, QrCode, Wrench } from 'lucide-react'
import { useSession, signOut } from 'next-auth/react'
import { useState, useEffect } from 'react'
import NotificationBell from './NotificationBell'
import ThemeToggle from './ThemeToggle'

const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Analytics', href: '/dashboard/analytics', icon: BarChart2 },
    { name: 'Calendar', href: '/dashboard/calendar', icon: Calendar },
    { name: 'Assets', href: '/dashboard/assets', icon: Box },
    { name: 'Tickets', href: '/dashboard/tickets', icon: Ticket },
    { name: 'Tasks', href: '/dashboard/tasks', icon: CheckSquare },
    { name: 'Equipment Checkout', href: '/dashboard/equipment-checkout', icon: QrCode },
    { name: 'Maintenance', href: '/dashboard/maintenance', icon: Wrench },
    { name: 'Knowledge Base', href: '/dashboard/kb', icon: Book },
    { name: 'Inventory', href: '/dashboard/inventory', icon: Package },
    { name: 'Purchase Requests', href: '/dashboard/purchase-requests', icon: ShoppingCart },
    { name: 'Master Data', href: '/dashboard/settings/master-data', icon: Database },
    { name: 'Settings', href: '/dashboard/settings', icon: Settings },
]

export function Sidebar() {
    const pathname = usePathname()
    const { data: session, update } = useSession()
    const user = session?.user
    const [features, setFeatures] = useState<Record<string, boolean>>({})

    // Force session refresh on mount to ensure fresh user data
    useEffect(() => {
        update()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useEffect(() => {
        fetch('/api/settings/toggle')
            .then(res => res.json())
            .then(data => setFeatures(data))
            .catch(err => console.error('Failed to fetch features', err))
    }, [])

    // Get initials from name
    const getInitials = (name: string) => {
        return name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .substring(0, 2)
    }

    return (
        <div className="flex h-full w-64 flex-col bg-slate-900 text-white shadow-xl">
            <div className="flex h-16 items-center justify-between px-4 border-b border-slate-800 bg-slate-900/50">
                <Link href="/dashboard" className="flex items-center gap-2 group">
                    <div className="relative">
                        <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all group-hover:scale-105">
                            <span className="text-white font-bold text-lg">N</span>
                        </div>
                    </div>
                    <div>
                        <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">NexHub</h1>
                        <p className="text-xs text-slate-400">v5.0.0</p>
                    </div>
                </Link>
                <NotificationBell />
            </div>
            <nav className="flex-1 space-y-1 px-3 py-4">
                {navigation.filter(item => {
                    // Feature Flag Checks
                    if (item.name === 'Inventory' && features['ENABLE_INVENTORY'] === false) return false
                    if (item.name === 'Purchase Requests' && features['ENABLE_PURCHASE_REQUESTS'] === false) return false
                    // Note: User Management is a sub-feature of Settings, handled within Settings page, but we can also hide Master Data if needed.
                    // For now, we only hide top-level items.

                    if (user?.role === 'EMPLOYEE') {
                        // Employee only sees Dashboard, Tickets, Settings
                        return ['Dashboard', 'Tickets', 'Settings'].includes(item.name)
                    }
                    if (user?.role === 'TECHNICIAN') {
                        // Technician hides Master Data and Purchase Requests
                        return !['Master Data', 'Purchase Requests'].includes(item.name)
                    }
                    return true
                }).map((item) => {
                    const isActive = pathname === item.href
                    return (
                        <Link
                            key={item.name}
                            href={item.href}
                            className={`group flex items-center rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${isActive
                                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30 translate-x-1'
                                : 'text-slate-400 hover:bg-slate-800 hover:text-white hover:translate-x-1'
                                }`}
                        >
                            <item.icon className={`mr-3 h-5 w-5 flex-shrink-0 transition-colors ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'}`} />
                            {item.name}
                        </Link>
                    )
                })}
            </nav>
            <div className="border-t border-slate-800 p-4 bg-slate-900/50">
                <div className="flex items-center gap-3 mb-3">
                    <div className="flex-shrink-0">
                        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold shadow-lg">
                            {user?.name ? getInitials(user.name) : <User className="h-5 w-5" />}
                        </div>
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">
                            {user?.name || 'Guest User'}
                        </p>
                        <p className="text-xs text-slate-400 truncate">
                            {user?.email || 'Sign in to view profile'}
                        </p>
                    </div>
                    <button
                        onClick={() => signOut({ callbackUrl: '/login' })}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 transition-colors"
                        title="Sign Out"
                    >
                        <LogOut className="h-5 w-5" />
                    </button>
                </div>
                <div className="flex items-center justify-center gap-2">
                    <ThemeToggle />
                    <span className="text-[10px] text-slate-600 font-mono">v5.0.0</span>
                </div>
            </div>
        </div >
    )
}

