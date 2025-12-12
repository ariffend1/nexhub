# NexIT - IT Operations Platform

NexIT is a comprehensive IT Operations Platform designed to streamline asset management, ticket tracking, and task organization for modern IT teams.

## 🚀 Features

### 1. Asset Management

- **Track Assets**: Manage hardware, software, and licenses.
- **QR Code Integration**: Generate and scan QR codes for instant asset details.
- **Lifecycle Tracking**: Monitor asset status (In Use, Maintenance, Retired).

### 2. Smart Ticketing System

- **Kanban Board**: Visualize tickets by status (Open, In Progress, Completed).
- **Priority Sorting**: Critical and High priority tickets appear first.
- **Comments & History**: Track discussions and status changes.
- **PDF Export**: Generate reports for meetings or audits.

### 3. Knowledge Base (KB)

- **Article Management**: Create and edit help articles.
- **Rich Text Editor**: Format content for better readability.
- **Search**: Quickly find solutions to common problems.

### 4. Task Management

- **Checklists**: Create to-do lists for recurring tasks.
- **Calendar View**: Visualize deadlines and schedules.

### 5. Analytics Dashboard

- **Real-time Insights**: View ticket volume, asset distribution, and more.
- **Visual Charts**: Interactive graphs using Recharts.

## 🛠️ Tech Stack

- **Framework**: [Next.js 15](https://nextjs.org/) (App Router)
- **Language**: TypeScript
- **Database**: PostgreSQL (via Prisma ORM)
- **Styling**: Tailwind CSS
- **Authentication**: NextAuth.js
- **Icons**: Lucide React
- **Charts**: Recharts
- **PDF Generation**: jsPDF

## 📦 Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL Database

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd ithub
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Environment Setup**
   Create a `.env` file in the root directory:

   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/ithub"
   NEXTAUTH_SECRET="your-secret-key"
   NEXTAUTH_URL="http://localhost:3000"
   ```

4. **Database Setup**

   ```bash
   npx prisma migrate dev
   npx prisma db seed
   ```

5. **Run the Development Server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🔑 Default Credentials (Seed Data)

- **Admin**: `admin@example.com` / `admin123`
- **Technician**: `tech@example.com` / `password123`
- **Employee**: `employee@example.com` / `password123`

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request
