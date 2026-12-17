import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';

const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/The Comrade/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Users/The Comrade/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe',
  args: ['--disable-gpu', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-vulkan'],
});

const results = { checks: [] };

async function createContext() {
  const context = await browser.newContext();
  await context.route('http://127.0.0.1:8000/**', (route) => route.continue({
    url: route.request().url().replace('127.0.0.1:8000', '127.0.0.1:8014'),
  }));
  return context;
}

async function signIn(context, email, password, destination) {
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:3001/login', { waitUntil: 'networkidle' });
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(`**${destination}`);
  const token = await page.evaluate(() => localStorage.getItem('picknpay_auth_token'));
  assert.ok(token, 'authenticated browser session should have a token');
  return { page, token };
}

async function api(page, path) {
  return page.evaluate(async (url) => {
    const token = localStorage.getItem('picknpay_auth_token');
    const response = await fetch(`http://127.0.0.1:8000${url}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    });
    return { status: response.status, body: await response.json() };
  }, path);
}

async function searchAndAssert(page, input, id, expectedText, label, additionalText = null) {
  await page.getByLabel(input).fill(`#${id}`);
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByText(expectedText, { exact: false }).first().waitFor({ state: 'visible', timeout: 10000 });
  const article = page.locator('article').filter({ hasText: expectedText }).first();
  await article.waitFor({ state: 'visible' });
  if (additionalText) assert.ok((await article.innerText()).includes(additionalText), `search result should also show ${additionalText}`);
  results.checks.push({ check: label, status: 'PASS', searchedId: id });
}

try {
  const customerContext = await createContext();
  const customer = await signIn(
    customerContext,
    'phase16-checkout-customer-20261215@acceptance.test',
    'Phase16-Local-20261215!',
    '/dashboard',
  );
  const customerResponse = await api(customer.page, '/api/orders');
  assert.equal(customerResponse.status, 200);
  const customerOrder = (customerResponse.body.data || []).find((order) => order.merchant_orders?.length);
  assert.ok(customerOrder, 'synthetic customer should have an order with a merchant order');
  const customerMerchantOrder = customerOrder.merchant_orders[0];
  await customer.page.goto('http://127.0.0.1:3001/orders', { waitUntil: 'networkidle' });
  await searchAndAssert(
    customer.page,
    'Search by parent order or merchant order ID',
    customerMerchantOrder.id,
    `Parent order #${customerOrder.id}`,
    'customer search by merchant order ID',
    `Merchant orders: #${customerMerchantOrder.id}`,
  );
  await searchAndAssert(
    customer.page,
    'Search by parent order or merchant order ID',
    customerOrder.id,
    `Parent order #${customerOrder.id}`,
    'customer search by parent order ID',
  );
  await customerContext.close();

  const merchantContext = await createContext();
  const merchant = await signIn(
    merchantContext,
    'phase16-merchant-applicant-20261215@acceptance.test',
    'Phase16-Local-20261215!',
    '/merchant/dashboard',
  );
  const merchantResponse = await api(merchant.page, '/api/merchant/orders');
  assert.equal(merchantResponse.status, 200);
  const merchantOrder = (merchantResponse.body.data || [])[0];
  assert.ok(merchantOrder, 'synthetic merchant should have a merchant order');
  await merchant.page.goto('http://127.0.0.1:3001/merchant/orders', { waitUntil: 'networkidle' });
  await searchAndAssert(
    merchant.page,
    'Search by parent order or merchant order ID',
    merchantOrder.id,
    `Merchant order #${merchantOrder.id}`,
    'merchant search by merchant order ID',
  );
  await searchAndAssert(
    merchant.page,
    'Search by parent order or merchant order ID',
    merchantOrder.order_id,
    `Merchant order #${merchantOrder.id}`,
    'merchant search by parent order ID',
  );
  await merchantContext.close();

  const adminContext = await createContext();
  const admin = await signIn(
    adminContext,
    'phase16-admin-20261215@acceptance.test',
    'password',
    '/admin/dashboard',
  );
  const paymentsResponse = await api(admin.page, '/api/admin/manual-payments');
  assert.equal(paymentsResponse.status, 200);
  const payment = (paymentsResponse.body.data || []).find((row) => row.merchant_order_id && row.order?.id);
  await admin.page.goto('http://127.0.0.1:3001/admin/payments', { waitUntil: 'networkidle' });
  if (payment) {
    const statusSelect = admin.page.getByLabel('Status');
    await statusSelect.selectOption('all');
    await searchAndAssert(
      admin.page,
      'Search by parent order or merchant order ID',
      payment.merchant_order_id,
      `Merchant order #${payment.merchant_order_id}`,
      'admin receipt search by merchant order ID',
    );
    await searchAndAssert(
      admin.page,
      'Search by parent order or merchant order ID',
      payment.order.id,
      `Parent order #${payment.order.id}`,
      'admin receipt search by parent order ID',
    );
  } else {
    results.checks.push({ check: 'admin receipt ID search UI', status: 'SKIP', reason: 'No synthetic manual payment row available' });
  }

  const refundsResponse = await api(admin.page, '/api/admin/payment-refunds');
  assert.equal(refundsResponse.status, 200);
  const refund = (refundsResponse.body.data || []).find((row) => row.payment?.merchant_order_id && row.order?.id);
  await admin.page.getByRole('tab', { name: 'Merchant refunds' }).click();
  await admin.page.getByLabel('Status').selectOption('all');
  if (refund) {
    await searchAndAssert(
      admin.page,
      'Search by parent order or merchant order ID',
      refund.payment.merchant_order_id,
      `Merchant order #${refund.payment.merchant_order_id}`,
      'admin refund search by merchant order ID',
    );
    await searchAndAssert(
      admin.page,
      'Search by parent order or merchant order ID',
      refund.order.id,
      `Parent order #${refund.order.id}`,
      'admin refund search by parent order ID',
    );
  } else {
    results.checks.push({ check: 'admin refund ID search UI', status: 'SKIP', reason: 'No synthetic refund row available' });
  }

  await adminContext.close();
  await writeFile(new URL('./phase17-order-id-browser-results.json', import.meta.url), `${JSON.stringify(results, null, 2)}\n`);
  console.log(JSON.stringify(results, null, 2));
} finally {
  await browser.close();
}
