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

// Email Layout Helper
const baseLayout = (title: string, content: string, actionText?: string, actionUrl?: string) => {
    const primaryColor = '#4f46e5'; // Indigo 600
    const secondaryColor = '#7c3aed'; // Violet 600
    const appName = "NexHub";
    const appUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';

    return `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f1f5f9; padding: 40px 10px; margin: 0; width: 100%;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);">
            <!-- Header -->
            <div style="background: linear-gradient(135deg, ${primaryColor} 0%, ${secondaryColor} 100%); padding: 30px; text-align: center;">
                <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.025em; text-shadow: 0 2px 4px rgba(0,0,0,0.1);">${appName}</h1>
                <p style="color: rgba(255,255,255,0.8); margin: 5px 0 0 0; font-size: 14px;">Operational Excellence Reimagined</p>
            </div>
            
            <!-- Body -->
            <div style="padding: 40px 30px;">
                <h2 style="color: #0f172a; margin: 0 0 20px 0; font-size: 20px; font-weight: 700;">${title}</h2>
                <div style="color: #475569; font-size: 16px; line-height: 1.6;">
                    ${content}
                </div>
                
                ${actionText && actionUrl ? `
                <div style="margin-top: 35px; text-align: center;">
                    <a href="${actionUrl}" style="background-color: ${primaryColor}; color: #ffffff; padding: 14px 30px; border-radius: 12px; text-decoration: none; font-weight: 600; font-size: 15px; display: inline-block; transition: background-color 0.2s;">
                        ${actionText}
                    </a>
                </div>
                ` : ''}
            </div>
            
            <!-- Footer -->
            <div style="background-color: #f8fafc; padding: 25px 30px; text-align: center; border-top: 1px solid #e2e8f0;">
                <p style="color: #94a3b8; margin: 0; font-size: 13px;">
                    &copy; ${new Date().getFullYear()} ${appName}. This is an automated notification.
                </p>
                <div style="margin-top: 10px;">
                    <a href="${appUrl}/dashboard" style="color: ${primaryColor}; text-decoration: none; font-size: 13px; font-weight: 500;">Go to Dashboard</a>
                    <span style="color: #cbd5e1; margin: 0 10px;">&bull;</span>
                    <a href="${appUrl}/dashboard/settings" style="color: ${primaryColor}; text-decoration: none; font-size: 13px; font-weight: 500;">Manage Preferences</a>
                </div>
            </div>
        </div>
    </div>
    `;
};

