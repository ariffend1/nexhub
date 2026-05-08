import { PrismaClient } from '@prisma/client'
import fs from 'fs'
import path from 'path'

const SUPABASE_URL = 'postgresql://postgres.xblxktudfziqccfrqfgc:mmq6K7h0J327Trxd@aws-1-ap-south-1.pooler.supabase.com:5432/postgres';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: SUPABASE_URL,
    },
  },
})

const TABLES = [
  'article', 'asset', 'assetComponentHistory', 'assetMaintenanceLog', 'assignedAsset', 
  'attachment', 'auditLog', 'category', 'chatMessage', 'chatSession', 'checklist', 
  'checkoutItem', 'comment', 'equipmentCheckout', 'goodsReceipt', 'holiday', 
  'inventory', 'inventoryTransaction', 'location', 'maintenanceSchedule', 
  'masterData', 'menuPermission', 'notification', 'partRequest', 'permission', 
  'purchaseRequest', 'relocationHistory', 'replacementRequest', 'rolePermission', 
  'stockAdjustmentRequest', 'stockOpname', 'stockOpnameItem', 'stockRequest', 
  'systemSetting', 'systemSettings', 'task', 'teamMessage', 'ticket', 'user', 'workNote'
];

async function main() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = path.join(process.cwd(), 'backups', `db_backup_${timestamp}`);
  
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  console.log(`Starting backup to ${backupDir}...`);

  for (const table of TABLES) {
    try {
      console.log(`Backing up ${table}...`);
      // @ts-ignore
      const data = await prisma[table].findMany();
      fs.writeFileSync(
        path.join(backupDir, `${table}.json`),
        JSON.stringify(data, null, 2)
      );
      console.log(`✓ ${table}: ${data.length} records`);
    } catch (err: any) {
      console.error(`✗ Failed to backup ${table}: ${err.message}`);
    }
  }

  console.log('\nBackup completed successfully!');
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
