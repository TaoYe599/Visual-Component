import path from 'node:path';
import {createRequire} from 'node:module';
const DEPS = 'E:/Projects/Visual-Component/Skills/teardown/node_modules';
const {chromium} = createRequire(path.join(DEPS,'x.js'))('playwright');
const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu-rasterization']});
const page = await browser.newPage({viewport:{width:1440,height:900}});
page.on('pageerror', e => console.log('PAGEERROR', e.message));
await page.goto('file:///E:/Projects/Visual-Component/components/jacaranda-days/jacaranda-days.html', {waitUntil:'load'});
await page.waitForFunction(() => window.__APP && window.__APP.ready, null, {timeout:120000});
await page.waitForTimeout(2000);
const cams = [
  ['a', {theta:0.72, phi:1.29, radius:40, target:[-2.2,3.4,0.4]}],
  ['b', {theta:0.62, phi:1.26, radius:38, target:[-2.8,3.6,0.0]}],
  ['c', {theta:0.85, phi:1.31, radius:42, target:[-2.0,3.2,0.8]}],
];
for (const [name, v] of cams) {
  await page.evaluate((v) => {
    Object.assign(window.__APP.rig.views.overview, v);
    window.__APP.setView('overview', {instant:true});
  }, v);
  await page.waitForTimeout(1200);
  await page.screenshot({path:`E:/Projects/Visual-Component/components/jacaranda-days/shots/cam-${name}.png`});
  console.log('shot', name);
}
await browser.close();
