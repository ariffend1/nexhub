const { chromium } = require('playwright');

async function run() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  page.on('response', async response => {
    if (response.url().includes('callback/credentials')) {
      console.log('--- CREDENTIALS RESPONSE ---');
      console.log('Status:', response.status());
      try {
        console.log('Body:', await response.text());
      } catch (e) {
        console.log('Error reading body:', e.message);
      }
    }
  });

  page.on('console', msg => {
    console.log('PAGE LOG:', msg.text());
  });

  console.log('Navigating to http://localhost:3000/login ...');
  await page.goto('http://localhost:3000/login');
  await page.waitForSelector('input[name="email"]');

  console.log('Filling form...');
  await page.locator('input[name="email"]').fill('manager@ithub.com');
  await page.locator('input[name="password"]').fill('123456');
  
  console.log('Submitting...');
  await page.locator('button[type="submit"]').click();
  
  await page.waitForTimeout(5000); // Wait for response

  const errorText = await page.evaluate(() => {
    const el = document.querySelector('.text-red-400');
    return el ? el.innerText || el.textContent : 'No .text-red-400 element found';
  });
  console.log('UI Error Message:', errorText);

  await browser.close();
}

run().catch(console.error);
