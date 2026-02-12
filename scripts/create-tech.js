
const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function main() {
    try {
        const password = await bcrypt.hash('123456', 12)

        console.log('Creating Technician user...')

        const technician = await prisma.user.upsert({
            where: { email: 'tech@ithub.com' },
            update: {
                password,
                role: 'TECHNICIAN',
                updatedAt: new Date()
            },
            create: {
                id: 'user-tech-001',
                email: 'tech@ithub.com',
                name: 'Teknisi Test',
                password,
                role: 'TECHNICIAN',
                department: 'IT Support',
                isApproved: true,
                updatedAt: new Date()
            },
        })
        console.log('Technician user created/updated:', technician.email)

        // Also ensure Directory entries exist
        const directoryCount = await prisma.directoryEntry.count()
        if (directoryCount === 0) {
            console.log('Seeding Directory Entries...')
            const directoryData = [
                { type: 'IP_ADDRESS', value: '192.168.1.10', name: 'Printer Lobby', location: 'Lobby Utama', description: 'HP LaserJet Pro' },
                { type: 'IP_ADDRESS', value: '192.168.1.254', name: 'Gateway Utama', location: 'Server Room', description: 'Mikrotik CCR' },
                { type: 'PHONE_EXTENSION', value: '101', name: 'Resepsionis', location: 'Lobby', description: 'Emergency Call' },
                { type: 'PHONE_EXTENSION', value: '205', name: 'Pak Budi (HRD)', location: 'Lt. 2', description: 'Head of HR' },
                { type: 'WIFI_ACCOUNT', value: 'Guest_WiFi', name: 'Tamu Kantor', location: 'All Area', description: 'Voucher: Tamu2024' },
            ]

            for (const entry of directoryData) {
                await prisma.directoryEntry.create({
                    data: {
                        type: entry.type,
                        value: entry.value,
                        name: entry.name,
                        location: entry.location,
                        description: entry.description,
                        isPublic: true
                    }
                })
            }
            console.log('Directory entries seeded.')
        }

    } catch (e) {
        console.error(e)
    } finally {
        await prisma.$disconnect()
    }
}

main()
