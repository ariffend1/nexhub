import { prisma } from './prisma'

interface SlaConfig {
    slaHigh: number     // Hours for HIGH priority
    slaMedium: number   // Hours for MEDIUM priority
    slaLow: number      // Hours for LOW priority
    slaMode: '24_7' | 'WORK_HOURS'
    workHoursStart: number  // 8 = 08:00
    workHoursEnd: number    // 17 = 17:00
    workDays: number[]      // [1,2,3,4,5] = Mon-Fri
}

const DEFAULT_SLA_CONFIG: SlaConfig = {
    slaHigh: 8,      // 8 hours
    slaMedium: 24,   // 24 hours
    slaLow: 48,      // 48 hours
    slaMode: '24_7',
    workHoursStart: 8,
    workHoursEnd: 17,
    workDays: [1, 2, 3, 4, 5]  // Monday to Friday
}

/**
 * Get SLA configuration from SystemSettings
 */
export async function getSlaConfig(): Promise<SlaConfig> {
    try {
        const settings = await prisma.systemSettings.findMany({
            where: {
                key: {
                    in: ['SLA_HIGH', 'SLA_MEDIUM', 'SLA_LOW', 'SLA_MODE', 'WORK_HOURS_START', 'WORK_HOURS_END', 'WORK_DAYS']
                }
            }
        })

        const config = { ...DEFAULT_SLA_CONFIG }

        settings.forEach(setting => {
            switch (setting.key) {
                case 'SLA_HIGH':
                    config.slaHigh = parseInt(setting.value) || DEFAULT_SLA_CONFIG.slaHigh
                    break
                case 'SLA_MEDIUM':
                    config.slaMedium = parseInt(setting.value) || DEFAULT_SLA_CONFIG.slaMedium
                    break
                case 'SLA_LOW':
                    config.slaLow = parseInt(setting.value) || DEFAULT_SLA_CONFIG.slaLow
                    break
                case 'SLA_MODE':
                    config.slaMode = setting.value as '24_7' | 'WORK_HOURS'
                    break
                case 'WORK_HOURS_START':
                    config.workHoursStart = parseInt(setting.value) || DEFAULT_SLA_CONFIG.workHoursStart
                    break
                case 'WORK_HOURS_END':
                    config.workHoursEnd = parseInt(setting.value) || DEFAULT_SLA_CONFIG.workHoursEnd
                    break
                case 'WORK_DAYS':
                    try {
                        config.workDays = JSON.parse(setting.value)
                    } catch {
                        config.workDays = DEFAULT_SLA_CONFIG.workDays
                    }
                    break
            }
        })

        return config
    } catch {
        return DEFAULT_SLA_CONFIG
    }
}

/**
 * Calculate SLA deadline based on priority and config
 */
export async function calculateSlaDeadline(priority: string): Promise<Date> {
    const config = await getSlaConfig()
    const now = new Date()

    // Get hours based on priority
    let hours: number
    switch (priority) {
        case 'CRITICAL':
            hours = 2 // Urgent: 2 hours
            break
        case 'HIGH':
            hours = config.slaHigh // High: 8 hours
            break
        case 'MEDIUM':
            hours = config.slaMedium // Medium: 24 hours
            break
        case 'LOW':
        default:
            hours = config.slaLow // Low: 48 hours
            break
    }

    if (config.slaMode === '24_7') {
        // Simple: just add hours
        return new Date(now.getTime() + hours * 60 * 60 * 1000)
    }

    // Work hours mode: calculate business hours
    return addBusinessHours(now, hours, config)
}

/**
 * Add business hours to a date
 */
function addBusinessHours(startDate: Date, hours: number, config: SlaConfig): Date {
    const result = new Date(startDate)
    let remainingHours = hours

    while (remainingHours > 0) {
        // Move to next valid work day if needed
        while (!config.workDays.includes(result.getDay())) {
            result.setDate(result.getDate() + 1)
            result.setHours(config.workHoursStart, 0, 0, 0)
        }

        // If before work hours, move to start
        if (result.getHours() < config.workHoursStart) {
            result.setHours(config.workHoursStart, 0, 0, 0)
        }

        // If after work hours, move to next day
        if (result.getHours() >= config.workHoursEnd) {
            result.setDate(result.getDate() + 1)
            result.setHours(config.workHoursStart, 0, 0, 0)
            continue
        }

        // Calculate hours left in this work day
        const hoursLeftToday = config.workHoursEnd - result.getHours()

        if (remainingHours <= hoursLeftToday) {
            result.setHours(result.getHours() + remainingHours)
            remainingHours = 0
        } else {
            remainingHours -= hoursLeftToday
            result.setDate(result.getDate() + 1)
            result.setHours(config.workHoursStart, 0, 0, 0)
        }
    }

    return result
}

/**
 * Get SLA status for a ticket
 */
export function getSlaStatus(deadline: Date | null, status: string): 'ON_TRACK' | 'WARNING' | 'BREACH' | 'N/A' {
    if (!deadline || status === 'CLOSED' || status === 'RESOLVED') {
        return 'N/A'
    }

    const now = new Date()
    const totalTime = deadline.getTime() - now.getTime()
    const hourMs = 60 * 60 * 1000

    if (totalTime <= 0) {
        return 'BREACH'
    }

    // Warning at 25% time remaining (75% consumed)
    if (totalTime <= hourMs * 2) {  // Less than 2 hours
        return 'WARNING'
    }

    return 'ON_TRACK'
}

/**
 * Get SLA percentage consumed
 */
export function getSlaPercentage(createdAt: Date, deadline: Date | null): number {
    if (!deadline) return 0

    const now = new Date()
    const total = deadline.getTime() - createdAt.getTime()
    const elapsed = now.getTime() - createdAt.getTime()

    if (total <= 0) return 100

    const percentage = (elapsed / total) * 100
    return Math.min(100, Math.max(0, Math.round(percentage)))
}
