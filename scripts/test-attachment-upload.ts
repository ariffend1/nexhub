
import { PrismaClient } from '@prisma/client'
import { writeFile, unlink } from 'fs/promises'
import { join } from 'path'
import fs from 'fs'

const prisma = new PrismaClient()

async function main() {
    console.log('--- STARTING ATTACHMENT UPLOAD TEST ---')

    // 1. Fetch Existing User
    console.log('\n1. Fetching User...')
    const user = await prisma.user.findFirst()
    if (!user) throw new Error('No users found in DB. Please seed the database first.')
    console.log(`   Found User: ${user.email} (${user.id})`)

    // 2. Create a Test Ticket
    console.log('\n2. Creating Test Ticket...')
    const ticket = await prisma.ticket.create({
        data: {
            title: 'Test Ticket for Attachment',
            description: 'Testing file upload',
            status: 'OPEN',
            priority: 'LOW',
            reporterId: user.id
        }
    })
    console.log(`   Created Ticket: ${ticket.id}`)

    // 3. Create a Dummy File
    const dummyFilePath = join(process.cwd(), 'temp_test_file.txt')
    await writeFile(dummyFilePath, 'This is a test file content.')
    console.log('\n3. Created dummy file for upload.')

    // 4. Simulate Upload Logic
    console.log('\n4. Simulating API Logic...')
    const uniqueSuffix = `TEST-${Date.now()}`
    const filename = `${uniqueSuffix}-temp_test_file.txt`
    const uploadDir = join(process.cwd(), 'public', 'uploads')

    if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true })
    }

    const destPath = join(uploadDir, filename)
    await fs.promises.copyFile(dummyFilePath, destPath)
    console.log(`   File saved to: ${destPath}`)

    const attachment = await prisma.attachment.create({
        data: {
            fileName: 'temp_test_file.txt',
            fileUrl: `/uploads/${filename}`,
            fileType: 'text/plain',
            fileSize: 1024,
            ticketId: ticket.id
        }
    })
    console.log(`   Attachment record created: ${attachment.id}`)

    // 5. Verify
    console.log('\n5. Verifying...')
    const fetchedAttachment = await prisma.attachment.findUnique({ where: { id: attachment.id } })
    if (fetchedAttachment && fs.existsSync(destPath)) {
        console.log('   [SUCCESS] Attachment found in DB and File System.')
    } else {
        console.error('   [FAIL] Attachment missing!')
    }

    // 6. Cleanup
    console.log('\n6. Cleaning up...')
    await prisma.attachment.delete({ where: { id: attachment.id } })
    await prisma.ticket.delete({ where: { id: ticket.id } })
    await unlink(destPath)
    await unlink(dummyFilePath)
    console.log('   Cleanup done.')

    console.log('\n--- TEST COMPLETE ---')
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect())
