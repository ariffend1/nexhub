# ithub - IT Operations Platform

Platform manajemen operasional IT modern yang dirancang untuk efisiensi dan kolaborasi. Mencakup manajemen tiket, aset, tugas, dan pelaporan dalam satu dashboard terintegrasi.

![Dashboard Preview](/docs/dashboard-preview.png)

## 🚀 Fitur Utama

### 1. Manajemen Tiket (Ticket System)

- **Pelaporan Mudah**: User dapat membuat tiket dengan cepat.
- **Status & Prioritas**: Lacak tiket dengan status (Open, In Progress, Resolved) dan prioritas (Critical, High, Medium).
- **Notifikasi Real-time**: Pemberitahuan otomatis saat status berubah atau tiket ditugaskan.

### 2. Manajemen Aset (Asset Management)

- **Database Aset**: Simpan detail perangkat keras (Laptop, Server, dll).
- **Pelacakan Lokasi**: Ketahui lokasi setiap aset.
- **Riwayat**: Log aktivitas perubahan aset.

### 3. Manajemen Tugas (Task Management)

- **Kanban Board**: Visualisasikan tugas dengan kolom (To Do, In Progress, Done).
- **Checklist**: Pecah tugas besar menjadi sub-item yang bisa dicentang.
- **Kolaborasi**: Tugaskan pekerjaan ke tim teknisi.

### 4. Dashboard Berbasis Peran

- **Manager**: Analitik lengkap, grafik performa, dan log audit.
- **Teknisi**: Fokus pada "Tiket Aktif" dan "Tugas Saya".
- **User/Karyawan**: Portal simpel untuk lapor masalah dan cek status.

### 5. Keamanan & DevOps

- **Otentikasi Aman**: Login berbasis peran dengan NextAuth.js.
- **Audit Logs**: Rekam jejak aktivitas sensitif.
- **Backup Otomatis**: Script siap pakai untuk backup database.

## 🛠️ Stack Teknologi

- **Framework**: [Next.js 14](https://nextjs.org/) (App Router)
- **Bahasa**: [TypeScript](https://www.typescriptlang.org/)
- **Database**: [PostgreSQL](https://www.postgresql.org/)
- **ORM**: [Prisma](https://www.prisma.io/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Auth**: [NextAuth.js](https://next-auth.js.org/)
- **Icons**: [Lucide React](https://lucide.dev/)

## 🏁 Cara Menjalankan (Local Development)

### Prasyarat

- Node.js 18+
- Docker (untuk database PostgreSQL)

### 1. Clone & Install

```bash
git clone https://github.com/yourusername/ithub.git
cd ithub
npm install
```

### 2. Setup Database

Jalankan PostgreSQL menggunakan Docker Compose:

```bash
docker-compose up -d
```

### 3. Konfigurasi Environment

Salin `.env.example` ke `.env` (jika belum ada, buat file `.env`):

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ithub?schema=public"
NEXTAUTH_SECRET="rahasia_super_aman"
NEXTAUTH_URL="http://localhost:3000"
```

### 4. Migrasi & Seeding

Siapkan database dan isi data awal (User Admin, dll):

```bash
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts
```

### 5. Jalankan Aplikasi

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

## 🔐 Akun Demo (Seed)

| Role | Email | Password |
|------|-------|----------|
| **Manager** | `manager@ithub.com` | `123456` |
| **Teknisi** | `tech@ithub.com` | `123456` |
| **User** | `user@ithub.com` | `123456` |

## 🛡️ Backup Database

Gunakan script yang tersedia di folder `scripts/`:

**Windows (PowerShell):**

```powershell
.\scripts\backup.ps1
```

**Linux/Mac:**

```bash
chmod +x scripts/backup.sh
./scripts/backup.sh
```

Backup akan tersimpan di folder `backups/`.

## 📂 Struktur Proyek

```
src/
├── app/              # Next.js App Router (Pages & API)
├── components/       # Reusable React Components
├── lib/              # Utilities (Auth, Prisma, Audit)
├── types/            # TypeScript Definitions
└── ...
prisma/
├── schema.prisma     # Database Schema
└── seed.ts           # Data Seeding
scripts/              # Utility Scripts (Backup)
```

## 📄 Lisensi

MIT
