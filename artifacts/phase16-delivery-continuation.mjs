import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/The Comrade/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const origin = 'http://127.0.0.1:3001';
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Users/The Comrade/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe', args: ['--disable-gpu', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-vulkan'] });
const contexts = [];
const results = [];
function assert(condition, message) { if (!condition) throw new Error(message); }
async function makeContext() { const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } }); contexts.push(ctx); await ctx.route('http://127.0.0.1:8000/**', r => r.continue({ url: r.request().url().replace('127.0.0.1:8000', '127.0.0.1:8014') })); return ctx; }
async function login(page, email, password, route) { await page.goto(`${origin}/login`, { waitUntil: 'networkidle' }); await page.getByLabel('Email address').fill(email); await page.getByLabel('Password', { exact: true }).fill(password); await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await page.waitForURL(`**${route}`); }
try {
  const adminContext = await makeContext(); const admin = await adminContext.newPage(); admin.on('dialog', dialog => dialog.accept());
  await login(admin, 'phase16-admin-20261215@acceptance.test', 'password', '/admin/dashboard');
  const merchantContext = await makeContext(); const merchant = await merchantContext.newPage();
  await login(merchant, 'phase16-merchant-applicant-20261215@acceptance.test', 'Phase16-Local-20261215!', '/merchant/dashboard');
  await merchant.goto(`${origin}/merchant/orders`, { waitUntil: 'networkidle' });
  const merchantOrder = merchant.locator('article').filter({ hasText: 'Order #459' }).first();
  await merchantOrder.getByRole('button', { name: 'Confirm', exact: true }).click();
  await merchant.getByRole('status').filter({ hasText: 'Order item updated.' }).waitFor();
  await merchantOrder.getByRole('button', { name: 'Complete', exact: true }).click();
  await merchant.getByRole('status').filter({ hasText: 'Order item updated.' }).waitFor();
  results.push({ test: 'merchant confirms and completes paid merchant order', status: 'PASS', merchantOrderId: 459 });

  await admin.goto(`${origin}/admin/deliveries`, { waitUntil: 'networkidle' });
  const eligible = admin.locator('article').filter({ hasText: 'Order #1274' }).first();
  const riderSelect = eligible.getByLabel('Rider for order 1274');
  await riderSelect.waitFor({ state: 'visible', timeout: 15000 });
  const riderChoices = await riderSelect.locator('option').allTextContents();
  assert(riderChoices.some(text => text.includes('P16 Delivery Rider')), `available rider not offered: ${riderChoices.join(', ')}`);
  await riderSelect.selectOption({ index: 1 });
  await eligible.getByRole('button', { name: 'Assign', exact: true }).click();
  await admin.getByRole('status').filter({ hasText: 'Rider assigned to order #1274.' }).waitFor();
  results.push({ test: 'admin fallback assigns available rider with no customer preference', status: 'PASS', orderId: 1274 });

  const riderContext = await makeContext(); const rider = await riderContext.newPage();
  await login(rider, 'phase16-rider-20261215@acceptance.test', 'Phase16-Local-20261215!', '/rider/dashboard');
  await rider.goto(`${origin}/rider/dashboard`, { waitUntil: 'networkidle' });
  const delivery = rider.locator('article').filter({ hasText: 'Order #1274' }).first();
  await delivery.getByRole('button', { name: 'Accept delivery' }).click();
  await rider.getByRole('status').filter({ hasText: 'Delivery marked accepted.' }).waitFor();
  await delivery.getByRole('button', { name: 'Confirm collection' }).click();
  await rider.getByRole('status').filter({ hasText: 'Delivery marked picked up.' }).waitFor();
  await delivery.getByRole('button', { name: 'Start delivery' }).click();
  await rider.getByRole('status').filter({ hasText: 'Delivery marked out for delivery.' }).waitFor();
  await delivery.getByRole('button', { name: 'Mark delivered' }).click();
  await rider.getByRole('status').filter({ hasText: 'Delivery marked delivered.' }).waitFor();
  await admin.goto(`${origin}/admin/deliveries`, { waitUntil: 'networkidle' });
  await admin.getByLabel('Filter').selectOption('all');
  const tracked = admin.locator('article').filter({ hasText: 'Order #1274' }).first();
  await tracked.getByText('delivered', { exact: true }).waitFor();
  results.push({ test: 'rider accepts, collects, starts and completes delivery; admin tracking records delivered', status: 'PASS', orderId: 1274 });
} catch (error) {
  results.push({ test: 'workflow halted at first failed action/assertion', status: 'FAIL', message: error.message, stack: error.stack });
} finally {
  console.log(JSON.stringify(results, null, 2));
  await Promise.allSettled(contexts.map(ctx => ctx.close()));
  await browser.close();
}
