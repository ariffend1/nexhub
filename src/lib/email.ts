import nodemailer from 'nodemailer'

const getTransporter = () => {
    const host = process.env.SMTP_HOST
    if (!host) return null

    return nodemailer.createTransport({
        host,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    })
}

interface EmailOptions {
    to: string | string[]
    subject: string
    html: string
}

export async function sendEmail({ to, subject, html }: EmailOptions): Promise<boolean> {
    const transporter = getTransporter()

    if (!transporter) {
        console.log('SMTP not configured, skipping email:', { to, subject })
        return false
    }

    try {
        const info = await transporter.sendMail({
            from: `"NexHub Support" <${process.env.SMTP_USER}>`,
            to: Array.isArray(to) ? to.join(',') : to,
            subject,
            html,
        })
        console.log('Email sent:', info.messageId)
        return true
    } catch {
        console.error('Error sending email:')
        return false
    }
}

// Email Templates
export const EmailTemplates = {
    newTicket: (ticketNumber: string, title: string, priority: string) => ({
        subject: `[${priority}] New Ticket: ${ticketNumber}`,
        html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
            <div style="background:linear-gradient(135deg,#3b82f6,#8b5cf6);padding:20px;text-align:center;">
                <h1 style="color:white;margin:0;">NexHub</h1>
            </div>
            <div style="padding:30px;background:#f8fafc;">
                <h2 style="color:#1e293b;">New Ticket Created</h2>
                <div style="background:white;padding:20px;border-radius:8px;">
                    <p><strong>Ticket:</strong> ${ticketNumber}</p>
                    <p><strong>Title:</strong> ${title}</p>
                    <p><strong>Priority:</strong> ${priority}</p>
                </div>
            </div>
        </div>`
    }),

    slaWarning: (ticketNumber: string, title: string, timeRemaining: string) => ({
        subject: `⚠️ SLA Warning: ${ticketNumber}`,
        html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
            <div style="background:#eab308;padding:20px;text-align:center;">
                <h1 style="color:white;margin:0;">⚠️ SLA Warning</h1>
            </div>
            <div style="padding:30px;background:#fffbeb;">
                <h2 style="color:#92400e;">Approaching Deadline</h2>
                <div style="background:white;padding:20px;border-radius:8px;border-left:4px solid #eab308;">
                    <p><strong>Ticket:</strong> ${ticketNumber}</p>
                    <p><strong>Title:</strong> ${title}</p>
                    <p><strong>Time Remaining:</strong> ${timeRemaining}</p>
                </div>
            </div>
        </div>`
    }),

    slaBreach: (ticketNumber: string, title: string) => ({
        subject: `🚨 SLA BREACH: ${ticketNumber}`,
        html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
            <div style="background:#dc2626;padding:20px;text-align:center;">
                <h1 style="color:white;margin:0;">🚨 SLA BREACH</h1>
            </div>
            <div style="padding:30px;background:#fef2f2;">
                <h2 style="color:#991b1b;">Ticket Exceeded SLA</h2>
                <div style="background:white;padding:20px;border-radius:8px;border-left:4px solid #dc2626;">
                    <p><strong>Ticket:</strong> ${ticketNumber}</p>
                    <p><strong>Title:</strong> ${title}</p>
                    <p style="color:#dc2626;font-weight:bold;">Immediate action required!</p>
                </div>
            </div>
        </div>`
    }),

    maintenanceOverdue: (assetName: string, scheduledDate: string, title: string) => ({
        subject: `🔧 Overdue Maintenance: ${assetName}`,
        html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
            <div style="background:#f97316;padding:20px;text-align:center;">
                <h1 style="color:white;margin:0;">🔧 Maintenance Overdue</h1>
            </div>
            <div style="padding:30px;background:#fff7ed;">
                <h2 style="color:#9a3412;">Scheduled Maintenance Missed</h2>
                <div style="background:white;padding:20px;border-radius:8px;border-left:4px solid #f97316;">
                    <p><strong>Asset:</strong> ${assetName}</p>
                    <p><strong>Maintenance:</strong> ${title}</p>
                    <p><strong>Was Due:</strong> ${scheduledDate}</p>
                    <p style="color:#f97316;font-weight:bold;">Please complete this maintenance ASAP.</p>
                </div>
                <div style="margin-top:20px;text-align:center;">
                    <a href="${process.env.NEXTAUTH_URL || ''}/dashboard/maintenance" style="background:#f97316;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;">View Maintenance</a>
                </div>
            </div>
        </div>`
    }),

    equipmentOverdue: (userName: string, checkoutNumber: string, expectedReturn: string, items: string[]) => ({
        subject: `⚠️ Equipment Return Overdue: ${checkoutNumber}`,
        html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
            <div style="background:#ef4444;padding:20px;text-align:center;">
                <h1 style="color:white;margin:0;">⚠️ Return Overdue</h1>
            </div>
            <div style="padding:30px;background:#fef2f2;">
                <h2 style="color:#991b1b;">Equipment Must Be Returned Immediately</h2>
                <div style="background:white;padding:20px;border-radius:8px;border-left:4px solid #ef4444;">
                    <p><strong>Checkout #:</strong> ${checkoutNumber}</p>
                    <p><strong>Technician:</strong> ${userName}</p>
                    <p><strong>Expected Return:</strong> ${expectedReturn}</p>
                    <p><strong>Items:</strong></p>
                    <ul>${items.map(item => `<li>${item}</li>`).join('')}</ul>
                </div>
                <div style="margin-top:20px;text-align:center;">
                    <a href="${process.env.NEXTAUTH_URL || ''}/dashboard/equipment-checkout" style="background:#ef4444;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;">Return Equipment</a>
                </div>
            </div>
        </div>`
    }),

    dailyDigest: (managerName: string, stats: { openTickets: number, overdueMaintenance: number, overdueCheckouts: number, pendingApprovals: number }) => ({
        subject: `📊 NexHub Daily Digest - ${new Date().toLocaleDateString('id-ID')}`,
        html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
            <div style="background:linear-gradient(135deg,#3b82f6,#8b5cf6);padding:20px;text-align:center;">
                <h1 style="color:white;margin:0;">📊 Daily Digest</h1>
            </div>
            <div style="padding:30px;background:#f8fafc;">
                <p>Good morning, ${managerName}!</p>
                <p>Here's your daily overview:</p>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:15px;margin-top:20px;">
                    <div style="background:white;padding:15px;border-radius:8px;text-align:center;">
                        <div style="font-size:24px;font-weight:bold;color:#3b82f6;">${stats.openTickets}</div>
                        <div style="color:#64748b;font-size:12px;">Open Tickets</div>
                    </div>
                    <div style="background:white;padding:15px;border-radius:8px;text-align:center;">
                        <div style="font-size:24px;font-weight:bold;color:#f97316;">${stats.overdueMaintenance}</div>
                        <div style="color:#64748b;font-size:12px;">Overdue Maintenance</div>
                    </div>
                    <div style="background:white;padding:15px;border-radius:8px;text-align:center;">
                        <div style="font-size:24px;font-weight:bold;color:#ef4444;">${stats.overdueCheckouts}</div>
                        <div style="color:#64748b;font-size:12px;">Overdue Checkouts</div>
                    </div>
                    <div style="background:white;padding:15px;border-radius:8px;text-align:center;">
                        <div style="font-size:24px;font-weight:bold;color:#8b5cf6;">${stats.pendingApprovals}</div>
                        <div style="color:#64748b;font-size:12px;">Pending Approvals</div>
                    </div>
                </div>
                <div style="margin-top:20px;text-align:center;">
                    <a href="${process.env.NEXTAUTH_URL || ''}/dashboard" style="background:#3b82f6;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;">Open Dashboard</a>
                </div>
            </div>
        </div>`
    })
}

