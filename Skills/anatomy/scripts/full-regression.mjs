#!/usr/bin/env node
// Execute all Anatomy test files in isolated processes, serially.
// Each completed suite is checkpointed so an interrupted run can resume without
// silently skipping previously failed tests. Browser tests must not run in parallel.
import {spawnSync} from "node:child_process";
import {readdirSync,mkdirSync,readFileSync,writeFileSync,existsSync} from "node:fs";
import {join,dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const args=process.argv.slice(2);
const resume=args.includes("--resume");
const filters=args.filter(s=>s!=="--resume");
const tests=readdirSync(join(root,"scripts")).filter(s=>s.endsWith(".test.mjs")).sort();
const selected=filters.length?tests.filter(s=>filters.some(f=>s.includes(f))):tests;
if(!selected.length)throw Error("No test files match: "+filters.join(", "));
const out=join(root,"anatomy-out","qa");
const temp=join(out,"tmp");
mkdirSync(out,{recursive:true});
mkdirSync(temp,{recursive:true});
const tag=filters.length ? filters.map(f=>f.replace(/[^a-z0-9-]/gi,"_")).join("-") : "full";
const path=join(out,"regression-"+tag+".json");
let previous=[];
if(resume && existsSync(path)) {
 const saved=JSON.parse(readFileSync(path,"utf8"));
 previous=saved.results||[];
}
const results=[];
const summary=()=>({
 timestamp:new Date().toISOString(),scope:tag,
 suites:selected.length,completed:results.length,
 passed:results.filter(x=>x.exitCode===0&&!x.timedOut).length,
 failed:results.filter(x=>x.exitCode!==0||x.timedOut).length,
 tests:results.reduce((n,x)=>n+x.tests,0),
 passedTests:results.reduce((n,x)=>n+x.pass,0),
 failedTests:results.reduce((n,x)=>n+x.fail,0),
 results
});
const persist=()=>writeFileSync(path,JSON.stringify(summary(),null,2)+"\n","utf8");
for(let i=0;i<selected.length;i++){
 const name=selected[i];
 const cached=previous.find(x=>x.file===name && x.exitCode===0 && !x.timedOut);
 if(cached){
  results.push({...cached,reused:true});
  persist();
  console.log("["+String(i+1).padStart(2)+"/"+selected.length+"] PASS (cached) "+name);
  continue;
 }
 const t=Date.now();
 const proc=spawnSync(process.execPath,["--test",join(root,"scripts",name)],{
  cwd:root,encoding:"utf8",timeout:90000,maxBuffer:10*1024*1024,
  env:{...process.env,CI:"1",TEMP:temp,TMP:temp,TMPDIR:temp}
 });
 const timedOut=proc.error?.code==="ETIMEDOUT";
 const info={
  file:name,exitCode:proc.status,timedOut,signal:proc.signal,
  durationMs:Date.now()-t,
  tests:Number(proc.stdout?.match(/(?:#|ℹ)\s+tests\s+(\d+)/)?.[1]||0),
  pass:Number(proc.stdout?.match(/(?:#|ℹ)\s+pass\s+(\d+)/)?.[1]||0),
  fail:Number(proc.stdout?.match(/(?:#|ℹ)\s+fail\s+(\d+)/)?.[1]||0),
  stderr:(proc.stderr||"").slice(-4000)
 };
 if(proc.status!==0||timedOut)info.output=(proc.stdout||"").slice(-12000);
 results.push(info);
 persist();
 console.log("["+String(i+1).padStart(2)+"/"+selected.length+"] "+
  (proc.status===0&&!timedOut?"PASS ":"FAIL ")+name+
  " tests="+info.tests+" pass="+info.pass+" fail="+info.fail+
  " duration="+info.durationMs+"ms");
}
const report=summary();
console.log("SUMMARY "+JSON.stringify({
 report:path,suites:report.suites,completed:report.completed,
 passed:report.passed,failed:report.failed,
 tests:report.tests,passedTests:report.passedTests,failedTests:report.failedTests
}));
if(report.failed||report.completed!==report.suites)process.exitCode=1;
