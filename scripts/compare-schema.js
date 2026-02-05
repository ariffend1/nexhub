/**
 * Compare Schema: Neon myid-nexhub vs Supabase
 * Check table structures and identify differences
 */

const { Pool } = require('pg');

// Connection strings
const NEON_CONNECTION = 'postgresql://neondb_owner:npg_CSU9nlNF0OYf@ep-weathered-resonance-a1aixs7a.ap-southeast-1.aws.neon.tech/neondb?sslmode=require';
const SUPABASE_CONNECTION = 'postgresql://postgres.xblxktudfziqccfrqfgc:mmq6K7h0J327Trxd@aws-1-ap-south-1.pooler.supabase.com:5432/postgres';

const neonPool = new Pool({ connectionString: NEON_CONNECTION, ssl: { rejectUnauthorized: false } });
const supabasePool = new Pool({ connectionString: SUPABASE_CONNECTION, ssl: { rejectUnauthorized: false } });

async function getTablesAndColumns(pool, dbName) {
    const tablesQuery = `
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
        ORDER BY table_name;
    `;

    const tables = await pool.query(tablesQuery);
    const result = {};

    for (const row of tables.rows) {
        const tableName = row.table_name;
        const columnsQuery = `
            SELECT column_name, data_type, is_nullable, column_default
            FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = $1
            ORDER BY ordinal_position;
        `;
        const columns = await pool.query(columnsQuery, [tableName]);
        result[tableName] = columns.rows;
    }

    return result;
}

async function main() {
    console.log('═══════════════════════════════════════════');
    console.log('  🔍 Schema Comparison: Neon vs Supabase');
    console.log('═══════════════════════════════════════════\n');

    console.log('📡 Connecting to databases...');

    const neonSchema = await getTablesAndColumns(neonPool, 'Neon');
    console.log('✅ Neon schema loaded');

    const supabaseSchema = await getTablesAndColumns(supabasePool, 'Supabase');
    console.log('✅ Supabase schema loaded\n');

    // Compare tables
    const neonTables = Object.keys(neonSchema);
    const supabaseTables = Object.keys(supabaseSchema);

    console.log('📋 Tables in Neon:', neonTables.length);
    console.log('   ', neonTables.join(', '));
    console.log('\n📋 Tables in Supabase:', supabaseTables.length);
    console.log('   ', supabaseTables.join(', '));

    // Find missing tables
    const missingInSupabase = neonTables.filter(t => !supabaseTables.includes(t));
    const extraInSupabase = supabaseTables.filter(t => !neonTables.includes(t));

    console.log('\n════════════════════════════════════════');
    if (missingInSupabase.length > 0) {
        console.log('❌ MISSING in Supabase (need to create):');
        missingInSupabase.forEach(t => console.log(`   - ${t}`));
    } else {
        console.log('✅ All Neon tables exist in Supabase');
    }

    if (extraInSupabase.length > 0) {
        console.log('\n📌 Extra tables in Supabase (not in Neon):');
        extraInSupabase.forEach(t => console.log(`   - ${t}`));
    }

    // Check column differences for common tables
    const commonTables = neonTables.filter(t => supabaseTables.includes(t));
    console.log('\n════════════════════════════════════════');
    console.log('🔎 Checking column differences for common tables...\n');

    for (const table of commonTables) {
        const neonCols = neonSchema[table].map(c => c.column_name);
        const supaCols = supabaseSchema[table].map(c => c.column_name);

        const missingCols = neonCols.filter(c => !supaCols.includes(c));
        const extraCols = supaCols.filter(c => !neonCols.includes(c));

        if (missingCols.length > 0 || extraCols.length > 0) {
            console.log(`📌 ${table}:`);
            if (missingCols.length > 0) {
                console.log(`   Missing in Supabase: ${missingCols.join(', ')}`);
            }
            if (extraCols.length > 0) {
                console.log(`   Extra in Supabase: ${extraCols.join(', ')}`);
            }
        }
    }

    await neonPool.end();
    await supabasePool.end();

    console.log('\n✅ Schema comparison complete!\n');
}

main().catch(err => {
    console.error('❌ Error:', err.message);
    process.exit(1);
});
