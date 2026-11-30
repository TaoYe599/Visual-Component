import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
const require = createRequire(import.meta.url);

const root = path.resolve(import.meta.dirname, '..');
const REPO = path.resolve(root, '../..');
const DEPS = path.join(REPO, 'Skills/teardown/node_modules');
const { chromium } = require(path.join(DEPS, 'playwright'));

const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--use-angle=d3d11', '--force_high_performance_gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto('file:///' + path.join(root, 'jacaranda-days.html').replace(/\\/g, '/') + '?quality=1');
await page.waitForFunction('window.__APP && window.__APP.ready', null, { timeout: 60000 });
await page.waitForTimeout(1200);

// click through the real mood buttons, with quick interruptions
for (const mood of ['golden', 'night', 'day', 'night']) {
  await page.click(`[data-mood="${mood}"]`);
  await page.waitForTimeout(380);
}
await page.waitForTimeout(1800);
const state = await page.evaluate(() => ({
  mood: window.__APP.theme.mood,
  transitioning: window.__APP.theme.transitioning,
  post: window.__APP.composer._pixelRatio,
  stats: window.__APP.stats(),
  bloom: window.__APP.composer.passes[1].strength,
  clear: (() => {
    const c = { r: 0, g: 0, b: 0, copy(o) { this.r = o.r; this.g = o.g; this.b = o.b; return this; } };
    window.__APP.renderer.getClearColor(c);
    return [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
  })(),
}));
fs.writeFileSync(path.join(root, 'shots', 'mood-ui-final.png'), await page.screenshot());
await page.click('[data-mood="day"]');
await page.waitForTimeout(1900);
const back = await page.evaluate(() => ({
  mood: window.__APP.theme.mood,
  post: window.__APP.composer._pixelRatio,
  bloom: window.__APP.composer.passes[1].strength,
  stats: window.__APP.stats(),
}));
fs.writeFileSync(path.join(root, 'shots', 'mood-ui-day.png'), await page.screenshot());
console.log(JSON.stringify({ errors, state, back }, null, 2));
await browser.close();
