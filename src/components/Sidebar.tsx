import Link from 'next/link'
import { LayoutDashboard, Box, Ticket, CheckSquare, LogOut, User } from 'lucide-react'

const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Assets', href: '/dashboard/assets', icon: Box },
    { name: 'Tickets', href: '/dashboard/tickets', icon: Ticket },
    { name: 'Tasks', href: '/dashboard/tasks', icon: CheckSquare },
    { name: 'Settings', href: '/dashboard/settings', icon: User },
]

export function Sidebar() {
    return (
        <div className="flex h-full w-64 flex-col bg-slate-900 text-white">
            <div className="flex h-16 items-center justify-center border-b border-slate-800">
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
                    NexIT
                </h1>
            </div>
            <nav className="flex-1 space-y-1 px-2 py-4">
                {navigation.map((item) => (
                    <Link
                        key={item.name}
                        href={item.href}
                        className="group flex items-center rounded-md px-2 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
                    >
                        <item.icon className="mr-3 h-6 w-6 flex-shrink-0 text-slate-400 group-hover:text-white" />
                        {item.name}
                    </Link>
                ))}
            </nav>
            <div className="border-t border-slate-800 p-4">
                <div className="flex items-center">
                    <div className="flex-shrink-0">
                        <User className="h-8 w-8 rounded-full bg-slate-700 p-1" />
                    </div>
                    <div className="ml-3">
                        <p className="text-sm font-medium text-white">User</p>
                        <p className="text-xs text-slate-400">View Profile</p>
                    </div>
                </div>
            </div>
        </div>
    )
}
