import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const categories = ['Laptop', 'Desktop', 'Monitor', 'Keyboard', 'Mouse', 'Cable', 'Adapter', 'Printer', 'Toner', 'Server Part', 'Networking', 'Phone']
const locations = ['Warehouse A', 'Warehouse B', 'Server Room', 'IT Storage', 'Reception', 'Meeting Room 1']
const units = ['pcs', 'box', 'unit', 'pack', 'meter']

function getRandomInt(min: number, max: number) {
    return Math.floor(Math.random() * (max - min + 1)) + min
}

function getRandomElement(arr: any[]) {
    return arr[Math.floor(Math.random() * arr.length)]
}

async function main() {
    console.log('Starting inventory seed...')

    // Clear existing inventory (optional, but good for clean state if needed, but let's just append for now or maybe check if empty?)
    // For safety, let's just create new ones.

    const items = []

    for (let i = 1; i <= 60; i++) {
        const category = getRandomElement(categories)
        const type = i % 2 === 0 ? 'Pro' : 'Standard'
        const name = `${category} ${type} ${getRandomInt(100, 999)}`
        const sku = `INV-${category.substring(0, 3).toUpperCase()}-${getRandomInt(1000, 9999)}-${i}`

        items.push({
            name: name,
            description: `Dummy inventory item #${i} - ${category}`,
            sku: sku,
            quantity: getRandomInt(0, 100),
            minStock: getRandomInt(5, 20),
            unit: getRandomElement(units),
            location: getRandomElement(locations)
        })
    }

    console.log(`Generated ${items.length} items. Inserting...`)

    for (const item of items) {
        try {
            await prisma.inventory.create({
                data: item
            })
            process.stdout.write('.')
        } catch (e) {
            console.error(`Failed to create ${item.sku}:`, e)
        }
    }

    console.log('\nInventory seeding completed!')
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
