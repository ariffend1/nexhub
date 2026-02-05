/**
 * Import Neon Data to Supabase (myid-nexhub branch) - Fixed
 * Correct column names matching current schema
 */

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const SUPABASE_CONNECTION = 'postgresql://postgres.xblxktudfziqccfrqfgc:mmq6K7h0J327Trxd@aws-1-ap-south-1.pooler.supabase.com:5432/postgres';
const EXPORT_FOLDER = path.join(__dirname, '..', 'neon_export', 'myid-nexhub-2026-02-01T00-27-28');

const pool = new Pool({
    connectionString: SUPABASE_CONNECTION,
    ssl: { rejectUnauthorized: false }
});

async function importUsers(data) {
    console.log('\n📥 Importing Users...');
    let imported = 0, skipped = 0, failed = 0;

    for (const user of data) {
        try {
            const existing = await pool.query(`SELECT id FROM "User" WHERE id = $1 OR email = $2`, [user.id, user.email]);
            if (existing.rows.length > 0) {
                console.log(`  ⏭️ ${user.email} - exists`);
                skipped++;
                continue;
            }

            await pool.query(`
                INSERT INTO "User" (id, name, email, password, role, "isApproved", 
                    "createdAt", "updatedAt", department, phone, "lastLoginAt", 
                    "resetToken", "resetTokenExpiry", "profilePhoto", "isBlocked", 
                    "phoneNumber", "telegramId")
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
            `, [
                user.id, user.name, user.email, user.password, user.role, user.isApproved,
                user.createdAt, user.updatedAt, user.department, user.phone, user.lastLoginAt,
                user.resetToken, user.resetTokenExpiry, user.profilePhoto, user.isBlocked,
                user.phoneNumber, user.telegramId
            ]);
            console.log(`  ✅ ${user.email} (${user.role})`);
            imported++;
        } catch (err) {
            console.log(`  ❌ ${user.email} - ${err.message.slice(0, 50)}`);
            failed++;
        }
    }
    return { imported, skipped, failed };
}

async function importTickets(data) {
    console.log('\n📥 Importing Tickets...');
    let imported = 0, skipped = 0, failed = 0;

    for (const t of data) {
        try {
            const existing = await pool.query(`SELECT id FROM "Ticket" WHERE id = $1`, [t.id]);
            if (existing.rows.length > 0) {
                skipped++;
                continue;
            }

            // Use correct column names: reporterId, assigneeId (matching current schema)
            await pool.query(`
                INSERT INTO "Ticket" (id, "ticketNumber", title, description, status, priority, 
                    "reporterId", "assigneeId", "assetId", "sparePartRequest", "sparePartApproved",
                    category, "slaDeadline", resolution, "delayReason", "assignedAt", "resolvedAt",
                    "createdAt", "updatedAt")
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
            `, [
                t.id, t.ticketNumber, t.title, t.description, t.status, t.priority,
                t.reporterId, t.assigneeId, t.assetId, t.sparePartRequest, t.sparePartApproved,
                t.category, t.slaDeadline, t.resolution, t.delayReason, t.assignedAt, t.resolvedAt,
                t.createdAt, t.updatedAt
            ]);
            imported++;
        } catch (err) {
            console.log(`  ❌ ${t.ticketNumber || t.id.slice(0, 15)} - ${err.message.slice(0, 60)}`);
            failed++;
        }
    }
    console.log(`  ✅ ${imported} tickets imported, ${skipped} skipped, ${failed} failed`);
    return { imported, skipped, failed };
}

async function importNotifications(data) {
    console.log('\n📥 Importing Notifications...');
    let imported = 0, skipped = 0, failed = 0;

    for (const n of data) {
        try {
            const existing = await pool.query(`SELECT id FROM "Notification" WHERE id = $1`, [n.id]);
            if (existing.rows.length > 0) {
                skipped++;
                continue;
            }

            await pool.query(`
                INSERT INTO "Notification" (id, type, message, "isRead", 
                    "userId", "ticketId", "createdAt")
                VALUES ($1, $2, $3, $4, $5, $6, $7)
            `, [
                n.id, n.type, n.message, n.isRead,
                n.userId, n.ticketId, n.createdAt
            ]);
            imported++;
        } catch (err) {
            failed++;
        }
    }
    console.log(`  ✅ ${imported} notifications imported, ${skipped} skipped, ${failed} failed`);
    return { imported, skipped, failed };
}

async function main() {
    console.log('═══════════════════════════════════════════');
    console.log('  📤 Neon → Supabase Migration (FIXED)');
    console.log('  📁 Source: myid-nexhub branch');
    console.log(`  📅 ${new Date().toLocaleString('id-ID')}`);
    console.log('═══════════════════════════════════════════');

    try {
        await pool.query('SELECT 1');
        console.log('✅ Connected to Supabase!');
    } catch (err) {
        console.error('❌ Failed to connect:', err.message);
        process.exit(1);
    }

    const results = {};

    // 1. Import Users first (required for foreign keys)
    const usersFile = path.join(EXPORT_FOLDER, 'User.json');
    if (fs.existsSync(usersFile)) {
        const users = JSON.parse(fs.readFileSync(usersFile, 'utf8'));
        results.users = await importUsers(users);
    }

    // 2. Import Tickets (references Users)
    const ticketsFile = path.join(EXPORT_FOLDER, 'Ticket.json');
    if (fs.existsSync(ticketsFile)) {
        const tickets = JSON.parse(fs.readFileSync(ticketsFile, 'utf8'));
        results.tickets = await importTickets(tickets);
    }

    // 3. Import Notifications (references Users and Tickets)
    const notifsFile = path.join(EXPORT_FOLDER, 'Notification.json');
    if (fs.existsSync(notifsFile)) {
        const notifs = JSON.parse(fs.readFileSync(notifsFile, 'utf8'));
        results.notifications = await importNotifications(notifs);
    }

    await pool.end();

    console.log('\n═══════════════════════════════════════════');
    console.log('  ✅ Migration Summary:');
    console.log(`  👤 Users: ${results.users?.imported || 0} new, ${results.users?.skipped || 0} existing, ${results.users?.failed || 0} failed`);
    console.log(`  🎫 Tickets: ${results.tickets?.imported || 0} new, ${results.tickets?.skipped || 0} existing, ${results.tickets?.failed || 0} failed`);
    console.log(`  🔔 Notifications: ${results.notifications?.imported || 0} new, ${results.notifications?.skipped || 0} existing, ${results.notifications?.failed || 0} failed`);
    console.log('═══════════════════════════════════════════\n');
}

main().catch(err => {
    console.error('❌ Migration failed:', err.message);
    process.exit(1);
});
