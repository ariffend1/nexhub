const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

const prisma = new PrismaClient();

async function main() {
  console.log('Connecting to database...');
  
  const tables = [
    'user',
    'article',
    'asset',
    'assetComponentHistory',
    'assetMaintenanceLog',
    'assignedAsset',
    'attachment',
    'auditLog',
    'category',
    'chatMessage',
    'chatSession',
    'checklist',
    'checkoutItem',
    'comment',
    'directoryCategory',
    'directoryEntry',
    'equipmentCheckout',
    'goodsReceipt',
    'holiday',
    'inventory',
    'inventoryTransaction',
    'location',
    'maintenanceSchedule',
    'masterData',
    'menuPermission',
    'notification',
    'partRequest',
    'permission',
    'purchaseRequest',
    'relocationHistory',
    'replacementRequest',
    'rolePermission',
    'space',
    'taskList',
    'task',
    'teamMessage',
    'stockAdjustmentRequest',
    'stockOpname',
    'stockOpnameItem',
    'stockRequest',
    'systemSetting',
    'systemSettings',
    'workNote'
  ];

  console.log('--- NexHub Database Row Counts ---');
  for (const table of tables) {
    try {
      if (prisma[table]) {
        const count = await prisma[table].count();
        if (count > 0) {
          console.log(`- ${table}: ${count} rows`);
        } else {
          console.log(`- ${table}: 0 rows`);
        }
      } else {
        console.log(`- ${table}: [Not defined on PrismaClient]`);
      }
    } catch (err) {
      console.log(`- ${table}: Error reading (${err.message})`);
    }
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
