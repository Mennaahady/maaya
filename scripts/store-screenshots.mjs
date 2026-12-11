// Takes the store screenshots and the Google Play feature graphic from the static app build.
// Usage:  npm run build:native   then   node scripts/store-screenshots.mjs
// Needs Google Chrome (set CHROME to its path if it is not in the usual place). The map screen loads map
// tiles from OpenStreetMap. Pictures are JPEG: both stores refuse transparency. The list under the map is left
// out on purpose: it shows real phone numbers.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';

const OUT = resolve('out');
if (!existsSync(join(OUT, 'index.html'))) throw new Error('Build the app first: npm run build:native');
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain' };
const server = createServer((request, response) => {
  let file = resolve(join(OUT, decodeURIComponent(new URL(request.url, 'http://x').pathname)));
  if (file !== OUT && !file.startsWith(OUT + sep)) { response.writeHead(403).end(); return; }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { response.writeHead(404).end(); return; }
  response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`;

const profile = mkdtempSync(join(tmpdir(), 'maaya-shots-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(done => setTimeout(done, ms));
const portFile = join(profile, 'DevToolsActivePort');
for (let i = 0; i < 100 && !existsSync(portFile); i += 1) await sleep(200);
await sleep(500);
const port = readFileSync(portFile, 'utf8').split('\n')[0];
const target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(item => item.type === 'page');

const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });
let id = 0;
const waiting = new Map();
socket.onmessage = event => {
  const message = JSON.parse(event.data);
  const entry = waiting.get(message.id);
  if (!entry) return;
  waiting.delete(message.id);
  if (message.error) entry.fail(new Error(message.error.message)); else entry.done(message.result);
};
const send = (method, params = {}) => new Promise((done, fail) => { id += 1; waiting.set(id, { done, fail }); socket.send(JSON.stringify({ id, method, params })); });
const run = async expression => {
  const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
  return result.value;
};
/** Wait for the page to show something, so a slow load fails loudly instead of being photographed. */
const until = async (expression, what) => {
  for (let i = 0; i < 60; i += 1) { if (await run(expression)) return; await sleep(250); }
  throw new Error(`Timed out waiting for ${what}`);
};

const setValue = (selector, value, event) => `(() => { const el = document.querySelector(${JSON.stringify(selector)});
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, ${JSON.stringify(value)});
  el.dispatchEvent(new Event(${JSON.stringify(event)}, { bubbles: true })); })()`;
const show = view => `(() => { history.pushState(null, '', ${JSON.stringify(view)}); dispatchEvent(new PopStateEvent('popstate')); const stage = document.getElementById('content'); if (stage) stage.scrollTop = 0; })()`;

const DEVICES = [{ name: 'play', width: 360, height: 640 }, { name: 'iphone-69', width: 440, height: 956 }];
const PLACE_ASK = { en: 'pharmacy near me', ar: 'صيدلية قريبة مني' };

async function shoot(file) {
  await run('document.fonts.ready.then(() => true)');
  // The "More below" cue floats over the content and hid buttons in the pictures.
  await run("document.querySelectorAll('.more-below').forEach(el => { el.style.display = 'none'; })");
  await sleep(700);
  const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
  writeFileSync(file, Buffer.from(data, 'base64'));
  console.log(file);
}

async function open(language) {
  await send('Page.navigate', { url: 'about:blank' });
  await send('Page.navigate', { url: `${origin}/` });
  await until("document.readyState === 'complete' && !!document.querySelector('.language-picker select')", 'the first screen');
  // A new install opens on the sign-up page. The pictures show the app as someone who pressed "Look around first".
  await run("localStorage.clear(); localStorage.setItem('maaya.welcome.v1', 'seen'); true");
  await send('Page.navigate', { url: `${origin}/` });
  await until("document.readyState === 'complete' && !!document.querySelector('main textarea')", 'the home screen');
  await sleep(500);
  await run(setValue('.language-picker select', language, 'change'));
  await until(`document.querySelector('main.app').lang === '${language}'`, 'the language');
}

await send('Page.enable');
mkdirSync('store/screenshots', { recursive: true });
try {
  for (const device of DEVICES) {
    await send('Emulation.setDeviceMetricsOverride', { width: device.width, height: device.height, deviceScaleFactor: 3, mobile: true });
    for (const language of ['en', 'ar']) {
      const file = name => `store/screenshots/${device.name}-${language}-${name}.jpg`;

      await open(language);
      await shoot(file('1-home'));

      await run(show('#help'));
      await until("!!document.querySelector('#browse .btn.on-dark')", 'the help screen');
      await run("document.querySelector('#browse').scrollIntoView(); document.getElementById('app').scrollTop -= 12");
      await shoot(file('2-topics'));

      await run("document.querySelectorAll('#browse .check-line input').forEach(box => box.click())");
      await sleep(300);
      await run("document.querySelector('#browse .btn.on-dark').click()");
      await until("document.querySelectorAll('section.source ol li').length > 1", 'the sourced steps');
      await sleep(800);
      await run("document.querySelector('section.source').scrollIntoView(); document.getElementById('app').scrollTop -= 12");
      await shoot(file('3-steps'));

      await open(language);
      await run(setValue('main textarea', PLACE_ASK[language], 'input'));
      await run("document.querySelector('main textarea').closest('form').requestSubmit()");
      await until("document.querySelectorAll('li.place').length > 3", 'the places list');
      await until("document.querySelectorAll('.leaflet-tile-loaded').length > 3", 'the map');
      await run("document.querySelector('.places-map-wrap').scrollIntoView(); document.getElementById('app').scrollTop -= 14");
      await sleep(1500);
      await shoot(file('4-map'));
    }
  }

  await send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 500, deviceScaleFactor: 1, mobile: false });
  const mark = readFileSync('public/maaya-mark.svg').toString('base64');
  const page = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+Bhaijaan+2:wght@600;800&display=block">
    <style>html,body{margin:0;width:1024px;height:500px;background:#FEF9EF;color:#371144;font-family:'Baloo Bhaijaan 2',sans-serif}
    body{display:flex;align-items:center;justify-content:center;gap:56px}img{width:300px}h1{margin:0;font-size:92px;line-height:1.1}
    p{margin:8px 0 0;font-size:32px;font-weight:600;color:#782679}</style>
    <img src="data:image/svg+xml;base64,${mark}" alt=""><div><h1>ma’aya<span style="color:#F36C51">.</span></h1><p dir="rtl">معايا، خطوة بخطوة في مصر</p><p>Egypt, step by step</p></div>`;
  await send('Page.navigate', { url: `data:text/html;base64,${Buffer.from(page).toString('base64')}` });
  await until("document.readyState === 'complete' && document.images[0].complete", 'the feature graphic');
  await shoot('store/feature-graphic.jpg');
} finally {
  socket.close();
  chrome.kill();
  server.close();
}
