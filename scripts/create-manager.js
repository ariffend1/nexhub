const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const pool = new Pool({
    connectionString: 'postgresql://postgres.xblxktudfziqccfrqfgc:mmq6K7h0J327Trxd@aws-1-ap-south-1.pooler.supabase.com:5432/postgres',
    ssl: { rejectUnauthorized: false }
});

async function main() {
    console.log('🌱 Creating Manager user...');

    const hashedPassword = await bcrypt.hash('12345', 10);
    const id = crypto.randomUUID();

    const query = `
    INSERT INTO "User" (id, name, email, password, role, "isApproved", "createdAt", "updatedAt")
    VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
    ON CONFLICT (email) DO UPDATE SET
      name = EXCLUDED.name,
      password = EXCLUDED.password,
      role = EXCLUDED.role,
      "isApproved" = EXCLUDED."isApproved",
      "updatedAt" = NOW()
    RETURNING email, name, role;
  `;

    const values = [id, 'M Agus Ariffendi', 'pandaan.agus@gmail.com', hashedPassword, 'MANAGER', true];

    const result = await pool.query(query, values);
    console.log('✅ Manager created:', result.rows[0]);

    await pool.end();
}

main().catch(console.error);
