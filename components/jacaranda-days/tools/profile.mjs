// Compare Chrome's own task/style metrics for a mood tween vs idle time.
import {createRequire} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';
import path from 'node:path';

const require = createRequire(path.join(process.cwd(), '..', '..', 'Skills', 'teardown', 'package.json'));
const {chromium} = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const file = pathToFileURL(path.join(here, '..', 'jacaranda-days.html')).href;

const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--use-angle=d3d11', '--force_high_performance_gpu', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({viewport: {width: 1440, height: 900}, deviceScaleFactor: 1});
const client = await page.context().newCDPSession(page);
await client.send('Performance.enable');
await page.goto(file);
await page.waitForFunction('window.__APP && window.__APP.ready', null, {timeout: 60000});
await page.waitForTimeout(1500);

const read = async () => {
  const {metrics} = await client.send('Performance.getMetrics');
  return Object.fromEntries(metrics.filter((m) => ['TaskDuration', 'ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration', 'JSHeapUsedSize', 'Frames'].includes(m.name)).map((m) => [m.name, m.value]));
};
const diff = (a, b) => Object.fromEntries(Object.keys(b).map((k) => [k, +(b[k] - a[k]).toFixed(3)]));

const idle0 = await read();
await page.waitForTimeout(2000);
const idle1 = await read();
console.log('idle 2s', diff(idle0, idle1));

const t0 = await read();
await page.evaluate(() => window.__APP.setMood('night'));
await page.waitForTimeout(2000);
const t1 = await read();
console.log('tween 2s', diff(t0, t1));

await page.waitForTimeout(1500);
const s0 = await read();
await page.waitForTimeout(2000);
const s1 = await read();
console.log('night idle', diff(s0, s1));
await browser.close();
