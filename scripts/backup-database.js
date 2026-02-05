/**
 * NexHub Database Backup Script
 * Backup semua tabel ke JSON files
 * Otomatis hapus backup lebih dari 10 hari
 */

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Konfigurasi
const CONFIG = {
    maxBackupDays: 10,
    backupDir: path.join(__dirname, '..', 'backups'),
    connectionString: 'postgresql://postgres.xblxktudfziqccfrqfgc:mmq6K7h0J327Trxd@aws-1-ap-south-1.pooler.supabase.com:5432/postgres'
};

// Daftar tabel yang akan di-backup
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

const pool = new Pool({
    connectionString: CONFIG.connectionString,
    ssl: { rejectUnauthorized: false }
});

function getTimestamp() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hour = String(now.getHours()).padStart(2, '0');
    const minute = String(now.getMinutes()).padStart(2, '0');
    const second = String(now.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day}_${hour}${minute}${second}`;
}

async function backupTable(tableName, backupPath) {
    try {
        const result = await pool.query(`SELECT * FROM "${tableName}"`);
        const filePath = path.join(backupPath, `${tableName}.json`);
        fs.writeFileSync(filePath, JSON.stringify(result.rows, null, 2), 'utf8');
        console.log(`  ✅ ${tableName}: ${result.rows.length} rows`);
        return result.rows.length;
    } catch (error) {
        if (error.message.includes('does not exist')) {
            console.log(`  ⚠️ ${tableName}: Table tidak ada (skip)`);
            return 0;
        }
        console.error(`  ❌ ${tableName}: ${error.message}`);
        return -1;
    }
}

function cleanupOldBackups() {
    console.log('\n🧹 Cleaning up old backups...');

    if (!fs.existsSync(CONFIG.backupDir)) return;

    const folders = fs.readdirSync(CONFIG.backupDir)
        .filter(f => fs.statSync(path.join(CONFIG.backupDir, f)).isDirectory())
        .map(f => ({
            name: f,
            path: path.join(CONFIG.backupDir, f),
            time: fs.statSync(path.join(CONFIG.backupDir, f)).mtime
        }))
        .sort((a, b) => b.time - a.time);

    // Hapus folder yang lebih dari maxBackupDays
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - CONFIG.maxBackupDays);

    let deleted = 0;
    folders.forEach(folder => {
        if (folder.time < cutoffDate) {
            fs.rmSync(folder.path, { recursive: true, force: true });
            console.log(`  🗑️ Deleted: ${folder.name}`);
            deleted++;
        }
    });

    console.log(`  📊 Kept ${folders.length - deleted} backups, deleted ${deleted}`);
}

async function main() {
    const startTime = Date.now();
    const timestamp = getTimestamp();
    const backupPath = path.join(CONFIG.backupDir, timestamp);

    console.log('═══════════════════════════════════════════');
    console.log('  🔄 NexHub Database Backup');
    console.log(`  📅 ${new Date().toLocaleString('id-ID')}`);
    console.log('═══════════════════════════════════════════');

    // Buat folder backup
    if (!fs.existsSync(CONFIG.backupDir)) {
        fs.mkdirSync(CONFIG.backupDir, { recursive: true });
    }
    fs.mkdirSync(backupPath, { recursive: true });

    console.log(`\n📁 Backup folder: ${backupPath}\n`);
    console.log('📦 Backing up tables:');

    let totalRows = 0;
    let successCount = 0;

    for (const table of TABLES) {
        const rows = await backupTable(table, backupPath);
        if (rows >= 0) {
            totalRows += rows;
            successCount++;
        }
    }

    // Buat metadata file
    const metadata = {
        timestamp: new Date().toISOString(),
        tables: TABLES,
        totalRows,
        successCount,
        duration: Date.now() - startTime
    };
    fs.writeFileSync(
        path.join(backupPath, '_metadata.json'),
        JSON.stringify(metadata, null, 2),
        'utf8'
    );

    // Cleanup old backups
    cleanupOldBackups();

    await pool.end();

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log('\n═══════════════════════════════════════════');
    console.log(`  ✅ Backup completed in ${duration}s`);
    console.log(`  📊 Total: ${totalRows} rows from ${successCount} tables`);
    console.log('═══════════════════════════════════════════\n');
}

main().catch(err => {
    console.error('❌ Backup failed:', err.message);
    process.exit(1);
});
