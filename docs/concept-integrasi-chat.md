# Konsep Integrasi Laporan via WhatsApp & Telegram ke NexHub

Dokumen ini merangkum strategi teknis untuk memungkinkan user membuat laporan/tiket langsung dari aplikasi chat (WA/Telegram) yang otomatis masuk ke database NexHub.

## 1. Arsitektur Umum

Alurnya adalah sebagai berikut:
`User (WA/Tele)` ➡️ `Bot Service` ➡️ `NexHub API` ➡️ `Database`

1. **User** mengirim pesan dengan format tertentu (contoh: `#lapor Internet mati`).
2. **Bot Service** menerima pesan tersebut.
3. **Bot Service** mengecek nomor HP/Username pengirim di database NexHub untuk validasi user.
4. **Bot Service** memanggil API NexHub (misal: `/api/tickets/create-from-bot`).
5. **NexHub** menyimpan tiket dan me-return Ticket ID.
6. **Bot Service** membalas chat user: "Tiket #1024 berhasil dibuat. Status: OPEN".

---

## 2. Pilihan Platform

### A. Telegram (Rekomendasi - Paling Mudah & Gratis)

Telegram memiliki API Bot yang gratis, stabil, dan resmi.

* **Cara Kerja:** Buat bot via `@BotFather` -> dapat API Token.
* **Keunggulan:** Gratis, tidak ribet, support Webhook (realtime), ada fitur Menu Button.
* **Kelemahan:** User base di Indonesia mungkin lebih sedikit dibanding WA.

### B. WhatsApp (Paling Populer)

Ada 2 jalur untuk WhatsApp:

#### B1. WhatsApp Cloud API (Resmi Meta)

* **Keunggulan:** Resmi, stabil, tidak kena banned.
* **Kelemahan:**
  * Berbayar per percakapan (ada tier gratis tapi terbatas).
  * Setup ribet (verifikasi bisnis Facebook/Meta).
  * Window reply terbatas 24 jam.

#### B2. Unofficial API (Library: Baileys) - **Best for Internal Tool**

Menggunakan library Node.js yang meniru cara kerja WhatsApp Web.

* **Cara Kerja:** Server menjalankan script Node.js -> Scan QR Code sekali -> Server stand by sebagai "WA Web".
* **Keunggulan:** Gratis total, bisa kirim pesan kapan saja, pakai nomor HP biasa.
* **Kelemahan:** Harus maintain session file, resiko nomor diblokir jika spam (tapi aman untuk internal use/laporan masuk).
* **Library:** `@whiskeysockets/baileys` (paling ringan & populer saat ini).

---

## 3. Persiapan Database

Kita perlu update schema `User` untuk menyimpan identitas chat mereka agar sistem tahu siapa yang lapor.

```prisma
// Update schema.prisma

model User {
  // ... field lama
  phoneNumber   String? @unique // Untuk validasi WA (format: 6281xxx)
  telegramId    String? @unique // Untuk validasi Telegram
}
```

## 4. Skenario Penggunaan (User Journey)

### Contoh Format Chat

Agar bot bisa memproses, kita bisa buat format sederhana atau Conversational (AI).

**Opsi 1: Format Baku (Simple)**

```text
/lapor [Judul Masalah] - [Keterangan]
Contoh:
/lapor Server Down - Lampu indikator rack 2 merah semua
```

**Opsi 2: Interactive Menu (Telegram/WA List)**

1. User chat "Menu"
2. Bot balas dengan List/Button:
   * [Buat Tiket Baru]
   * [Cek Status Tiket]
3. User klik [Buat Tiket Baru]
4. Bot tanya: "Apa masalahnya?"
5. User jawab: "Printer macet"
6. Bot create tiket.

---

## 5. Rencana Implementasi (Next Steps)

Jika ingin dieksekusi, tahapannya:

1. **Backend:** Buat endpoint API khusus yang menerima JSON dari Bot Service.
2. **Database:** Tambah kolom `phoneNumber` di tabel User.
3. **Bot Service:**
    * Untuk **Telegram**: Bisa langsung diintegrasikan di Next.js API Route (Serverless) menggunakan Webhook.
    * Untuk **WhatsApp (Baileys)**: Perlu service Node.js terpisah (long-running process) karena perlu koneksi socket stabil (tidak bisa di Vercel function biasa, harus di VPS/Docker container).

## Rekomendasi

Untuk tahap awal (MVP), **Telegram Bot** jauh lebih mudah diimplementasikan karena bisa numpang di Next.js API Routes yang sudah ada tanpa perlu server socket khusus.
