'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
    LayoutDashboard, Box, Boxes, Ticket, CheckSquare, LogOut, User, Settings,
    Calendar, BarChart2, Book, Package, ShoppingCart, Database, ClipboardCheck,
    Wrench, MessageCircle, ArrowLeftRight, PackagePlus, ChevronDown, ChevronRight,
    LifeBuoy, Layers, FileText, PackageCheck, Globe, Users, Activity, QrCode
} from 'lucide-react'
import { useSession, signOut } from 'next-auth/react'
import { useState, useEffect } from 'react'
import ThemeToggle from './ThemeToggle'
import { useLanguage } from '@/lib/i18n/LanguageContext'

// Role-based menu configuration
const ROLE_MENU_ACCESS: Record<string, string[]> = {
    EMPLOYEE: ['dashboard', 'calendar', 'tickets', 'chat', 'kb', 'settings', 'directory'],
    TECHNICIAN: ['dashboard', 'analytics', 'calendar', 'support', 'tickets', 'chat',
        'assets', 'asset-list', 'checkouts', 'maintenance', 'kb', 'directory',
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
    { name: 'Reports', href: '/dashboard/reports', icon: FileText, key: 'reports' },
    { name: 'Users', href: '/dashboard/admin/users', icon: Users, key: 'users' },
    { name: 'Audit Log', href: '/dashboard/admin/audit', icon: Activity, key: 'audit' },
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
            { name: 'Scan Asset', href: '/dashboard/assets/scan', icon: QrCode, key: 'scan-asset' },
            { name: 'Checkouts', href: '/dashboard/equipment-checkout', icon: ClipboardCheck, key: 'checkouts' },
            { name: 'Maintenance', href: '/dashboard/maintenance', icon: Wrench, key: 'maintenance' },
        ]
    },
    { name: 'IT Directory', href: '/dashboard/directory', icon: Globe, key: 'directory' },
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

        // Security Hardcheck: Admin menus ONLY for ADMIN, SUPER_ADMIN, and MANAGER
        if ((menuKey === 'users' || menuKey === 'audit') && !['ADMIN', 'SUPER_ADMIN', 'MANAGER'].includes(user?.role || '')) {
            return false
        }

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
                className={`group flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ${isChild ? 'ml-6 py-2' : ''} ${isActive
                    ? 'bg-slate-800 text-white border-l-2 border-blue-500'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
            >
                <item.icon className={`${isChild ? 'mr-2 h-4 w-4' : 'mr-3 h-5 w-5'} flex-shrink-0 transition-colors ${isActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'
                    }`} />
                <span>{t(`menu.${item.key}`) || item.name}</span>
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
                    className={`w-full group flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ${isActive
                        ? 'bg-slate-800/80 text-slate-200'
                        : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                        }`}
                >
                    <div className="flex items-center">
                        <item.icon className={`mr-3 h-5 w-5 flex-shrink-0 transition-colors ${isActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'
                            }`} />
                        {t(`menu.${item.key}`) || item.name}
                    </div>
                    {isExpanded
                        ? <ChevronDown className="h-4 w-4 text-slate-500" />
                        : <ChevronRight className="h-4 w-4 text-slate-500" />
                    }
                </button>
                {isExpanded && item.children && (
                    <div className="space-y-1 border-l border-slate-700/50 ml-4">
                        {item.children.map(child => renderMenuItem(child, true))}
                    </div>
                )}
            </div>
        )
    }

    return (
        <div className="flex h-full w-64 flex-col bg-slate-900 border-r border-slate-800 text-white">
            {/* No ambient glow - clean flat design */}

            <div className="flex h-20 items-center px-6 border-b border-slate-800">
                <Link href="/dashboard" className="flex items-center gap-3 group w-full">
                    <div className="relative">
                        <div className="h-10 w-10 rounded-lg bg-blue-600 flex items-center justify-center">
                            <span className="text-white font-bold text-xl">N</span>
                        </div>
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-slate-100 tracking-tight">NexHub</h1>
                        <p className="text-[10px] text-slate-500 font-medium tracking-wider uppercase">v1.1.1 Stable</p>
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

            <div className="p-4">
                <div className="rounded-lg bg-slate-800/60 border border-slate-700/50 p-4">
                    <div className="flex items-center gap-3 mb-3">
                        <div className="flex-shrink-0">
                            <div className="h-10 w-10 rounded-full bg-slate-700 flex items-center justify-center text-blue-400 font-bold">
                                {user?.name ? getInitials(user.name) : <User className="h-5 w-5" />}
                            </div>
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-slate-200 truncate leading-tight">
                                {user?.name || 'Guest User'}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate font-medium">
                                {user?.role || 'Guest'}
                            </p>
                        </div>
                        <button
                            onClick={() => signOut({ callbackUrl: '/login' })}
                            className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-900/30 transition-all"
                            title="Sign Out"
                        >
                            <LogOut className="h-4 w-4" />
                        </button>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-slate-700/50">
                        <ThemeToggle />
                        <span className="text-[10px] text-slate-500 font-mono bg-slate-800 px-2 py-0.5 rounded-full">v1.1.1</span>
                    </div>
                </div>
            </div>
        </div>
    )
}
