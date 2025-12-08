import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: false, // true for 465, false for other ports
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
})

export async function sendEmail({ to, subject, html }: { to: string, subject: string, html: string }) {
    if (!process.env.SMTP_HOST) {
        console.log('SMTP not configured, skipping email:', { to, subject })
        return
    }

    try {
        const info = await transporter.sendMail({
            from: `"NexIT Support" <${process.env.SMTP_USER}>`,
            to,
            subject,
            html,
        })
        console.log('Message sent: %s', info.messageId)
    } catch (error) {
        console.error('Error sending email:', error)
    }
}
