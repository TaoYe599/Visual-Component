#!/usr/bin/env node
// Consolidate independently executed, serial Anatomy regressions.
// A completed test suite must have an actual exit code 0 and nonzero test count.
// Prefer the newest observation for each suite; never convert missing/failed into PASS.
import {readdirSync,statSync,readFileSync,writeFileSync} from "node:fs";
import {join,dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const suites=readdirSync(join(root,"scripts")).filter(x=>x.endsWith(".test.mjs")).sort();
const folder=join(root,"anatomy-out","qa");
const observed=new Map();
const files=readdirSync(folder).filter(x=>/^regression-.*\.json$/.test(x)&&x!=="regression-verified.json");
for(const filename of files){
  const source=join(folder,filename);
  const report=JSON.parse(readFileSync(source,"utf8"));
  for(const record of report.results??[]){
    if(!suites.includes(record.file))continue;
    const observedAt=statSync(source).mtimeMs;
    const previous=observed.get(record.file);
    if(!previous||observedAt>previous.observedAt) {
      observed.set(record.file,{...record,source:filename,observedAt});
    }
  }
}
const found=suites.map(name=>{
 const record=observed.get(name);
 if(!record)return {file:name,status:"NOT_RUN"};
 const stale=statSync(join(root,"scripts",name)).mtimeMs>record.observedAt;
 const valid=record.exitCode===0&&!record.timedOut&&record.tests>0&&record.pass===record.tests&&record.fail===0;
 return {file:name,status:stale?"STALE":valid?"PASS":"FAIL",
   tests:record.tests||0,pass:record.pass||0,fail:record.fail||0,
   source:record.source,observedAt:new Date(record.observedAt).toISOString()};
});
const passed=found.filter(x=>x.status==="PASS");
const summary={
  generatedAt:new Date().toISOString(),
  methodology:"Newest recorded individual result from grouped actual Node.js test runs; NOT one uninterrupted 45-suite execution.",
  suites:suites.length,passedSuites:passed.length,failedOrMissing:suites.length-passed.length,
  tests:passed.reduce((v,x)=>v+x.tests,0),
  passedTests:passed.reduce((v,x)=>v+x.pass,0),
  records:found
};
const output=join(folder,"regression-verified.json");
writeFileSync(output,JSON.stringify(summary,null,2)+"\n","utf8");
console.log("VERIFIED "+JSON.stringify({report:output,suites:summary.suites,
  pass:summary.passedSuites,remaining:summary.failedOrMissing,
  tests:summary.tests,passedTests:summary.passedTests}));
for(const item of found.filter(x=>x.status!=="PASS"))console.log(item.status+" "+item.file);
if(summary.failedOrMissing)process.exitCode=1;
