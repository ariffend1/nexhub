/**
 * Import Neon Data to Supabase
 * Migrasi data dari export Neon ke Supabase
 */

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Supabase Connection
const SUPABASE_CONNECTION = 'postgresql://postgres.xblxktudfziqccfrqfgc:mmq6K7h0J327Trxd@aws-1-ap-south-1.pooler.supabase.com:5432/postgres';

// Path ke folder export Neon (ganti sesuai folder terbaru)
const EXPORT_FOLDER = path.join(__dirname, '..', 'neon_export', '2026-02-01T00-14-19');

const pool = new Pool({
    connectionString: SUPABASE_CONNECTION,
    ssl: { rejectUnauthorized: false }
});

async function importUsers(data) {
    console.log('\n📥 Importing Users...');
    let imported = 0;
    let skipped = 0;

    for (const user of data) {
        try {
            // Check if user already exists
            const existing = await pool.query(
                `SELECT id FROM "User" WHERE email = $1`,
                [user.email]
            );

            if (existing.rows.length > 0) {
                console.log(`  ⏭️ ${user.email} - already exists (skip)`);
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
            console.log(`  ✅ ${user.email} - imported`);
            imported++;
        } catch (err) {
            console.log(`  ❌ ${user.email} - ${err.message}`);
        }
    }
    return { imported, skipped };
}

async function importTickets(data) {
    console.log('\n📥 Importing Tickets...');
    let imported = 0;
    let skipped = 0;

    for (const ticket of data) {
        try {
            // Check if ticket already exists
            const existing = await pool.query(
                `SELECT id FROM "Ticket" WHERE id = $1`,
                [ticket.id]
            );

            if (existing.rows.length > 0) {
                console.log(`  ⏭️ ${ticket.id} - already exists (skip)`);
                skipped++;
                continue;
            }

            await pool.query(`
                INSERT INTO "Ticket" (id, title, description, status, priority, category,
                    "createdById", "assignedToId", "closedById", "createdAt", "updatedAt", 
                    "closedAt", rating, feedback, "dueDate", attachment)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
            `, [
                ticket.id, ticket.title, ticket.description, ticket.status, ticket.priority,
                ticket.category, ticket.createdById, ticket.assignedToId, ticket.closedById,
                ticket.createdAt, ticket.updatedAt, ticket.closedAt, ticket.rating,
                ticket.feedback, ticket.dueDate, ticket.attachment
            ]);
            console.log(`  ✅ ${ticket.id.slice(0, 20)}... - imported`);
            imported++;
        } catch (err) {
            console.log(`  ❌ ${ticket.id.slice(0, 20)}... - ${err.message}`);
        }
    }
    return { imported, skipped };
}

async function importAssets(data) {
    console.log('\n📥 Importing Assets...');
    let imported = 0;
    let skipped = 0;

    for (const asset of data) {
        try {
            // Check if asset already exists
            const existing = await pool.query(
                `SELECT id FROM "Asset" WHERE id = $1`,
                [asset.id]
            );

            if (existing.rows.length > 0) {
                console.log(`  ⏭️ ${asset.name} - already exists (skip)`);
                skipped++;
                continue;
            }

            await pool.query(`
                INSERT INTO "Asset" (id, name, description, category, status, 
                    "serialNumber", location, "assignedToId", 
                    "managedById", "createdAt", "updatedAt", condition, notes)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
            `, [
                asset.id, asset.name, asset.description, asset.category, asset.status,
                asset.serialNumber, asset.location, asset.assignedToId,
                asset.managedById, asset.createdAt, asset.updatedAt, asset.condition, asset.notes
            ]);
            console.log(`  ✅ ${asset.name} - imported`);
            imported++;
        } catch (err) {
            console.log(`  ❌ ${asset.name} - ${err.message}`);
        }
    }
    return { imported, skipped };
}

async function importNotifications(data) {
    console.log('\n📥 Importing Notifications...');
    let imported = 0;
    let skipped = 0;

    for (const notif of data) {
        try {
            // Check if notification already exists
            const existing = await pool.query(
                `SELECT id FROM "Notification" WHERE id = $1`,
                [notif.id]
            );

            if (existing.rows.length > 0) {
                skipped++;
                continue;
            }

            await pool.query(`
                INSERT INTO "Notification" (id, type, message, "isRead", 
                    "userId", "ticketId", "createdAt")
                VALUES ($1, $2, $3, $4, $5, $6, $7)
            `, [
                notif.id, notif.type, notif.message, notif.isRead,
                notif.userId, notif.ticketId, notif.createdAt
            ]);
            imported++;
        } catch (err) {
            console.log(`  ❌ Notification ${notif.id.slice(0, 10)}... - ${err.message}`);
        }
    }
    console.log(`  ✅ ${imported} notifications imported, ${skipped} skipped`);
    return { imported, skipped };
}

async function main() {
    console.log('═══════════════════════════════════════════');
    console.log('  📤 Neon → Supabase Data Migration');
    console.log(`  📅 ${new Date().toLocaleString('id-ID')}`);
    console.log('═══════════════════════════════════════════');
    console.log(`\n📁 Import from: ${EXPORT_FOLDER}`);

    // Test connection
    try {
        await pool.query('SELECT 1');
        console.log('✅ Connected to Supabase!\n');
    } catch (err) {
        console.error('❌ Failed to connect to Supabase:', err.message);
        process.exit(1);
    }

    const results = {};

    // Import Users
    const usersFile = path.join(EXPORT_FOLDER, 'User.json');
    if (fs.existsSync(usersFile)) {
        const users = JSON.parse(fs.readFileSync(usersFile, 'utf8'));
        results.users = await importUsers(users);
    }

    // Import Tickets
    const ticketsFile = path.join(EXPORT_FOLDER, 'Ticket.json');
    if (fs.existsSync(ticketsFile)) {
        const tickets = JSON.parse(fs.readFileSync(ticketsFile, 'utf8'));
        results.tickets = await importTickets(tickets);
    }

    // Import Assets
    const assetsFile = path.join(EXPORT_FOLDER, 'Asset.json');
    if (fs.existsSync(assetsFile)) {
        const assets = JSON.parse(fs.readFileSync(assetsFile, 'utf8'));
        results.assets = await importAssets(assets);
    }

    // Import Notifications
    const notifsFile = path.join(EXPORT_FOLDER, 'Notification.json');
    if (fs.existsSync(notifsFile)) {
        const notifs = JSON.parse(fs.readFileSync(notifsFile, 'utf8'));
        results.notifications = await importNotifications(notifs);
    }

    await pool.end();

    console.log('\n═══════════════════════════════════════════');
    console.log('  ✅ Migration Summary:');
    console.log(`  👤 Users: ${results.users?.imported || 0} imported, ${results.users?.skipped || 0} skipped`);
    console.log(`  🎫 Tickets: ${results.tickets?.imported || 0} imported, ${results.tickets?.skipped || 0} skipped`);
    console.log(`  💻 Assets: ${results.assets?.imported || 0} imported, ${results.assets?.skipped || 0} skipped`);
    console.log(`  🔔 Notifications: ${results.notifications?.imported || 0} imported, ${results.notifications?.skipped || 0} skipped`);
    console.log('═══════════════════════════════════════════\n');
}

main().catch(err => {
    console.error('❌ Migration failed:', err.message);
    process.exit(1);
});
