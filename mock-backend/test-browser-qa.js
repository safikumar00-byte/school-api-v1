const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SCREENSHOT_DIR = path.join(__dirname, 'qa-screenshots');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function runInitialCheck() {
  console.log('Launching headless Chrome...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--window-size=440,956'
    ]
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 440, height: 956, isMobile: true, hasTouch: true });

  const consoleLogs = [];
  const errors = [];

  page.on('console', msg => {
    const text = msg.text();
    consoleLogs.push({ type: msg.type(), text });
    if (msg.type() === 'error') {
      console.log('  [Browser Error]:', text);
    }
  });

  page.on('pageerror', err => {
    errors.push(err.toString());
    console.log('  [Page Exception]:', err.toString());
  });

  console.log('Navigating to http://localhost:8081...');
  await page.goto('http://localhost:8081', { waitUntil: 'networkidle2', timeout: 30000 });

  // Wait 3 seconds for React to mount and hydrate
  await new Promise(r => setTimeout(r, 3000));

  const screenshotPath = path.join(SCREENSHOT_DIR, '01_dashboard_initial.png');
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log(`Saved screenshot: ${screenshotPath}`);

  const pageTitle = await page.title();
  const pageContent = await page.evaluate(() => document.body.innerText);

  console.log('Page Title:', pageTitle);
  console.log('Page Content Preview (first 300 chars):', pageContent.substring(0, 300).replace(/\n+/g, ' '));

  const hasSomethingWrong = pageContent.includes('Something went wrong');
  console.log('Has Error Boundary ("Something went wrong")?:', hasSomethingWrong);

  const hasDashboard = pageContent.includes('Dashboard') || pageContent.includes('Attendance') || pageContent.includes('Overview');
  console.log('Has Dashboard elements?:', hasDashboard);

  await browser.close();
}

runInitialCheck().catch(err => {
  console.error('Initial check failed:', err);
  process.exit(1);
});
