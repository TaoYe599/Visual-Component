import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const output = path.join(root, 'design');
await mkdir(output, { recursive: true });
const target = (await (await fetch('http://127.0.0.1:9333/json/list')).json()).find((item) => item.type === 'page');
if (!target) throw new Error('No Chrome page target');
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});
let id = 0;
const pending = new Map();
const errors = [];
const requests = [];
socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (message.id) {
    const task = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) task.reject(new Error(message.error.message));
    else task.resolve(message.result);
  }
  if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') errors.push(message.params.entry.text);
  if (message.method === 'Network.requestWillBeSent') requests.push(message.params.request.url);
});
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const messageId = ++id;
  pending.set(messageId, { resolve, reject });
  socket.send(JSON.stringify({ id: messageId, method, params }));
});
const evaluate = async (expression) => {
  const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
};
const waitFor = async (expression, timeout = 45000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await evaluate(expression)) return;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`Timed out: ${expression}`);
};
const screenshot = async (name) => {
  const result = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  await writeFile(path.join(output, name), Buffer.from(result.data, 'base64'));
};
const click = async (selector) => {
  await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  await new Promise((resolve) => setTimeout(resolve, 100));
};
const report = [];
const check = async (name, condition, evidence = '') => {
  const detail = String(evidence).slice(0, 500);
  report.push({ name, pass: Boolean(condition), evidence: detail });
  if (!condition) throw new Error(`FAIL ${name}: ${detail}`);
};

await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'http://127.0.0.1:4187/' });
await waitFor(`document.querySelector('#loading-screen')?.classList.contains('done')`, 90000);
await new Promise((resolve) => setTimeout(resolve, 3000));
check('initial load', await evaluate(`Boolean(document.querySelector('canvas')) && document.querySelector('#webgl-fallback').hidden`), await evaluate(`document.querySelector('#fps-value').textContent`));
check('21 modeled units', await evaluate(`document.querySelectorAll('.unit-item').length === 21`), await evaluate(`document.querySelectorAll('.unit-item').length`));
check('9 process stages', await evaluate(`document.querySelectorAll('.process-stage').length === 9`));
await screenshot('test-desktop-overview.png');
await click('#world-labels [data-unit="UTIL-1201"]');
check('world label selection', await evaluate(`document.querySelector('#detail-code').textContent === 'UTIL-1201'`));
const canvasPick = await evaluate(`(() => {
  const canvas = document.querySelector('canvas');
  for (const [x, y] of [[720, 430], [800, 400], [650, 360], [850, 480], [600, 420], [950, 420], [700, 300], [900, 300]]) {
    canvas.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, pointerId: 1, bubbles: true }));
    canvas.dispatchEvent(new PointerEvent('pointerup', { clientX: x, clientY: y, pointerId: 1, bubbles: true }));
    if (document.querySelector('#detail-code').textContent !== 'UTIL-1201') return document.querySelector('#detail-code').textContent;
  }
  return '';
})()`);
check('canvas equipment picking', Boolean(canvasPick), canvasPick);
await click('#reset-view-button');
await new Promise((resolve) => setTimeout(resolve, 1400));
const labelBeforeOrbit = await evaluate(`document.querySelector('#world-labels [data-unit="CDU-201"]').getAttribute('style')`);
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 740, y: 420, button: 'left', clickCount: 1 });
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 825, y: 445, button: 'left', buttons: 1 });
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 825, y: 445, button: 'left', clickCount: 1 });
await new Promise((resolve) => setTimeout(resolve, 800));
const labelAfterOrbit = await evaluate(`document.querySelector('#world-labels [data-unit="CDU-201"]').getAttribute('style')`);
check('drag orbit', labelBeforeOrbit !== labelAfterOrbit);
await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 740, y: 420, deltaX: 0, deltaY: -320 });
await new Promise((resolve) => setTimeout(resolve, 800));
const labelAfterZoom = await evaluate(`document.querySelector('#world-labels [data-unit="CDU-201"]').getAttribute('style')`);
check('wheel zoom', labelAfterZoom !== labelAfterOrbit);
await click('#reset-view-button');
await new Promise((resolve) => setTimeout(resolve, 1400));

