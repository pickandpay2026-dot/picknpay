import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/The Comrade/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Users/The Comrade/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe', args: ['--disable-gpu', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-vulkan'] });
async function make() { const c = await browser.newContext(); await c.route('http://127.0.0.1:8000/**', r => r.continue({ url: r.request().url().replace('127.0.0.1:8000', '127.0.0.1:8014') })); return c; }
async function login(p, email, password, expected) { await p.goto('http://127.0.0.1:3001/login', { waitUntil: 'networkidle' }); await p.getByLabel('Email address').fill(email); await p.getByLabel('Password', { exact: true }).fill(password); await p.getByRole('button', { name: 'Sign in', exact: true }).click(); await p.waitForURL(`**${expected}`); }
const cc = await make(); const cp = await cc.newPage(); await login(cp, 'phase16-checkout-customer-20261215@acceptance.test', 'Phase16-Local-20261215!', '/dashboard'); await cp.goto('http://127.0.0.1:3001/bookings', { waitUntil: 'networkidle' }); console.log('CUSTOMER', (await cp.locator('main').innerText()).slice(0, 2200));
const pc = await make(); const pp = await pc.newPage(); await login(pp, 'phase16-provider-20261215@acceptance.test', 'Phase16-Local-20261215!', '/service-provider/dashboard'); await pp.goto('http://127.0.0.1:3001/service-provider/bookings', { waitUntil: 'networkidle' }); console.log('PROVIDER', (await pp.locator('main').innerText()).slice(-2200));
await browser.close();
