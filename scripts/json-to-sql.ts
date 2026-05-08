import fs from 'fs'
import path from 'path'

const BACKUP_DIR = 'backups/db_backup_2026-05-06T08-42-11-266Z';
const OUTPUT_FILE = path.join(BACKUP_DIR, 'supabase_full_backup.sql');

function formatValue(val: any): string {
    if (val === null || val === undefined) return 'NULL';
    if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
    if (typeof val === 'number') return val.toString();
    if (typeof val === 'string') {
        // Escape single quotes for SQL
        return `'${val.replace(/'/g, "''")}'`;
    }
    if (val instanceof Date) return `'${val.toISOString()}'`;
    // For objects/dates from JSON
    if (typeof val === 'object') return `'${JSON.stringify(val).replace(/'/g, "''")}'`;
    return `'${val.toString().replace(/'/g, "''")}'`;
}

async function main() {
    const files = fs.readdirSync(BACKUP_DIR).filter(f => f.endsWith('.json'));
    let sql = `-- NexHub Database Backup (SQL INSERT Format)\n`;
    sql += `-- Generated: ${new Date().toISOString()}\n\n`;
    sql += `BEGIN;\n\n`;

    // Order tables to respect common foreign key dependencies
    const orderedTables = [
        'user', 'category', 'location', 'masterData', 'permission', 'systemSetting', 'systemSettings',
        'asset', 'inventory', 'article', 'auditLog', 'chatSession', 'chatMessage', 'task', 'checklist',
        'ticket', 'attachment', 'comment', 'workNote', 'equipmentCheckout', 'checkoutItem',
        'inventoryTransaction', 'maintenanceSchedule', 'notification', 'partRequest', 'purchaseRequest',
        'relocationHistory', 'replacementRequest', 'rolePermission', 'stockAdjustmentRequest',
        'stockOpname', 'stockOpnameItem', 'stockRequest', 'teamMessage'
    ];

    for (const tableName of orderedTables) {
        const fileName = `${tableName}.json`;
        const filePath = path.join(BACKUP_DIR, fileName);
        
        if (!fs.existsSync(filePath)) continue;

        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        if (data.length === 0) continue;

        console.log(`Converting ${tableName} (${data.length} records)...`);
        
        sql += `-- Table: ${tableName}\n`;
        // Map table name to match DB (Prisma usually uses capitalized names in DB if specified, or camelCase)
        // In the schema, many are capitalized like "User", "Asset", etc.
        // I'll capitalize the first letter for the SQL table name to match Prisma defaults
        const dbTableName = tableName.charAt(0).toUpperCase() + tableName.slice(1);
        
        for (const row of data) {
            const columns = Object.keys(row);
            const values = Object.values(row).map(formatValue);
            
            sql += `INSERT INTO "${dbTableName}" ("${columns.join('", "')}") VALUES (${values.join(', ')});\n`;
        }
        sql += `\n`;
    }

    sql += `COMMIT;\n`;

    fs.writeFileSync(OUTPUT_FILE, sql);
    console.log(`\nSQL Backup created: ${OUTPUT_FILE}`);
}

main().catch(console.error);
