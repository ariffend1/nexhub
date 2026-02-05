const { Pool } = require('pg');

const pool = new Pool({
    connectionString: 'postgresql://postgres.xblxktudfziqccfrqfgc:mmq6K7h0J327Trxd@aws-1-ap-south-1.pooler.supabase.com:5432/postgres',
    ssl: { rejectUnauthorized: false }
});

async function main() {
    console.log('📋 Users in Supabase database:');
    const result = await pool.query('SELECT email, name, role FROM "User"');
    result.rows.forEach(u => console.log('-', u.email, '|', u.name, '|', u.role));
    console.log('\nTotal:', result.rows.length, 'users');
    await pool.end();
}

main().catch(console.error);
