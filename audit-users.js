const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('--- AUDIT DATA USER ---');
    const users = await prisma.user.findMany({
        select: {
            email: true,
            password: true,
            isApproved: true,
            isBlocked: true,
            role: true
        }
    });

    users.forEach(u => {
        console.log('Email: ' + u.email);
        console.log('Role:  ' + u.role);
        console.log('Hash:  ' + u.password);
        console.log('Status: Approved=' + u.isApproved + ', Blocked=' + u.isBlocked);
        console.log('----------------------------');
    });
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
