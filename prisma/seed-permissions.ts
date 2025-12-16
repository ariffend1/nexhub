/**
 * Seed Default Permissions for NexHub v4.2
 * Run: npx ts-node --compiler-options '{"module":"CommonJS"}' prisma/seed-permissions.ts
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const DEFAULT_PERMISSIONS = [
    // Tickets
    { name: 'ticket.create', description: 'Create new tickets', category: 'tickets' },
    { name: 'ticket.view', description: 'View tickets', category: 'tickets' },
    { name: 'ticket.edit', description: 'Edit ticket details', category: 'tickets' },
    { name: 'ticket.delete', description: 'Delete tickets', category: 'tickets' },
    { name: 'ticket.assign', description: 'Assign tickets to technicians', category: 'tickets' },
    { name: 'ticket.status', description: 'Change ticket status', category: 'tickets' },

    // Users
    { name: 'user.view', description: 'View user list', category: 'users' },
    { name: 'user.create', description: 'Create new users', category: 'users' },
    { name: 'user.edit', description: 'Edit user details', category: 'users' },
    { name: 'user.delete', description: 'Delete users', category: 'users' },
    { name: 'user.approve', description: 'Approve new user registrations', category: 'users' },
    { name: 'user.block', description: 'Block/unblock users', category: 'users' },

    // Assets
    { name: 'asset.view', description: 'View assets', category: 'assets' },
    { name: 'asset.create', description: 'Add new assets', category: 'assets' },
    { name: 'asset.edit', description: 'Edit asset details', category: 'assets' },
    { name: 'asset.delete', description: 'Delete assets', category: 'assets' },

    // Inventory
    { name: 'inventory.view', description: 'View inventory', category: 'inventory' },
    { name: 'inventory.adjust', description: 'Adjust stock levels', category: 'inventory' },
    { name: 'inventory.opname', description: 'Perform stock opname', category: 'inventory' },

    // Knowledge Base
    { name: 'kb.view', description: 'View KB articles', category: 'kb' },
    { name: 'kb.create', description: 'Create KB articles', category: 'kb' },
    { name: 'kb.edit', description: 'Edit KB articles', category: 'kb' },
    { name: 'kb.delete', description: 'Delete KB articles', category: 'kb' },

    // Settings
    { name: 'settings.view', description: 'View system settings', category: 'settings' },
    { name: 'settings.edit', description: 'Edit system settings', category: 'settings' },
    { name: 'settings.sla', description: 'Manage SLA configuration', category: 'settings' },
    { name: 'settings.features', description: 'Toggle feature flags', category: 'settings' },

    // Reports
    { name: 'report.view', description: 'View reports', category: 'reports' },
    { name: 'report.export', description: 'Export reports', category: 'reports' },

    // Audit
    { name: 'audit.view', description: 'View audit logs', category: 'audit' },
]

// Default role permissions mapping
const ROLE_PERMISSIONS: Record<string, string[]> = {
    SUPER_ADMIN: DEFAULT_PERMISSIONS.map(p => p.name),
    ADMIN: DEFAULT_PERMISSIONS.map(p => p.name).filter(n =>
        !n.includes('settings.features') && !n.includes('user.delete')
    ),
    MANAGER: [
        'ticket.create', 'ticket.view', 'ticket.edit', 'ticket.assign', 'ticket.status',
        'user.view', 'user.approve', 'user.block',
        'asset.view', 'asset.create', 'asset.edit',
        'inventory.view', 'inventory.adjust', 'inventory.opname',
        'kb.view', 'kb.create', 'kb.edit',
        'settings.view', 'settings.sla',
        'report.view', 'report.export',
        'audit.view'
    ],
    TECHNICIAN: [
        'ticket.view', 'ticket.edit', 'ticket.status',
        'asset.view',
        'inventory.view',
        'kb.view', 'kb.create',
        'report.view'
    ],
    EMPLOYEE: [
        'ticket.create', 'ticket.view',
        'kb.view'
    ]
}

async function seedPermissions() {
    console.log('🔐 Seeding Default Permissions...')

    // Create permissions
    for (const perm of DEFAULT_PERMISSIONS) {
        await prisma.permission.upsert({
            where: { name: perm.name },
            update: { description: perm.description, category: perm.category },
            create: perm
        })
        console.log(`  ✅ ${perm.name}`)
    }

    console.log('\n👥 Assigning Permissions to Roles...')

    // Assign role permissions
    for (const [role, permissions] of Object.entries(ROLE_PERMISSIONS)) {
        for (const permName of permissions) {
            const permission = await prisma.permission.findUnique({
                where: { name: permName }
            })

            if (permission) {
                await prisma.rolePermission.upsert({
                    where: {
                        role_permissionId: {
                            role: role as 'SUPER_ADMIN' | 'ADMIN' | 'MANAGER' | 'TECHNICIAN' | 'EMPLOYEE',
                            permissionId: permission.id
                        }
                    },
                    update: { isAllowed: true },
                    create: {
                        role: role as 'SUPER_ADMIN' | 'ADMIN' | 'MANAGER' | 'TECHNICIAN' | 'EMPLOYEE',
                        permissionId: permission.id,
                        isAllowed: true
                    }
                })
            }
        }
        console.log(`  ✅ ${role}: ${permissions.length} permissions`)
    }

    console.log('\n🎉 Permission seeding complete!')
}

seedPermissions()
    .catch(console.error)
    .finally(() => prisma.$disconnect())
