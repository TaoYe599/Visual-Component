// Anatomy-native, high-detail 2.5D industrial mechanism. No legacy renderer.
import {readFileSync,writeFileSync} from "node:fs";
import {dirname,join} from "node:path";
import {fileURLToPath} from "node:url";
import * as K from "../../Skills/anatomy/kit/iso-kit.mjs";
import * as G from "../../Skills/anatomy/kit/lathe.mjs";
import * as A from "../../Skills/anatomy/kit/audit.mjs";
import {kitScript} from "../../Skills/anatomy/scripts/inline-kit.mjs";
import {DESIGN,META,checkedPosition,stateAt,validateTravelEnvelope} from "./model.mjs";
const HERE=dirname(fileURLToPath(import.meta.url));
const argv=process.argv.slice(2),theme=argv.includes("--dark")?"dark":"light";
const pArg=argv.indexOf("--position");
if(pArg>=0&&!argv[pArg+1])throw Error("--position expects a number");
const position=checkedPosition(pArg>=0?Number(argv[pArg+1]):32);
const W=940,H=630;
const P=K.fitProjection([
 ...K.boxCorners({x:-135,y:-90,w:270,d:180},-24,4),
 [-124,0,55],[98,60,85],[-40,0,80],[48,0,80]
],W,H,{pad:68,azimuth:48,elevation:32});
const at=(v)=>K.iso(v,P);
const line3=(pts)=>K.pathOf(pts.map(at));
const solid=(v,tone="mid",opts={})=>K.solidSvg(v,{tone,crease:"faint",...opts});
const line=(v,tone="faint",free=false)=>K.lineSvg(v,{tone,free});
const dots=(v,size=.5,tone="lo")=>K.dotsSvg(v.map(at),{size,tone});
const R=A.recorder(P);
function put(name,ref,shape,svg){
 R.solid(shape);
 R.put({name,at:ref,svg,shapes:[shape],piece:"station"});
 return shape;
}
function box(name,x,y,z,w,d,h,{r=1,steps=4,tone="mid",bevel=.35,extra=""}={}){
 const plan={x,y,w,d,r};
 const s=A.slab(plan,z,h,{name,ground:name.startsWith("isolator-")},steps);
 return put(name,[x+w/2,y+d/2,z+h/2],s,
   solid(K.slabOf(plan,z,h,P,steps,bevel),tone,{inner:extra}));
}
function turned(name,F,profile,{tone="mid",steps=54,extra=""}={}){
 const shape=A.solid(F,profile,{name});
 const m=(profile[0][0]+profile[profile.length-1][0])/2;
 return put(name,G.add3(F.o,G.mul3(F.a,m)),shape,
  solid(G.solidOf(profile,F,P,{steps}),tone,{inner:extra}));
}
const bolts=(pts,z)=>dots(pts.map(([x,y])=>[x,y,z]),.67,"lo");
const seam=(plan,z,pad=2)=>line(K.planOutline(K.insetPlan(plan,pad),z,P,6));
function ticks(x0,x1,y,z,step=7){
 const t=K.topTicks(x0,x1,step,5,y,z,[1.0,2.5],P);
 return line(t.minor)+line(t.major,"lo");
}
// 1: Grounded base, four isolators, lapped table and engraved fixing holes.
for(const x of [-111,111])for(const y of [-67,67])
 box("isolator-"+x+"-"+y,x-11,y-11,-24,22,22,10,{tone:"lo",r:7,steps:8});
const base={x:-135,y:-90,w:270,d:180,r:12};
box("cast-iron-plinth",base.x,base.y,-14,base.w,base.d,14,{
 r:12,steps:9,extra:seam(base,0,6)+bolts([[-120,-75],[-120,75],[120,-75],[120,75]],0)});
