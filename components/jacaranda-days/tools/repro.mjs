// Reproduce the reported black screen when switching moods through the UI,
// then confirm the page returns to daylight and the overlays still open.
import {createRequire} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';
import path from 'node:path';

const require = createRequire(path.join(process.cwd(), '..', '..', 'Skills', 'teardown', 'package.json'));
const {chromium} = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const file = pathToFileURL(path.join(here, '..', 'jacaranda-days.html')).href;
const shot = (name) => path.join(here, '..', 'shots', name);

const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--use-angle=d3d11', '--force_high_performance_gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'],
});
const page = await browser.newPage({viewport: {width: 1440, height: 900}, deviceScaleFactor: 1});
const logs = [];
page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
await page.goto(file);
await page.waitForFunction('window.__APP && window.__APP.ready', null, {timeout: 60000});
await page.waitForTimeout(1200);

const state = () => page.evaluate(() => {
  const a = window.__APP;
  const v = a.theme.values;
  const nums = ['sunI', 'hemiI', 'exposure', 'bloom', 'moon', 'stars', 'street', 'window', 'pendant', 'goose'];
  return {
    mood: a.theme.mood,
    bodyMood: document.body.dataset.mood,
    transitioning: a.theme.transitioning,
    sunI: v.sunI, exposure: v.exposure, bloom: v.bloom, street: v.street,
    finite: nums.every((k) => Number.isFinite(v[k])) && Number.isFinite(a.renderer.getClearAlpha()),
    stats: a.stats(),
  };
});

console.log('day', await state());
await page.screenshot({path: shot('repro-0-day.png')});

await page.click('[data-mood="night"]');
await page.waitForTimeout(1800);
console.log('night', await state());
await page.screenshot({path: shot('repro-1-night.png')});

await page.click('[data-mood="day"]');
await page.waitForTimeout(1800);
console.log('back to day', await state());
await page.screenshot({path: shot('repro-2-day.png')});

await page.click('[data-story="harbour"]');
await page.waitForTimeout(1800);
console.log('harbour open', await page.evaluate(() => ({
  current: window.__APP.overlays.current(),
  body: document.body.dataset.overlay,
})));
await page.screenshot({path: shot('repro-3-harbour.png')});
await page.keyboard.press('Escape');
await page.waitForTimeout(600);

await page.click('[data-story="edit"]');
await page.waitForTimeout(1800);
console.log('edit open', await page.evaluate(() => ({
  current: window.__APP.overlays.current(),
  page: window.__APP.overlays.page(),
  body: document.body.dataset.overlay,
})));
await page.keyboard.press('Escape');
await page.waitForTimeout(1500);
await page.click('[data-view="bench"]');
await page.waitForTimeout(1800);
await page.screenshot({path: shot('repro-4-edit-bench.png')});
console.log('bench view', await page.evaluate(() => ({
  mode: window.__APP.rig.mode,
  overlay: window.__APP.overlays.current(),
  body: document.body.dataset.overlay,
})));

console.log(logs.length ? logs.slice(-30) : 'console clean');
await browser.close();

