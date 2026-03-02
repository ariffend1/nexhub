const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
    const newPassword = '123456';
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    console.log('--- RESET SEMUA PASSWORD USER ---');
    console.log('Setting password menjadi: ' + newPassword);

    const result = await prisma.user.updateMany({
        data: {
            password: hashedPassword
        }
    });

    console.log('✅ Berhasil memperbarui ' + result.count + ' user.');
}

main()
    .catch((e) => {
        console.error('Gagal me-reset password:', e);
        process.exit(1);
    })
    .finally(async () => {
        try {
            await prisma.$disconnect();
        } catch (e) { }
    });
