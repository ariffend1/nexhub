export interface ExportColumn {
    header: string;
    key: string;
    width?: number;
}

export interface ExportOptions {
    filename: string;
    sheetName?: string;
    columns: ExportColumn[];
}

/**
 * Export data to Excel format (client-side)
 */
export async function exportToExcel<T extends Record<string, unknown>>(
    data: T[],
    options: ExportOptions
): Promise<void> {
    const { filename, sheetName = 'Sheet1', columns } = options
    const XLSX = (await import('xlsx'))

    // Transform data to match column order
    const rows = data.map(item => {
        const row: Record<string, unknown> = {}
        columns.forEach((col: ExportColumn) => {
            row[col.header] = item[col.key] ?? ''
        })
        return row
    })

    // Create worksheet
    const worksheet = XLSX.utils.json_to_sheet(rows)

    // Set column widths
    worksheet['!cols'] = columns.map((col: ExportColumn) => ({
        wch: col.width || 15
    }))

    // Create workbook
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName)

    // Generate file and trigger download
    XLSX.writeFile(workbook, `${filename}.xlsx`)
}

/**
 * Pre-defined export configurations
 */
export const ExportConfigs = {
    tickets: {
        filename: 'tickets_export',
        sheetName: 'Tickets',
        columns: [
            { header: 'Ticket #', key: 'ticketNumber', width: 15 },
            { header: 'Title', key: 'title', width: 40 },
            { header: 'Status', key: 'status', width: 15 },
            { header: 'Priority', key: 'priority', width: 12 },
            { header: 'Reporter', key: 'reporterName', width: 20 },
            { header: 'Assignee', key: 'assigneeName', width: 20 },
            { header: 'Created', key: 'createdAt', width: 18 },
            { header: 'Resolved', key: 'resolvedAt', width: 18 },
        ]
    },
    assets: {
        filename: 'assets_export',
        sheetName: 'Assets',
        columns: [
            { header: 'Name', key: 'name', width: 25 },
            { header: 'Brand', key: 'brand', width: 15 },
            { header: 'Type', key: 'type', width: 15 },
            { header: 'Serial Number', key: 'serialNumber', width: 25 },
            { header: 'Location', key: 'location', width: 20 },
            { header: 'Status', key: 'status', width: 12 },
            { header: 'Price', key: 'price', width: 12 },
            { header: 'Warranty Expiry', key: 'warrantyExpiry', width: 15 },
        ]
    },
    inventory: {
        filename: 'inventory_export',
        sheetName: 'Inventory',
        columns: [
            { header: 'SKU', key: 'sku', width: 15 },
            { header: 'Name', key: 'name', width: 30 },
            { header: 'Description', key: 'description', width: 40 },
            { header: 'Quantity', key: 'quantity', width: 10 },
            { header: 'Min Stock', key: 'minStock', width: 10 },
            { header: 'Unit', key: 'unit', width: 10 },
            { header: 'Location', key: 'location', width: 20 },
        ]
    },
    users: {
        filename: 'users_export',
        sheetName: 'Users',
        columns: [
            { header: 'Name', key: 'name', width: 25 },
            { header: 'Email', key: 'email', width: 30 },
            { header: 'Role', key: 'role', width: 15 },
            { header: 'Approved', key: 'isApproved', width: 10 },
            { header: 'Blocked', key: 'isBlocked', width: 10 },
            { header: 'Created', key: 'createdAt', width: 18 },
        ]
    },
    tasks: {
        filename: 'tasks_export',
        sheetName: 'Tasks',
        columns: [
            { header: 'Title', key: 'title', width: 35 },
            { header: 'Type', key: 'type', width: 15 },
            { header: 'Status', key: 'status', width: 15 },
            { header: 'Priority', key: 'priority', width: 12 },
            { header: 'Assignee', key: 'assigneeName', width: 20 },
            { header: 'Due Date', key: 'dueDate', width: 15 },
        ]
    }
}

/**
 * Format date for Excel export
 */
export function formatDateForExport(dateString?: string | null): string {
    if (!dateString) return ''
    return new Date(dateString).toLocaleString('id-ID', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    })
}