const deck={x:-124,y:-78,w:248,d:156,r:7};
box("lapped-base-table",deck.x,deck.y,0,deck.w,deck.d,4,{
 tone:"hi",r:7,steps:8,extra:seam(deck,4,4)+bolts([[-111,-63],[-111,63],[111,-63],[111,63]],4)
});
// 2: Every guide is mounted by pads; scale and bearing-stop geometry have world coordinates.
for(const y of [-44,44]){
 for(const x of [-70,12,95])
  box("rail-block-"+y+"-"+x,x-9,y-7,4,18,14,4,{
   tone:"lo",r:1,extra:bolts([[x-3,y],[x+3,y]],8)});
 box("hardened-rail-"+y,-74,y-5,8,182,10,12,{
   r:1,steps:3,extra:line(K.lineOnTop([-74,y],[108,y],20,P))});
 box("rail-key-"+y,-73,y-3,20,180,6,2,{tone:"hi",r:.5,steps:2});
 const bar={x:-74,y:y+(y<0?-11:7),w:183,d:4,r:.4};
 box("engraved-scale-"+y,bar.x,bar.y,4,bar.w,bar.d,1.1,{
   tone:"hi",r:.3,steps:2,extra:ticks(-69,105,bar.y,5.1,5)});
 for(const x of [-76,110])
  box("rail-end-plug-"+y+"-"+x,x-2,y-7,9,4,14,11,{
   tone:"lo",r:.7,steps:2,extra:bolts([[x,y]],20)});
}
// 3: Axial profiled finned servo, encoder, coupler, spindle and far bearing.
const MF=G.frameOf([0,-8,26],[1,0,0],[0,1,0],[0,0,1]);
box("servo-motor-pedestal",-120,-29,4,52,43,6,{
 tone:"lo",r:3,extra:bolts([[-115,-22],[-75,-22]],10)});
const prof=[[-120,10],[-118,12],[-116,14]];
for(let x=-114;x<=-88;x+=3)prof.push([x,12.7],[x+.7,15],[x+1.7,15],[x+2.35,12.7]);
prof.push([-86,14],[-83,14],[-82,10]);
turned("ribbed-servo-shell",MF,prof,{steps:48});
turned("encoder-backplate",MF,[[-123,6],[-122,13],[-120,13]],{tone:"lo"});
turned("motor-front-flange",MF,[[-82,14],[-80,16],[-77,16],[-76,9]],{tone:"hi"});
turned("flex-shaft-coupler",MF,[[-76,5],[-74,8],[-69,8],[-67,6]],{tone:"lo"});
turned("lead-screw",MF,[[-67,3.7],[94,3.7]],{tone:"hi",steps:28});
box("shaft-right-bearing",94,-19,4,17,22,22,{
 r:2,extra:bolts([[97,-14],[107,-14]],26)});
box("shaft-left-shoulder",-64,-18,4,6,18,18,{tone:"lo",r:2});
// 4: Read head, controller, terminal housings, red/grey push buttons.
box("optical-ruler-support",43,60,4,14,12,58,{
 r:2,extra:line(K.rise([50,66],4,62,P),"faint",true)});
box("optical-sensor-head",38,49,62,27,21,17,{
 tone:"hi",r:3,steps:5,extra:seam({x:38,y:49,w:27,d:21,r:2},79,3)+bolts([[43,53],[60,53]],79)});
box("sensor-face",44,46,66,14,3,9,{tone:"lo",r:.8,steps:3});
box("electronics-foot",59,56,4,64,22,3,{tone:"lo",r:2});
const ctrl={x:63,y:58,w:56,d:20,r:2};
box("controller-shell",ctrl.x,ctrl.y,7,ctrl.w,ctrl.d,15,{
 r:2,steps:5,extra:seam(ctrl,22,2)+bolts([[67,60],[115,60],[67,74],[115,74]],22)});
box("controller-screen",74,58,22,27,13,1,{
 tone:"lo",r:1.3,extra:seam({x:74,y:58,w:27,d:13,r:1.2},23,1)});
for(const x of [104,109,114])box("controller-key-"+x,x,60,22,3.4,3.4,1.3,{
 tone:x===114?"hi":"lo",r:1.4,steps:6});
for(const x of [78,89,100,111])box("status-boss-"+x,x,74,22,5,4,1.5,{
 tone:x===100?"hi":"lo",r:2,steps:7});
