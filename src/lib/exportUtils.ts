/**
 * Export data to CSV format
 */

interface ExportColumn {
    key: string
    label: string
    format?: (value: unknown) => string
}

export function exportToCSV<T extends Record<string, unknown>>(
    data: T[],
    filename: string,
    columns: ExportColumn[]
): void {
    if (data.length === 0) {
        alert('Tidak ada data untuk di-export')
        return
    }

    // Create CSV header
    const header = columns.map(col => `"${col.label}"`).join(',')

    // Create CSV rows
    const rows = data.map(item => {
        return columns.map(col => {
            let value = item[col.key]

            // Apply custom formatter if provided
            if (col.format) {
                value = col.format(value)
            }

            // Handle null/undefined
            if (value === null || value === undefined) {
                return '""'
            }

            // Escape quotes and wrap in quotes
            const stringValue = String(value).replace(/"/g, '""')
            return `"${stringValue}"`
        }).join(',')
    })

    // Combine header and rows
    const csv = [header, ...rows].join('\n')

    // Create and download file
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
}

// Pre-configured export functions for common data types

export function exportAssets(assets: Record<string, unknown>[]) {
    exportToCSV(assets, 'nexhub_assets', [
        { key: 'name', label: 'Nama' },
        { key: 'serialNumber', label: 'Serial Number' },
        { key: 'type', label: 'Tipe' },
        { key: 'brand', label: 'Brand' },
        { key: 'location', label: 'Lokasi' },
        { key: 'status', label: 'Status' },
        { key: 'price', label: 'Harga', format: (v) => v ? String(v) : '0' },
        { key: 'purchaseDate', label: 'Tanggal Pembelian', format: (v) => v ? new Date(v as string).toLocaleDateString('id-ID') : '' }
    ])
}

export function exportInventory(inventory: Record<string, unknown>[]) {
    exportToCSV(inventory, 'nexhub_inventory', [
        { key: 'sku', label: 'SKU' },
        { key: 'name', label: 'Nama' },
        { key: 'quantity', label: 'Jumlah' },
        { key: 'minStock', label: 'Stok Minimum' },
        { key: 'location', label: 'Lokasi' },
        { key: 'category', label: 'Kategori' },
        { key: 'supplier', label: 'Supplier' }
    ])
}
