'use server'

import { prisma } from './prisma'
import { Prisma } from '@prisma/client'

interface TechnicianWorkload {
    userId: string
    name: string
    email: string
    openTickets: number
    highPriorityTickets: number
}

interface AutoAssignConfig {
    enabled: boolean
    maxLoad: number  // Max tickets before skipping this technician
}

const DEFAULT_CONFIG: AutoAssignConfig = {
    enabled: false,  // Default OFF - enable via Settings > SLA
    maxLoad: 10  // Default: skip technician if they have 10+ open tickets
}

/**
 * Get auto-assignment configuration from SystemSettings
 */
export async function getAutoAssignConfig(tx?: Prisma.TransactionClient): Promise<AutoAssignConfig> {
    const client = tx || prisma
    try {
        const settings = await client.systemSettings.findMany({
            where: {
                key: {
                    in: ['ENABLE_AUTO_ASSIGN', 'AUTO_ASSIGN_MAX_LOAD']
                }
            }
        })

        const config = { ...DEFAULT_CONFIG }

        settings.forEach(setting => {
            switch (setting.key) {
                case 'ENABLE_AUTO_ASSIGN':
                    config.enabled = setting.value === 'true'
                    break
                case 'AUTO_ASSIGN_MAX_LOAD':
                    config.maxLoad = parseInt(setting.value) || DEFAULT_CONFIG.maxLoad
                    break
            }
        })

        return config
    } catch {
        return DEFAULT_CONFIG
    }
}

/**
 * Get workload statistics for all technicians
 */
export async function getTechnicianWorkloads(tx?: Prisma.TransactionClient): Promise<TechnicianWorkload[]> {
    const client = tx || prisma
    try {
        // Get all technicians (TECHNICIAN, MANAGER roles can handle tickets)
        const technicians = await client.user.findMany({
            where: {
                role: {
                    in: ['TECHNICIAN', 'MANAGER']
                },
                isApproved: true,
                isBlocked: false
            },
            select: {
                id: true,
                name: true,
                email: true
            }
        })

        // Count open tickets for each technician
        const workloads: TechnicianWorkload[] = await Promise.all(
            technicians.map(async (tech) => {
                const [openCount, highPriorityCount] = await Promise.all([
                    client.ticket.count({
                        where: {
                            assigneeId: tech.id,
                            status: {
                                in: ['OPEN', 'IN_PROGRESS', 'WAITING_FOR_PART']
                            }
                        }
                    }),
                    client.ticket.count({
                        where: {
                            assigneeId: tech.id,
                            status: {
                                in: ['OPEN', 'IN_PROGRESS']
                            },
                            priority: {
                                in: ['HIGH', 'CRITICAL']
                            }
                        }
                    })
                ])

                return {
                    userId: tech.id,
                    name: tech.name || 'Unknown',
                    email: tech.email,
                    openTickets: openCount,
                    highPriorityTickets: highPriorityCount
                }
            })
        )

        // Sort by open tickets (least busy first)
        return workloads.sort((a, b) => a.openTickets - b.openTickets)
    } catch (error) {
        console.error('Error getting technician workloads:', error)
        return []
    }
}

/**
 * Find the best technician for a new ticket
 * @param category Optional IT category for future skill-based routing
 * @returns User ID of best technician, or null if none available
 */
export async function findBestTechnician(_category?: string, tx?: Prisma.TransactionClient): Promise<string | null> {
    const config = await getAutoAssignConfig(tx)

    if (!config.enabled) {
        return null
    }

    const workloads = await getTechnicianWorkloads(tx)

    if (workloads.length === 0) {
        console.log('Auto-assign: No technicians available')
        return null
    }

    // Find first technician under the max load limit
    const available = workloads.find(w => w.openTickets < config.maxLoad)

    if (!available) {
        console.log('Auto-assign: All technicians at max capacity')
        return null
    }

    console.log(`Auto-assign: Selected ${available.name} (${available.openTickets} tickets)`)

    // Future: skill-based routing based on category
    // For now, just return the least busy technician
    return available.userId
}

/**
 * Auto-assign a ticket if no assignee is provided
 * @param ticketId The ticket ID to assign
 * @param category Optional IT category
 * @returns The assigned user ID, or null if not assigned
 */
export async function autoAssignTicket(ticketId: string, _category?: string, tx?: Prisma.TransactionClient): Promise<string | null> {
    const client = tx || prisma
    const assigneeId = await findBestTechnician(_category, client)

    if (!assigneeId) {
        return null
    }

    // Update the ticket with the assignee
    await client.ticket.update({
        where: { id: ticketId },
        data: {
            assigneeId,
            assignedAt: new Date()
        }
    })

    return assigneeId
}
