const DATA=__DATA__;
__STATE_MODEL__
const stage=document.querySelector(".iso-stage");
const carriage=stage.querySelector('[data-part="carriage"]');
const reading=document.querySelector("[data-readout]");
const indicator=document.querySelector("[data-live-position]");
const slider=document.querySelector("[data-position-slider]");
const minus=document.querySelector("[data-step-minus]");
const plus=document.querySelector("[data-step-plus]");
const reset=document.querySelector("[data-reset]");
const still=matchMedia("(prefers-reduced-motion: reduce)");
const P=DATA.P;
const clamp=(v)=>Math.min(DESIGN.travelMm,Math.max(0,Number(v)));
let actual=DATA.position, target=DATA.position;
let speed=0,frame=0,last=0,clock=0,touring=false,visible=false,idleTimer=0;
function draw(){
 const state=stateAt(actual,target,Math.abs(speed));
 carriage.setAttribute("transform",translateAlong(P,[state.carriageX,0,0]));
 const readout="X "+state.positionMm.toFixed(1)+" mm  ·  "+state.phase.toUpperCase();
 reading.textContent=readout;
 indicator.textContent=state.positionMm.toFixed(1)+" mm";
 stage.setAttribute("aria-valuenow",String(Math.round(state.positionMm)));
 stage.setAttribute("aria-valuetext",readout);
 stage.dataset.phase=state.phase;
 if(touring)slider.value=state.targetMm.toFixed(1);
}
function tick(now){
 const dt=last?Math.min(1/30,(now-last)/1000):1/60;
 last=now;
 if(touring){clock+=dt;target=clamp(44+43*Math.sin(clock*.55));}
 const diff=target-actual;
 if(still.matches){actual=target;speed=0;}
 else if(Math.abs(diff)>0.005){
  const delta=Math.sign(diff)*Math.min(Math.abs(diff),DESIGN.runningSpeedMmS*dt);
  actual=clamp(actual+delta);
  speed=Math.abs(delta/dt);
  if(Math.abs(target-actual)<.005){actual=target;speed=0;}
 }else{actual=target;speed=0;}
 draw();
 if(!touring&&actual===target){frame=0;return;}
 frame=visible?requestAnimationFrame(tick):0;
}
const run=()=>{if(!frame&&visible){last=0;frame=requestAnimationFrame(tick)}};
function choose(value){
 touring=false;
 target=clamp(value);
 slider.value=target.toFixed(1);
 clearTimeout(idleTimer);
 idleTimer=setTimeout(()=>{
  if(!still.matches){touring=true;clock=0;run();}
 },6500);
 run();
}
const watcher=new IntersectionObserver((entries)=>{
 visible=entries[entries.length-1].isIntersecting;
 if(visible)run();
},{rootMargin:"90px"});
watcher.observe(stage);
slider.addEventListener("input",()=>choose(slider.value));
minus.addEventListener("click",()=>choose(target-1));
plus.addEventListener("click",()=>choose(target+1));
reset.addEventListener("click",()=>choose(DATA.position));
stage.addEventListener("keydown",(event)=>{
 const key=event.key;
 if(!["ArrowLeft","ArrowDown","ArrowRight","ArrowUp","Home","End"].includes(key))return;
 event.preventDefault();
 const value=key==="Home"?0:key==="End"?DESIGN.travelMm:
   target+((key==="ArrowLeft"||key==="ArrowDown")?-1:1)*(event.shiftKey?10:1);
 choose(value);
});
still.addEventListener("change",()=>{
 if(still.matches){touring=false;clearTimeout(idleTimer);target=clamp(target);}
 run();
});
draw();
if(!still.matches)idleTimer=setTimeout(()=>{touring=true;clock=0;run();},1800);
