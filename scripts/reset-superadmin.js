const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
    connectionString: 'postgresql://postgres.xblxktudfziqccfrqfgc:mmq6K7h0J327Trxd@aws-1-ap-south-1.pooler.supabase.com:5432/postgres',
    ssl: { rejectUnauthorized: false }
});

async function main() {
    console.log('🔄 Resetting Super Admin password for support@nexhub.id...');

    const hashedPassword = await bcrypt.hash('admin123', 10);

    const query = `
    UPDATE "User" 
    SET password = $1, "updatedAt" = NOW()
    WHERE email = $2 AND role = 'SUPER_ADMIN'
    RETURNING email, name, role;
  `;

    const result = await pool.query(query, [hashedPassword, 'support@nexhub.id']);

    if (result.rows.length > 0) {
        console.log('✅ Password reset for:', result.rows[0]);
    } else {
        console.log('❌ User not found');
    }

    // Also list all Super Admins
    const allAdmins = await pool.query(`SELECT email, name, role FROM "User" WHERE role = 'SUPER_ADMIN'`);
    console.log('\n📋 All Super Admins:');
    allAdmins.rows.forEach(u => console.log(`  - ${u.email} | ${u.name}`));

    await pool.end();
}

main().catch(console.error);
