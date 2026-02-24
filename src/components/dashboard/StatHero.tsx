'use client'

import React from 'react'
import { LucideIcon } from 'lucide-react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

interface StatHeroProps {
    title: string
    value: string | number
    description?: string
    icon: LucideIcon
    color: 'blue' | 'purple' | 'teal' | 'red' | 'orange' | 'indigo'
    delay?: number
}

const colorMap = {
    blue: 'text-blue-600 bg-blue-500/10 border-blue-200 dark:border-blue-900',
    purple: 'text-purple-600 bg-purple-500/10 border-purple-200 dark:border-purple-900',
    teal: 'text-teal-600 bg-teal-500/10 border-teal-200 dark:border-teal-900',
    red: 'text-red-600 bg-red-500/10 border-red-200 dark:border-red-900',
    orange: 'text-orange-600 bg-orange-500/10 border-orange-200 dark:border-orange-900',
    indigo: 'text-indigo-600 bg-indigo-500/10 border-indigo-200 dark:border-indigo-900',
}

export function StatHero({ title, value, description, icon: Icon, color, delay = 0 }: StatHeroProps) {
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay }}
            className={cn(
                "group relative overflow-hidden rounded-3xl border p-6 transition-all duration-300 hover:shadow-2xl hover:scale-[1.03]",
                "bg-white/80 backdrop-blur-sm dark:bg-slate-900/40",
                colorMap[color].split(' ')[2] // Use the border color from map
            )}
        >
            <div className="flex justify-between items-start">
                <div className="relative z-10">
                    <p className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1">{title}</p>
                    <h3 className="text-4xl font-black tracking-tight text-slate-900 dark:text-white group-hover:translate-x-1 transition-transform duration-300">
                        {value}
                    </h3>
                    {description && (
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-500 mt-2">{description}</p>
                    )}
                </div>
                <div className={cn(
                    "p-3 rounded-2xl transition-all duration-500 group-hover:rotate-12 group-hover:scale-110",
                    colorMap[color].split(' ').slice(0, 2).join(' ') // Get text and bg color
                )}>
                    <Icon className="w-6 h-6" />
                </div>
            </div>

            {/* Background design element */}
            <div className="absolute -bottom-4 -right-4 opacity-5 group-hover:opacity-10 transition-opacity duration-500">
                <Icon className="w-24 h-24" />
            </div>
        </motion.div>
    )
}
