import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

function generateKeys() {
    console.log('🔑 Generating RSA Key Pair...')

    const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
        modulusLength: 2048,
        publicKeyEncoding: {
            type: 'spki',
            format: 'pem',
        },
        privateKeyEncoding: {
            type: 'pkcs8',
            format: 'pem',
        },
    })

    const secureDir = path.join(__dirname, '../secure')

    if (!fs.existsSync(secureDir)) {
        fs.mkdirSync(secureDir)
    }

    const privateKeyPath = path.join(secureDir, 'private_key.pem')
    const publicKeyPath = path.join(secureDir, 'public_key.pem')

    fs.writeFileSync(privateKeyPath, privateKey)
    fs.writeFileSync(publicKeyPath, publicKey)

    console.log('✅ Keys generated successfully!')
    console.log(`🔒 Private Key (KEEP SAFE!): ${privateKeyPath}`)
    console.log(`🌍 Public Key (Ship with App): ${publicKeyPath}`)
    console.log('\n⚠️  WARNING: Do not commit private_key.pem to Git if this is a public repo!')
}

generateKeys()
