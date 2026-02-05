/**
 * Debug and check Notification table structure
 */

const { Pool } = require('pg');

const NEON_CONNECTION = 'postgresql://neondb_owner:npg_CSU9nlNF0OYf@ep-weathered-resonance-a1aixs7a.ap-southeast-1.aws.neon.tech/neondb?sslmode=require';
const SUPABASE_CONNECTION = 'postgresql://postgres.xblxktudfziqccfrqfgc:mmq6K7h0J327Trxd@aws-1-ap-south-1.pooler.supabase.com:5432/postgres';

const neonPool = new Pool({ connectionString: NEON_CONNECTION, ssl: { rejectUnauthorized: false } });
const supabasePool = new Pool({ connectionString: SUPABASE_CONNECTION, ssl: { rejectUnauthorized: false } });

async function main() {
    console.log('=== NEON Notification columns ===');
    const neon = await neonPool.query(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = 'Notification' AND table_schema = 'public'
        ORDER BY ordinal_position
    `);
    neon.rows.forEach(r => console.log(`  ${r.column_name}: ${r.data_type}`));

    console.log('\n=== SUPABASE Notification columns ===');
    const supa = await supabasePool.query(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = 'Notification' AND table_schema = 'public'
        ORDER BY ordinal_position
    `);
    supa.rows.forEach(r => console.log(`  ${r.column_name}: ${r.data_type}`));

    // Show differences
    const neonCols = neon.rows.map(r => r.column_name);
    const supaCols = supa.rows.map(r => r.column_name);

    const missingInSupa = neonCols.filter(c => !supaCols.includes(c));
    const extraInSupa = supaCols.filter(c => !neonCols.includes(c));

    console.log('\n=== DIFFERENCES ===');
    console.log('Missing in Supabase:', missingInSupa.length > 0 ? missingInSupa : 'None');
    console.log('Extra in Supabase:', extraInSupa.length > 0 ? extraInSupa : 'None');

    await neonPool.end();
    await supabasePool.end();
}

main().catch(console.error);
