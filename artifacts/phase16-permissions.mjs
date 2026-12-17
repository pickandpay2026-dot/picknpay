import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/The Comrade/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const origin = 'http://127.0.0.1:3001';
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Users/The Comrade/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe', args: ['--disable-gpu', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-vulkan'] });
const accounts = [
  { name: 'admin', email: 'phase16-admin-20261215@acceptance.test', password: 'password', allowed: true },
  { name: 'customer', email: 'phase16-checkout-customer-20261215@acceptance.test', password: 'Phase16-Local-20261215!', allowed: false },
  { name: 'merchant', email: 'phase16-merchant-applicant-20261215@acceptance.test', password: 'Phase16-Local-20261215!', allowed: false },
  { name: 'provider', email: 'phase16-provider-20261215@acceptance.test', password: 'Phase16-Local-20261215!', allowed: false },
  { name: 'rider', email: 'phase16-rider-20261215@acceptance.test', password: 'Phase16-Local-20261215!', allowed: false },
];
const results = [];
try {
  for (const account of accounts) {
    const context = await browser.newContext();
    await context.route('http://127.0.0.1:8000/**', route => route.continue({ url: route.request().url().replace('127.0.0.1:8000', '127.0.0.1:8014') }));
    const page = await context.newPage();
    await page.goto(origin + '/login', { waitUntil: 'networkidle' });
    await page.getByLabel('Email address').fill(account.email);
    await page.getByLabel('Password', { exact: true }).fill(account.password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL(account.allowed ? '**/admin/dashboard' : '**/dashboard', { timeout: 15000 });
    const status = await page.evaluate(async () => {
      const token = localStorage.getItem('picknpay_auth_token');
      const response = await fetch('http://127.0.0.1:8000/api/admin/deliveries/eligible-orders', { headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' } });
      return response.status;
    });
    const expected = account.allowed ? 200 : 403;
    results.push({ role: account.name, endpoint: 'admin eligible deliveries', expected, actual: status, status: status === expected ? 'PASS' : 'FAIL' });
    await context.close();
  }
  console.log(JSON.stringify(results, null, 2));
  if (results.some(result => result.status !== 'PASS')) process.exitCode = 1;
} finally {
  await browser.close();
}
