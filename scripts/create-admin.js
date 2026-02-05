const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Creating Super Admin...');

    const hashedPassword = await bcrypt.hash('nexhub-secure-root-2025', 10);

    const superAdmin = await prisma.user.upsert({
        where: { email: 'support@nexhub.id' },
        update: {},
        create: {
            name: 'NexHub Super Admin',
            email: 'support@nexhub.id',
            password: hashedPassword,
            role: 'SUPER_ADMIN',
            isApproved: true,
        },
    });

    console.log('✅ Super Admin created:', superAdmin.email);
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
