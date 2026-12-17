import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/The Comrade/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const origin = 'http://127.0.0.1:3001';
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Users/The Comrade/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe', args: ['--disable-gpu', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-vulkan'] });
const contexts = [];
const results = [];
function assert(condition, message) { if (!condition) throw new Error(message); }
async function makeContext() {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } }); contexts.push(ctx);
  await ctx.route('http://127.0.0.1:8000/**', route => route.continue({ url: route.request().url().replace('127.0.0.1:8000', '127.0.0.1:8014') }));
  return ctx;
}
async function login(page, email, password, expected) {
  await page.goto(`${origin}/login`, { waitUntil: 'networkidle' });
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(`**${expected}`);
}
async function getOrder(page, id) {
  return page.evaluate(async orderId => {
    const token = localStorage.getItem('picknpay_auth_token');
    const response = await fetch(`http://127.0.0.1:8000/api/orders/${orderId}`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } });
    return (await response.json()).data;
  }, id);
}
try {
  const adminContext = await makeContext();
  const admin = await adminContext.newPage();
  admin.on('dialog', dialog => dialog.accept());
  await login(admin, 'phase16-admin-20261215@acceptance.test', 'password', '/admin/dashboard');
  await admin.goto(`${origin}/admin/payments`, { waitUntil: 'networkidle' });
  const receiptCard = admin.locator('article').filter({ hasText: 'P16SYNTHRECEIPT22' }).first();
  await receiptCard.getByRole('button', { name: 'Review receipt' }).click();
  await receiptCard.getByLabel('Resolution reference').fill('TEST-REJECT-REF-FINAL-022');
  await receiptCard.getByLabel('Reason').fill('Synthetic mismatch rehearsal; no funds were transferred.');
  await receiptCard.getByRole('button', { name: 'Reject receipt' }).click();
  await receiptCard.waitFor({ state: 'detached', timeout: 15000 });
  results.push({ test: 'admin rejects remaining synthetic unmatched receipt', status: 'PASS' });

  const customerContext = await makeContext();
  const customer = await customerContext.newPage();
  customer.on('dialog', dialog => dialog.accept());
  await login(customer, 'phase16-checkout-customer-20261215@acceptance.test', 'Phase16-Local-20261215!', '/dashboard');
  const before = await getOrder(customer, 1273);
  assert(before.payment_obligations.some(item => item.status === 'paid'), 'order does not have one verified merchant obligation');
  await customer.goto(`${origin}/orders/1273`, { waitUntil: 'networkidle' });
  await customer.getByRole('button', { name: 'Cancel order' }).click();
  const pending = await getOrder(customer, 1273);
  assert(pending.status === 'cancellation_pending', `expected cancellation_pending, received ${pending.status}`);
  assert(pending.payment_obligations.some(item => item.status === 'cancelled'), 'unpaid merchant obligation was not voided');
  results.push({ test: 'customer cancels after partial merchant payment and unpaid obligation is voided', status: 'PASS', parentStatus: pending.status });

  await admin.goto(`${origin}/admin/payments`, { waitUntil: 'networkidle' });
  await admin.getByRole('tab', { name: 'Merchant refunds' }).click();
  const refund = admin.locator('article').filter({ hasText: 'Order #1273' }).first();
  await refund.getByRole('button', { name: 'Record refund' }).click();
  await refund.getByLabel('External refund receipt or statement reference').fill('TEST-REFUND-RECORD-FINAL-1273');
  await refund.getByLabel('Notes (optional)').fill('Synthetic acceptance entry; no transfer occurred.');
  await refund.getByRole('button', { name: 'Confirm refund recorded' }).click();
  await admin.getByRole('status').filter({ hasText: 'Merchant refund recorded.' }).waitFor({ timeout: 10000 });
  const resolved = await getOrder(customer, 1273);
  assert(resolved.status === 'cancelled', `order state after refund record is ${resolved.status}`);
  results.push({ test: 'admin records refund outcome; cancellation completes only after all paid refunds', status: 'PASS', parentStatus: resolved.status });
} catch (error) {
  results.push({ test: 'workflow halted at first failed action/assertion', status: 'FAIL', message: error.message, stack: error.stack });
} finally {
  console.log(JSON.stringify(results, null, 2));
  await Promise.allSettled(contexts.map(ctx => ctx.close()));
  await browser.close();
}
