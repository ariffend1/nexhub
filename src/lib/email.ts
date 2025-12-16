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
    })
}

