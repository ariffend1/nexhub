const { PrismaClient } = require('@prisma/client')

async function testConnection(url) {
    const client = new PrismaClient({ datasources: { db: { url } } })
    try {
        console.log(`Testing ${url}...`)
        await client.$connect()
        console.log(`✅ Success: ${url}`)
        await client.$disconnect()
        return true
    } catch (e) {
        console.log(`❌ Failed: ${url} - ${e.message.split('\n')[0]}`)
        return false
    }
}

async function main() {
    const urls = [
        process.env.DATABASE_URL,
        'postgresql://nexhub:nexhub_password@127.0.0.1:5433/nexhub?schema=public',
        'postgresql://nexhub:nexhub_password@localhost:5433/nexhub?schema=public',
        'postgresql://nexhub:nexhub_password@127.0.0.1:5432/nexhub?schema=public',
        'postgresql://nexhub:nexhub_password@localhost:5432/nexhub?schema=public',
    ]

    for (const url of urls) {
        if (url && await testConnection(url)) {
            console.log('Found working connection!')
            process.exit(0)
        }
    }
    console.error('All connection attempts failed.')
    process.exit(1)
}

main()
