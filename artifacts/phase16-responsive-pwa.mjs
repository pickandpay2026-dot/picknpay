import fs from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/The Comrade/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const origin = 'http://127.0.0.1:3001';
const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Users/The Comrade/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe',
  args: ['--disable-gpu', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-vulkan'],
});
const results = [];
const errors = [];
const viewports = [
  { width: 1440, height: 900 },
  { width: 1366, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 360, height: 800 },
];

async function context(viewport) {
  const value = await browser.newContext({ viewport, serviceWorkers: 'allow' });
  await value.route('http://127.0.0.1:8000/**', (route) => route.continue({
    url: route.request().url().replace('127.0.0.1:8000', '127.0.0.1:8014'),
  }));
  return value;
}

try {
  for (const viewport of viewports) {
    const ctx = await context(viewport);
    for (const path of ['/', '/marketplace', '/shops', '/products', '/services', '/login', '/signup']) {
      const page = await ctx.newPage();
      page.on('pageerror', (error) => errors.push(`${viewport.width}x${viewport.height} ${path}: ${error.message}`));
      const response = await page.goto(`${origin}${path}`, { waitUntil: 'networkidle', timeout: 30000 });
      await page.locator('main').waitFor({ state: 'visible' });
      const state = await page.evaluate(() => ({
        width: document.documentElement.scrollWidth,
        viewport: window.innerWidth,
        mainText: document.querySelector('main')?.innerText?.trim() || '',
      }));
      const status = response?.status() === 200 && state.mainText.length > 15 && state.width <= state.viewport + 1 ? 'PASS' : 'FAIL';
      results.push({ test: `responsive ${path} at ${viewport.width}x${viewport.height}`, status, http: response?.status(), scrollWidth: state.width, viewport: state.viewport });
      if (path === '/' && viewport.width === 390) await page.screenshot({ path: 'C:/picknpay/artifacts/phase16-home-mobile-final.png', fullPage: true });
      await page.close();
    }
    await ctx.close();
  }

  const ctx = await context({ width: 390, height: 844 });
  const page = await ctx.newPage();
  page.on('pageerror', (error) => errors.push(`PWA: ${error.message}`));
  await page.goto(`${origin}/`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => navigator.serviceWorker?.controller || navigator.serviceWorker?.getRegistration().then(Boolean), { timeout: 10000 }).catch(() => {});
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  const pwa = await page.evaluate(async () => {
    const manifestResponse = await fetch('/manifest.webmanifest');
    const manifest = await manifestResponse.json();
    const registrations = await navigator.serviceWorker.getRegistrations();
    const keys = await caches.keys();
    const cachedUrls = [];
    for (const key of keys) {
      const cache = await caches.open(key);
      for (const request of await cache.keys()) cachedUrls.push(new URL(request.url).pathname);
    }
    return { manifestStatus: manifestResponse.status, manifest, registrations: registrations.length, cacheKeys: keys, cachedUrls };
  });
  const icons = await Promise.all(['/pwa-icon-192.png', '/pwa-icon-512.png', '/sw.js', '/offline.html'].map(async (path) => {
    const response = await page.request.get(`${origin}${path}`);
    return { path, status: response.status(), contentType: response.headers()['content-type'] };
  }));
  results.push({ test: 'PWA manifest, service worker registration, and shell assets', status: pwa.manifestStatus === 200 && pwa.registrations > 0 && pwa.manifest.display === 'standalone' && icons.every((icon) => icon.status === 200) ? 'PASS' : 'FAIL', details: { manifestStatus: pwa.manifestStatus, display: pwa.manifest.display, registrations: pwa.registrations, icons } });
  const noPrivateCache = !pwa.cachedUrls.some((path) => path.startsWith('/api/') || /orders|payments|profile|account|cart/i.test(path));
  results.push({ test: 'PWA cache excludes API and account data', status: noPrivateCache && pwa.cachedUrls.includes('/offline.html') ? 'PASS' : 'FAIL', cachedUrls: pwa.cachedUrls });
  await ctx.setOffline(true);
  await page.goto(`${origin}/orders`, { waitUntil: 'domcontentloaded', timeout: 10000 }).catch(() => {});
  const offlineText = await page.locator('body').innerText().catch(() => '');
  results.push({ test: 'offline navigation shows offline shell', status: /offline/i.test(offlineText) ? 'PASS' : 'FAIL', visibleText: offlineText.slice(0, 120) });
  await ctx.setOffline(false);
  await ctx.close();

  await fs.writeFile('C:/picknpay/artifacts/phase16-responsive-pwa-results.json', JSON.stringify({ results, errors }, null, 2));
  console.log(JSON.stringify({ passed: results.filter((item) => item.status === 'PASS').length, failed: results.filter((item) => item.status === 'FAIL').length, results, errors }, null, 2));
} finally {
  await browser.close();
}
