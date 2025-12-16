'use client'

import { getSlaStatus, getSlaPercentage } from '@/lib/sla'
import { Clock, AlertTriangle, CheckCircle, XCircle } from 'lucide-react'

interface SlaBadgeProps {
    deadline: string | Date | null
    createdAt: string | Date
    status: string
}

export default function SlaBadge({ deadline, createdAt, status }: SlaBadgeProps) {
    if (!deadline || status === 'CLOSED' || status === 'RESOLVED') {
        return null
    }

    const deadlineDate = new Date(deadline)
    const createdDate = new Date(createdAt)
    const slaStatus = getSlaStatus(deadlineDate, status)
    const percentage = getSlaPercentage(createdDate, deadlineDate)

    const getStatusStyle = () => {
        switch (slaStatus) {
            case 'BREACH':
                return {
                    bg: 'bg-red-100',
                    text: 'text-red-700',
                    border: 'border-red-200',
                    icon: <XCircle className="w-3 h-3" />,
                    label: 'BREACH'
                }
            case 'WARNING':
                return {
                    bg: 'bg-yellow-100',
                    text: 'text-yellow-700',
                    border: 'border-yellow-200',
                    icon: <AlertTriangle className="w-3 h-3" />,
                    label: 'WARNING'
                }
            case 'ON_TRACK':
                return {
                    bg: 'bg-green-100',
                    text: 'text-green-700',
                    border: 'border-green-200',
                    icon: <CheckCircle className="w-3 h-3" />,
                    label: 'ON TRACK'
                }
            default:
                return null
        }
    }

    const style = getStatusStyle()
    if (!style) return null

    // Format time remaining
    const now = new Date()
    const remaining = deadlineDate.getTime() - now.getTime()
    const hoursRemaining = Math.floor(remaining / (1000 * 60 * 60))
    const minutesRemaining = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60))

    const timeLabel = remaining > 0
        ? `${hoursRemaining}h ${minutesRemaining}m left`
        : `Overdue by ${Math.abs(hoursRemaining)}h`

    return (
        <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium ${style.bg} ${style.text} border ${style.border}`}>
            {style.icon}
            <span>{style.label}</span>
            <span className="opacity-75">({percentage}%)</span>
            <div className="hidden sm:block ml-1 pl-1.5 border-l border-current/20">
                <Clock className="w-3 h-3 inline mr-0.5" />
                {timeLabel}
            </div>
        </div>
    )
}
