# Ringkasan UI/UX Proyek NexHub

Dokumen ini merangkum arsitektur dan komponen UI/UX dari proyek NexHub. Tujuannya adalah untuk memberikan gambaran yang jelas bagi desainer atau pengembang frontend untuk proses perancangan ulang.

## 1. Teknologi & Styling

- **Framework:** Next.js (App Router)
- **Bahasa:** TypeScript
- **Styling:** Tailwind CSS
- **Konfigurasi Styling:**
  - `tailwind.config.js` (tidak ditampilkan, namun diimpor dalam `globals.css`)
  - `postcss.config.mjs` mengonfigurasi plugin Tailwind CSS.
  - `src/app/globals.css` berisi direktif `@import "tailwindcss";`, variabel warna untuk tema (terang & gelap), dan gaya dasar global.

**`postcss.config.mjs`:**
```javascript
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
```

## 2. Struktur Layout Utama

Layout utama aplikasi didefinisikan di `src/app/layout.tsx`. File ini membungkus semua halaman dan menyertakan:
- Metadata HTML dan tag `<head>`.
- Pengaturan Font (Inter dari `next/font/google`).
- `Providers` yang kemungkinan besar untuk state management atau context (seperti NextAuth.js, theme provider).
- Komponen global seperti `MaintenanceCheck`, `ChatSystem`, `CommandPalette`, dan `PWARegister`.

**`src/app/layout.tsx`:**
```tsx
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import MaintenanceCheck from "@/components/MaintenanceCheck";
import ChatSystem from "@/components/ChatSystem";
import PWARegister from "@/components/PWARegister";
import CommandPalette from "@/components/CommandPalette";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "NexHub - Modern Operations Platform",
  // ... metadata lainnya
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* ... tag head */}
      </head>
      <body className={inter.className} suppressHydrationWarning>
        <Providers>
          <PWARegister />
          <CommandPalette />
          <MaintenanceCheck>{children}</MaintenanceCheck>
          <ChatSystem />
        </Providers>
      </body>
    </html>
  );
}
```

## 3. Halaman & Routing

Sistem routing berbasis direktori dari Next.js digunakan. Berikut adalah daftar halaman utama yang terdeteksi dari direktori `src/app`:

- `/` (Halaman utama, dari `src/app/page.tsx`)
- `/login` (dari `src/app/login/page.tsx`)
- `/dashboard` (dari `src/app/dashboard/page.tsx`)
  - `/dashboard/analytics`
  - `/dashboard/assets`
  - `/dashboard/calendar`
  - `/dashboard/chat`
  - `/dashboard/equipment-checkout`
  - `/dashboard/inventory`
  - `/dashboard/kb`
  - `/dashboard/maintenance`
  - `/dashboard/purchase-requests`
  - `/dashboard/replacement-requests`
  - `/dashboard/settings`
  - `/dashboard/stock-requests`
  - `/dashboard/tasks`
  - `/dashboard/tickets`
- `/maintenance` (dari `src/app/maintenance/page.tsx`)
- `/root` (dari `src/app/root/page.tsx`)
- `/root-portal` (dari `src/app/root-portal/page.tsx`)
- `/scan` (dari `src/app/scan/page.tsx`)
- Berbagai endpoint API di bawah `src/app/api/`

## 4. Komponen UI

Komponen UI yang dapat digunakan kembali berada di `src/components`. Ini adalah blok bangunan utama dari antarmuka pengguna.

**Daftar Komponen:**
- `AddMaintenanceModal.tsx`
- `AttachmentUpload.tsx`
- `BulkActionBar.tsx`
- `ChatSystem.tsx`
- `CommandPalette.tsx`
- `DashboardCharts.tsx`
- `DashboardRefresh.tsx`
- `Header.tsx`
- `HelpButton.tsx`
- `KeyboardShortcuts.tsx`
- `MaintenanceCheck.tsx`
- `MaintenanceGuard.tsx`
- `MobileBottomNav.tsx`
- `NotificationBell.tsx`
- `Providers.tsx`
- `PWARegister.tsx`
- `QRScanner.tsx`
- `ServiceWorkerRegister.tsx`
- `Sidebar.tsx`
- `Skeleton.tsx`
- `SlaBadge.tsx`
- `ThemeProvider.tsx`
- `ThemeToggle.tsx`
- `TicketTemplates.tsx`
- `chat/` (direktori dengan komponen terkait chat)
- `widgets/` (direktori dengan komponen widget)

