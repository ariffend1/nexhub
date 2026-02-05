import { Client } from 'pg';

const NEON_URL = 'postgresql://neondb_owner:npg_CSU9nlNF0OYf@ep-icy-art-a1zlz22k-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require';

async function testConnection() {
    const client = new Client(NEON_URL);

    try {
        console.log('🔄 Connecting to Neon...');
        await client.connect();
        console.log('✅ CONNECTED TO NEON!');

        // Count users
        const userResult = await client.query('SELECT COUNT(*) as count FROM "User"');
        console.log('👥 Users:', userResult.rows[0].count);

        // List tables
        const tablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
        console.log('📋 Tables:', tablesResult.rows.map(r => r.table_name).join(', '));

    } catch (error: any) {
        console.log('❌ Error:', error.message);
    } finally {
        await client.end();
    }
}

testConnection();