// 5: Front calibrated operator panel, three knurled controls and emergency stops.
const panel={x:-47,y:-82,w:104,d:24,r:3};
box("operator-panel",panel.x,panel.y,4,panel.w,panel.d,8,{
 r:3,extra:seam(panel,12,3)+ticks(-38,48,-82,12,4)});
for(const x of [-26,7,42]){
 box("panel-dial-rim-"+x,x-7,-76,12,14,14,3,{tone:"lo",r:6,steps:10});
 box("panel-dial-core-"+x,x-4,-73,15,8,8,3,{
  tone:x===42?"hi":"mid",r:4,steps:10,
  extra:line(K.lineOnTop([x,-69],[x+3,-69],18,P),"faint",true)});
}
for(const x of [-111,116])box("safety-stop-"+x,x-5,-63,4,10,8,14,{
 tone:"lo",r:2});
// Two routed wiring looms have explicit endpoints marked on the machine's fittings.
// These lines are schematic; the static geometry auditor covers solids; line ends separately.
const cables=[
 [[-113,5,28],[-127,14,28],[-127,72,9],[-108,76,8],[63,74,8]],
 [[52,49,67],[40,53,72],[42,76,59],[58,78,24],[65,76,22]]
].map((route,i)=>'<g class="stage-harness" data-cable="'+i+'">'+
 line(line3(route),"lo")+dots([route[0],route.at(-1)],1.25,"lo")+"</g>").join("");
const legends=[
 ["SERVO",[-115,-40,4.2]],["X AXIS",[78,-72,4.1]],
 ["A",[-66,-60,5.2]],["B",[102,-60,5.2]]
].map(([label,where])=>{
 const [x,y]=at(where);
 return '<text class="stage-etch" x="'+x.toFixed(2)+'" y="'+y.toFixed(2)+'">'+label+"</text>";
}).join("");
// The critical travel envelope is independently checked at 0.5-mm resolution.
if(validateTravelEnvelope().length)throw Error("Carriage intersects a hard stop");
A.settle(R,P);
R.items.sort((a,b)=>a.key-b.key);
const fixed=R.items.map(item=>
 '<g class="it" data-part="'+item.name+'">'+item.svg+"</g>").join("");

// Independent carriage assembly: shoes, clamping bolts, engraved scale and optical target.
const movingAuditShapes=[];
function movingParts(){
 const stack=[];
 const plan=(x,y,w,d,r=2)=>({x,y,w,d,r});
 const S=(p,z,h,tone="mid")=>{
  movingAuditShapes.push(A.slab({...p,x:p.x+DESIGN.carriageRestX},z,h,{name:"carriage-solid-"+movingAuditShapes.length,move:[DESIGN.travelMm,0,0]},8));
  return solid(K.slabOf(p,z,h,P,8,.3),tone);
 };
 const CP=plan(-27,-52,54,104,4);
 for(const y of [-44,44]){
  stack.push(S(plan(-23,y-8,46,16),22,9,"lo"));
  stack.push(S(plan(-18,y-7,36,14,1.5),31,2));
 }
 stack.push(S(CP,31,10,"hi"));
 stack.push(S(plan(-24,-49,48,98,3),41,1));
 stack.push(seam(plan(-24,-49,48,98,3),42,2));
 const holes=[];
 for(const x of [-19,-7,7,19])for(const y of [-40,40])holes.push([x,y,42]);
 stack.push(dots(holes,.85,"lo"));
 for(const x of [-12,0,12])stack.push(line(K.lineOnTop([x,-49],[x,49],42.08,P)));
 for(const y of [-49])stack.push(ticks(-22,22,y,42.1,4));
 stack.push(S(plan(-14,-17,28,34,4),42,5,"lo"));
 stack.push(S(plan(-8,-11,16,22),47,9));
 stack.push(S(plan(-13,-5,26,10),56,9,"hi"));
 stack.push(S(plan(-11,-5,22,10,1.6),65,1.2,"lo"));
 stack.push(dots([[-9,-3,66.2],[9,-3,66.2],[-9,3,66.2],[9,3,66.2]],.8,"hi"));
 stack.push(line(K.lineOnTop([-4,-1],[4,-1],66.25,P),"faint",true));
 stack.push(line(K.lineOnTop([0,-4],[0,4],66.25,P),"faint",true));
 return stack.join("");
}
const start=stateAt(position);
const moving='<g data-part="carriage" transform="'+K.translateAlong(P,[start.carriageX,0,0])+'">'+movingParts()+"</g>";
const svg=K.figureSvg({
 width:W,height:H,
 label:"可调式精密伺服滑台标定台：轮廓明确的电机、联轴器、丝杆、导轨、滑台、传感读头、控制器和刻度尺。",
 body:fixed+cables+legends+moving
});
const css=readFileSync(join(HERE,"style.css"),"utf8");
const modeldata={P,model:DESIGN,position};
const modelFunctions="const DESIGN="+JSON.stringify(DESIGN)+";\n"+checkedPosition.toString()+";\n"+stateAt.toString()+";\n";
const live=readFileSync(join(HERE,"live.js"),"utf8").replace("__DATA__",JSON.stringify(modeldata)).replace("__STATE_MODEL__",modelFunctions);
const command='<section class="stage-control" role="group" aria-label="滑台行程控制">'+
 '<label>AXIS X <output data-live-position>'+position.toFixed(1)+
 ' mm</output><input data-position-slider type="range" min="0" max="'+DESIGN.travelMm+
 '" step=".1" value="'+position+'"></label>'+
 '<button data-step-minus aria-label="后退一毫米">−1</button>'+
 '<button data-step-plus aria-label="前进一毫米">+1</button>'+
 '<button data-reset>RESET</button></section>';
