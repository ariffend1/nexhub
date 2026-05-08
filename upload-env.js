const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const envArg = process.argv[2]; // 'dev' or 'prod'

if (!envArg || !['dev', 'prod'].includes(envArg)) {
    console.error('Usage: node upload-env.js <dev|prod>');
    process.exit(1);
}

const configPath = path.join(__dirname, 'configs', `env.${envArg}.json`);

if (!fs.existsSync(configPath)) {
    console.error(`Config file not found: ${configPath}`);
    process.exit(1);
}

const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const { scope, token, projectName, projects, envs } = config;

// Determine Vercel CLI command
const cmd = /^win/.test(process.platform) ? 'npx.cmd' : 'npx';

const targetProjects = projects || [projectName];

for (const project of targetProjects) {
    console.log(`\n🚀 Processing Project: ${project} (${envArg.toUpperCase()})`);
    
    for (const [key, value] of Object.entries(envs)) {
        console.log(`Setting ${key}...`);

        const baseArgs = ['vercel', 'env', 'rm', key, 'production', 'preview', 'development', '--yes'];
        if (scope) baseArgs.push('--scope', scope);
        if (token) baseArgs.push('--token', token);
        
        // Remove old
        spawnSync(cmd, baseArgs);

        // Add new
        const addArgs = ['vercel', 'env', 'add', key, 'production', 'preview', 'development'];
        if (scope) addArgs.push('--scope', scope);
        if (token) addArgs.push('--token', token);

        const child = spawnSync(cmd, addArgs, {
            input: value + '\n'
        });

        if (child.stderr) {
            const err = child.stderr.toString().trim();
            if (err && !err.includes('Success')) console.error(`Error adding ${key}:`, err);
        }
    }
}

console.log(`\n✅ Environment upload for ${envArg.toUpperCase()} complete.`);
