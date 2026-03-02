const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('--- DATA USER DI DATABASE BARU ---');
    const users = await prisma.user.findMany({
        select: {
            email: true,
            role: true,
            isApproved: true
        }
    });

    if (users.length === 0) {
        console.log('Tidak ada user ditemukan.');
    } else {
        console.log('Total user: ' + users.length);
        console.log('----------------------------');
        users.forEach(u => {
            console.log('Email : ' + u.email);
            console.log('Role  : ' + u.role);
            console.log('Status: ' + (u.isApproved ? 'Approved' : 'Pending'));
            console.log('----------------------------');
        });
    }
}

main()
    .catch((e) => {
        console.error('Error saat mengambil data:', e);
        process.exit(1);
    })
    .finally(async () => {
        try {
            await prisma.$disconnect();
        } catch (e) { }
    });
