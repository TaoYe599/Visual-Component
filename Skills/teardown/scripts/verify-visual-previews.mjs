import {chromium} from "playwright";
import {existsSync, mkdirSync} from "node:fs";
import {resolve, join, dirname} from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";
const here=dirname(fileURLToPath(import.meta.url));
const teardown=resolve(here,"..");
const skill25=resolve(teardown,"../visual-component-generator");
const out=resolve(teardown,"teardown-out/qa");
mkdirSync(out,{recursive:true});
const chrome="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const browser=await chromium.launch({
  executablePath:existsSync(chrome)?chrome:undefined,
  headless:true,
  args:["--enable-webgl","--enable-unsafe-swiftshader","--no-sandbox"]
});
let hadError=false;
for(const test of [
  {name:"2.5d-webgl",file:join(skill25,"preview-webgl.html"),wait:2000},
  {name:"3d-teardown",file:join(teardown,"teardown-out/dist/cessna-live.html"),wait:5000}
]) {
  if(!existsSync(test.file)) {console.log("FAILED missing "+test.file);hadError=true;continue;}
  const page=await browser.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:1});
  const errors=[];
  page.on("pageerror",e=>errors.push("pageerror: "+String(e)));
  page.on("console",m=>{if(m.type()==="error")errors.push("console: "+m.text())});
  try{
    await page.goto(pathToFileURL(test.file).href,{waitUntil:"load",timeout:30000});
    await page.waitForTimeout(test.wait);
    const before=await page.evaluate(()=>{
      const canvas=document.querySelector("canvas");
      const gl=canvas?.getContext("webgl2")||canvas?.getContext("webgl");
      return {title:document.title,canvases:document.querySelectorAll("canvas").length,
        width:canvas?.width,height:canvas?.height,
        webgl:!!gl,glVersion:gl?.getParameter(gl.VERSION)||null,
        webglError:gl?.getError(),visible:!!canvas?.getBoundingClientRect().width,
        name:document.querySelector("#name")?.textContent || null,
        problem:document.querySelector("#problem")?.textContent || null};
    });
    if(test.name==="2.5d-webgl"){
      await page.getByText("运行",{exact:true}).click();
      await page.locator("#detail").selectOption("medium");
      await page.locator("#az").fill("30");
    }
    await page.screenshot({path:join(out,test.name+".png"),fullPage:true,timeout:20000});
    const after=await page.evaluate(()=>({
      count:document.querySelector("#count")?.textContent||null,
      chosen:document.querySelector(".active")?.textContent||null,
      detail:document.querySelector("#detail")?.value||null,
      problem:document.querySelector("#problem")?.textContent||null
    }));
    const ok=before.webgl && before.visible && before.width>0 && before.height>0 && 
      !before.problem && errors.filter(x=>!x.includes("favicon")).length===0 &&
      (test.name==="3d-teardown" || after.chosen==="运行");
    if(!ok)hadError=true;
    console.log(JSON.stringify({test:test.name,status:ok?"PASS":"FAIL",before,after,errors:errors.slice(0,8),
      screenshot:join(out,test.name+".png")},null,2));
  }catch(e) {hadError=true;console.log(JSON.stringify({test:test.name,status:"FAIL",error:String(e),errors:errors.slice(0,8)}))}
  finally {await page.close();}
}
await browser.close();
if(hadError)process.exitCode=1;
