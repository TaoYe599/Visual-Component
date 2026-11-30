// Frame-rate probe used to keep the diorama smooth.
//   node tools/perf.mjs [deviceScaleFactor] [seconds]
import {createRequire} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';
import path from 'node:path';

const require = createRequire(path.join(process.cwd(), '..', '..', 'Skills', 'teardown', 'package.json'));
const {chromium} = require('playwright');

const here = path.dirname(fileURLToPath(import.meta.url));
const file = pathToFileURL(path.join(here, '..', 'jacaranda-days.html')).href;
const dsf = Number(process.argv[2] || 2);
const seconds = Number(process.argv[3] || 5);
const width = Number(process.argv[4] || 1440);
const height = Number(process.argv[5] || 900);

const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: [
    '--use-angle=d3d11',
    '--force_high_performance_gpu',
    '--ignore-gpu-blocklist',
    '--enable-gpu-rasterization',
  ],
});
const page = await browser.newPage({viewport: {width, height}, deviceScaleFactor: dsf});
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
const bootStart = Date.now();
await page.goto(file + (process.argv[7] ? `?${process.argv[7]}` : ''));
await page.waitForFunction('window.__APP && window.__APP.ready', null, {timeout: 60000});
console.log(`boot ${Date.now() - bootStart}ms`);
await page.waitForTimeout(1500);
if (process.argv[6] === 'noshadow') {
  await page.evaluate(() => {
    window.__APP.renderer.shadowMap.enabled = false;
  });
  await page.waitForTimeout(400);
}
if (process.argv[6] === 'nograin') {
  await page.evaluate(() => {
    document.querySelectorAll('.grain, .vignette').forEach((el) => { el.style.display = 'none'; });
  });
  await page.waitForTimeout(400);
} else if (process.argv[6] === 'alllights') {
  await page.evaluate(() => {
    window.__APP.scene.traverse((o) => {
      if (o.isLight) o.visible = true;
    });
  });
  await page.waitForTimeout(600);
} else if (process.argv[6] === 'overlay') {
  await page.evaluate(() => window.__APP.openHarbour());
  await page.waitForTimeout(2200);
} else if (process.argv[6] === 'orbit') {
  await page.evaluate(() => window.__APP.setView('orbit'));
  await page.waitForTimeout(2200);
} else if (process.argv[6] === 'tween' || process.argv[6] === 'tween-nocss' || process.argv[6] === 'tween-noshadow' || process.argv[6] === 'tween-noupdate') {
  if (process.argv[6] === 'tween-nocss') {
    await page.evaluate(() => {
      const st = document.documentElement.style;
      st.setProperty = () => {};
    });
  }
  if (process.argv[6] === 'tween-noshadow') {
    await page.evaluate(() => {
      window.__APP.renderer.shadowMap.enabled = false;
    });
  }
  if (process.argv[6] === 'tween-noupdate') {
    await page.evaluate(() => {
      window.__APP.theme.update = () => {};
    });
  }
  await page.evaluate(() => window.__APP.setMood('night'));
} else if (process.argv[6] === 'night-instant') {
  await page.evaluate(() => window.__APP.setMood('night', true));
} else if (process.argv[6] === 'night-noshadow' || process.argv[6] === 'night-nobloom' || process.argv[6] === 'night-nomoon') {
  await page.evaluate((mode) => {
    window.__APP.setMood('night', true);
    if (mode === 'night-noshadow') window.__APP.renderer.shadowMap.enabled = false;
    if (mode === 'night-nobloom') window.__APP.composer.passes[1].strength = 0;
    if (mode === 'night-nomoon') {
      window.__APP.env.moonGroup.visible = false;
      window.__APP.env.stars.visible = false;
    }
  }, process.argv[6]);
}
const result = await page.evaluate(async (secs) => {
  const start = performance.now();
  let n = 0;
  let prev = start;
  const deltas = [];
  await new Promise((resolve) => {
    const tick = () => {
      const now = performance.now();
      if (n) deltas.push(now - prev);
      prev = now;
      n++;
      if (now - start < secs * 1000) requestAnimationFrame(tick);
      else resolve();
    };
    requestAnimationFrame(tick);
  });
  deltas.sort((a, b) => a - b);
  const at = (q) => +deltas[Math.min(deltas.length - 1, Math.floor(deltas.length * q))].toFixed(1);
  return {
    fps: +(n / ((performance.now() - start) / 1000)).toFixed(1),
    stats: window.__APP.stats(),
    drawing: [window.__APP.renderer.domElement.width, window.__APP.renderer.domElement.height],
    frame: {p50: at(0.5), p95: at(0.95), max: at(1)},
  };
}, seconds);
console.log(
  `DSF ${dsf} · ${result.drawing[0]}x${result.drawing[1]} · ${result.fps} fps`,
  `frame p50 ${result.frame.p50}ms / p95 ${result.frame.p95}ms / max ${result.frame.max}ms`,
  result.stats,
);
if (errors.length) console.log('CONSOLE ERRORS:', errors);
await browser.close();
