// Trace the mood tween to find why it stalls.
import {createRequire} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';
import path from 'node:path';

const require = createRequire(path.join(process.cwd(), '..', '..', 'Skills', 'teardown', 'package.json'));
const {chromium} = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const file = pathToFileURL(path.join(here, '..', 'jacaranda-days.html')).href + (process.argv[2] ? `?${process.argv[2]}` : '');
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({viewport: {width: 1200, height: 800}, deviceScaleFactor: 1});
page.on('pageerror', (e) => console.log('ERR', e.message));
await page.goto(file);
await page.waitForFunction('window.__APP && window.__APP.ready', null, {timeout: 60000});
await page.waitForTimeout(800);

const samples = await page.evaluate(async () => {
  const theme = window.__APP.theme;
  const out = [];
  window.__dts = [];
  const origUpdate = theme.update.bind(theme);
  // cannot replace the export's internal call; instead sample state + a rAF dt log
  let prev = performance.now();
  const dts = [];
  const tick = () => {
    const now = performance.now();
    dts.push(+(now - prev).toFixed(2));
    prev = now;
    if (dts.length < 90) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  window.__APP.setMood('night');
  for (let i = 0; i < 12; i++) {
    await new Promise((r) => setTimeout(r, 200));
    const v = theme.values;
    out.push({
      ms: i * 200,
      sunI: +v.sunI.toFixed(3),
      bloom: +v.bloom.toFixed(3),
      transition: theme.transitioning,
      r: +v.bg.r.toFixed(3),
      frameDt: dts.slice(-3),
    });
  }
  return out;
});
console.log(samples);
await page.screenshot({path: path.join(here, '..', 'shots', 'trace-night.png')});
await browser.close();
