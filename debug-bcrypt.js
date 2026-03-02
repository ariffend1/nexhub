const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
    const email = 'manager@ithub.com';
    const passwordToTest = '123456';

    const user = await prisma.user.findUnique({
        where: { email }
    });

    if (!user) {
        console.log('User tidak ditemukan!');
        return;
    }

    console.log('User: ' + user.email);
    console.log('Role: ' + user.role);
    console.log('Hash di DB: ' + user.password);

    const isMatch = await bcrypt.compare(passwordToTest, user.password);
    console.log('Hasil BCrypt Match (123456): ' + isMatch);

    // Test hashing ulang
    const newHash = await bcrypt.hash(passwordToTest, 10);
    console.log('Hash baru dari 123456: ' + newHash);
    const isMatchNew = await bcrypt.compare(passwordToTest, newHash);
    console.log('Hasil Match Hash Baru: ' + isMatchNew);
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
