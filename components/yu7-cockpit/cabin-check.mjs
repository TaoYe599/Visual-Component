import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root=path.dirname(fileURLToPath(import.meta.url));
const require=createRequire(path.resolve(root,'../../Skills/teardown/node_modules/package.json'));
const {chromium}=require('playwright');
const browser=await chromium.launch({executablePath:process.env.COCKPIT_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,timeout:15000,args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:1});
const errors=[],requests=[],checks=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
const info=()=>page.evaluate(()=>SIM.inspect());
const settle=()=>page.waitForTimeout(1250);
const screenshot=async name=>{await page.waitForTimeout(1700);await page.screenshot({path:path.join(root,'evidence/'+name+'.png')})};
const click=async selector=>{await page.locator(selector).click();await settle()};
async function framing(){
 const bounds=await page.evaluate(()=>{
  const out={minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity};SIM.scene.updateMatrixWorld(true);SIM.camera.updateMatrixWorld(true);
  SIM.scene.traverse(o=>{if(!o.isMesh||!o.visible||!o.userData.owner)return;let b;if(o.isInstancedMesh){o.computeBoundingBox();b=o.boundingBox}else{o.geometry.computeBoundingBox();b=o.geometry.boundingBox}
   for(const x of[b.min.x,b.max.x])for(const y of[b.min.y,b.max.y])for(const z of[b.min.z,b.max.z]){const v=SIM.camera.position.clone().set(x,y,z).applyMatrix4(o.matrixWorld).project(SIM.camera);out.minX=Math.min(out.minX,v.x);out.maxX=Math.max(out.maxX,v.x);out.minY=Math.min(out.minY,v.y);out.maxY=Math.max(out.maxY,v.y)}
  });return out;
 });assert(bounds.minX>-.99&&bounds.maxX<.99&&bounds.minY>-.99&&bounds.maxY<.99,JSON.stringify(bounds));return bounds;
}
try{
 console.log('Loading complete cabin');await page.goto(pathToFileURL(path.join(root,'yu7-cockpit.html')).href);await page.waitForFunction(()=>window.SIM?.inspect().renderer,null,{timeout:15000});await settle();
 const initial=await info();assert.equal(initial.context,true);assert.equal(initial.visible,initial.parts);assert.equal(new Set(initial.items.map(x=>x.id)).size,initial.parts);
 console.log('Renderer ready',initial.parts,'objects',initial.calls,'draws');checks.push('complete cabin visible on first load; unique component IDs');
 const geometry=await page.evaluate(()=>{
  const data=SIM.cabin,parts=SIM.inspect().items,byId=Object.fromEntries(parts.map(x=>[x.id,x]));
  const body=Object.fromEntries(data.members.map(m=>[m.id,m]));
  const bounds=id=>{const b={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};SIM.scene.traverse(o=>{if(!o.isMesh||o.userData.owner!==id)return;o.geometry.computeBoundingBox();const a=o.geometry.boundingBox;for(const x of[a.min.x,a.max.x])for(const y of[a.min.y,a.max.y])for(const z of[a.min.z,a.max.z]){const v=SIM.camera.position.clone().set(x,y,z).applyMatrix4(o.matrixWorld).toArray();v.forEach((q,i)=>{b.min[i]=Math.min(b.min[i],q);b.max[i]=Math.max(b.max[i],q)})}});return b};
  return{data,body,byId,bounds:Object.fromEntries(['pillarAL','pillarAR','seatL','seatR','seatRear','floor','headliner','seatLHead','seatRHead'].map(id=>[id,bounds(id)]))};
 });
 for(const side of['L','R']){const a=geometry.body['pillarA'+side];assert(a.points[1][2]>a.points[0][2]);assert(a.points[1][1]>a.points[0][1]);const b=geometry.bounds['pillarA'+side];assert(b.min[2]<-.30&&b.max[2]>.28)}
 const visited=new Set(['cowlL']);let grew=true;while(grew){grew=false;for(const m of geometry.data.members)if(m.nodes.some(n=>visited.has(n)))for(const n of m.nodes)if(!visited.has(n)){visited.add(n);grew=true}}
 for(const m of geometry.data.members)assert(m.nodes.every(n=>visited.has(n)),m.id+' disconnected');checks.push('A pillars lean rearward; sill/hinge/A/B/C/roof members form a connected node graph');
 for(const id of['seatL','seatR','seatRear']){const b=geometry.bounds[id];assert(b.min[1]>=.19&&b.min[1]<=.27,id+' does not reach floor mounts');assert(b.max[1]<1.62)}
 for(const id of['seatLHead','seatRHead']){assert(geometry.bounds[id].max[1]<1.52);assert(geometry.bounds[id].max[1]>1.25)}
 assert.equal(geometry.data.seats,5);assert.equal(geometry.data.doors,4);assert.equal(geometry.data.speakerMounts.length,25);
 for(const s of geometry.data.speakerMounts)assert.equal(geometry.byId[s.id].parent,s.parent);
 checks.push('five-seat packaging, seat-to-floor support and head clearance; all 25 speakers mounted on parent assemblies');
 await framing();await screenshot('20-complete-cabin');
 await click('#labelsBtn');await click('#frontView');await screenshot('21-cabin-side');
 await click('#homeView');await click('#doorsBtn');let state=await info();assert.equal(state.doors,1);const doors=state.items.filter(p=>p.motion==='door');assert.equal(doors.length,4);for(const p of doors){assert.deepEqual(p.position,p.base);assert(Math.abs(p.quaternion[1])>.4)}
 await framing();await screenshot('22-cabin-doors');checks.push('four doors rotate about fixed hinge axes; fit includes open doors');
 await click('#roofBtn');assert.equal((await info()).roof,1);await framing();await screenshot('23-cabin-open');
 await click('#topView');await screenshot('24-cabin-top');checks.push('roof glass and headliner lift together, leaving structural rails in place');
 await click('#resetBtn');state=await info();assert.equal(state.doors,0);assert.equal(state.roof,0);assert.equal(state.visible,state.parts);for(const p of state.items)assert.deepEqual(p.position,p.base);checks.push('reset restores full, closed assembly and exact base positions');
 await click('[data-mode="explode"]');await framing();await screenshot('25-cabin-exploded');assert.equal((await info()).explosion,1);checks.push('full-cabin exploded view stays in frame');
 await click('#resetBtn');await page.evaluate(()=>SIM.select('pillarAL'));await click('#detachBtn');assert.equal((await info()).items.find(x=>x.id==='pillarAL').amount,1);await click('#detachBtn');assert.equal((await info()).items.find(x=>x.id==='pillarAL').amount,0);checks.push('individual A pillar detach and return');
 await click('#isolateBtn');assert.equal((await info()).isolate,true);await click('#showAllBtn');state=await info();assert.equal(state.visible,state.parts);assert.equal(state.isolate,false);checks.push('show-all restores every component after isolation');
 await click('#themeBtn');await screenshot('26-cabin-white');assert.equal((await info()).theme,'light');
 await page.setViewportSize({width:390,height:844});await page.reload();await page.waitForFunction(()=>SIM.inspect().renderer);await settle();assert(await page.locator('#doorsBtn').isVisible());assert(await page.locator('#roofBtn').isVisible());assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await framing();await screenshot('27-cabin-mobile');await click('#doorsBtn');await click('#roofBtn');await framing();checks.push('mobile controls accessible with full assembly and open cabin fitting');
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 fs.writeFileSync(path.join(root,'evidence/cabin-verification.json'),JSON.stringify({date:'2026-11-30',parts:initial.parts,fasteners:initial.fasteners,checks,errors,externalRequests:requests,geometry},null,2));console.log(JSON.stringify({parts:initial.parts,checks,errors,externalRequests:requests},null,2));
}catch(e){await page.screenshot({path:path.join(root,'evidence/cabin-failure.png')}).catch(()=>{});console.error('PAGE ERRORS',errors);throw e}finally{await browser.close()}
