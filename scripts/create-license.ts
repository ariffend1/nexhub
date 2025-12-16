import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

// Usage: npx ts-node scripts/create-license.ts "Client Name" "2026-12-31" [MachineID]

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const PRIVATE_KEY_PATH = path.join(__dirname, '../secure/private_key.pem')

function createLicense() {
    const args = process.argv.slice(2)
    if (args.length < 2) {
        console.error('Usage: npx ts-node scripts/create-license.ts "Client Name" "YYYY-MM-DD" [MachineID]')
        process.exit(1)
    }

    const clientName = args[0]
    const expiry = args[1]
    const hardwareId = args[2] || undefined

    const data = {
        clientName,
        expiry,
        tier: 'PRO',
        hardwareId
    }

    console.log('📝 Creating License:', data)

    try {
        const privateKey = fs.readFileSync(PRIVATE_KEY_PATH, 'utf8')
        const signer = crypto.createSign('SHA256')
        signer.update(JSON.stringify(data))
        const signature = signer.sign(privateKey, 'base64')

        const licensePayload = JSON.stringify({ data, signature })
        const licenseKey = Buffer.from(licensePayload).toString('base64')

        console.log('\n✅ License Key Generated Successfully!')
        console.log('===============================================================')
        console.log(licenseKey)
        console.log('===============================================================')
        console.log('Copy the string above and send it to the client.')

    } catch (error: unknown) {
        const err = error as Error
        console.error('Failed to sign license:', err.message)
        console.log('Make sure secure/private_key.pem exists (Run generate-keys.ts first)')
    }
}

createLicense()
