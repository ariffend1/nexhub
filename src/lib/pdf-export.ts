import jsPDF, { GState } from 'jspdf'
import autoTable from 'jspdf-autotable'

interface TicketData {
    id: string
    title: string
    status: string
    priority: string
    reporter: { name: string }
    assignee: { name: string } | null
    createdAt: string
}

export function generatePDFReport(tickets: TicketData[]) {
    const doc = new jsPDF()

    // Title
    doc.setFontSize(18)
    doc.text('NexHub - Ticket Report', 14, 22)
    doc.setFontSize(11)
    doc.setTextColor(100)
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30)

    // Table
    const tableColumn = ["ID", "Title", "Status", "Priority", "Reporter", "Assignee", "Created At"]
    const tableRows = tickets.map(ticket => [
        ticket.id.substring(0, 8),
        ticket.title,
        ticket.status,
        ticket.priority,
        ticket.reporter.name,
        ticket.assignee?.name || 'Unassigned',
        new Date(ticket.createdAt).toLocaleDateString()
    ])

    autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
        startY: 40,
        styles: { fontSize: 8 },
        headStyles: { fillColor: [41, 128, 185] },
    })

    // Watermark
    const totalPages = doc.getNumberOfPages()
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i)
        doc.setTextColor(200, 200, 200)
        doc.setFontSize(40)
        doc.saveGraphicsState()
        doc.setGState(new GState({ opacity: 0.2 }))
        doc.text('CONFIDENTIAL - NexHub', 40, doc.internal.pageSize.height / 2, {
            angle: 45,
            align: 'left'
        })
        doc.restoreGraphicsState()
    }

    // Save
    doc.save(`NexHub_Report_${new Date().toISOString().split('T')[0]}.pdf`)
}
