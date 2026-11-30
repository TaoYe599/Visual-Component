import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root=path.dirname(fileURLToPath(import.meta.url));
const require=createRequire(path.resolve(root,'../../Skills/teardown/node_modules/package.json'));
const {chromium}=require('playwright');
console.log('Launching isolated browser for visibility checks');
const browser=await chromium.launch({executablePath:process.env.COCKPIT_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,timeout:15000,args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:1});
const errors=[],requests=[],checks=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
const file=pathToFileURL(path.join(root,'yu7-cockpit.html')).href;
const settle=()=>page.waitForTimeout(1200);
const info=()=>page.evaluate(()=>SIM.inspect());
async function allVisible(name){const s=await info();assert.equal(s.visible,s.parts);assert.equal(s.context,true);assert.equal(s.isolate,false);assert(s.items.every(p=>p.visible));assert.match(await page.locator('#visibleCount').innerText(),/264 \/ 264/);checks.push(name);}
async function framing(){
 const bounds=await page.evaluate(()=>{
  const out={minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity};SIM.scene.updateMatrixWorld(true);SIM.camera.updateMatrixWorld(true);
  SIM.scene.traverse(o=>{if(!o.isMesh||!o.visible||!o.userData.owner)return;let b;if(o.isInstancedMesh){o.computeBoundingBox();b=o.boundingBox}else{o.geometry.computeBoundingBox();b=o.geometry.boundingBox}
   for(const x of[b.min.x,b.max.x])for(const y of[b.min.y,b.max.y])for(const z of[b.min.z,b.max.z]){const v=SIM.camera.position.clone().set(x,y,z).applyMatrix4(o.matrixWorld).project(SIM.camera);out.minX=Math.min(out.minX,v.x);out.maxX=Math.max(out.maxX,v.x);out.minY=Math.min(out.minY,v.y);out.maxY=Math.max(out.maxY,v.y)}
  });return out;
 });
 assert(bounds.minX>-.99&&bounds.maxX<.99&&bounds.minY>-.99&&bounds.maxY<.99,JSON.stringify(bounds));return bounds;
}
try{
 console.log('Opening offline HTML');await page.goto(file,{timeout:20000});await page.waitForFunction(()=>window.SIM?.inspect().renderer,null,{timeout:15000});await settle();console.log('Offline renderer ready');
 assert(await page.locator('#showAllBtn').isVisible());assert.equal((await info()).context,true);
 await page.locator('#showAllBtn').click();await settle();await allVisible('one click reveals every part including seats and windscreen');const desktopBounds=await framing();
 await page.waitForTimeout(1700);await page.screenshot({path:path.join(root,'evidence/11-show-all.png')});
 await page.locator('[data-visibility="seatL"]').click();assert((await info()).visible<264);assert(!((await page.locator('#visibleCount').innerText()).startsWith('264')));
 await page.evaluate(()=>SIM.select('computer'));await page.locator('#isolateBtn').click();await page.locator('#search').fill('CAN');await page.locator('#showAllBtn').click();await settle();await allVisible('restores hidden parents/children, exits isolation and clears filtering');assert.equal(await page.locator('#search').inputValue(),'');
 await page.locator('[data-mode="explode"]').click();await page.locator('#showAllBtn').click();await settle();await allVisible('works during explosion animation');assert.equal((await info()).explosion,1);const explodedBounds=await framing();await page.waitForTimeout(1700);await page.screenshot({path:path.join(root,'evidence/12-show-all-exploded.png')});
 await page.locator('#showAllBtn').focus();await page.keyboard.press('Enter');await settle();await allVisible('repeat clicks and keyboard activation keep all parts visible');
 await page.locator('#contextToggle').uncheck();assert((await info()).visible<264);assert(!(await page.locator('#showAllBtn').getAttribute('class')).includes('all-visible'));checks.push('count and button state synchronize with old context toggle');
 await page.setViewportSize({width:390,height:844});await page.reload();await page.waitForFunction(()=>window.SIM?.inspect().renderer);await settle();const btn=await page.locator('#showAllBtn').boundingBox();assert(btn.x>=0&&btn.x+btn.width<=390&&btn.y<250);
 await page.locator('#showAllBtn').click();await settle();await allVisible('mobile button is discoverable without a drawer');const mobileBounds=await framing();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.waitForTimeout(1700);await page.screenshot({path:path.join(root,'evidence/13-show-all-mobile.png')});
 await page.locator('#themeBtn').click();await page.waitForTimeout(350);assert(await page.locator('#showAllBtn').isVisible());checks.push('white-model theme retains visible button');
 await page.locator('#resetBtn').click();await settle();assert.equal((await info()).context,true);assert.equal((await info()).visible,264);checks.push('reset restores full cabin and correct count');
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 fs.writeFileSync(path.join(root,'evidence/show-all-verification.json'),JSON.stringify({date:'2026-11-30',checks,errors,externalRequests:requests,desktopBounds,explodedBounds,mobileBounds},null,2));console.log(JSON.stringify({checks,errors,externalRequests:requests,desktopBounds,explodedBounds,mobileBounds},null,2));
}finally{await browser.close()}

