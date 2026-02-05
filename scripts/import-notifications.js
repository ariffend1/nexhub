/**
 * Import Notifications only - with correct columns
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

async function importNotifications(data) {
    console.log('📥 Importing Notifications...');
    let imported = 0, skipped = 0, failed = 0;

    for (const n of data) {
        try {
            const existing = await pool.query(`SELECT id FROM "Notification" WHERE id = $1`, [n.id]);
            if (existing.rows.length > 0) {
                skipped++;
                continue;
            }

            // Correct columns: id, userId, title, message, type, isRead, link, createdAt
            await pool.query(`
                INSERT INTO "Notification" (id, "userId", title, message, type, "isRead", link, "createdAt")
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            `, [
                n.id, n.userId, n.title, n.message, n.type, n.isRead, n.link, n.createdAt
            ]);
            imported++;
        } catch (err) {
            if (failed < 5) {
                console.log(`  ❌ ${err.message.slice(0, 80)}`);
            }
            failed++;
        }
    }
    console.log(`  ✅ ${imported} imported, ${skipped} skipped, ${failed} failed`);
    return { imported, skipped, failed };
}

async function main() {
    console.log('═══════════════════════════════════════════');
    console.log('  📤 Import Notifications to Supabase');
    console.log('═══════════════════════════════════════════');

    try {
        await pool.query('SELECT 1');
        console.log('✅ Connected to Supabase!\n');
    } catch (err) {
        console.error('❌ Failed to connect:', err.message);
        process.exit(1);
    }

    const notifsFile = path.join(EXPORT_FOLDER, 'Notification.json');
    if (fs.existsSync(notifsFile)) {
        const notifs = JSON.parse(fs.readFileSync(notifsFile, 'utf8'));
        await importNotifications(notifs);
    }

    await pool.end();
    console.log('\n✅ Done!');
}

main().catch(err => {
    console.error('❌ Failed:', err.message);
    process.exit(1);
});
