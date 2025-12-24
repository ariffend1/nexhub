'use client'

/**
 * Skeleton loading components for various UI elements
 */

interface SkeletonProps {
    className?: string
}

export function Skeleton({ className = '' }: SkeletonProps) {
    return (
        <div className={`animate-pulse bg-slate-200 dark:bg-slate-700 rounded ${className}`} />
    )
}

export function SkeletonText({ className = '' }: SkeletonProps) {
    return <Skeleton className={`h-4 ${className}`} />
}

export function SkeletonCircle({ className = '' }: SkeletonProps) {
    return <Skeleton className={`rounded-full ${className}`} />
}

// Card skeleton for dashboard stats
export function SkeletonCard() {
    return (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm">
            <div className="flex items-center justify-between mb-4">
                <SkeletonText className="w-24" />
                <SkeletonCircle className="w-10 h-10" />
            </div>
            <Skeleton className="h-8 w-20 mb-2" />
            <SkeletonText className="w-32" />
        </div>
    )
}

// Table row skeleton
export function SkeletonTableRow({ columns = 5 }: { columns?: number }) {
    return (
        <tr className="animate-pulse">
            {Array.from({ length: columns }).map((_, i) => (
                <td key={i} className="px-6 py-4">
                    <SkeletonText className={`w-${i === 0 ? '32' : '20'}`} />
                </td>
            ))}
        </tr>
    )
}

// Table skeleton
export function SkeletonTable({ rows = 5, columns = 5 }: { rows?: number; columns?: number }) {
    return (
        <>
            {Array.from({ length: rows }).map((_, i) => (
                <SkeletonTableRow key={i} columns={columns} />
            ))}
        </>
    )
}

// Activity list skeleton
export function SkeletonActivity() {
    return (
        <div className="flex items-center gap-4 p-4 animate-pulse">
            <SkeletonCircle className="w-10 h-10 flex-shrink-0" />
            <div className="flex-1 space-y-2">
                <SkeletonText className="w-3/4" />
                <SkeletonText className="w-1/2" />
            </div>
            <Skeleton className="w-16 h-6 rounded-full" />
        </div>
    )
}

export function SkeletonActivityList({ count = 5 }: { count?: number }) {
    return (
        <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {Array.from({ length: count }).map((_, i) => (
                <SkeletonActivity key={i} />
            ))}
        </div>
    )
}
