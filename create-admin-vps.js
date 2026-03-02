const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
    const email = 'support@nexhub.id';
    const password = await bcrypt.hash('123456', 10);

    console.log('Menyiapkan User Super Admin: ' + email);

    const user = await prisma.user.upsert({
        where: { email },
        update: {
            password,
            role: 'SUPER_ADMIN',
            isApproved: true,
            isBlocked: false
        },
        create: {
            email,
            name: 'Super Admin',
            password,
            role: 'SUPER_ADMIN',
            isApproved: true,
            isBlocked: false
        }
    });

    console.log('✅ Berhasil membuat/memperbarui Super Admin: ' + user.email);
}

main()
    .catch((e) => {
        console.error('Gagal membuat admin:', e);
        process.exit(1);
    })
    .finally(async () => {
        try {
            await prisma.$disconnect();
        } catch (e) { }
    });
