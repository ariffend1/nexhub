'use client'

import React, { Fragment, useState, useEffect } from 'react'
import { Popover, Transition, Switch } from '@headlessui/react'
import { Settings2, X, AlertCircle } from 'lucide-react'

export interface DashboardPreferences {
    showAdminHero: boolean
    showAdminTrends: boolean
    showAdminMaintenance: boolean
    showAdminAudit: boolean
    showAdminScale: boolean
    showManagerHero: boolean
    showManagerTrends: boolean
    showManagerPriority: boolean
    showManagerRequests: boolean
    showManagerMVP: boolean
    showManagerStream: boolean
}

export const defaultPreferences: DashboardPreferences = {
    showAdminHero: true,
    showAdminTrends: true,
    showAdminMaintenance: true,
    showAdminAudit: true,
    showAdminScale: true,
    showManagerHero: true,
    showManagerTrends: true,
    showManagerPriority: true,
    showManagerRequests: true,
    showManagerMVP: true,
    showManagerStream: true,
}

// Custom hook to manage preferences in localStorage securely
export function useDashboardPreferences(role: string) {
    const [preferences, setPreferences] = useState<DashboardPreferences>(defaultPreferences)
    const [isLoaded, setIsLoaded] = useState(false)

    useEffect(() => {
        try {
            const stored = localStorage.getItem(`nexhub_dashboard_prefs_${role}`)
            if (stored) {
                setPreferences({ ...defaultPreferences, ...JSON.parse(stored) })
            }
        } catch (error) {
            console.error('Failed to load dashboard preferences', error)
        } finally {
            setIsLoaded(true)
        }
    }, [role])

    const updatePreference = (key: keyof DashboardPreferences, value: boolean) => {
        const newPrefs = { ...preferences, [key]: value }
        setPreferences(newPrefs)
        try {
            localStorage.setItem(`nexhub_dashboard_prefs_${role}`, JSON.stringify(newPrefs))
        } catch (error) {
            console.error('Failed to save dashboard preferences', error)
        }
    }

    const resetPreferences = () => {
        setPreferences(defaultPreferences)
        try {
            localStorage.setItem(`nexhub_dashboard_prefs_${role}`, JSON.stringify(defaultPreferences))
        } catch (error) {
            console.error('Failed to save dashboard preferences', error)
        }
    }

    return { preferences, updatePreference, resetPreferences, isLoaded }
}

interface DashboardCustomizeMenuProps {
    role: string
    preferences: DashboardPreferences
    updatePreference: (key: keyof DashboardPreferences, value: boolean) => void
    resetPreferences: () => void
}

export function DashboardCustomizeMenu({ role, preferences, updatePreference, resetPreferences }: DashboardCustomizeMenuProps) {
    const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN' || role === 'ROOT'
    const isManager = role === 'MANAGER'

    if (!isAdmin && !isManager) return null

    const adminOptions = [
        { key: 'showAdminHero', label: 'Top Statistics', desc: 'Asset valuation, users, memory' },
        { key: 'showAdminTrends', label: 'Operational Trends', desc: 'Weekly performance chart' },
        { key: 'showAdminMaintenance', label: 'Maintenance Lifecycle', desc: 'Upcoming schedules' },
        { key: 'showAdminAudit', label: 'Security Audit Stream', desc: 'Critical system changes' },
        { key: 'showAdminScale', label: 'Scale NexHub Banner', desc: 'Enterprise promotion block' },
    ] as const

    const managerOptions = [
        { key: 'showManagerHero', label: 'Overview Metrics', desc: 'Total incidents, active cases' },
        { key: 'showManagerTrends', label: 'Performance Trends', desc: 'Incident velocity chart' },
        { key: 'showManagerPriority', label: 'Incident Mix', desc: 'Priority breakdown' },
        { key: 'showManagerRequests', label: 'Procurement Requests', desc: 'Pending approvals' },
        { key: 'showManagerMVP', label: 'MVP Squad', desc: 'Top performing technicians' },
        { key: 'showManagerStream', label: 'System Health Stream', desc: 'Recent resolution flow' },
    ] as const

    const options = isAdmin ? adminOptions : managerOptions

    return (
        <Popover className="relative">
            <Popover.Button className="flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors border border-slate-200 dark:border-slate-700 focus:outline-none">
                <Settings2 className="w-4 h-4" />
                <span className="text-xs font-bold hidden sm:inline">Customize</span>
            </Popover.Button>

            <Transition
                as={Fragment}
                enter="transition ease-out duration-200"
                enterFrom="opacity-0 translate-y-1"
                enterTo="opacity-100 translate-y-0"
                leave="transition ease-in duration-150"
                leaveFrom="opacity-100 translate-y-0"
                leaveTo="opacity-0 translate-y-1"
            >
                <Popover.Panel className="absolute right-0 z-50 mt-2 w-80 lg:w-96 origin-top-right bg-white dark:bg-slate-900 rounded-3xl shadow-2xl ring-1 ring-slate-900/5 dark:ring-white/10 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                    <div className="p-4 bg-slate-50 dark:bg-slate-800/50 flex justify-between items-center">
                        <div>
                            <h3 className="text-sm font-black text-slate-900 dark:text-white">Dashboard Layout</h3>
                            <p className="text-[10px] text-slate-500 font-medium mt-0.5">Show or hide specific sections</p>
                        </div>
                        <button
                            onClick={resetPreferences}
                            className="text-[10px] font-bold text-blue-600 hover:text-blue-700 uppercase tracking-widest px-2 py-1 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-md transition-colors"
                        >
                            Reset Defaults
                        </button>
                    </div>

                    <div className="p-4 space-y-4 max-h-[60vh] overflow-y-auto">
                        {options.map((option) => (
                            <Switch.Group key={option.key} as="div" className="flex items-center justify-between">
                                <span className="flex flex-col flex-1 pr-4">
                                    <Switch.Label as="span" className="text-sm font-bold text-slate-900 dark:text-white mb-0.5" passive>
                                        {option.label}
                                    </Switch.Label>
                                    <Switch.Description as="span" className="text-[10px] text-slate-500 font-medium">
                                        {option.desc}
                                    </Switch.Description>
                                </span>
                                <Switch
                                    checked={preferences[option.key as keyof DashboardPreferences]}
                                    onChange={(val: boolean) => updatePreference(option.key as keyof DashboardPreferences, val)}
                                    className={`${preferences[option.key as keyof DashboardPreferences] ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-700'
                                        } relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 dark:focus:ring-offset-slate-900`}
                                >
                                    <span
                                        aria-hidden="true"
                                        className={`${preferences[option.key as keyof DashboardPreferences] ? 'translate-x-5' : 'translate-x-0'
                                            } pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
                                    />
                                </Switch>
                            </Switch.Group>
                        ))}
                    </div>
                </Popover.Panel>
            </Transition>
        </Popover>
    )
}