const figure=K.plateHtml({
 fig:"VC / 01",title:"PRECISION SERVO STAGE",
 hint:"← → move · Shift ×10 · Home / End",
 readout:start.readout,
 keys:[{mark:"raised",label:"双线性导轨、滚珠丝杆与原点定位"},
       {mark:"lit",label:"可见位置与读数来自同一模型"}],
 caption:"可编辑的概念级伺服轴标定台。尺寸和读数均为程序化设计值（单位 mm），不是实测仪器精度。",
 body:'<div class="iso-stage" role="slider" tabindex="0" aria-label="精密伺服滑台。左右方向键移动，Home 和 End 跳至行程端点" aria-valuemin="0" aria-valuemax="'+DESIGN.travelMm+'" aria-valuenow="'+position+'">'+svg+"</div>"
});
const html=K.pageHtml({title:"Precision Servo Stage",theme,
 body:"<style>"+css+"</style>"+figure+command,script:kitScript()+live,width:990});
const output=join(HERE,"precision-servo-stage"+(theme==="light"?"-light":"")+".html");
writeFileSync(output,html);
if(theme==="light")writeFileSync(join(HERE,"precision-servo-stage.svg"),
 K.figureSvg({width:W,height:H,label:"精密伺服滑台",body:fixed+cables+legends+moving,standalone:"light"}));
console.log("BUILT "+output+" "+R.items.length+" recorded fixed parts");
A.auditOrExit(R,P);
if(argv.includes("--audit")){
 // The static recorder covers fixtures. A separate swept-assembly check probes
 // the moving solids against those fixtures at endpoint and intermediate poses.
 // It does not claim a mathematical proof between sampled positions.
 const solids=[...R.solids,...movingAuditShapes];
 const samples=[0.001,0.25,0.5,0.75,1];
 let problemCount=0;
 for(const share of samples){
  const collisions=A.solidClearances(solids,{state:share,sunk:0.5,spacing:1.2,cell:6});
  problemCount+=collisions.length;
  if(collisions.length){
   console.error("MOTION COLLISION at "+(share*DESIGN.travelMm).toFixed(2)+" mm: "+
     collisions.slice(0,12).map(x=>x.tube+" / "+x.other+" "+x.clearance.toFixed(2)).join("; "));
  }
 }
 console.log("motion sweep: "+movingAuditShapes.length+" moving solids × "+samples.length+
  " sampled poses · "+problemCount+" penetration reports");
 if(problemCount)process.exitCode=1;
}
