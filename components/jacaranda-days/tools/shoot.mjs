#!/usr/bin/env node
// Playwright QA: renders the built diorama and captures the main states.
//   node tools/shoot.mjs            (all shots)
//   node tools/shoot.mjs day edit   (only named states)
import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(HERE);
const REPO = path.resolve(ROOT, '../..');
const DEPS = path.join(REPO, 'Skills/teardown/node_modules');
const {chromium} = createRequire(path.join(DEPS, 'x.js'))('playwright');
const OUT = path.join(ROOT, 'shots');
fs.mkdirSync(OUT, {recursive: true});

const FILE = 'file:///' + path.join(ROOT, 'jacaranda-days.html').replace(/\\/g, '/');
const want = process.argv.slice(2);
const pick = (n) => !want.length || want.includes(n);

const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const args = [
  '--use-angle=d3d11',
  '--force_high_performance_gpu',
  '--ignore-gpu-blocklist',
  '--enable-gpu-rasterization',
  '--enable-webgl',
  '--disable-features=CalculateNativeWinOcclusion',
];

const logs = [];
const browser = await chromium.launch({executablePath: chrome, args});

async function shoot(page, name) {
  await page.screenshot({path: path.join(OUT, `${name}.png`), animations: 'disabled'});
  console.log('shot', name);
}

async function open(opts = {}) {
  const page = await browser.newPage({
    viewport: opts.viewport || {width: 1440, height: 900},
    deviceScaleFactor: opts.dpr || 1,
    isMobile: !!opts.mobile,
    hasTouch: !!opts.mobile,
  });
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`);
  });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  const query = opts.query ? `${opts.query}&quality=1` : 'quality=1';
  await page.goto(`${FILE}?${query}`, {waitUntil: 'load'});
  await page.waitForFunction(() => window.__APP && window.__APP.ready, null, {timeout: 120000});
  await page.waitForTimeout(opts.wait ?? 2400);
  return page;
}

const desktop = await open();

if (pick('day')) {
  await desktop.evaluate(() => window.__APP.setMood('day', true));
  await desktop.waitForTimeout(1400);
  await shoot(desktop, 'day');
}

if (pick('golden')) {
  await desktop.evaluate(() => window.__APP.setMood('golden', true));
  await desktop.waitForTimeout(1800);
  await shoot(desktop, 'golden');
}

if (pick('night')) {
  await desktop.evaluate(() => window.__APP.setMood('night', true));
  await desktop.waitForTimeout(2000);
  await shoot(desktop, 'night');
}

if (pick('bench')) {
  await desktop.evaluate(() => window.__APP.setMood('golden', true));
  await desktop.evaluate(() => window.__APP.setView('bench'));
  await desktop.waitForTimeout(2200);
  await shoot(desktop, 'bench');
}

if (pick('harbour')) {
  await desktop.evaluate(() => {
    window.__APP.setMood('golden', true);
    window.__APP.openHarbour();
  });
  await desktop.waitForTimeout(2600);
  await shoot(desktop, 'harbour');
  await desktop.mouse.move(1080, 300);
  await desktop.waitForTimeout(500);
  await shoot(desktop, 'harbour-parallax');
  await desktop.evaluate(() => window.__APP.closeOverlays());
  await desktop.waitForTimeout(1600);
}

if (pick('edit')) {
  await desktop.evaluate(() => {
    window.__APP.setMood('night', true);
    window.__APP.openEdit(0);
  });
  await desktop.waitForTimeout(2600);
  await shoot(desktop, 'edit-1');
  if (pick('edit2')) {
    await desktop.evaluate(() => window.__APP.openEdit(1));
    await desktop.waitForTimeout(900);
    await shoot(desktop, 'edit-2');
  }
  await desktop.evaluate(() => window.__APP.closeOverlays());
  await desktop.waitForTimeout(1600);
}

if (pick('overview2')) {
  await desktop.evaluate(() => window.__APP.setMood('day', true));
  await desktop.evaluate(() => window.__APP.setView('overview', {instant: true}));
  await desktop.waitForTimeout(1200);
  await shoot(desktop, 'day-2');
}

const stats = await desktop.evaluate(() => window.__APP.stats());
console.log('stats', stats);
await desktop.close();

if (pick('mobile')) {
  const m = await open({viewport: {width: 390, height: 844}, dpr: 2, mobile: true, wait: 2600});
  await shoot(m, 'mobile-day');
  await m.evaluate(() => window.__APP.setMood('night', true));
  await m.waitForTimeout(1800);
  await shoot(m, 'mobile-night');
  await m.evaluate(() => window.__APP.openEdit(0));
  await m.waitForTimeout(2200);
  await shoot(m, 'mobile-edit');
  await m.close();
}

await browser.close();
if (logs.length) {
  console.log('\nCONSOLE:');
  for (const l of [...new Set(logs)].slice(0, 40)) console.log(' ', l);
} else {
  console.log('\nCONSOLE: clean');
}
