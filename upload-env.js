const { spawnSync } = require('child_process');

const envs = {
    DATABASE_URL: 'postgresql://postgres.hjgmrkgjstklrxcejlfk:Ariffendi1!@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true',
    DIRECT_URL: 'postgresql://postgres.hjgmrkgjstklrxcejlfk:Ariffendi1!@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres',
    NEXTAUTH_SECRET: 'insecure-local-dev-secret-only',
    NEXTAUTH_URL: 'https://nexhub-id.vercel.app',
    PUSHER_APP_ID: '2118100',
    NEXT_PUBLIC_PUSHER_KEY: '373b9f3577d5fc3dd649',
    PUSHER_SECRET: '268263895ae7f07597ee',
    NEXT_PUBLIC_PUSHER_CLUSTER: 'ap1',
    CRON_SECRET: 'local_dev_cron_secret'
};

// Vercel CLI uses npx.cmd on Windows
const cmd = /^win/.test(process.platform) ? 'npx.cmd' : 'npx';

for (const [key, value] of Object.entries(envs)) {
    console.log(`Removing old ${key} (if exists)...`);
    spawnSync(cmd, ['vercel', 'env', 'rm', key, 'production', 'preview', 'development', '--yes']);

    console.log(`Adding ${key}...`);
    const child = spawnSync(cmd, ['vercel', 'env', 'add', key, 'production', 'preview', 'development'], {
        input: value + '\n'
    });

    if (child.stdout) console.log(child.stdout.toString().trim());
    if (child.stderr) {
        const err = child.stderr.toString().trim();
        if (err) console.error(err);
    }
}

console.log('Environment upload complete.');
