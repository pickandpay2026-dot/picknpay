import fs from 'node:fs/promises';

const api = 'http://127.0.0.1:8014';
const origin = 'http://127.0.0.1:3000';
const roles = {
  customer: ['/', '/dashboard', '/business-applications', '/cart', '/orders', '/orders/1', '/notifications', '/profile', '/budget', '/settings', '/shops', '/shops/1', '/products', '/products/1', '/services', '/services/1', '/marketplace', '/marketplace/merchants', '/marketplace/merchants/groceries', '/marketplace/services', '/marketplace/services/home-services', '/rider-application'],
  merchant: ['/merchant/dashboard', '/merchant/orders', '/merchant/shops/1'],
  service_provider: ['/service-provider/dashboard'],
  delivery_rider: ['/rider/dashboard'],
  administrator: ['/admin/dashboard', '/admin/business', '/admin/customers', '/admin/deliveries', '/admin/riders'],
};
const publicRoutes = ['/login', '/signup', '/register', '/forgot-password', '/reset-password', '/terms', '/privacy', '/help', '/delivery'];
const records = [];
const errors = [];
const target = (await (await fetch('http://127.0.0.1:9222/json')).json())[0];
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let seq = 0;
const pending = new Map();
ws.onmessage = event => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  }
  if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails?.text || 'browser exception');
};
function cdp(method, params = {}) {
  const id = ++seq;
  return new Promise(resolve => { pending.set(id, resolve); ws.send(JSON.stringify({ id, method, params })); });
}
async function evaluate(expression, awaitPromise = false) {
  const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise, userGesture: true });
  return r.result?.result?.value;
}
await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Network.enable');
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{const f=window.fetch.bind(window);window.fetch=(i,o)=>{if(i instanceof Request){if(i.url.includes(':8000'))i=new Request(i.url.replace('127.0.0.1:8000','127.0.0.1:8014'),i)}else{const u=new URL(String(i),location.href);if(u.port==='8000')u.port='8014';i=u.toString()}return f(i,o)}})()` });
async function goto(path) {
  await cdp('Page.navigate', { url: origin + path });
  await new Promise(r => setTimeout(r, 900));
  return evaluate(`(()=>{const vis=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)>0&&r.width>0&&r.height>0};const main=document.querySelector('main');const sections=[...document.querySelectorAll('main section,main [role=region]')].map(e=>({tag:e.tagName,heading:e.querySelector('h1,h2,h3')?.innerText?.trim()||'',text:(e.innerText||'').trim().slice(0,90),visible:vis(e),rect:(()=>{const r=e.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]})()}));return {url:location.pathname,title:document.title,main:!!main,mainVisible:main?vis(main):null,h1:[...document.querySelectorAll('h1')].map(e=>e.innerText.trim()),sections,body:(document.body.innerText||'').slice(0,300),ready:document.readyState}})()`);
}
async function screenshot(name) {
  const r = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  await fs.writeFile(`C:/picknpay/artifacts/page-visibility-${name}.png`, Buffer.from(r.result.data, 'base64'));
}
for (const [role, routes] of Object.entries(roles)) {
  const email = ({customer:'customer',merchant:'merchant',service_provider:'provider',delivery_rider:'rider',administrator:'admin'})[role]+'@page-visibility.test';
  const login = await fetch(api+'/api/login',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({email,password:'Local-Only-PicknPay-Review-2026!'})});
  const auth = await login.json();
  if (!login.ok || !auth.token) { records.push({role,loginStatus:login.status,error:auth.message}); continue; }
  for (const width of [360,1440]) for (const theme of ['light','dark']) {
    await cdp('Emulation.setDeviceMetricsOverride',{width,height:width===360?800:900,deviceScaleFactor:1,mobile:width===360});
    await cdp('Runtime.evaluate',{expression:`localStorage.setItem('picknpay_auth_token',${JSON.stringify(auth.token)});localStorage.setItem('picknpay_theme',${JSON.stringify(theme)});document.documentElement.dataset.theme=${JSON.stringify(theme)}`});
    for (const route of routes) {
      const page = await goto(route);
      records.push({role,width,theme,route,...page,hiddenSections:page?.sections?.filter(s=>!s.visible)});
      if (!page?.mainVisible || !page?.h1?.length || (page.url==='/login' && route!=='/login')) {
        errors.push(`Page review: ${role} ${width}px ${theme} ${route} rendered ${page?.url}; main=${page?.mainVisible}; h1=${JSON.stringify(page?.h1)}`);
      }
      if (route==='/' && width===360) await screenshot(`home-${theme}-360`);
      if (route==='/' && width===1440) await screenshot(`home-${theme}-1440`);
    }
  }
}
// Public routes are checked with a signed-in customer; this does not alter guest access.
const customerLogin=await fetch(api+'/api/login',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({email:'customer@page-visibility.test',password:'Local-Only-PicknPay-Review-2026!'})});
const customerAuth=await customerLogin.json();
for (const width of [360,1440]) for (const theme of ['light','dark']) {
  await cdp('Emulation.setDeviceMetricsOverride',{width,height:width===360?800:900,deviceScaleFactor:1,mobile:width===360});
  await cdp('Runtime.evaluate',{expression:`localStorage.setItem('picknpay_auth_token',${JSON.stringify(customerAuth.token)});localStorage.setItem('picknpay_theme',${JSON.stringify(theme)});document.documentElement.dataset.theme=${JSON.stringify(theme)}`});
  for(const route of publicRoutes){const page=await goto(route);records.push({role:'customer (public route)',width,theme,route,...page,hiddenSections:page?.sections?.filter(s=>!s.visible)});}
}
await fs.writeFile('C:/picknpay/artifacts/page-visibility-review.json',JSON.stringify({records,errors},null,2));
console.log(JSON.stringify({pages:records.length,errors:errors.slice(0,30),samples:records.slice(0,3)},null,2));
ws.close();
