'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
    LayoutDashboard, Box, Boxes, Ticket, CheckSquare, LogOut, User, Settings,
    Calendar, BarChart2, Book, Package, ShoppingCart, Database, ClipboardCheck,
    Wrench, MessageCircle, ArrowLeftRight, PackagePlus, ChevronDown, ChevronRight,
    LifeBuoy, Layers, FileText, PackageCheck
} from 'lucide-react'
import { useSession, signOut } from 'next-auth/react'
import { useState, useEffect } from 'react'
import ThemeToggle from './ThemeToggle'
import { useLanguage } from '@/lib/i18n/LanguageContext'

// Role-based menu configuration
const ROLE_MENU_ACCESS: Record<string, string[]> = {
    EMPLOYEE: ['dashboard', 'calendar', 'tickets', 'chat', 'kb', 'settings'],
    TECHNICIAN: ['dashboard', 'analytics', 'calendar', 'support', 'tickets', 'tasks', 'chat',
        'assets', 'asset-list', 'checkouts', 'maintenance', 'kb',
        'inventory', 'stock', 'request-stock', 'request-replacement',
        'procurement', 'purchase-requests', 'goods-receipt', 'settings'],
    MANAGER: ['all'],
    SUPER_ADMIN: ['all'],
    ADMIN: ['all']
}

// Grouped navigation structure
interface NavItem {
    name: string
    href?: string
    icon: React.ElementType
    key: string
    children?: NavItem[]
}

const navigation: NavItem[] = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, key: 'dashboard' },
    { name: 'Analytics', href: '/dashboard/analytics', icon: BarChart2, key: 'analytics' },
    { name: 'Calendar', href: '/dashboard/calendar', icon: Calendar, key: 'calendar' },
    {
        name: 'Support',
        icon: LifeBuoy,
        key: 'support',
        children: [
            { name: 'Tickets', href: '/dashboard/tickets', icon: Ticket, key: 'tickets' },
            { name: 'Tasks', href: '/dashboard/tasks', icon: CheckSquare, key: 'tasks' },
            { name: 'Chat Management', href: '/dashboard/chat', icon: MessageCircle, key: 'chat' },
        ]
    },
    {
        name: 'Assets',
        icon: Box,
        key: 'assets',
        children: [
            { name: 'Daftar Aset', href: '/dashboard/assets', icon: Boxes, key: 'asset-list' },
            { name: 'Checkouts', href: '/dashboard/equipment-checkout', icon: ClipboardCheck, key: 'checkouts' },
            { name: 'Maintenance', href: '/dashboard/maintenance', icon: Wrench, key: 'maintenance' },
        ]
    },
    {
        name: 'Inventory',
        icon: Package,
        key: 'inventory',
        children: [
            { name: 'Stok Barang', href: '/dashboard/inventory', icon: Layers, key: 'stock' },
            { name: 'Request Stock', href: '/dashboard/stock-requests', icon: PackagePlus, key: 'request-stock' },
            { name: 'Request Penggantian', href: '/dashboard/replacement-requests', icon: ArrowLeftRight, key: 'request-replacement' },
        ]
    },
    {
        name: 'Procurement',
        icon: ShoppingCart,
        key: 'procurement',
        children: [
            { name: 'Purchase Requests', href: '/dashboard/purchase-requests', icon: FileText, key: 'purchase-requests' },
            { name: 'Goods Receipt', href: '/dashboard/goods-receipt', icon: PackageCheck, key: 'goods-receipt' },
        ]
    },
    { name: 'Knowledge Base', href: '/dashboard/kb', icon: Book, key: 'kb' },
    { name: 'Master Data', href: '/dashboard/settings/master-data', icon: Database, key: 'master-data' },
    { name: 'Settings', href: '/dashboard/settings', icon: Settings, key: 'settings' },
]

