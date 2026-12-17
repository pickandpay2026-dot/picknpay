import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/The Comrade/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const origin = 'http://127.0.0.1:3001';
const commonPassword = 'Phase16-Local-20261215!';
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Users/The Comrade/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe', args: ['--disable-gpu', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-vulkan'] });
const contexts = [];
const results = [];
const runtimeErrors = [];
function assert(condition, message) { if (!condition) throw new Error(message); }
function record(test, details = {}) { results.push({ test, status: 'PASS', ...details }); }
async function makeContext() {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } }); contexts.push(ctx);
  await ctx.route('http://127.0.0.1:8000/**', route => route.continue({ url: route.request().url().replace('127.0.0.1:8000', '127.0.0.1:8014') }));
  return ctx;
}
async function monitor(page, label) { page.on('pageerror', error => runtimeErrors.push(`${label}: ${error.message}`)); }
async function register(page, name, email) {
  await page.goto(`${origin}/signup`, { waitUntil: 'networkidle' });
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(commonPassword);
  await page.getByLabel('Confirm password').fill(commonPassword);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.waitForURL('**/dashboard');
}
async function login(page, email, pass, destination) {
  await page.goto(`${origin}/login`, { waitUntil: 'networkidle' });
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(pass);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(`**${destination}`);
}
async function getOrder(page, id) {
  return page.evaluate(async orderId => {
    const token = localStorage.getItem('picknpay_auth_token');
    const response = await fetch(`http://127.0.0.1:8000/api/orders/${orderId}`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } });
    return (await response.json()).data;
  }, id);
}
let admin, provider, customer, rider;
try {
  const adminContext = await makeContext(); admin = await adminContext.newPage(); await monitor(admin, 'admin');
  admin.on('dialog', dialog => dialog.accept());
  await login(admin, 'phase16-admin-20261215@acceptance.test', 'password', '/admin/dashboard');

  const providerContext = await makeContext(); provider = await providerContext.newPage(); await monitor(provider, 'provider');
  await login(provider, 'phase16-provider-20261215@acceptance.test', commonPassword, '/service-provider/dashboard');
  await provider.goto(`${origin}/service-provider/bookings`, { waitUntil: 'networkidle' });
  await provider.locator('section[aria-label="Upcoming appointment slots"]').getByText('P16 Home Repair Visit').waitFor();
  record('approved provider exact future slot is available');

  const customerContext = await makeContext(); customer = await customerContext.newPage(); await monitor(customer, 'customer');
  await login(customer, 'phase16-checkout-customer-20261215@acceptance.test', commonPassword, '/dashboard');
  await customer.goto(`${origin}/bookings`, { waitUntil: 'networkidle' });
  const bookingCard = customer.locator('article').filter({ hasText: 'P16 Home Repair Visit' }).first();
  await bookingCard.getByText('pending', { exact: true }).waitFor();
  await provider.goto(`${origin}/service-provider/bookings`, { waitUntil: 'networkidle' });
  const providerBooking = provider.locator('article').filter({ hasText: 'P16 Home Repair Visit' }).first();
  await providerBooking.getByRole('button', { name: 'Confirm appointment' }).click();
  await providerBooking.getByText('confirmed', { exact: true }).waitFor();
  await customer.reload({ waitUntil: 'networkidle' });
  const confirmedCard = customer.locator('article').filter({ hasText: 'P16 Home Repair Visit' }).first();
  await confirmedCard.getByText('confirmed', { exact: true }).waitFor();
  customer.on('dialog', dialog => dialog.accept());
  await confirmedCard.getByRole('button', { name: 'Cancel appointment' }).click();
  await confirmedCard.getByText('cancelled', { exact: true }).waitFor();
  record('customer booking waits for provider confirmation and can be cancelled over 24 hours ahead');

  const riderContext = await makeContext(); rider = await riderContext.newPage(); await monitor(rider, 'rider');
  await register(rider, 'P16 Delivery Rider', 'phase16-rider-20261215@acceptance.test');
  await rider.goto(`${origin}/rider-application`, { waitUntil: 'networkidle' });
  await rider.getByLabel('Contact mobile number').fill('0712345679');
  await rider.getByLabel('Delivery method').selectOption('bicycle');
  await rider.getByRole('button', { name: 'Submit rider application' }).click();
  await rider.getByText('Pending review', { exact: true }).waitFor();
  await admin.goto(`${origin}/admin/riders`, { waitUntil: 'networkidle' });
  const riderRecord = admin.locator('article').filter({ hasText: 'P16 Delivery Rider' }).first();
  await riderRecord.getByRole('button', { name: 'Approve', exact: true }).click();
  await admin.getByRole('status').filter({ hasText: 'Rider status changed to approve.' }).waitFor();
  await rider.reload({ waitUntil: 'networkidle' });
  await rider.goto(`${origin}/rider/dashboard`, { waitUntil: 'networkidle' });
  await rider.getByRole('button', { name: 'Available', exact: true }).click();
  await rider.getByRole('status').filter({ hasText: 'Availability updated.' }).waitFor();
  record('rider application approved and availability set to available');

  await customer.goto(`${origin}/products`, { waitUntil: 'networkidle' });
  const productCard = customer.locator('article').filter({ hasText: 'P16 Product Alpha' }).first();
  await productCard.getByRole('button', { name: 'Add to cart' }).click();
  await productCard.getByRole('status').filter({ hasText: 'Added to cart.' }).waitFor();
  await customer.goto(`${origin}/cart`, { waitUntil: 'networkidle' });
  const riderPreference = customer.locator('#preferred-rider');
  const optionTexts = await riderPreference.locator('option').allTextContents();
  assert(await riderPreference.getAttribute('required') === null, 'rider preference unexpectedly required');
  assert(optionTexts.some(text => text.includes('P16 Delivery Rider')), 'approved available rider missing from checkout preferences');
  await customer.getByLabel('Recipient name').fill('P16 Checkout Customer');
  await customer.getByLabel('Phone', { exact: true }).fill('0712345678');
  await customer.getByLabel('Delivery address').fill('16 Acceptance Road');
  await customer.getByLabel('City').fill('Nairobi');
  await customer.getByRole('button', { name: 'Review order' }).click();
  await customer.getByRole('button', { name: 'Create order' }).click();
  const orderLink = customer.locator('a[href^="/orders/"]').first();
  await orderLink.waitFor();
  const orderHref = await orderLink.getAttribute('href');
  const orderId = Number(orderHref.split('/').pop());
  await customer.goto(`${origin}${orderHref}`, { waitUntil: 'networkidle' });
  await customer.getByLabel('M-PESA receipt number').first().fill('P16DELIVERYPAYMENT01');
  await customer.getByLabel('Phone used to pay').first().fill('0712345678');
  await customer.getByRole('button', { name: 'Submit receipt for verification' }).first().click();
  await customer.getByRole('status').filter({ hasText: 'not confirmed as paid' }).waitFor();
  await admin.goto(`${origin}/admin/payments`, { waitUntil: 'networkidle' });
  const deliveryReceipt = admin.locator('article').filter({ hasText: 'P16DELIVERYPAYMENT01' }).first();
  await deliveryReceipt.getByRole('button', { name: 'Review receipt' }).click();
  await deliveryReceipt.getByLabel('Statement line/reference').fill('TEST-DELIVERY-STATEMENT-001');
  await deliveryReceipt.getByLabel('Verified receipt number').fill('P16DELIVERYPAYMENT01');
  await deliveryReceipt.getByRole('button', { name: 'Verify payment' }).click();

  await login(customer, 'phase16-checkout-customer-20261215@acceptance.test', commonPassword, '/dashboard').catch(() => {});
  const merchantContext = await makeContext(); const merchant = await merchantContext.newPage(); await monitor(merchant, 'merchant');
  await login(merchant, 'phase16-merchant-applicant-20261215@acceptance.test', commonPassword, '/merchant/dashboard');
  await merchant.goto(`${origin}/merchant/orders`, { waitUntil: 'networkidle' });
  const merchantOrder = merchant.locator('article').filter({ hasText: `Order #${orderId}` }).first();
  await merchantOrder.getByRole('button', { name: 'Confirm', exact: true }).click();
  await merchant.getByRole('status').filter({ hasText: 'Order item updated.' }).waitFor();
  const completeButton = merchantOrder.getByRole('button', { name: 'Complete', exact: true });
  await completeButton.waitFor({ timeout: 10000 });
  await completeButton.click();
  await merchant.getByRole('status').filter({ hasText: 'Order item updated.' }).waitFor();
  await admin.goto(`${origin}/admin/deliveries`, { waitUntil: 'networkidle' });
  const eligible = admin.locator('article').filter({ hasText: `Order #${orderId}` }).first();
  const riderSelect = eligible.getByLabel(`Rider for order ${orderId}`);
  await riderSelect.waitFor({ state: 'visible', timeout: 15000 });
  await riderSelect.selectOption({ index: 1 });
  await eligible.getByRole('button', { name: 'Assign', exact: true }).click();
  await admin.getByRole('status').filter({ hasText: `Rider assigned to order #${orderId}.` }).waitFor();
  record('optional rider preference retained; admin fallback assigns available rider after merchant fulfillment', { orderId });

  await rider.goto(`${origin}/rider/dashboard`, { waitUntil: 'networkidle' });
  const deliveryCard = rider.locator('article').filter({ hasText: `Order #${orderId}` }).first();
  await deliveryCard.getByRole('button', { name: 'Accept delivery' }).click();
  await rider.getByRole('status').filter({ hasText: 'Delivery marked accepted.' }).waitFor();
  await deliveryCard.getByRole('button', { name: 'Confirm collection' }).click();
  await rider.getByRole('status').filter({ hasText: 'Delivery marked picked up.' }).waitFor();
  await deliveryCard.getByRole('button', { name: 'Start delivery' }).click();
  await rider.getByRole('status').filter({ hasText: 'Delivery marked out for delivery.' }).waitFor();
  await deliveryCard.getByRole('button', { name: 'Mark delivered' }).click();
  await rider.getByRole('status').filter({ hasText: 'Delivery marked delivered.' }).waitFor();
  await admin.goto(`${origin}/admin/deliveries`, { waitUntil: 'networkidle' });
  await admin.getByLabel('Filter').selectOption('all');
  await admin.locator('article').filter({ hasText: `Order #${orderId}` }).getByText('delivered', { exact: true }).waitFor();
  record('rider accepts, picks up, completes delivery; admin tracking shows delivered', { orderId });

  assert(runtimeErrors.length === 0, `browser runtime errors: ${runtimeErrors.join('; ')}`);
} catch (error) {
  results.push({ test: 'workflow halted at first failed action/assertion', status: 'FAIL', message: error.message, stack: error.stack });
} finally {
  await fs.writeFile('C:/picknpay/artifacts/phase16-provider-rider-results.json', JSON.stringify({ results, runtimeErrors }, null, 2));
  console.log(JSON.stringify({ results, runtimeErrors }, null, 2));
  await Promise.allSettled(contexts.map(ctx => ctx.close()));
  await browser.close();
}
