import type { jsPDF } from 'jspdf'

interface Ticket {
    id: string
    title: string
    description: string
    status: string
    priority: string
    createdAt: string
    resolvedAt?: string
    assignee?: { id: string, name: string } | null
}

export const generatePDFReport = async (tickets: Ticket[]) => {
    const jsPDF = (await import('jspdf')).default
    const autoTable = (await import('jspdf-autotable')).default

    const doc = new jsPDF()

    // Title
    doc.setFontSize(18)
    doc.text('Tickets Report', 14, 22)

    // Date
    doc.setFontSize(11)
    doc.setTextColor(100)
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30)

    // Table
    const tableColumn = ["ID", "Title", "Status", "Priority", "Assignee", "Created At"]
    const tableRows = tickets.map(ticket => [
        ticket.id.substring(0, 8),
        ticket.title,
        ticket.status,
        ticket.priority,
        ticket.assignee?.name || 'Unassigned',
        new Date(ticket.createdAt).toLocaleDateString()
    ])

    autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
        startY: 40,
        styles: { fontSize: 8 },
        headStyles: { fillColor: [66, 133, 244] }
    })

    doc.save(`tickets_report_${new Date().toISOString().split('T')[0]}.pdf`)
}