### Contoh Komponen Kunci

#### `Sidebar.tsx`
Sidebar adalah navigasi utama aplikasi, berisi link ke semua halaman utama. Sidebar ini dinamis dan menampilkan item menu berdasarkan peran pengguna (`user.role`) dan fitur yang aktif (`features`).

- **State Management:** Menggunakan `useSession` dari `next-auth/react` untuk mendapatkan data pengguna.
- **Fitur Dinamis:** Mengambil status fitur dan izin menu dari API (`/api/settings/toggle`).
- **Styling:** Menggunakan kelas-kelas Tailwind CSS untuk layout, warna, dan state (hover, active).

#### `Header.tsx`
Header aplikasi yang tampaknya sederhana, berisi fungsionalitas penting seperti:
- **Pengalih Bahasa:** Tombol untuk mengganti bahasa antara Inggris (`en`) dan Indonesia (`id`).
- **Notifikasi:** Komponen `NotificationBell` untuk menampilkan notifikasi.
- **Styling:** Sepenuhnya menggunakan Tailwind CSS untuk styling.

**`src/components/Header.tsx`:**
```tsx
'use client'

import NotificationBell from './NotificationBell'
import { useKeyboardShortcuts } from './KeyboardShortcuts'

import { useLanguage } from '@/lib/i18n/LanguageContext'

export function Header() {
    const { language, setLanguage } = useLanguage()
    // Enable global keyboard shortcuts
    useKeyboardShortcuts()

    return (
        <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 h-16 flex items-center justify-end px-8 sticky top-0 z-20">
            {/* ... tombol bahasa & notifikasi */}
        </header>
    )
}
```

## 5. Contoh Halaman: Dashboard

Halaman `src/app/dashboard/page.tsx` adalah contoh yang baik dari halaman yang kompleks.

- **Server Component:** Ini adalah React Server Component (RSC) yang mengambil data langsung di server menggunakan `async/await`.
- **Pengambilan Data:** Menggunakan `prisma` untuk mengambil data dari database berdasarkan peran pengguna.
- **Logika Bersyarat:** Menampilkan dashboard yang berbeda (`AdminDashboard`, `ManagerDashboard`, `TechnicianDashboard`, `EmployeeDashboard`) tergantung pada peran pengguna yang login.
- **Struktur Tampilan:** Setiap sub-komponen dashboard (`AdminDashboard`, dll.) sangat bergantung pada Tailwind CSS untuk layout grid, kartu (cards), dan statistik.

**Logika Rendering di `src/app/dashboard/page.tsx`:**
```tsx
export default async function DashboardPage() {
    const session = await getServerSession(authOptions)

    if (!session) {
        redirect('/login')
    }

    const role = session.user.role

    if (role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'ROOT') {
        const stats = await getAdminStats()
        return <AdminDashboard stats={stats} role={role} />
    } else if (role === 'MANAGER') {
        const stats = await getManagerStats()
        return <ManagerDashboard stats={stats} />
    } else if (role === 'TECHNICIAN') {
        const data = await getTechnicianData(session.user.id)
        return <TechnicianDashboard data={data} />
    } else {
        const data = await getEmployeeData(session.user.id)
        return <EmployeeDashboard data={data} />
    }
}
```

## Kesimpulan & Rekomendasi

Arsitektur frontend proyek ini modern dan terstruktur dengan baik, memanfaatkan fitur-fitur terbaru dari Next.js.

Untuk proses desain ulang:
1.  **Fokus pada Sistem Desain:** Manfaatkan `globals.css` untuk mendefinisikan token desain (warna, spasi, tipografi) yang konsisten.
2.  **Audit Komponen:** Tinjau setiap komponen di `src/components` untuk menentukan mana yang bisa digunakan kembali, mana yang perlu didesain ulang, dan mana yang perlu dibuat baru.
3.  **Gunakan Figma/Plasmic:** Alat seperti Figma dapat digunakan untuk membuat prototipe. Beberapa desainer bahkan membuat "component library" di Figma yang cocok dengan komponen React untuk alur kerja yang mulus. Plasmic bisa menjadi pilihan jika ingin membuat komponen UI yang bisa langsung di-render di dalam aplikasi Next.js.
4.  **Manfaatkan Tailwind:** Pertahankan penggunaan Tailwind CSS karena sudah sangat terintegrasi. Fokus pada pembuatan kelas-kelas yang dapat digunakan kembali atau plugin Tailwind kustom jika diperlukan.
