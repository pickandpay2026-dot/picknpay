import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/The Comrade/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const origin = 'http://127.0.0.1:3001';
const password = 'Phase16-Local-20261215!';
const accounts = {
  admin: { email: 'phase16-admin-20261215@acceptance.test', password: 'password', route: '/admin/dashboard' },
  alpha: { email: 'phase16-merchant-applicant-20261215@acceptance.test', password, route: '/merchant/dashboard' },
  beta: { email: 'phase16-merchant-beta-20261215@acceptance.test', password, route: '/merchant/dashboard' },
  customer: { email: 'phase16-checkout-customer-20261215@acceptance.test', password, route: '/dashboard' },
};
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Users/The Comrade/AppData/Local/ms-playwright/chromium-1259/chrome.exe', args: ['--disable-gpu', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-vulkan'] }).catch(() => chromium.launch({ headless: true, executablePath: 'C:/Users/The Comrade/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe', args: ['--disable-gpu', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-vulkan'] }));
const results = [];
const runtimeErrors = [];
const contexts = [];
function assert(condition, message) { if (!condition) throw new Error(message); }
function record(test, details = {}) { results.push({ test, status: 'PASS', ...details }); }
async function context() {
  const value = await browser.newContext({ viewport: { width: 1366, height: 768 } }); contexts.push(value);
  await value.route('http://127.0.0.1:8000/**', (route) => route.continue({ url: route.request().url().replace('127.0.0.1:8000', '127.0.0.1:8014') }));
  return value;
}
async function login(page, account) {
  page.on('pageerror', (error) => runtimeErrors.push(`${account.email}: ${error.message}`));
  await page.goto(`${origin}/login`, { waitUntil: 'networkidle' });
  await page.getByLabel('Email address').fill(account.email);
  await page.getByLabel('Password', { exact: true }).fill(account.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(`**${account.route}`, { timeout: 15000 });
}
async function orderData(page, id) {
  return page.evaluate(async (orderId) => {
    const token = localStorage.getItem('picknpay_auth_token');
    const response = await fetch(`http://127.0.0.1:8000/api/orders/${orderId}`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } });
    return { status: response.status, payload: await response.json() };
  }, id);
}
let adminPage, customerPage;
try {
  const adminContext = await context(); adminPage = await adminContext.newPage();
  adminPage.on('dialog', (dialog) => dialog.accept());
  await login(adminPage, accounts.admin);
  for (const entry of [
    { account: accounts.alpha, shop: 'P16 Market Alpha', product: 'P16 Product Alpha', price: '150.00' },
    { account: accounts.beta, shop: 'P16 Market Beta', product: 'P16 Product Beta', price: '250.00' },
  ]) {
    const merchantContext = await context(); const merchantPage = await merchantContext.newPage();
    await login(merchantPage, entry.account);
    await merchantPage.goto(`${origin}/merchant/dashboard`, { waitUntil: 'networkidle' });
    const shopLink = merchantPage.getByRole('link', { name: entry.shop, exact: true });
    await shopLink.waitFor();
    await merchantPage.goto(`${origin}${await shopLink.getAttribute('href')}`, { waitUntil: 'networkidle' });
    const card = merchantPage.locator('article').filter({ hasText: entry.product }).first();
    await card.getByRole('button', { name: 'Edit (review required)' }).click();
    const form = merchantPage.locator('form').filter({ has: merchantPage.getByRole('heading', { name: 'Edit product' }) });
    await form.locator('input').nth(2).fill(entry.price);
    await form.getByRole('button', { name: 'Save product' }).click();
    await merchantPage.getByRole('status').filter({ hasText: 'Product updated.' }).waitFor();
    await adminPage.goto(`${origin}/admin/business?tab=products`, { waitUntil: 'networkidle' });
    const adminCard = adminPage.locator('article').filter({ hasText: entry.product }).first();
    const approve = adminCard.getByRole('button', { name: 'Approve', exact: true });
    if (await approve.count()) {
      await approve.click();
      await adminPage.getByRole('status').filter({ hasText: 'Status changed to approve.' }).waitFor();
    }
    await merchantContext.close();
  }
  record('whole-KSh product prices approved for direct merchant receipt test');

  const customerContext = await context(); customerPage = await customerContext.newPage();
  await login(customerPage, accounts.customer);
  await customerPage.goto(`${origin}/products`, { waitUntil: 'networkidle' });
  for (const product of ['P16 Product Alpha', 'P16 Product Beta']) {
    const card = customerPage.locator('article').filter({ hasText: product }).first();
    await card.getByRole('button', { name: 'Add to cart' }).click();
    await card.getByRole('status').filter({ hasText: 'Added to cart.' }).waitFor();
  }
  await customerPage.goto(`${origin}/cart`, { waitUntil: 'networkidle' });
  const cartText = await customerPage.locator('main').innerText();
  assert(cartText.includes('Delivery fee') && cartText.includes('Not included') && !/service fee/i.test(cartText), 'fee display does not match approved policy');
  await customerPage.getByLabel('Recipient name').fill('P16 Checkout Customer');
  await customerPage.getByLabel('Phone', { exact: true }).fill('0712345678');
  await customerPage.getByLabel('Delivery address').fill('16 Acceptance Road');
  await customerPage.getByLabel('City').fill('Nairobi');
  await customerPage.getByRole('button', { name: 'Review order' }).click();
  await customerPage.getByRole('button', { name: 'Create order' }).click();
  await customerPage.getByRole('status').filter({ hasText: 'Order #' }).waitFor();
  const orderHref = await customerPage.locator('a[href^="/orders/"]').first().getAttribute('href');
  const orderId = orderHref.split('/').pop();
  await customerPage.goto(`${origin}${orderHref}`, { waitUntil: 'networkidle' });
  let snapshot = await orderData(customerPage, orderId);
  const order = snapshot.payload.data;
  const obligations = order.payment_obligations || [];
  assert(snapshot.status === 200 && obligations.length === 2, `expected two merchant obligations (found ${obligations.length})`);
  assert(obligations.every((obligation) => obligation.status === 'unpaid'), `obligation statuses: ${obligations.map((x) => x.status).join(', ')}`);
  record('multi-merchant checkout splits exact totals into two payable obligations', { orderId: Number(orderId), obligationCount: obligations.length, statuses: obligations.map((x) => x.status), subtotalCents: order.subtotal_cents, totalCents: order.total_cents });

  const receipts = ['P16SYNTHRECEIPT21', 'P16SYNTHRECEIPT22'];
  for (let index = 0; index < 2; index += 1) {
    await customerPage.getByLabel('M-PESA receipt number').first().fill(receipts[index]);
    await customerPage.getByLabel('Phone used to pay').first().fill('0712345678');
    await customerPage.getByRole('button', { name: 'Submit receipt for verification' }).first().click();
    await customerPage.getByRole('status').filter({ hasText: 'not confirmed as paid' }).waitFor({ timeout: 10000 });
  }
  record('customer submits two synthetic receipt claims; UI states receipt is unverified');

  await adminPage.goto(`${origin}/admin/payments`, { waitUntil: 'networkidle' });
  const verifiedCard = adminPage.locator('article').filter({ hasText: receipts[0] }).first();
  await verifiedCard.getByRole('button', { name: 'Review receipt' }).click();
  await verifiedCard.getByLabel('Statement line/reference').fill('TEST-STATEMENT-LINE-001');
  await verifiedCard.getByLabel('Verified receipt number').fill(receipts[0]);
  await verifiedCard.getByRole('button', { name: 'Verify payment' }).click();
  await adminPage.getByRole('status').filter({ hasText: /resolution saved/i }).waitFor();
  const rejectedCard = adminPage.locator('article').filter({ hasText: receipts[1] }).first();
  await rejectedCard.getByRole('button', { name: 'Review receipt' }).click();
  await rejectedCard.getByLabel('Resolution reference').fill('TEST-REJECT-REF-002');
  await rejectedCard.getByLabel('Reason').fill('Synthetic mismatch rehearsal; no funds were transferred.');
  await rejectedCard.getByRole('button', { name: 'Reject receipt' }).click();
  await adminPage.getByRole('status').filter({ hasText: /resolution saved/i }).waitFor();
  record('administrator verifies one synthetic receipt and rejects one unmatched claim');

  await customerPage.goto(`${origin}${orderHref}`, { waitUntil: 'networkidle' });
  customerPage.on('dialog', (dialog) => dialog.accept());
  await customerPage.getByRole('button', { name: 'Cancel order' }).click();
  snapshot = await orderData(customerPage, orderId);
  const cancelled = snapshot.payload.data;
  assert(cancelled.status === 'cancellation_pending', `expected cancellation_pending, received ${cancelled.status}`);
  assert(cancelled.payment_obligations.some((x) => x.status === 'cancelled'), 'unpaid obligation was not voided');
  record('customer can cancel after a partial merchant payment; unpaid obligation is void and parent awaits refund', { status: cancelled.status });

  await adminPage.goto(`${origin}/admin/payments`, { waitUntil: 'networkidle' });
  await adminPage.getByRole('tab', { name: 'Merchant refunds' }).click();
  const refundCard = adminPage.locator('article').filter({ hasText: `Order #${orderId}` }).first();
  await refundCard.getByRole('button', { name: 'Record refund' }).click();
  await refundCard.getByLabel('External refund receipt or statement reference').fill('TEST-MERCHANT-REFUND-STATEMENT-001');
  await refundCard.getByLabel('Notes (optional)').fill('Synthetic administrative record; no transfer occurred.');
  await refundCard.getByRole('button', { name: 'Confirm refund recorded' }).click();
  await adminPage.getByRole('status').filter({ hasText: 'Merchant refund recorded.' }).waitFor();
  snapshot = await orderData(customerPage, orderId);
  assert(snapshot.payload.data.status === 'cancelled', `parent state after refund record is ${snapshot.payload.data.status}`);
  record('admin records merchant-funded refund outcome; parent cancellation completes');
  assert(runtimeErrors.length === 0, `browser runtime errors: ${runtimeErrors.join('; ')}`);
} catch (error) {
  results.push({ test: 'workflow halted at first failed assertion/action', status: 'FAIL', message: error.message, stack: error.stack });
} finally {
  await fs.writeFile('C:/picknpay/artifacts/phase16-commerce-followup-results.json', JSON.stringify({ results, runtimeErrors }, null, 2));
  console.log(JSON.stringify({ results, runtimeErrors }, null, 2));
  await Promise.allSettled(contexts.map((ctx) => ctx.close()));
  await browser.close();
}
