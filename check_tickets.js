const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const ticketCount = await prisma.ticket.count();
  console.log(`TICKET_COUNT: ${ticketCount}`);
}
main().catch(console.error).finally(() => prisma.$disconnect());
