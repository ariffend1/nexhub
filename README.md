# NexHub v4.1.0 - IT Operations Platform

![Version](https://img.shields.io/badge/version-4.1.0-blue)
![License](https://img.shields.io/badge/license-Proprietary-orange)
![Next.js](https://img.shields.io/badge/Next.js-16.0.7-black)
![TypeScript](https://img.shields.io/badge/TypeScript-93.7%25-blue)

> A comprehensive IT operations platform for ticket management, asset tracking, inventory control, and more.

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- npm or yarn

### Installation
```bash
git clone <repository-url>
cd nexhub
npm install
cp .env.example .env
# ⚠️ EDIT .env with your actual database credentials
npx prisma db push
npx ts-node prisma/seed-super-admin.ts
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔐 Environment Setup

### 1. Create `.env` file from template
```bash
cp .env.example .env
```

### 2. Generate secure secrets
```bash
# Generate NEXTAUTH_SECRET (min 32 characters)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Configure database connection
```env
DATABASE_URL="postgresql://username:password@host:port/database"
```

### ⚠️ NEVER commit `.env` file to Git!
**Always use `.env.example` for template only.**

---

## 🔑 Default Login (Super Admin)

**First time setup:**
1. Run: `npx ts-node prisma/seed-super-admin.ts`
2. Navigate to: `http://localhost:3000/root-portal/login`
3. Use credentials from seed output

> ⚠️ **Important**: Change default password after first login!

---

## 📦 Core Features

**Ticket Management** • **Asset Management** • **Directory System** • **Inventory System** • **Task Management** • **Purchase Requests** • **Knowledge Base** • **Analytics & Reporting** • **Calendar View** • **Kanban Board**

### Key Highlights
- ✅ Role-based access (5 levels)
- ✅ Offline RSA-signed license keys
- ✅ Excel/PDF export & QR Code generation
- ✅ Audit logging & maintenance mode
- ✅ Company branding (PRO license)

---

## 🔧 Tech Stack

| Category | Technology |
|----------|------------|
| **Framework** | Next.js 16 (App Router) + React 19 |
| **Styling** | Tailwind CSS 4 |
| **Auth** | NextAuth.js (JWT) |
| **Database** | PostgreSQL + Prisma |
| **Charts** | Recharts |
| **Calendar** | react-big-calendar |
| **Export** | XLSX, jsPDF |

---

## 🛠️ Useful Commands

```bash
npm run dev              # Start dev server
npm run build            # Production build
npx prisma studio       # Database GUI
npx ts-node prisma/seed-super-admin.ts    # Reset super admin
```

---

## 🏗️ Project Structure

```
src/
├── app/               # API routes & pages
├── components/        # Reusable UI components
├── lib/               # Core utilities (auth, db, validations)
└── utils/             # Helper functions
```

---

## 🔒 Security

For detailed security guidelines and best practices, see [SECURITY.md](./SECURITY.md)

**Key Security Points:**
- ✅ Never commit sensitive data to Git
- ✅ Use strong, unique credentials for each environment
- ✅ Rotate secrets regularly (every 3-6 months)
- ✅ Enable 2FA for admin accounts
- ✅ Use HTTPS in production

---

## 📄 License

This software is proprietary. Unauthorized distribution or modification is prohibited.

© 2025 NexHub - All Rights Reserved | [Live Demo](https://nexhub-omega.vercel.app)
