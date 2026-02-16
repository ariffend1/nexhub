'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import {
    Home,
    Box,
    QrCode,
    Wrench,
    Menu,
    X,
    Ticket,
    CheckSquare,
    Users,
    Settings,
    FileText,
    ShoppingCart,
    BarChart2,
    Calendar,
    Book,
    ClipboardList
} from 'lucide-react'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils' // Assuming utils exists, or I will use template literals if not

// Main Navigation Items (Always visible)
const mainNavItems = [
    { name: 'Home', href: '/dashboard', icon: Home },
    { name: 'Assets', href: '/dashboard/assets', icon: Box },
    { name: 'Maint.', href: '/dashboard/maintenance', icon: Wrench },
    { name: 'More', href: '#', icon: Menu, isMenu: true },
]

// Extended Menu Items (Inside "More")
const extendedMenu = [
    {
        section: 'Operations', items: [
            { name: 'Scan Asset', href: '/dashboard/equipment-checkout/scan', icon: QrCode, highlight: true },
            { name: 'Inventory', href: '/dashboard/inventory', icon: ClipboardList },
            { name: 'Procurement', href: '/dashboard/purchase-requests', icon: ShoppingCart },
        ]
    },
    {
        section: 'Management', items: [
            { name: 'Directory', href: '/dashboard/directory', icon: Users },
            { name: 'Reports', href: '/dashboard/reports', icon: FileText },
            { name: 'Analytics', href: '/dashboard/analytics', icon: BarChart2 },
            { name: 'Calendar', href: '/dashboard/calendar', icon: Calendar },
            { name: 'Tasks', href: '/dashboard/tasks', icon: CheckSquare },
        ]
    },
    {
        section: 'Support & System', items: [
            { name: 'Tickets', href: '/dashboard/tickets', icon: Ticket },
            { name: 'KB', href: '/dashboard/kb', icon: Book },
            { name: 'Users', href: '/dashboard/admin/users', icon: Users },
            { name: 'Settings', href: '/dashboard/settings', icon: Settings },
        ]
    }
]

export default function MobileBottomNav() {
    const pathname = usePathname()
    const [showMenu, setShowMenu] = useState(false)

    return (
        <>
            {/* Bottom Navigation Bar */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 pb-safe glass border-t border-slate-200/50 dark:border-slate-700/50 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
                <div className="flex items-center justify-between px-2 h-[4.5rem] relative">

                    {/* Left Items (Home, Assets) */}
                    <div className="flex-1 flex justify-around">
                        <NavLink item={mainNavItems[0]} pathname={pathname} />
                        <NavLink item={mainNavItems[1]} pathname={pathname} />
                    </div>

                    {/* Central FAB (Scan) */}
                    <div className="relative -top-6 mx-2">
                        <Link
                            href="/dashboard/equipment-checkout/scan"
                            className="flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-tr from-blue-600 to-cyan-500 shadow-lg shadow-blue-500/40 text-white hover:scale-105 transition-transform active:scale-95 border-4 border-slate-50 dark:border-slate-900"
                            onClick={() => setShowMenu(false)}
                        >
                            <QrCode className="w-7 h-7" strokeWidth={2} />
                        </Link>
                    </div>

                    {/* Right Items (Maintenance, More) */}
                    <div className="flex-1 flex justify-around">
                        <NavLink item={mainNavItems[2]} pathname={pathname} />

                        {/* More Menu Toggle */}
                        <button
                            onClick={() => setShowMenu(!showMenu)}
                            className={cn(
                                "flex flex-col items-center justify-center w-12 h-12 rounded-xl transition-all duration-200",
                                showMenu ? "text-blue-600 bg-blue-50 dark:bg-blue-900/20" : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                            )}
                        >
                            <AnimatePresence mode='wait' initial={false}>
                                {showMenu ? (
                                    <motion.div
                                        key="close"
                                        initial={{ rotate: -90, opacity: 0 }}
                                        animate={{ rotate: 0, opacity: 1 }}
                                        exit={{ rotate: 90, opacity: 0 }}
                                        transition={{ duration: 0.2 }}
                                    >
                                        <X className="w-6 h-6" />
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key="menu"
                                        initial={{ rotate: 90, opacity: 0 }}
                                        animate={{ rotate: 0, opacity: 1 }}
                                        exit={{ rotate: -90, opacity: 0 }}
                                        transition={{ duration: 0.2 }}
                                    >
                                        <Menu className="w-6 h-6" />
                                    </motion.div>
                                )}
                            </AnimatePresence>
                            <span className="text-[10px] font-medium mt-1">More</span>
                        </button>
                    </div>
                </div>
            </nav>

            {/* Extended Menu Overlay */}
            <AnimatePresence>
                {showMenu && (
                    <>
                        {/* Backdrop */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowMenu(false)}
                            className="md:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
                        />

                        {/* Menu Panel */}
                        <motion.div
                            initial={{ y: "100%" }}
                            animate={{ y: 0 }}
                            exit={{ y: "100%" }}
                            transition={{ type: "spring", damping: 25, stiffness: 300 }}
                            className="md:hidden fixed bottom-[4.5rem] left-0 right-0 z-40 bg-white dark:bg-slate-900 rounded-t-[2rem] border-t border-white/20 shadow-2xl overflow-hidden max-h-[80vh] flex flex-col"
                        >
                            {/* Handle Bar */}
                            <div className="w-full flex justify-center pt-3 pb-1" onClick={() => setShowMenu(false)}>
                                <div className="w-12 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700" />
                            </div>

                            <div className="overflow-y-auto p-6 pb-8 space-y-6">
                                {extendedMenu.map((section, idx) => (
                                    <div key={idx} className="space-y-3">
                                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 ml-1">
                                            {section.section}
                                        </h3>
                                        <div className="grid grid-cols-4 gap-3">
                                            {section.items.map((item) => (
                                                <Link
                                                    key={item.name}
                                                    href={item.href}
                                                    onClick={() => setShowMenu(false)}
                                                    className="flex flex-col items-center gap-2 group"
                                                >
                                                    <div className={cn(
                                                        "w-14 h-14 rounded-2xl flex items-center justify-center transition-all bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 group-active:scale-95 shadow-sm",
                                                        item.highlight && "bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-800"
                                                    )}>
                                                        <item.icon className={cn(
                                                            "w-6 h-6 text-slate-600 dark:text-slate-300",
                                                            item.highlight && "text-blue-600 dark:text-blue-400"
                                                        )} />
                                                    </div>
                                                    <span className="text-[10px] font-medium text-center text-slate-600 dark:text-slate-400 leading-tight">
                                                        {item.name}
                                                    </span>
                                                </Link>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* Spacer for content */}
            <div className="md:hidden h-24" />
        </>
    )
}

function NavLink({ item, pathname }: { item: any, pathname: string }) {
    const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))

    return (
        <Link
            href={item.href}
            className={cn(
                "flex flex-col items-center justify-center w-12 h-full transition-colors",
                isActive ? "text-blue-600 dark:text-blue-400" : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            )}
        >
            <item.icon className={cn("w-6 h-6 mb-1", isActive && "fill-current opacity-20")} />
            <span className="text-[10px] font-medium">{item.name}</span>
        </Link>
    )
}
