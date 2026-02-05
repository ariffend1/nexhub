/**
 * Sync Schema: Add missing columns from Neon to Supabase
 */

const { Pool } = require('pg');

const NEON_CONNECTION = 'postgresql://neondb_owner:npg_CSU9nlNF0OYf@ep-weathered-resonance-a1aixs7a.ap-southeast-1.aws.neon.tech/neondb?sslmode=require';
const SUPABASE_CONNECTION = 'postgresql://postgres.xblxktudfziqccfrqfgc:mmq6K7h0J327Trxd@aws-1-ap-south-1.pooler.supabase.com:5432/postgres';

const neonPool = new Pool({ connectionString: NEON_CONNECTION, ssl: { rejectUnauthorized: false } });
const supabasePool = new Pool({ connectionString: SUPABASE_CONNECTION, ssl: { rejectUnauthorized: false } });

async function getTableColumns(pool, tableName) {
    const result = await pool.query(`
        SELECT column_name, data_type, is_nullable, column_default, udt_name
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = $1
        ORDER BY ordinal_position;
    `, [tableName]);
    return result.rows;
}

function mapDataType(pgType, udtName) {
    // Map PostgreSQL types
    const typeMap = {
        'character varying': 'TEXT',
        'text': 'TEXT',
        'integer': 'INTEGER',
        'boolean': 'BOOLEAN',
        'timestamp without time zone': 'TIMESTAMP',
        'timestamp with time zone': 'TIMESTAMPTZ',
        'USER-DEFINED': udtName ? `"${udtName}"` : 'TEXT',
        'ARRAY': 'TEXT[]'
    };
    return typeMap[pgType] || 'TEXT';
}

async function syncTable(tableName) {
    console.log(`\n📋 Syncing table: ${tableName}`);

    const neonCols = await getTableColumns(neonPool, tableName);
    const supaCols = await getTableColumns(supabasePool, tableName);

    const supaColNames = supaCols.map(c => c.column_name);
    const missingCols = neonCols.filter(c => !supaColNames.includes(c.column_name));

    if (missingCols.length === 0) {
        console.log('  ✅ All columns present');
        return 0;
    }

    console.log(`  🔧 Adding ${missingCols.length} missing columns...`);
    let added = 0;

    for (const col of missingCols) {
        const dataType = mapDataType(col.data_type, col.udt_name);
        const nullable = col.is_nullable === 'YES' ? '' : 'NULL'; // Allow NULL for migration

        try {
            const alterQuery = `ALTER TABLE "${tableName}" ADD COLUMN IF NOT EXISTS "${col.column_name}" ${dataType}`;
            await supabasePool.query(alterQuery);
            console.log(`     ✅ Added: ${col.column_name} (${dataType})`);
            added++;
        } catch (err) {
            console.log(`     ❌ Failed: ${col.column_name} - ${err.message}`);
        }
    }

    return added;
}

async function main() {
    console.log('═══════════════════════════════════════════');
    console.log('  🔧 Schema Sync: Neon → Supabase');
    console.log('═══════════════════════════════════════════');

    // Tables with data that need syncing
    const tablesToSync = ['User', 'Ticket', 'Notification', 'Asset'];

    let totalAdded = 0;
    for (const table of tablesToSync) {
        const added = await syncTable(table);
        totalAdded += added;
    }

    await neonPool.end();
    await supabasePool.end();

    console.log('\n═══════════════════════════════════════════');
    console.log(`  ✅ Schema sync complete! Added ${totalAdded} columns`);
    console.log('═══════════════════════════════════════════\n');
}

main().catch(err => {
    console.error('❌ Error:', err.message);
    process.exit(1);
});
