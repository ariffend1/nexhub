import { z } from 'zod'

// ============ User Schemas ============
export const UserCreateSchema = z.object({
    name: z.string().min(2).max(100),
    email: z.string().email(),
    password: z.string().min(8).max(100),
    role: z.enum(['EMPLOYEE', 'TECHNICIAN', 'MANAGER', 'ADMIN', 'SUPER_ADMIN']).optional()
})

export const UserUpdateSchema = z.object({
    name: z.string().min(2).max(100).optional(),
    role: z.enum(['EMPLOYEE', 'TECHNICIAN', 'MANAGER', 'ADMIN', 'SUPER_ADMIN']).optional(),
    isApproved: z.boolean().optional(),
    isBlocked: z.boolean().optional()
})

// ============ Ticket Schemas ============
export const TicketCreateSchema = z.object({
    title: z.string().min(5).max(200),
    description: z.string().min(10).max(5000),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
    assetId: z.string().cuid().optional(),
    type: z.string().optional()
})

export const TicketUpdateSchema = z.object({
    title: z.string().min(5).max(200).optional(),
    description: z.string().min(10).max(5000).optional(),
    status: z.enum(['OPEN', 'IN_PROGRESS', 'WAITING_FOR_PART', 'RESOLVED', 'CLOSED']).optional(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
    assigneeId: z.string().cuid().nullable().optional(),
    type: z.string().optional()
})

// ============ Asset Schemas ============
export const AssetCreateSchema = z.object({
    name: z.string().min(2).max(100),
    brand: z.string().max(100).optional(),
    type: z.string().min(2).max(50),
    serialNumber: z.string().min(1).max(100),
    location: z.string().min(1).max(100),
    status: z.enum(['DRAFT', 'IN_STORAGE', 'DEPLOYED', 'MAINTENANCE', 'RETIRED']).optional(),
    price: z.number().positive().optional(),
    purchaseDate: z.string().datetime().optional(),
    warrantyExpiry: z.string().datetime().optional(),
    vendor: z.string().max(100).optional()
})

// ============ Inventory Schemas ============
export const InventoryCreateSchema = z.object({
    name: z.string().min(2).max(100),
    sku: z.string().min(1).max(50),
    description: z.string().max(500).optional(),
    quantity: z.number().int().min(0).default(0),
    minStock: z.number().int().min(0).default(5),
    unit: z.string().max(20).default('pcs'),
    location: z.string().max(100).optional()
})

export const InventoryUpdateSchema = z.object({
    name: z.string().min(2).max(100).optional(),
    description: z.string().max(500).optional(),
    quantity: z.number().int().min(0).optional(),
    minStock: z.number().int().min(0).optional(),
    unit: z.string().max(20).optional(),
    location: z.string().max(100).optional()
})

// ============ Task Schemas ============
export const TaskCreateSchema = z.object({
    title: z.string().min(3).max(200),
    description: z.string().max(2000).optional(),
    type: z.enum(['TODO', 'PROJECT', 'MAINTENANCE']).optional(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
    dueDate: z.string().datetime().optional(),
    assigneeId: z.string().cuid().optional()
})

// ============ Purchase Request Schemas ============
export const PurchaseRequestSchema = z.object({
    title: z.string().min(5).max(200),
    description: z.string().min(10).max(2000),
    itemName: z.string().min(2).max(100),
    quantity: z.number().int().positive(),
    estimatedCost: z.number().positive().optional(),
    ticketId: z.string().cuid().optional()
})

// ============ Article (KB) Schemas ============
export const ArticleSchema = z.object({
    title: z.string().min(5).max(200),
    content: z.string().min(20).max(50000),
    category: z.string().min(2).max(50)
})

// ============ Settings Schemas ============
export const SettingsUpdateSchema = z.object({
    companyName: z.string().max(100).optional(),
    companyAddress: z.string().max(200).optional(),
    companyPhone: z.string().max(20).optional(),
    companyEmail: z.string().email().optional(),
    appName: z.string().max(50).optional(),
    licenseTier: z.enum(['STANDARD', 'PRO']).optional(),
    licenseKey: z.string().optional()
})

// ============ Stock Adjustment Schema ============
export const StockAdjustmentSchema = z.object({
    inventoryId: z.string().cuid(),
    type: z.enum(['IN', 'OUT']),
    quantity: z.number().int().positive(),
    reason: z.string().min(5).max(500)
})

// ============ Helper function ============
export function validateInput<T>(schema: z.ZodSchema<T>, data: unknown): { success: true, data: T } | { success: false, error: string } {
    const result = schema.safeParse(data)
    if (result.success) {
        return { success: true, data: result.data }
    }
    const errorMessages = result.error.issues.map((issue: z.ZodIssue) => `${issue.path.join('.')}: ${issue.message}`).join(', ')
    return { success: false, error: errorMessages }
}
