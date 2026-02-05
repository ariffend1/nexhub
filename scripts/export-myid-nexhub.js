/**
 * Neon Data Export Script - myid-nexhub branch
 * Export data asli dari branch myid-nexhub
 */

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Neon myid-nexhub branch Connection
const NEON_CONNECTION = 'postgresql://neondb_owner:npg_CSU9nlNF0OYf@ep-weathered-resonance-a1aixs7a.ap-southeast-1.aws.neon.tech/neondb?sslmode=require';

const pool = new Pool({
    connectionString: NEON_CONNECTION,
    ssl: { rejectUnauthorized: false }
});

// Daftar tabel yang akan di-export
const TABLES = [
    'User',
    'Ticket',
    'TicketComment',
    'TicketAttachment',
    'Asset',
    'AssetRequest',
    'KnowledgeBase',
    'PersonalNote',
    'Notification',
    'ActivityLog'
];

function getTimestamp() {
    const now = new Date();
    return now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
}

async function exportTable(tableName, exportPath) {
    try {
        const result = await pool.query(`SELECT * FROM "${tableName}"`);
        const filePath = path.join(exportPath, `${tableName}.json`);
        fs.writeFileSync(filePath, JSON.stringify(result.rows, null, 2), 'utf8');
        console.log(`  ✅ ${tableName}: ${result.rows.length} rows exported`);
        return { table: tableName, rows: result.rows.length, data: result.rows };
    } catch (error) {
        if (error.message.includes('does not exist')) {
            console.log(`  ⚠️ ${tableName}: Table tidak ada (skip)`);
            return { table: tableName, rows: 0, data: [], skipped: true };
        }
        console.error(`  ❌ ${tableName}: ${error.message}`);
        return { table: tableName, rows: -1, error: error.message };
    }
}

async function main() {
    const startTime = Date.now();
    const timestamp = 'myid-nexhub-' + getTimestamp();
    const exportPath = path.join(__dirname, '..', 'neon_export', timestamp);

    console.log('═══════════════════════════════════════════');
    console.log('  📤 Neon Database Export (myid-nexhub)');
    console.log(`  📅 ${new Date().toLocaleString('id-ID')}`);
    console.log('═══════════════════════════════════════════');

    // Buat folder export
    fs.mkdirSync(exportPath, { recursive: true });
    console.log(`\n📁 Export folder: ${exportPath}\n`);

    // Test connection
    try {
        await pool.query('SELECT 1');
        console.log('✅ Connected to Neon (myid-nexhub branch)!\n');
    } catch (err) {
        console.error('❌ Failed to connect to Neon:', err.message);
        process.exit(1);
    }

    console.log('📦 Exporting tables:');

    const results = [];
    let totalRows = 0;

    for (const table of TABLES) {
        const result = await exportTable(table, exportPath);
        results.push(result);
        if (result.rows > 0) totalRows += result.rows;
    }

    // Buat summary file
    const summary = {
        exportedAt: new Date().toISOString(),
        source: 'Neon myid-nexhub branch (weathered-thunder-51617609)',
        tables: results.map(r => ({ name: r.table, rows: r.rows, skipped: r.skipped || false })),
        totalRows,
        duration: Date.now() - startTime
    };
    fs.writeFileSync(
        path.join(exportPath, '_export_summary.json'),
        JSON.stringify(summary, null, 2),
        'utf8'
    );

    await pool.end();

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log('\n═══════════════════════════════════════════');
    console.log(`  ✅ Export completed in ${duration}s`);
    console.log(`  📊 Total: ${totalRows} rows from ${results.filter(r => r.rows > 0).length} tables`);
    console.log(`  📁 Saved to: ${exportPath}`);
    console.log('═══════════════════════════════════════════\n');
}

main().catch(err => {
    console.error('❌ Export failed:', err.message);
    process.exit(1);
});
