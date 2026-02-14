# NexHub v4.1.0 - IT Operations Platform

![Version](https://img.shields.io/badge/version-4.1.0-blue)
![License](https://img.shields.io/badge/license-Proprietary-orange)
![Next.js](https://img.shields.io/badge/Next.js-16.0.7-black)

> A comprehensive IT operations platform for ticket management, asset tracking, inventory control, and more.

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL 14+ (or use Docker)
- npm or yarn

### Installation

```bash
# 1. Clone the repository
git clone <repository-url>
cd ithub

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
# Edit .env with your database URL

# 4. Initialize database
npx prisma db push
npx ts-node prisma/seed-super-admin.ts

# 5. Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔑 Default Login

### Super Admin (Root Portal)

- **URL**: `http://localhost:3000/root-portal/login`
- **Email**: `support@nexhub.id`
- **Password**: `nexhub-secure-root-2025`

> ⚠️ **Important**: Super Admin can ONLY login via Root Portal, not the standard `/login` page.

---

## 📦 Features

### Core Modules

- ✅ **Ticket Management** - Full lifecycle tracking with Kanban board
- ✅ **Asset Management** - Hardware/Software inventory with QR codes & Labels
- ✅ **Directory System** - Internal IT contacts with Category Management
- ✅ **Inventory System** - Stock tracking with adjustment approvals & alerts
- ✅ **Task Management** - Kanban-style task board with checklists
- ✅ **Purchase Requests** - Procurement workflow with approvals
- ✅ **Knowledge Base** - Internal documentation
- ✅ **Calendar View** - Visual timeline of tasks, tickets, and maintenance
- ✅ **Analytics & Reporting** - Detailed stats and PDF/Excel exports

### Administration

- ✅ Role-based access (SUPER_ADMIN, ADMIN, MANAGER, TECHNICIAN, EMPLOYEE)
- ✅ User approval/blocking system
- ✅ Audit logging
- ✅ Feature flags (enable/disable modules)
- ✅ Maintenance mode
- ✅ Company branding (PRO license)

### Licensing (v4.0+)

- ✅ Offline RSA-signed license keys
- ✅ Machine ID hardware lock
- ✅ License tiers: STANDARD, PRO

### Export Options

- ✅ Excel export (Tickets, Assets, Inventory, Directory)
- ✅ PDF export (Tickets, Reports)
- ✅ QR Code download (Assets - PNG/PDF for Niimbot/XPrinter)

---

## 🔐 User Roles

| Role | Access Level |
|------|-------------|
| **SUPER_ADMIN** | Full system access, Root Portal only |
| **ADMIN** | User management, system settings |
| **MANAGER** | All features, approvals, reports |
| **TECHNICIAN** | Tickets, tasks, assets, inventory |
| **EMPLOYEE** | Submit tickets, view own tickets |

---

## 🗂️ Project Structure

```
src/
├── app/
│   ├── api/           # API routes (33 endpoints)
│   ├── dashboard/     # Dashboard pages
│   ├── login/         # Standard login
│   └── root-portal/   # Super Admin login
├── components/        # Reusable UI components
├── lib/               # Core utilities
│   ├── auth.ts        # NextAuth configuration
│   ├── prisma.ts      # Database client
│   ├── validations.ts # Zod schemas
│   ├── excel-export.ts# Excel export utility
│   └── license-manager.ts
└── utils/             # Helper functions
```

---

## 🛠️ Scripts

```bash
# Development
npm run dev           # Start dev server
npm run build         # Production build
npm run lint          # Run ESLint

# Database
npx prisma studio     # Database GUI
npx prisma db push    # Sync schema

# Seeding
npx ts-node prisma/seed-super-admin.ts   # Reset super admin
npx ts-node scripts/seed-inventory.ts    # Sample inventory data
npx ts-node scripts/seed-tickets.ts      # Sample tickets

# Licensing
npx ts-node scripts/generate-keys.ts         # Generate RSA keys
npx ts-node scripts/create-license.ts "Client Name" "2026-12-31" "MACHINE_ID"
npx ts-node scripts/get-machine-id.ts        # Get this server's machine ID
```

---

## 📋 Environment Variables

Create a `.env` file with:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/ithub"
NEXTAUTH_SECRET="your-secret-key"
NEXTAUTH_URL="http://localhost:3000"
```

---

## 🔧 Tech Stack

| Category | Technology |
|----------|------------|
| Framework | Next.js 16 (App Router) |
| UI | React 19, Tailwind CSS 4 |
| Auth | NextAuth.js (JWT) |
| Database | PostgreSQL + Prisma |
| Charts | Recharts (lazy loaded) |
| Calendar | react-big-calendar + dayjs |
| PDF | jspdf + jspdf-autotable |
| Excel | xlsx |
| Validation | Zod |

---

## 🚀 Versioning Strategy

| Version | Deployment Type | Database |
|---------|-----------------|----------|
| v3.x | SaaS (Cloud) | PostgreSQL (managed) |
| v4.x | Localhost (Self-hosted) | PostgreSQL |
| v5.x | Desktop EXE | SQLite (embedded) |

---

## 📄 License

This software is proprietary. Unauthorized distribution or modification is prohibited.

© 2025 NexHub - All Rights Reserved
