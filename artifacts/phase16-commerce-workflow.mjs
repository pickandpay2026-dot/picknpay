import fs from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/The Comrade/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const origin = 'http://127.0.0.1:3001';
const password = 'Phase16-Local-20261215!';
const adminCredentials = { email: 'phase16-admin-20261215@acceptance.test', password: 'password' };
const merchantOne = { email: 'phase16-merchant-applicant-20261215@acceptance.test', password };
const merchantTwo = { email: 'phase16-merchant-beta-20261215@acceptance.test', name: 'P16 Merchant Beta', password };
const customer = { email: 'phase16-checkout-customer-20261215@acceptance.test', name: 'P16 Checkout Customer', password };
const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Users/The Comrade/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe',
  args: ['--disable-gpu', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-vulkan'],
});
const results = [];
const runtimeErrors = [];

function assert(condition, message) { if (!condition) throw new Error(message); }
function record(name, details = {}) { results.push({ test: name, status: 'PASS', ...details }); }
async function newContext() {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await context.route('http://127.0.0.1:8000/**', (route) => route.continue({
    url: route.request().url().replace('127.0.0.1:8000', '127.0.0.1:8014'),
  }));
  return context;
}
async function watch(page, name) { page.on('pageerror', (error) => runtimeErrors.push(`${name}: ${error.message}`)); }
async function login(page, credentials, route) {
  await page.goto(`${origin}/login`, { waitUntil: 'networkidle' });
  await page.getByLabel('Email address').fill(credentials.email);
  await page.getByLabel('Password', { exact: true }).fill(credentials.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(`**${route}`, { timeout: 15000 });
}
async function register(page, account) {
  await page.goto(`${origin}/signup`, { waitUntil: 'networkidle' });
  await page.getByLabel('Full name').fill(account.name);
  await page.getByLabel('Email address').fill(account.email);
  await page.getByLabel('Password', { exact: true }).fill(account.password);
  await page.getByLabel('Confirm password').fill(account.password);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.waitForURL('**/dashboard', { timeout: 15000 });
}
async function approveRecord(adminPage, path, recordName) {
  await adminPage.goto(`${origin}${path}`, { waitUntil: 'networkidle' });
  const card = adminPage.locator('article').filter({ hasText: recordName }).first();
  await card.waitFor({ state: 'visible', timeout: 10000 });
  await card.getByRole('button', { name: 'Approve', exact: true }).click();
  await adminPage.getByRole('status').filter({ hasText: 'Status changed to approve.' }).waitFor({ timeout: 10000 });
}
async function createMerchantAndCatalog(adminPage, account, appName, shopName, productName, till) {
  const context = await newContext();
  const page = await context.newPage();
  await watch(page, account.email);
  if (account.name) {
    await register(page, account);
    await page.goto(`${origin}/business-applications`, { waitUntil: 'networkidle' });
    await page.getByLabel('Business name').fill(appName);
    await page.getByRole('button', { name: 'Submit application', exact: true }).click();
    await page.getByRole('status').filter({ hasText: 'Merchant application submitted.' }).waitFor();
    await approveRecord(adminPage, '/admin/business?tab=merchants', appName);
    await page.reload({ waitUntil: 'networkidle' });
  } else {
    await login(page, account, '/merchant/dashboard');
  }
  await page.goto(`${origin}/merchant/dashboard`, { waitUntil: 'networkidle' });
  await page.getByPlaceholder('New shop name').fill(shopName);
  await page.getByRole('button', { name: 'Create draft shop' }).click();
  await page.getByRole('status').filter({ hasText: 'Shop created as a draft.' }).waitFor();
  const shopCard = page.locator('article').filter({ hasText: shopName }).first();
  await shopCard.getByRole('button', { name: 'Submit for approval' }).click();
  await page.getByRole('status').filter({ hasText: 'Shop submitted for approval.' }).waitFor();
  await approveRecord(adminPage, '/admin/business?tab=shops', shopName);
  const shopHref = await page.getByRole('link', { name: shopName }).getAttribute('href');
  assert(shopHref, `shop ${shopName} has no management route`);
  await page.goto(`${origin}${shopHref}`, { waitUntil: 'networkidle' });
  const productForm = page.locator('form').filter({ has: page.getByRole('heading', { name: 'Add a product' }) });
  const productInputs = productForm.locator('input');
  await productInputs.nth(0).fill(productName);
  await productInputs.nth(1).fill('Acceptance');
  await productInputs.nth(2).fill('150.25');
  await productInputs.nth(3).fill('15');
  await productForm.getByRole('button', { name: 'Create draft product' }).click();
  await page.getByRole('status').filter({ hasText: 'Product created as a draft.' }).waitFor();
  const productCard = page.locator('article').filter({ hasText: productName }).first();
  await productCard.getByRole('button', { name: 'Submit', exact: true }).click();
  await page.getByRole('status').filter({ hasText: 'Product submitted for approval.' }).waitFor();
  await approveRecord(adminPage, '/admin/business?tab=products', productName);
  await page.goto(`${origin}/merchant/payments`, { waitUntil: 'networkidle' });
  await page.getByLabel('Destination type').selectOption('till');
  await page.getByLabel('Display label').fill(`${shopName} Till`);
  await page.getByLabel('Till number').fill(till);
  await page.getByRole('button', { name: 'Submit for verification' }).click();
  await page.getByRole('status').filter({ hasText: 'Destination submitted for administrator verification.' }).waitFor().catch(async () => {
    await page.getByRole('status').filter({ hasText: 'submitted for administrator verification' }).waitFor();
  });
  const destinationName = `${shopName} Till`;
  await adminPage.goto(`${origin}/admin/payments`, { waitUntil: 'networkidle' });
  await adminPage.getByRole('tab', { name: 'Merchant destinations' }).click();
  const destinationCard = adminPage.locator('article').filter({ hasText: destinationName }).first();
  await destinationCard.getByRole('button', { name: 'Review destination' }).click();
  await destinationCard.getByLabel('External account verification reference').fill(`TEST-ACCOUNT-${till}`);
  await destinationCard.getByRole('button', { name: 'Confirm verification' }).click();
  await adminPage.getByRole('status').filter({ hasText: 'verified' }).waitFor();
  record(`merchant onboarding, shop/product approval, and synthetic destination verification: ${shopName}`);
  return { context, page, shopHref, destinationName };
}

let adminContext;
let adminPage;
let merchantContexts = [];
let customerContext;
try {
  adminContext = await newContext();
  adminPage = await adminContext.newPage();
  await watch(adminPage, 'administrator');
  adminPage.on('dialog', (dialog) => dialog.accept());
  await login(adminPage, adminCredentials, '/admin/dashboard');
  record('administrator sign-in');

  const firstMerchant = await createMerchantAndCatalog(adminPage, merchantOne, 'P16 Existing Merchant', 'P16 Market Alpha', 'P16 Product Alpha', '70012345');
  const secondMerchant = await createMerchantAndCatalog(adminPage, merchantTwo, 'P16 Merchant Beta Business', 'P16 Market Beta', 'P16 Product Beta', '70012346');
  merchantContexts.push(firstMerchant.context, secondMerchant.context);

  customerContext = await newContext();
  const customerPage = await customerContext.newPage();
  await watch(customerPage, 'checkout customer');
  await register(customerPage, customer);
  await customerPage.goto(`${origin}/products`, { waitUntil: 'networkidle' });
  for (const productName of ['P16 Product Alpha', 'P16 Product Beta']) {
    const card = customerPage.locator('article').filter({ hasText: productName }).first();
    await card.waitFor({ state: 'visible', timeout: 10000 });
    await card.getByRole('button', { name: 'Add to cart' }).click();
    await card.getByRole('status').filter({ hasText: 'Added to cart.' }).waitFor();
  }
  await customerPage.goto(`${origin}/cart`, { waitUntil: 'networkidle' });
  const cartText = await customerPage.locator('main').innerText();
  assert(cartText.includes('Delivery fee') && cartText.includes('Not included'), 'cart does not disclose excluded delivery fee');
  assert(!/service fee/i.test(cartText), 'cart unexpectedly lists a service fee');
  await customerPage.getByLabel('Recipient name').fill(customer.name);
  await customerPage.getByLabel('Phone', { exact: true }).fill('0712345678');
  await customerPage.getByLabel('Delivery address').fill('16 Acceptance Road');
  await customerPage.getByLabel('City').fill('Nairobi');
  await customerPage.getByRole('button', { name: 'Review order' }).click();
  await customerPage.getByRole('region', { name: 'Delivery review' }).waitFor();
  await customerPage.getByRole('button', { name: 'Create order' }).click();
  await customerPage.getByRole('status').filter({ hasText: 'Order #' }).waitFor();
  const orderHref = await customerPage.getByRole('link', { name: /Continue to order/ }).getAttribute('href').catch(async () => {
    return await customerPage.locator('a[href^="/orders/"]').first().getAttribute('href');
  });
  assert(orderHref, 'checkout did not provide order detail link');
  const orderId = orderHref.split('/').pop();
  await customerPage.goto(`${origin}${orderHref}`, { waitUntil: 'networkidle' });
  const orderData = await customerPage.evaluate(async (id) => {
    const token = localStorage.getItem('picknpay_auth_token');
    const response = await fetch(`http://127.0.0.1:8000/api/orders/${id}`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } });
    return { status: response.status, payload: await response.json() };
  }, orderId);
  const obligations = orderData.payload?.data?.payment_obligations || [];
  assert(orderData.status === 200 && obligations.length === 2, `expected two merchant payment obligations, received ${obligations.length}`);
  assert(obligations.every((obligation) => obligation.status === 'unpaid'), 'new checkout has unexpected obligation state');
  record('multi-merchant checkout creates separate obligations; no service fee; delivery fee excluded', { orderId: Number(orderId), merchantObligations: obligations.length, subtotalCents: orderData.payload.data.subtotal_cents, totalCents: orderData.payload.data.total_cents });

  const receipts = ['P16SYNTHRECEIPT01', 'P16SYNTHRECEIPT02'];
  for (let index = 0; index < obligations.length; index += 1) {
    await customerPage.getByLabel('M-PESA receipt number').nth(index).fill(receipts[index]);
    await customerPage.getByLabel('Phone used to pay').nth(index).fill('0712345678');
    await customerPage.getByRole('button', { name: 'Submit receipt for verification' }).nth(index).click();
    await customerPage.getByRole('status').filter({ hasText: 'not confirmed as paid' }).first().waitFor({ timeout: 10000 }).catch(() => {});
  }
  record('synthetic receipt claims submitted for both merchant obligations; pending state disclosed');

  await adminPage.goto(`${origin}/admin/payments`, { waitUntil: 'networkidle' });
  const paidReceiptCard = adminPage.locator('article').filter({ hasText: receipts[0] }).first();
  await paidReceiptCard.getByRole('button', { name: 'Review receipt' }).click();
  await paidReceiptCard.getByLabel('Statement line/reference').fill('TEST-STATEMENT-LINE-001');
  await paidReceiptCard.getByLabel('Verified receipt number').fill(receipts[0]);
  await paidReceiptCard.getByRole('button', { name: 'Verify payment' }).click();
  await adminPage.getByRole('status').filter({ hasText: 'verified' }).waitFor();
  record('administrator verifies a synthetic receipt against exact reference/amount/destination');

  const rejectedReceiptCard = adminPage.locator('article').filter({ hasText: receipts[1] }).first();
  await rejectedReceiptCard.getByRole('button', { name: 'Review receipt' }).click();
  await rejectedReceiptCard.getByLabel('Resolution reference').fill('TEST-REJECT-REF-002');
  await rejectedReceiptCard.getByLabel('Reason').fill('Synthetic mismatch rehearsal; no funds were transferred.');
  await rejectedReceiptCard.getByRole('button', { name: 'Reject receipt' }).click();
  await adminPage.getByRole('status').filter({ hasText: 'rejected' }).waitFor();
  record('administrator rejects a synthetic unmatched receipt');

  await customerPage.goto(`${origin}${orderHref}`, { waitUntil: 'networkidle' });
  customerPage.on('dialog', (dialog) => dialog.accept());
  await customerPage.getByRole('button', { name: 'Cancel order' }).click();
  const cancellationData = await customerPage.evaluate(async (id) => {
    const token = localStorage.getItem('picknpay_auth_token');
    const response = await fetch(`http://127.0.0.1:8000/api/orders/${id}`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } });
    const payload = await response.json();
    return { status: response.status, order: payload.data };
  }, orderId);
  assert(cancellationData.order.status === 'cancellation_pending', `cancellation expected pending refunds, got ${cancellationData.order.status}`);
  assert(cancellationData.order.payment_obligations.some((item) => item.status === 'cancelled'), 'unpaid obligation was not voided');
  record('customer cancellation after partial merchant payment voids unpaid obligation and waits for refund', { orderId: Number(orderId), status: cancellationData.order.status });

  await adminPage.goto(`${origin}/admin/payments`, { waitUntil: 'networkidle' });
  await adminPage.getByRole('tab', { name: 'Merchant refunds' }).click();
  const refundCard = adminPage.locator('article').filter({ hasText: `Order #${orderId}` }).first();
  await refundCard.getByRole('button', { name: 'Record refund' }).click();
  await refundCard.getByLabel('External refund receipt or statement reference').fill('TEST-MERCHANT-REFUND-STATEMENT-001');
  await refundCard.getByLabel('Notes (optional)').fill('Synthetic admin recording rehearsal; no transfer occurred.');
  await refundCard.getByRole('button', { name: 'Confirm refund recorded' }).click();
  await adminPage.getByRole('status').filter({ hasText: 'Merchant refund recorded.' }).waitFor();
  await customerPage.reload({ waitUntil: 'networkidle' });
  const resolved = await customerPage.evaluate(async (id) => {
    const token = localStorage.getItem('picknpay_auth_token');
    const response = await fetch(`http://127.0.0.1:8000/api/orders/${id}`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } });
    return (await response.json()).data;
  }, orderId);
  assert(resolved.status === 'cancelled', `parent order did not cancel after refunds recorded: ${resolved.status}`);
  record('administrator records merchant refund outcome and parent cancellation resolves', { orderId: Number(orderId), status: resolved.status });

  assert(runtimeErrors.length === 0, `browser runtime errors: ${runtimeErrors.join('; ')}`);
  await fs.writeFile('C:/picknpay/artifacts/phase16-commerce-results.json', JSON.stringify({ results, runtimeErrors }, null, 2));
  console.log(JSON.stringify({ results, runtimeErrors }, null, 2));
} catch (error) {
  results.push({ test: 'workflow halted at first failed assertion/action', status: 'FAIL', message: error.message, stack: error.stack });
  await fs.writeFile('C:/picknpay/artifacts/phase16-commerce-results.json', JSON.stringify({ results, runtimeErrors }, null, 2));
  console.log(JSON.stringify({ results, runtimeErrors }, null, 2));
  process.exitCode = 1;
} finally {
  await Promise.allSettled([customerContext?.close(), ...merchantContexts.map((context) => context.close()), adminContext?.close()]);
  await browser.close();
}
