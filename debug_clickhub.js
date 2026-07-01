const { chromium } = require('playwright');
const path = require('path');

async function run() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  console.log('1. Navigating to http://localhost:3000/login');
  await page.goto('http://localhost:3000/login');
  await page.waitForSelector('input[name="email"]');

  console.log('2. Entering credentials');
  await page.locator('input[name="email"]').fill('manager@ithub.com');
  await page.locator('input[name="password"]').fill('123456');

  console.log('3. Clicking submit');
  await page.locator('button[type="submit"]').click();

  console.log('4. Waiting for dashboard redirect');
  await page.waitForURL('**/dashboard', { timeout: 15000 });
  console.log('Logged in! Current URL:', page.url());

  console.log('5. Navigating to tasks page');
  await page.goto('http://localhost:3000/dashboard/tasks');
  await page.waitForURL('**/dashboard/tasks', { timeout: 15000 });
  await page.waitForTimeout(4000); // Wait for tasks to load

  const screenshotPath = path.join('C:\\Users\\it\\.gemini\\antigravity\\brain\\dacfec9e-18dd-444d-b83d-19ef4b233864', 'clickhub_tasks.png');
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log('Screenshot saved to:', screenshotPath);

  await browser.close();
}

run().catch(console.error);
