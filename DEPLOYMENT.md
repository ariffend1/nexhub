# NexHub Production Deployment Guide

## Prerequisites

- Node.js 18+
- PostgreSQL 15+
- SMTP Server (optional for emails)

## Environment Variables

```env
# Database
DATABASE_URL="postgresql://user:password@host:5432/nexhub?schema=public"

# Auth
NEXTAUTH_URL="https://your-domain.com"
NEXTAUTH_SECRET="your-secret-key-min-32-chars"

# Email (Optional)
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_USER="your-email@gmail.com"
SMTP_PASS="app-password"
SMTP_SECURE="false"
```

## Deployment Steps

### 1. Build Application

```bash
npm install
npx prisma generate
npx prisma db push
npm run build
```

### 2. Seed Initial Data

```bash
# Create super admin
npx ts-node prisma/seed-super-admin.ts

# Seed permissions
npx ts-node prisma/seed-permissions.ts
```

### 3. Start Production Server

```bash
npm start
# OR use PM2
pm2 start npm --name "nexhub" -- start
```

## Vercel Deployment

1. Push to GitHub
2. Connect repo to Vercel
3. Add environment variables
4. Deploy

## Security Checklist

- [x] HTTPS enabled
- [x] Security headers configured
- [x] Session timeout (24h default)
- [x] Password hashing (bcrypt)
- [x] Role-based access control
- [x] CSRF protection (NextAuth)

## Post-Deployment

1. Create SUPER_ADMIN account via seed
2. Login and change default password
3. Configure SLA settings
4. Add users and assign roles