await evaluate(`(() => { const input = document.querySelector('#unit-search'); input.value = '催化裂化'; input.dispatchEvent(new Event('input', { bubbles: true })); })()`);
await click('#unit-list [data-unit="FCC-301"]');
check('directory search and selection', await evaluate(`document.querySelector('#detail-code').textContent === 'FCC-301'`));
await click('[data-detail-tab="process"]');
check('process detail', await evaluate(`document.querySelector('#detail-body').textContent.includes('追踪此装置')`));
await click('[data-trace-unit="FCC-301"]');
check('trace route', await evaluate(`document.querySelector('#app').dataset.view === 'process'`));
await click('[data-view="equipment"]');
await click('[data-detail-tab="parts"]');
const parts = await evaluate(`document.querySelectorAll('.part-item').length`);
check('part list', parts > 3, parts);
await click('.part-item');
await new Promise((resolve) => setTimeout(resolve, 1600));
check('part explosion', await evaluate(`document.querySelector('#explode-button').classList.contains('active')`));
await screenshot('test-desktop-exploded.png');
await click('#xray-button');
check('x-ray mode', await evaluate(`document.querySelector('#xray-button').classList.contains('active')`));
await screenshot('test-desktop-xray.png');
await click('#xray-button');
await click('#reset-view-button');
await click('[data-stage="steam-cracking"]');
check('process stage filter', await evaluate(`document.querySelector('[data-stage="steam-cracking"]').classList.contains('active')`));
await screenshot('test-desktop-process.png');
await click('#reset-view-button');
await click('#autorotate-button');
check('auto orbit', await evaluate(`document.querySelector('#autorotate-button').classList.contains('active')`));
await click('#autorotate-button');
await click('#flow-button');
check('flow visibility toggle', await evaluate(`!document.querySelector('#flow-button').classList.contains('active')`));
await click('#flow-button');
await evaluate(`(() => { const slider = document.querySelector('#load-slider'); slider.value = 110; slider.dispatchEvent(new Event('input', { bubbles: true })); })()`);
check('load slider telemetry', (await evaluate(`document.querySelector('#kpi-feed').textContent`)).includes('132'));
await evaluate(`(() => { const slider = document.querySelector('#speed-slider'); slider.value = 2.2; slider.dispatchEvent(new Event('input', { bubbles: true })); })()`);
check('speed slider', (await evaluate(`document.querySelector('#speed-value').textContent`)) === '2.2×');
await click('#theme-toggle');
check('day theme', await evaluate(`document.body.classList.contains('day-theme')`));
await screenshot('test-desktop-day.png');
await click('#theme-toggle');
await click('[data-view="insights"]');
check('mass balance panel', await evaluate(`!document.querySelector('#insights-panel').hidden && document.querySelectorAll('.product-row').length === 9`));
await screenshot('test-desktop-insights.png');
await click('#dock-info');
check('references modal', await evaluate(`!document.querySelector('#about-modal').hidden && document.querySelectorAll('#source-list a').length === 9`));
await click('#about-close');
await click('[data-view="overview"]');
await click('#tour-button');
await click('[data-tour]');
await new Promise((resolve) => setTimeout(resolve, 2200));
check('HTN guided tour', await evaluate(`!document.querySelector('#tour-panel').hidden`));
const tourTitle = await evaluate(`document.querySelector('#tour-title').textContent`);
await screenshot('test-desktop-tour.png');
await click('#tour-next');
await new Promise((resolve) => setTimeout(resolve, 1200));
check('HTN next step', (await evaluate(`document.querySelector('#tour-progress-text').textContent`)).includes('2'));
check('HTN step content', (await evaluate(`document.querySelector('#tour-title').textContent`)).includes('电脱盐'));
await click('#tour-close');

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await new Promise((resolve) => setTimeout(resolve, 1600));
await click('#mobile-menu-button');
check('mobile navigation drawer', await evaluate(`document.querySelector('#navigation-panel').classList.contains('open')`));
await screenshot('test-mobile-navigation.png');
await evaluate(`(() => { const input = document.querySelector('#unit-search'); input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true })); })()`);
await click('#unit-list [data-unit="CRACK-801"]');
await new Promise((resolve) => setTimeout(resolve, 500));
check('mobile device detail', await evaluate(`!document.querySelector('#detail-panel').classList.contains('closed') && getComputedStyle(document.querySelector('#detail-panel')).opacity === '1'`));
await screenshot('test-mobile-detail.png');
await click('#detail-close');
await click('#mobile-menu-button');

requests.length = 0;
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: pathToFileURL(path.resolve('index.html')).href });
await waitFor(`document.querySelector('#loading-screen')?.classList.contains('done')`, 90000);
await new Promise((resolve) => setTimeout(resolve, 2200));
check('offline file load', await evaluate(`document.querySelectorAll('.unit-item').length === 21 && document.querySelector('#webgl-fallback').hidden`));
check('offline external requests', requests.every((url) => url.startsWith('file:') || url.startsWith('data:') || url.startsWith('blob:')), requests.join('\n'));
await click('#reset-view-button');
await evaluate(`(() => {
  for (const [selector, value] of [['#load-slider', '100'], ['#speed-slider', '1']]) {
    const slider = document.querySelector(selector);
    slider.value = value;
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  }
})()`);
await new Promise((resolve) => setTimeout(resolve, 1400));
await screenshot('final-offline-overview.png');

errors.length = 0;
const fallbackScript = await send('Page.addScriptToEvaluateOnNewDocument', {
  source: `const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      if (String(type).includes('webgl')) return null;
      return original.call(this, type, ...args);
    };`
});
await send('Page.navigate', { url: pathToFileURL(path.resolve('index.html')).href });
await waitFor(`!document.querySelector('#webgl-fallback').hidden`, 30000);
check('WebGL fallback artwork', await evaluate(`document.querySelector('#fallback-concept').naturalWidth > 0 && getComputedStyle(document.querySelector('#webgl-fallback')).backgroundImage.includes('data:image/webp')`));
await screenshot('final-fallback.png');
await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: fallbackScript.identifier });

const summary = {
  passed: report.filter((item) => item.pass).length,
  total: report.length,
  report,
  runtimeErrors: errors.filter((error) => !error.includes('Error creating WebGL context')),
  externalRequests: requests.filter((url) => !url.startsWith('http://127.0.0.1:4187/') && !url.startsWith('file:') && !url.startsWith('data:') && !url.startsWith('blob:')).map((url) => url.slice(0, 200)),
  tourTitle
};
await writeFile(path.join(output, 'smoke-report.json'), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
socket.close();