// Email Templates
export const EmailTemplates = {
    newTicket: (ticketNumber: string, title: string, priority: string) => {
        let badgeColor = '#64748b'; // Default
        if (priority === 'CRITICAL') badgeColor = '#ef4444';
        else if (priority === 'HIGH') badgeColor = '#f97316';
        else if (priority === 'MEDIUM') badgeColor = '#3b82f6';

        return {
            subject: `[${priority}] Tiket Baru Terbuka: ${ticketNumber}`,
            html: baseLayout(
                "Tiket Baru Telah Dibuat",
                `
                <div style="background-color: #f8fafc; border-radius: 12px; padding: 20px; border: 1px solid #e2e8f0;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
                        <span style="font-size: 12px; font-weight: 700; color: #94a3b8; text-transform: uppercase;">ID Tiket</span>
                        <span style="font-size: 13px; font-weight: 600; color: #1e293b;">${ticketNumber}</span>
                    </div>
                    <div style="margin-bottom: 15px;">
                        <h3 style="margin: 0; font-size: 16px; color: #1e293b;">${title}</h3>
                    </div>
                    <div>
                        <span style="background-color: ${badgeColor}15; color: ${badgeColor}; padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 700; border: 1px solid ${badgeColor}30;">
                            ${priority} PRIORITY
                        </span>
                    </div>
                </div>
                <p style="margin-top: 20px; font-size: 14px;">Kami telah menerima laporan Anda. Tim teknis akan segera meninjaunya sesuai dengan urutan prioritas yang telah ditentukan.</p>
                `,
                "Lihat Detail Tiket",
                `${process.env.NEXTAUTH_URL}/dashboard/tickets`
            )
        };
    },

    slaWarning: (ticketNumber: string, title: string, timeRemaining: string) => ({
        subject: `⚠️ Peringatan SLA: ${ticketNumber}`,
        html: baseLayout(
            "Mendekati Tenggat Waktu (SLA Warning)",
            `
            <div style="border-left: 4px solid #f59e0b; padding-left: 20px; margin: 20px 0;">
                <p style="margin: 0; color: #92400e; font-weight: 500;">Tiket ini hampir melewati batas waktu respon/solusi yang ditetapkan.</p>
            </div>
            <div style="background-color: #fffbeb; border-radius: 12px; padding: 20px; border: 1px solid #fef3c7;">
                <p style="margin: 0 0 10px 0;"><strong>${ticketNumber}:</strong> ${title}</p>
                <div style="color: #b45309; font-weight: 700; font-size: 14px;">Sisa Waktu: ${timeRemaining}</div>
            </div>
            `,
            "Proses Sekarang",
            `${process.env.NEXTAUTH_URL}/dashboard/tickets`
        )
    }),

    slaBreach: (ticketNumber: string, title: string) => ({
        subject: `🚨 PELANGGARAN SLA: ${ticketNumber}`,
        html: baseLayout(
            "SLA Telah Terlampaui (Breach)",
            `
            <div style="background-color: #fef2f2; border-radius: 12px; padding: 25px; border: 1px solid #fee2e2; text-align: center;">
                <div style="font-size: 40px; margin-bottom: 10px;">🚨</div>
                <h3 style="color: #991b1b; margin: 0 0 10px 0;">SLA Terlampaui</h3>
                <p style="color: #ef4444; margin: 0; font-weight: 600;">Tiket #${ticketNumber} memerlukan tindakan darurat.</p>
            </div>
            <p style="margin-top: 20px;">Laporan keterlambatan ini telah diteruskan ke pihak manajemen terkait.</p>
            `,
            "Lihat Tiket",
            `${process.env.NEXTAUTH_URL}/dashboard/tickets`
        )
    }),

    maintenanceOverdue: (assetName: string, scheduledDate: string, title: string) => ({
        subject: `🔧 Pemeliharaan Terlewat: ${assetName}`,
        html: baseLayout(
            "Jadwal Pemeliharaan (Overdue)",
            `
            <p>Jadwal perawatan rutin untuk aset berikut telah terlewati:</p>
            <div style="background-color: #f8fafc; border-radius: 12px; padding: 20px; border: 1px solid #e2e8f0;">
                <p style="margin: 0 0 8px 0; font-size: 14px; color: #64748b;">ASET</p>
                <p style="margin: 0 0 15px 0; font-weight: 700; color: #1e293b;">${assetName}</p>
                <p style="margin: 0 0 8px 0; font-size: 14px; color: #64748b;">JENIS PEMELIHARAAN</p>
                <p style="margin: 0 0 15px 0; font-weight: 700; color: #1e293b;">${title}</p>
                <p style="margin: 0; font-size: 13px; color: #f97316;">Target Tanggal: ${scheduledDate}</p>
            </div>
            `,
            "Buka Modul Maintenance",
            `${process.env.NEXTAUTH_URL}/dashboard/maintenance`
        )
    }),

    equipmentOverdue: (userName: string, checkoutNumber: string, expectedReturn: string, items: string[]) => ({
        subject: `⚠️ Pengembalian Alat Terlambat: ${checkoutNumber}`,
        html: baseLayout(
            "Peminjaman Melewati Batas Waktu",
            `
            <p>Halo <strong>${userName}</strong>,</p>
            <p>Peminjaman alat berikut terdeteksi belum dikembalikan melewati batas waktu yang ditentukan:</p>
            <div style="background-color: #fff1f2; border-radius: 12px; padding: 25px; border: 1px solid #ffe4e6;">
                <p style="margin: 0 0 5px 0; font-size: 13px; color: #e11d48;">NO. REFERENSI: ${checkoutNumber}</p>
                <p style="margin: 0 0 15px 0; font-size: 13px; color: #e11d48;">BATAS WAKTU: ${expectedReturn}</p>
                <div style="background-color: #ffffff; padding: 15px; border-radius: 8px;">
                    <ul style="margin: 0; padding-left: 20px; color: #475569;">
                        ${items.map(item => `<li>${item}</li>`).join('')}
                    </ul>
                </div>
            </div>
            `,
            "Kembalikan Sekarang",
            `${process.env.NEXTAUTH_URL}/dashboard/equipment-checkout`
        )
    }),

    dailyDigest: (managerName: string, stats: { openTickets: number, overdueMaintenance: number, overdueCheckouts: number, pendingApprovals: number }) => ({
        subject: `📊 Rangkuman Harian NexHub - ${new Date().toLocaleDateString('id-ID')}`,
        html: baseLayout(
            `Selamat Pagi, ${managerName}!`,
            `
            <p>Berikut adalah ringkasan performa operasional NexHub hari ini:</p>
            <div style="display: table; width: 100%; border-collapse: separate; border-spacing: 12px; margin-top: 20px;">
                <div style="display: table-row;">
                    <div style="display: table-cell; background-color: #eff6ff; border-radius: 12px; padding: 20px; text-align: center; border: 1px solid #dbeafe; width: 50%;">
                        <div style="font-size: 32px; font-weight: 800; color: #3b82f6; margin-bottom: 5px;">${stats.openTickets}</div>
                        <div style="font-size: 12px; font-weight: 700; color: #60a5fa; text-transform: uppercase;">Tiket Aktif</div>
                    </div>
                    <div style="display: table-cell; background-color: #fff7ed; border-radius: 12px; padding: 20px; text-align: center; border: 1px solid #ffedd5; width: 50%;">
                        <div style="font-size: 32px; font-weight: 800; color: #f97316; margin-bottom: 5px;">${stats.overdueMaintenance}</div>
                        <div style="font-size: 12px; font-weight: 700; color: #fb923c; text-transform: uppercase;">Overdue Maint.</div>
                    </div>
                </div>
                <div style="display: table-row;">
                    <div style="display: table-cell; background-color: #fef2f2; border-radius: 12px; padding: 20px; text-align: center; border: 1px solid #fee2e2;">
                        <div style="font-size: 32px; font-weight: 800; color: #ef4444; margin-bottom: 5px;">${stats.overdueCheckouts}</div>
                        <div style="font-size: 12px; font-weight: 700; color: #f87171; text-transform: uppercase;">Overdue Checkouts</div>
                    </div>
                    <div style="display: table-cell; background-color: #f5f3ff; border-radius: 12px; padding: 20px; text-align: center; border: 1px solid #ede9fe;">
                        <div style="font-size: 32px; font-weight: 800; color: #8b5cf6; margin-bottom: 5px;">${stats.pendingApprovals}</div>
                        <div style="font-size: 12px; font-weight: 700; color: #a78bfa; text-transform: uppercase;">Persetujuan</div>
                    </div>
                </div>
            </div>
            `,
            "Buka Dashboard Utama",
            `${process.env.NEXTAUTH_URL}/dashboard`
        )
    }),

    lowStock: (itemName: string, quantity: number, minStock: number) => ({
        subject: `🚨 Peringatan Stok Rendah: ${itemName}`,
        html: baseLayout(
            "Peringatan Stok Inventaris",
            `
            <div style="background-color: #fff7ed; border-radius: 12px; padding: 25px; border: 1px solid #ffedd5; text-align: center;">
                <div style="font-size: 40px; margin-bottom: 10px;">📦</div>
                <h3 style="color: #9a3412; margin: 0 0 10px 0;">Stok Hampir Habis</h3>
                <p style="color: #c2410c; margin: 0; font-weight: 600;">Item: ${itemName}</p>
                <div style="margin-top: 15px; font-size: 18px; font-weight: 800; color: #ea580c;">
                    Sisa Stok: ${quantity} (Min: ${minStock})
                </div>
            </div>
            <p style="margin-top: 20px; font-size: 14px;">Segera lakukan pengadaan atau restock untuk memastikan kelancaran operasional.</p>
            `,
            "Lihat Inventaris",
            `${process.env.NEXTAUTH_URL}/dashboard/inventory`
        )
    }),

    prApprovalRequired: (itemName: string, quantity: number, requestedBy: string, cost: string | null) => ({
        subject: `📝 Persetujuan Pengadaan Diperlukan: ${itemName}`,
        html: baseLayout(
            "Permintaan Persetujuan Pengadaan",
            `
            <p>Halo,</p>
            <p>Terdapat permintaan pengadaan baru yang memerlukan persetujuan Anda:</p>
            <div style="background-color: #f8fafc; border-radius: 12px; padding: 25px; border: 1px solid #e2e8f0;">
                <p style="margin: 0 0 10px 0;"><strong>Item:</strong> ${itemName}</p>
                <p style="margin: 0 0 10px 0;"><strong>Jumlah:</strong> ${quantity}</p>
                <p style="margin: 0 0 10px 0;"><strong>Peminta:</strong> ${requestedBy}</p>
                ${cost ? `<p style="margin: 0;"><strong>Estimasi Biaya:</strong> ${cost}</p>` : ''}
            </div>
            <p style="margin-top: 20px;">Silakan tinjau permintaan ini di modul Purchase Requests.</p>
            `,
            "Tinjau Permintaan",
            `${process.env.NEXTAUTH_URL}/dashboard/purchase-requests`
        )
    })
};