export function Sidebar() {
    const pathname = usePathname()
    const { data: session, update } = useSession()
    const { t } = useLanguage()
    const user = session?.user
    const [features, setFeatures] = useState<Record<string, boolean>>({})
    const [menuPermissions, setMenuPermissions] = useState<Record<string, boolean>>({})
    const [expandedGroups, setExpandedGroups] = useState<string[]>(['support', 'assets', 'inventory', 'procurement'])

    // Force session refresh on mount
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

    const getInitials = (name: string) => {
        return name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .substring(0, 2)
    }

    // Check if user has access to menu based on role
    const hasRoleAccess = (menuKey: string): boolean => {
        const role = user?.role || 'EMPLOYEE'
        const allowedMenus = ROLE_MENU_ACCESS[role] || []
        if (allowedMenus.includes('all')) return true
        return allowedMenus.includes(menuKey)
    }

    // Check if menu is enabled (dynamic permissions override)
    const isMenuEnabled = (menuKey: string): boolean => {
        if (user?.role === 'SUPER_ADMIN') return true
        // Check dynamic permissions first
        if (menuPermissions[menuKey] === false) return false
        // Then check role-based access
        return hasRoleAccess(menuKey)
    }

    // Check if any child in group is accessible
    const hasAccessibleChildren = (item: NavItem): boolean => {
        if (!item.children) return true
        return item.children.some(child => isMenuEnabled(child.key))
    }

    // Toggle group expand/collapse
    const toggleGroup = (key: string) => {
        setExpandedGroups(prev =>
            prev.includes(key)
                ? prev.filter(k => k !== key)
                : [...prev, key]
        )
    }

    // Check if any child route is active
    const isGroupActive = (item: NavItem): boolean => {
        if (!item.children) return false
        return item.children.some(child => child.href && pathname === child.href)
    }

    // Render a single menu item
    const renderMenuItem = (item: NavItem, isChild = false) => {
        if (!item.href) return null

        const isActive = pathname === item.href
        const isEnabled = isMenuEnabled(item.key)

        if (!isEnabled) return null // Hidden approach

        return (
            <Link
                key={item.key}
                href={item.href}
                className={`group flex items-center rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 relative overflow-hidden ${isChild ? 'ml-6 py-2' : ''} ${isActive
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_0_20px_rgba(37,99,235,0.3)] border border-blue-400/30'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white hover:translate-x-1'
                    }`}
            >
                {isActive && <div className="absolute inset-0 bg-white/20 blur-md pointer-events-none" />}
                <item.icon className={`${isChild ? 'mr-2 h-4 w-4' : 'mr-3 h-5 w-5'} flex-shrink-0 transition-colors relative z-10 ${isActive ? 'text-white drop-shadow-md' : 'text-slate-500 group-hover:text-blue-400'
                    }`} />
                <span className="relative z-10">{t(`menu.${item.key}`) || item.name}</span>
            </Link>
        )
    }

    // Render a group with children
    const renderGroup = (item: NavItem) => {
        if (!hasAccessibleChildren(item)) return null
        if (!isMenuEnabled(item.key)) return null

        const isExpanded = expandedGroups.includes(item.key)
        const isActive = isGroupActive(item)

        return (
            <div key={item.key} className="space-y-1">
                <button
                    onClick={() => toggleGroup(item.key)}
                    className={`w-full group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${isActive
                        ? 'bg-white/10 text-white border border-white/5'
                        : 'text-slate-400 hover:bg-white/5 hover:text-white'
                        }`}
                >
                    <div className="flex items-center">
                        <item.icon className={`mr-3 h-5 w-5 flex-shrink-0 transition-colors ${isActive ? 'text-blue-400 drop-shadow-md' : 'text-slate-500 group-hover:text-blue-400'
                            }`} />
                        {t(`menu.${item.key}`) || item.name}
                    </div>
                    {isExpanded
                        ? <ChevronDown className="h-4 w-4 text-slate-500 group-hover:text-white" />
                        : <ChevronRight className="h-4 w-4 text-slate-500 group-hover:text-white" />
                    }
                </button>
                {isExpanded && item.children && (
                    <div className="space-y-1 border-l border-slate-700 ml-4">
                        {item.children.map(child => renderMenuItem(child, true))}
                    </div>
                )}
            </div>
        )
    }

    return (
        <div className="flex h-full w-64 flex-col bg-slate-900/95 backdrop-blur-xl border-r border-white/5 text-white shadow-2xl relative overflow-hidden">
            {/* Ambient Background Glow */}
            <div className="absolute top-0 left-0 w-full h-96 bg-blue-600/20 blur-[100px] pointer-events-none" />
            <div className="absolute bottom-0 right-0 w-full h-96 bg-purple-600/10 blur-[100px] pointer-events-none" />

            <div className="flex h-20 items-center px-6 border-b border-white/5 bg-white/5 backdrop-blur-sm relative z-10">
                <Link href="/dashboard" className="flex items-center gap-3 group w-full">
                    <div className="relative">
                        <div className="absolute inset-0 bg-blue-500 blur-lg opacity-50 group-hover:opacity-100 transition-opacity" />
                        <div className="relative h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform duration-300 border border-white/10">
                            <span className="text-white font-black text-xl tracking-tight">N</span>
                        </div>
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-white tracking-tight group-hover:text-blue-200 transition-colors">NexHub</h1>
                        <p className="text-[10px] text-slate-400 font-medium tracking-wider uppercase">v1.1.1 Stable</p>
                    </div>
                </Link>
            </div>

            <nav className="flex-1 space-y-1.5 px-4 py-6 overflow-y-auto custom-scrollbar relative z-10">
                {navigation.map((item) => {
                    // Feature flag checks
                    if (item.key === 'inventory' && features['ENABLE_INVENTORY'] === false) return null
                    if (item.key === 'procurement' && features['ENABLE_PURCHASE_REQUESTS'] === false) return null

                    // Render group or single item
                    if (item.children) {
                        return renderGroup(item)
                    }
                    return renderMenuItem(item)
                })}
            </nav>

            <div className="p-4 relative z-10">
                <div className="rounded-2xl bg-white/5 border border-white/10 p-4 shadow-lg backdrop-blur-md hover:bg-white/10 transition-colors">
                    <div className="flex items-center gap-3 mb-3">
                        <div className="flex-shrink-0">
                            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold shadow-inner ring-2 ring-white/10">
                                {user?.name ? getInitials(user.name) : <User className="h-5 w-5" />}
                            </div>
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-white truncate leading-tight">
                                {user?.name || 'Guest User'}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate font-medium">
                                {user?.role || 'Guest'}
                            </p>
                        </div>
                        <button
                            onClick={() => signOut({ callbackUrl: '/login' })}
                            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-red-500/20 hover:border-red-500/50 border border-transparent transition-all"
                            title="Sign Out"
                        >
                            <LogOut className="h-4 w-4" />
                        </button>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-white/10">
                        <ThemeToggle />
                        <span className="text-[10px] text-slate-500 font-mono bg-black/20 px-2 py-0.5 rounded-full">v1.1.1</span>
                    </div>
                </div>
            </div>
        </div>
    )
}
