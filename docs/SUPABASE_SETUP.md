# 🚀 Panduan Migrasi ke Supabase

## Langkah 1: Buat Project Supabase

1. Buka [https://supabase.com](https://supabase.com)
2. Login/Sign up dengan GitHub
3. Klik **"New Project"**
4. Isi detail:
   - **Name**: `nexhub`
   - **Database Password**: Buat password yang kuat (SIMPAN INI!)
   - **Region**: `Southeast Asia (Singapore)` - ap-southeast-1
5. Klik **"Create new project"**
6. Tunggu ~2 menit sampai project ready

## Langkah 2: Ambil Connection String

1. Di Supabase Dashboard, buka **Settings** → **Database**
2. Scroll ke **Connection string**
3. Pilih tab **URI**
4. Copy kedua connection string:

### Transaction Mode (untuk aplikasi - port 6543)

```
postgresql://postgres.[ref]:[password]@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true
```

### Session Mode (untuk migrasi - port 5432)

```
postgresql://postgres.[ref]:[password]@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres
```

## Langkah 3: Update Prisma Schema

Edit `prisma/schema.prisma`, tambahkan `directUrl`:

```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}
```

## Langkah 4: Update Environment Variables

### Lokal (.env)

```env
DATABASE_URL="postgresql://postgres.[ref]:[password]@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.[ref]:[password]@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres"
```

### Vercel

1. Buka [Vercel Dashboard](https://vercel.com) → Project → Settings → Environment Variables
2. Tambahkan:
   - `DATABASE_URL` = (Transaction mode connection string)
   - `DIRECT_URL` = (Session mode connection string)

## Langkah 5: Setup Database Schema

```bash
# Generate Prisma Client
npx prisma generate

# Push schema ke Supabase (fresh database)
npx prisma db push

# Seed data awal (optional)
npx prisma db seed
```

## Langkah 6: Verifikasi

```bash
# Test koneksi
npx prisma studio
```

---

## ⚠️ Catatan Penting

### Free Tier Limits Supabase

| Resource | Limit |
|----------|-------|
| Database Size | 500 MB |
| Bandwidth | 5 GB/month |
| Paused after | 7 days inactive |

### Backup Neon

Konfigurasi Neon lama masih tersimpan di:

- `.env` (backup ke `.env.neon.backup` jika perlu)
- `scripts/setup-neon.ps1`

### Jika Punya Data di Neon

Karena Neon sedang paused, kita tidak bisa export data. Setelah reset bulan depan:

1. Bisa export dengan `pg_dump`
2. Import ke Supabase dengan `psql`
