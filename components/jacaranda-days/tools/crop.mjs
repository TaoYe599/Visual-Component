import path from 'node:path';
import {createRequire} from 'node:module';
const DEPS = 'E:/Projects/Visual-Component/Skills/teardown/node_modules';
const {chromium} = createRequire(path.join(DEPS, 'x.js'))('playwright');
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'],
});
const page = await browser.newPage({viewport: {width: 1440, height: 900}, deviceScaleFactor: 2});
await page.goto('file:///E:/Projects/Visual-Component/components/jacaranda-days/jacaranda-days.html', {waitUntil: 'load'});
await page.waitForFunction(() => window.__APP && window.__APP.ready, null, {timeout: 30000});
await page.waitForTimeout(2200);
// args: name x y w h
const [, , name, x, y, w, h] = process.argv;
await page.screenshot({
  path: `E:/Projects/Visual-Component/components/jacaranda-days/shots/${name || 'crop'}.png`,
  clip: {x: +x || 430, y: +y || 40, width: +w || 520, height: +h || 330},
});
await browser.close();
