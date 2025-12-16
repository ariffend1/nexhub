import crypto from 'crypto'
import fs from 'fs'
import path from 'path'

// Public Key should be bundled or read from secure location
const PUBLIC_KEY_PATH = path.join(process.cwd(), 'secure/public_key.pem')

export interface LicenseData {
    clientName: string
    expiry: string // ISO Date
    tier: 'STANDARD' | 'PRO'
    hardwareId?: string // Optional Machine ID lock
}

export class LicenseManager {
    static verify(licenseKey: string, currentMachineId?: string): { valid: boolean, data?: LicenseData, error?: string } {
        try {
            // Decrypt/Parse license
            const buffer = Buffer.from(licenseKey, 'base64')
            const jsonStr = buffer.toString('utf-8')
            const { data, signature } = JSON.parse(jsonStr)

            // 1. Verify Signature
            if (!this.verifySignature(data, signature)) {
                return { valid: false, error: "Invalid License Signature (Tampered)" }
            }

            // 2. Check Expiry
            if (new Date(data.expiry) < new Date()) {
                return { valid: false, error: "License Expired" }
            }

            // 3. Check Hardware ID (if enforced)
            if (data.hardwareId && currentMachineId && data.hardwareId !== currentMachineId) {
                return { valid: false, error: "License Locked to Different Machine" }
            }

            return { valid: true, data }

        } catch (e) {
            return { valid: false, error: "Malformed License Key" }
        }
    }

    private static verifySignature(data: LicenseData, signature: string): boolean {
        try {
            const publicKey = fs.readFileSync(PUBLIC_KEY_PATH, 'utf8')
            const verifier = crypto.createVerify('SHA256')
            verifier.update(JSON.stringify(data))
            return verifier.verify(publicKey, signature, 'base64')
        } catch (e) {
            console.error('Verify error', e)
            return false
        }
    }
}
