'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Box, Ticket, CheckSquare, LogOut, User, Settings, Calendar, BarChart2, Book, Package, ShoppingCart, Database, QrCode, Wrench, MessageCircle, RefreshCw, Archive } from 'lucide-react'
import { useSession, signOut } from 'next-auth/react'
import { useState, useEffect } from 'react'
import ThemeToggle from './ThemeToggle'
import { useLanguage } from '@/lib/i18n/LanguageContext'


const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, key: 'dashboard' },
    // TEMPORARILY DISABLED - Uncomment when ready
    // { name: 'Analytics', href: '/dashboard/analytics', icon: BarChart2, key: 'analytics' },
    // { name: 'Calendar', href: '/dashboard/calendar', icon: Calendar, key: 'calendar' },
    // { name: 'Assets', href: '/dashboard/assets', icon: Box, key: 'assets' },
    { name: 'Tickets', href: '/dashboard/tickets', icon: Ticket, key: 'tickets' },
    { name: 'Tasks', href: '/dashboard/tasks', icon: CheckSquare, key: 'tasks' },
    // { name: 'Chat Management', href: '/dashboard/chat', icon: MessageCircle, key: 'chat' },
    // { name: 'Equipment Checkout', href: '/dashboard/equipment-checkout', icon: QrCode, key: 'equipment-checkout' },
    // { name: 'Maintenance', href: '/dashboard/maintenance', icon: Wrench, key: 'maintenance' },
    // { name: 'Knowledge Base', href: '/dashboard/kb', icon: Book, key: 'kb' },
    // { name: 'Inventory', href: '/dashboard/inventory', icon: Package, key: 'inventory' },
    // { name: 'Stock Requests', href: '/dashboard/stock-requests', icon: Archive, key: 'stock-requests' },
    // { name: 'Replacement Requests', href: '/dashboard/replacement-requests', icon: RefreshCw, key: 'replacement-requests' },
    // { name: 'Purchase Requests', href: '/dashboard/purchase-requests', icon: ShoppingCart, key: 'purchase-requests' },
    // { name: 'Goods Receipt', href: '/dashboard/goods-receipt', icon: Package, key: 'goods-receipt' },
    // { name: 'Master Data', href: '/dashboard/settings/master-data', icon: Database, key: 'master-data' },
    { name: 'Settings', href: '/dashboard/settings', icon: Settings, key: 'settings' },
]

export function Sidebar() {
    const pathname = usePathname()
    const { data: session, update } = useSession()
    const { t } = useLanguage()
    const user = session?.user
    const [features, setFeatures] = useState<Record<string, boolean>>({})
    const [menuPermissions, setMenuPermissions] = useState<Record<string, boolean>>({})

    // Force session refresh on mount to ensure fresh user data
    useEffect(() => {
        update()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // Fetch global feature toggles
    useEffect(() => {
        fetch('/api/settings/toggle')
            .then(res => res.json())
            .then(data => setFeatures(data))
            .catch(err => console.error('Failed to fetch features', err))
    }, [])

    // Fetch menu permissions for current user's role
    useEffect(() => {
        if (user?.role && user.role !== 'SUPER_ADMIN') {
            fetch(`/api/settings/toggle?role=${user.role}`)
                .then(res => res.json())
                .then(data => setMenuPermissions(data))
                .catch(err => console.error('Failed to fetch menu permissions', err))
        }
    }, [user?.role])

    // Get initials from name
    const getInitials = (name: string) => {
        return name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .substring(0, 2)
    }

    // Check if menu is enabled based on permissions
    const isMenuEnabled = (menuKey: string) => {
        // SUPER_ADMIN always has full access
        if (user?.role === 'SUPER_ADMIN') return true
        // Use stored permission, default to enabled if not set
        return menuPermissions[menuKey] ?? true
    }

    return (
        <div className="flex h-full w-64 flex-col bg-slate-900 text-white shadow-xl">
            <div className="flex h-16 items-center px-4 border-b border-slate-800 bg-slate-900/50">
                <Link href="/dashboard" className="flex items-center gap-2 group">
                    <div className="relative">
                        <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all group-hover:scale-105">
                            <span className="text-white font-bold text-lg">N</span>
                        </div>
                    </div>
                    <div>
                        <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">NexHub</h1>
                        <p className="text-xs text-slate-400">v4.3.0</p>
                    </div>
                </Link>
            </div>
            <nav className="flex-1 space-y-1 px-3 py-4">
                {navigation.filter(item => {
                    // Feature Flag Checks
                    if (item.name === 'Inventory' && features['ENABLE_INVENTORY'] === false) return false
                    if (item.name === 'Purchase Requests' && features['ENABLE_PURCHASE_REQUESTS'] === false) return false

                    // Role-based visibility (hard-coded legacy rules)
                    if (user?.role === 'EMPLOYEE') {
                        return ['Dashboard', 'Tickets', 'Tasks', 'Settings'].includes(item.name)
                    }
                    if (user?.role === 'TECHNICIAN') {
                        return !['Master Data', 'Purchase Requests'].includes(item.name)
                    }
                    return true
                }).map((item) => {
                    const isActive = pathname === item.href
                    const isEnabled = isMenuEnabled(item.key)

                    // Disabled menu (greyed out)
                    if (!isEnabled) {
                        return (
                            <div
                                key={item.name}
                                className="group flex items-center rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 cursor-not-allowed opacity-50"
                                title="Menu ini tidak tersedia untuk role Anda"
                            >
                                <item.icon className="mr-3 h-5 w-5 flex-shrink-0 text-slate-600" />
                                {t(`menu.${item.key}`)}
                            </div>
                        )
                    }

                    // Enabled menu (normal)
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
                            {t(`menu.${item.key}`)}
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
                    <span className="text-[10px] text-slate-600 font-mono">v4.3.0</span>
                </div>
            </div>
        </div >
    )
}
