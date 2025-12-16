# NexIT User Guide

Welcome to NexIT! This guide will help you navigate the platform and get your work done efficiently.

## 🎫 Ticket Management

### Creating a Ticket

1. Navigate to the **Tickets** page from the sidebar.
2. Click the **+ Create Ticket** button.
3. Fill in the **Title**, **Description**, **Priority**, and **Status**.
4. (Optional) Assign the ticket to a specific user.
5. Click **Submit Ticket**.

### Managing Tickets (Kanban Board)

- **View**: Tickets are organized in columns: **Open**, **In Progress**, and **Completed**.
- **Edit**: Click on any ticket card to open the edit modal.
- **Update Status**: You can quickly change the status using the dropdown on the card (if you have permission).
- **Comments**: Open a ticket to view and add comments.

## 📦 Asset Management

### Viewing Assets

1. Go to the **Assets** page.
2. Use the search bar to find specific hardware or software.
3. Click on an asset to view its full details, including history and QR code.

### Scanning QR Codes

1. Go to the **Scan Asset** page.
2. Use your device's camera to scan a NexIT QR code.
3. You will be redirected to the asset's detail page.

## 📚 Knowledge Base

### Finding Help

1. Go to the **Knowledge Base** page.
2. Type your query in the search bar.
3. Click on an article to read the solution.

### Creating Articles (Technicians/Admins)

1. Click **Create Article** on the KB page.
2. Use the rich text editor to write your guide.
3. Select a category and publish.

## 📊 Dashboard

The **Dashboard** gives you a high-level overview of IT operations:

- **Total Tickets**: See the volume of work.
- **Asset Health**: Monitor status of hardware.
- **Recent Activity**: See what's happening right now.

## 🛠️ Deployment / Installation

### System Requirements

- OS: Windows / Linux / macOS
- Docker Desktop installed
- Node.js 18+ (optional, for development)

### Quick Start (Production)

1. Ensure Docker Desktop is running.
2. Run the database container:

   ```bash
   docker-compose up -d postgres
   ```

   *Note: Database runs on port **5433** to avoid conflicts.*

3. Start the application:

   ```bash
   npm start
   ```

4. Open browser at [http://localhost:3000](http://localhost:3000)

### Troubleshooting

- If database fails to start, check if port 5433 is free.
- Default Admin: `support@nexhub.id` / `nexhub-secure-root-2025`
