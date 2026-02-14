'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { Home, Box, QrCode, Wrench, Menu, Globe, FileText, ShoppingCart, Users, BarChart2 } from 'lucide-react'
import { useState } from 'react'

const mobileNavItems = [
    { name: 'Home', href: '/dashboard', icon: Home },
    { name: 'Assets', href: '/dashboard/assets', icon: Box },
    { name: 'Scan', href: '/dashboard/equipment-checkout/scan', icon: QrCode },
    { name: 'Maint.', href: '/dashboard/maintenance', icon: Wrench },
    { name: 'More', href: '#', icon: Menu, isMenu: true },
]

export default function MobileBottomNav() {
    const pathname = usePathname()
    const [showMenu, setShowMenu] = useState(false)

    // Only show on mobile
    return (
        <>
            {/* Bottom Navigation Bar */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 z-50 pb-safe">
                <div className="flex items-center justify-around h-16">
                    {mobileNavItems.map((item) => {
                        const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))

                        if (item.isMenu) {
                            return (
                                <button
                                    key={item.name}
                                    onClick={() => setShowMenu(!showMenu)}
                                    className={`flex flex-col items-center justify-center flex-1 h-full ${showMenu ? 'text-blue-600' : 'text-slate-500'}`}
                                >
                                    <item.icon className="w-5 h-5" />
                                    <span className="text-xs mt-1">{item.name}</span>
                                </button>
                            )
                        }

                        return (
                            <Link
                                key={item.name}
                                href={item.href}
                                className={`flex flex-col items-center justify-center flex-1 h-full ${isActive ? 'text-blue-600' : 'text-slate-500'}`}
                            >
                                <item.icon className="w-5 h-5" />
                                <span className="text-xs mt-1">{item.name}</span>
                            </Link>
                        )
                    })}
                </div>
            </nav>

            {/* More Menu Overlay */}
            {showMenu && (
                <div
                    className="md:hidden fixed inset-0 bg-black/50 z-40"
                    onClick={() => setShowMenu(false)}
                >
                    <div
                        className="absolute bottom-16 left-0 right-0 bg-white rounded-t-2xl p-4 animate-slide-up max-h-[80vh] overflow-y-auto"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="grid grid-cols-4 gap-4">
                            {[
                                { name: 'Support', href: '/dashboard/tickets', emoji: '🎫' },
                                { name: 'Tasks', href: '/dashboard/tasks', emoji: '✅' },
                                { name: 'Directory', href: '/dashboard/directory', emoji: '🌐' },
                                { name: 'Inventory', href: '/dashboard/inventory', emoji: '📦' },
                                { name: 'Reports', href: '/dashboard/reports', emoji: '📑' },
                                { name: 'Purchase', href: '/dashboard/purchase-requests', emoji: '🛒' },
                                { name: 'Analytics', href: '/dashboard/analytics', emoji: '📊' },
                                { name: 'Calendar', href: '/dashboard/calendar', emoji: '📅' },
                                { name: 'Users', href: '/dashboard/admin/users', emoji: '👥' },
                                { name: 'Settings', href: '/dashboard/settings', emoji: '⚙️' },
                                { name: 'Detail', href: '/dashboard/equipment-checkout', emoji: '📋' },
                                { name: 'KB', href: '/dashboard/kb', emoji: '📚' },
                            ].map((item) => (
                                <Link
                                    key={item.name}
                                    href={item.href}
                                    onClick={() => setShowMenu(false)}
                                    className="flex flex-col items-center justify-center p-3 rounded-xl hover:bg-slate-100"
                                >
                                    <span className="text-2xl mb-1">{item.emoji}</span>
                                    <span className="text-xs text-slate-600 text-center leading-tight">{item.name}</span>
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Add padding to bottom of page content */}
            <div className="md:hidden h-16" />
        </>
    )
}
