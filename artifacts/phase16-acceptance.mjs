import fs from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/The Comrade/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const origin = 'http://127.0.0.1:3001';
const password = 'Phase16-Local-20261215!';
const admin = { email: 'phase16-admin-20261215@acceptance.test', password: 'password' };
const results = [];
const errors = [];
const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Users/The Comrade/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe',
  args: ['--disable-gpu', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-vulkan'],
});

async function newContext(viewport = { width: 1440, height: 900 }) {
  const context = await browser.newContext({ viewport, serviceWorkers: 'allow' });
  await context.route('http://127.0.0.1:8000/**', (route) => route.continue({
    url: route.request().url().replace('127.0.0.1:8000', '127.0.0.1:8014'),
  }));
  return context;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function open(context, path) {
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(`${path}: ${error.message}`));
  await page.goto(`${origin}${path}`, { waitUntil: 'networkidle', timeout: 30000 });
  await page.locator('main').waitFor({ state: 'visible', timeout: 10000 });
  return page;
}

async function login(page, credentials, expectedPath) {
  await page.goto(`${origin}/login`, { waitUntil: 'networkidle' });
  await page.getByLabel('Email address').fill(credentials.email);
  await page.getByLabel('Password', { exact: true }).fill(credentials.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(`**${expectedPath}`, { timeout: 15000 });
  await page.locator('main').waitFor({ state: 'visible' });
}

async function registerCustomer(page, { name, email }) {
  await page.goto(`${origin}/signup`, { waitUntil: 'networkidle' });
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password').fill(password);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.waitForURL('**/dashboard', { timeout: 15000 });
  await page.locator('main').waitFor({ state: 'visible' });
}

try {
  const adminContext = await newContext();
  const adminPage = await adminContext.newPage();
  adminPage.on('pageerror', (error) => errors.push(`admin: ${error.message}`));
  await login(adminPage, admin, '/admin/dashboard');
  results.push({ test: 'administrator sign-in and dashboard', status: 'PASS' });

  const customerContext = await newContext();
  const customerPage = await customerContext.newPage();
  customerPage.on('pageerror', (error) => errors.push(`customer: ${error.message}`));
  await registerCustomer(customerPage, {
    name: 'Phase 16 Merchant Applicant',
    email: 'phase16-merchant-applicant-20261215@acceptance.test',
  });
  results.push({ test: 'customer registration and dashboard', status: 'PASS' });

  await customerPage.goto(`${origin}/business-applications`, { waitUntil: 'networkidle' });
  await customerPage.getByLabel('Business name').fill('Phase 16 Test Market');
  await customerPage.getByRole('button', { name: 'Submit application', exact: true }).click();
  await customerPage.getByRole('status').filter({ hasText: 'Merchant application submitted.' }).waitFor({ timeout: 10000 });
  results.push({ test: 'merchant application submission via customer UI', status: 'PASS' });

  await adminPage.goto(`${origin}/admin/business?tab=merchants`, { waitUntil: 'networkidle' });
  const merchantApplication = adminPage.locator('article').filter({ hasText: 'Phase 16 Test Market' }).first();
  await merchantApplication.waitFor({ state: 'visible', timeout: 10000 });
  adminPage.on('dialog', (dialog) => dialog.accept());
  await merchantApplication.getByRole('button', { name: 'Approve', exact: true }).click();
  await adminPage.getByRole('status').filter({ hasText: 'Status changed to approve.' }).waitFor({ timeout: 10000 });
  results.push({ test: 'administrator merchant application approval', status: 'PASS' });

  const publicContext = await newContext({ width: 390, height: 844 });
  for (const path of ['/', '/marketplace', '/shops', '/products', '/services']) {
    const page = await open(publicContext, path);
    const visibleText = (await page.locator('main').innerText()).trim();
    assert(visibleText.length > 20, `${path} has no useful visible content`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    results.push({ test: `guest route ${path} at 390x844`, status: overflow ? 'OVERFLOW' : 'PASS' });
    if (path === '/') await page.screenshot({ path: 'C:/picknpay/artifacts/phase16-home-mobile.png', fullPage: true });
    await page.close();
  }

  assert(errors.length === 0, `Browser runtime errors: ${errors.join('; ')}`);
  await fs.writeFile('C:/picknpay/artifacts/phase16-smoke-results.json', JSON.stringify({ results, errors }, null, 2));
  console.log(JSON.stringify({ results, errors }, null, 2));
  await customerContext.close();
  await adminContext.close();
  await publicContext.close();
} finally {
  await browser.close();
}
