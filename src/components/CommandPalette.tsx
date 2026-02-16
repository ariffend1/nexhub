"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Command } from "cmdk"
import {
    Calculator, Calendar, CreditCard, Settings, Smile, User,
    Search, Box, FileText, ShoppingCart, Users, Wrench,
    LogOut, Moon, Sun, Laptop, QrCode
} from "lucide-react"
import { useTheme } from "next-themes"

export default function CommandPalette() {
    const [open, setOpen] = React.useState(false)
    const router = useRouter()
    const { setTheme } = useTheme()

    React.useEffect(() => {
        const down = (e: KeyboardEvent) => {
            if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                setOpen((open) => !open)
            }
        }

        document.addEventListener("keydown", down)
        return () => document.removeEventListener("keydown", down)
    }, [])

    const runCommand = React.useCallback((command: () => void) => {
        setOpen(false)
        command()
    }, [])

    return (
        <Command.Dialog
            open={open}
            onOpenChange={setOpen}
            label="Global Command Menu"
            className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-start justify-center pt-[20vh]"
        >
            <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center border-b border-slate-100 dark:border-slate-800 px-3">
                    <Search className="w-5 h-5 text-slate-400 mr-2" />
                    <Command.Input
                        placeholder="Type a command or search..."
                        className="w-full h-14 bg-transparent outline-none text-slate-800 dark:text-slate-100 placeholder:text-slate-400 text-lg"
                    />
                    <div className="flex items-center gap-1">
                        <kbd className="text-xs bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-slate-500 font-mono">ESC</kbd>
                    </div>
                </div>

                <Command.List className="max-h-[60vh] overflow-y-auto p-2 scroll-py-2">
                    <Command.Empty className="py-6 text-center text-sm text-slate-500">
                        No results found.
                    </Command.Empty>

                    <Command.Group heading="Suggestions" className="text-xs font-medium text-slate-400 mb-2 px-2">
                        <CommandItem onSelect={() => runCommand(() => router.push('/dashboard/assets'))}>
                            <Box className="w-4 h-4 mr-2" />
                            <span>Go to Assets</span>
                        </CommandItem>
                        <CommandItem onSelect={() => runCommand(() => router.push('/dashboard/inventory'))}>
                            <ClipboardList className="w-4 h-4 mr-2" />
                            <span>Go to Inventory</span>
                        </CommandItem>
                        <CommandItem onSelect={() => runCommand(() => router.push('/dashboard/equipment-checkout/scan'))}>
                            <QrCode className="w-4 h-4 mr-2" />
                            <span>Scan QR Code</span>
                        </CommandItem>
                    </Command.Group>

                    <Command.Group heading="Pages" className="text-xs font-medium text-slate-400 mb-2 px-2">
                        <CommandItem onSelect={() => runCommand(() => router.push('/dashboard'))}>
                            <LayoutDashboard className="w-4 h-4 mr-2" />
                            <span>Dashboard</span>
                        </CommandItem>
                        <CommandItem onSelect={() => runCommand(() => router.push('/dashboard/tickets'))}>
                            <Ticket className="w-4 h-4 mr-2" />
                            <span>Help Desk Tickets</span>
                        </CommandItem>
                        <CommandItem onSelect={() => runCommand(() => router.push('/dashboard/reports'))}>
                            <FileText className="w-4 h-4 mr-2" />
                            <span>Reports & Exports</span>
                        </CommandItem>
                        <CommandItem onSelect={() => runCommand(() => router.push('/dashboard/settings'))}>
                            <Settings className="w-4 h-4 mr-2" />
                            <span>System Settings</span>
                        </CommandItem>
                    </Command.Group>

                    <Command.Group heading="Quick Actions" className="text-xs font-medium text-slate-400 mb-2 px-2">
                        <CommandItem onSelect={() => runCommand(() => router.push('/dashboard/assets/new'))}>
                            <PlusCircle className="w-4 h-4 mr-2" />
                            <span>Add New Asset</span>
                        </CommandItem>
                        <CommandItem onSelect={() => runCommand(() => setTheme("light"))}>
                            <Sun className="w-4 h-4 mr-2" />
                            <span>Theme: Light</span>
                        </CommandItem>
                        <CommandItem onSelect={() => runCommand(() => setTheme("dark"))}>
                            <Moon className="w-4 h-4 mr-2" />
                            <span>Theme: Dark</span>
                        </CommandItem>
                    </Command.Group>
                </Command.List>
            </div>
        </Command.Dialog>
    )
}

function CommandItem({ children, onSelect }: { children: React.ReactNode, onSelect?: () => void }) {
    return (
        <Command.Item
            onSelect={onSelect}
            className="flex items-center px-4 py-3 rounded-lg text-sm text-slate-700 dark:text-slate-300 aria-selected:bg-blue-50 aria-selected:text-blue-600 dark:aria-selected:bg-blue-900/30 dark:aria-selected:text-blue-400 cursor-pointer transition-colors"
        >
            {children}
        </Command.Item>
    )
}

// Additional icons needed for imports
import { LayoutDashboard, Ticket, PlusCircle, ClipboardList } from "lucide-react"
