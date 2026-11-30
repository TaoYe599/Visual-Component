import * as T from 'three';
import {M,mat,box,mesh,cyl,torus,tube,rail,surface,decal} from './geometry.js';

// YU7-inspired coachwork, authored from analytic curves. -Z is the nose.
// The nominal five-metre / three-metre-wheelbase package is a design reference;
// surfacing, lamp internals and wheel design are original concept geometry.
export const exterior={length:5.0,width:2.04,wheelbase:3.0,frontAxle:-.92,rearAxle:2.08,wheelRadius:.375,ground:.045};
const paint=new T.MeshPhysicalMaterial({color:'#1b4c3f',roughness:.32,metalness:.55,clearcoat:1,clearcoatRoughness:.18,side:T.DoubleSide});
paint.userData.paint=true;
const glass=mat('#091a20',.18,.25,{transparent:true,opacity:.975,depthWrite:false,side:T.DoubleSide});glass.userData.glazing=true;
const piano=mat('#091418',.23,.5,{side:T.DoubleSide}),rimMetal=mat('#a4b4b9',.27,.88),rimDark=mat('#273238',.32,.8),brakeMetal=mat('#505b60',.55,.8),caliper=mat('#d4ad37',.42,.65);
const drl=mat('#d5f8ff',.16,.3,{emissive:'#b8efff',emissiveIntensity:2.1}),tailLED=mat('#fe4845',.21,.3,{emissive:'#ff2420',emissiveIntensity:1.6});
const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp;
function smooth(x){x=clamp(x,0,1);return x*x*(3-2*x)}
function stations(z,data){
 let i=0;while(i<data.length-2&&z>data[i+1][0])i++;
 const [a,v]=data[i],[b,w]=data[i+1],t=clamp((z-a)/(b-a),0,1);
 // Cubic Hermite interpolation with shared derivatives gives continuous highlights.
 const slope=j=>j===0?(data[1][1]-data[0][1])/(data[1][0]-data[0][0]):j===data.length-1?(data[j][1]-data[j-1][1])/(data[j][0]-data[j-1][0]):(data[j+1][1]-data[j-1][1])/(data[j+1][0]-data[j-1][0]);
 return (2*t*t*t-3*t*t+1)*v+(t*t*t-2*t*t+t)*(b-a)*slope(i)+(-2*t*t*t+3*t*t)*w+(t*t*t-t*t)*(b-a)*slope(i+1);
}
const widths=[[-1.93,.77],[-1.64,.95],[-.94,1.015],[-.30,.965],[.65,.955],[1.3,.978],[2.08,1.025],[2.65,.977],[3.07,.88]];
const heights=[[-1.93,.82],[-1.65,.95],[-.95,1.07],[-.36,1.105],[.4,1.065],[1.25,1.09],[2.15,1.12],[2.78,1.08],[3.07,1.02]];
const W=z=>stations(z,widths),H=z=>stations(z,heights);
function sideX(y,z){return W(z)-.105*smooth((y-.81)/.30)-.035*Math.exp(-Math.pow((y-.55)/.18,2))-.035*(1-smooth((y-.27)/.20))}
function bottom(z){
 let y=.265;for(const c of[exterior.frontAxle,exterior.rearAxle]){const d=z-c,r=.434;if(Math.abs(d)<r)y=Math.max(y,.42+Math.sqrt(r*r-d*d))}return y;
}
function bodyTop(z,u){
 const crest=Math.exp(-Math.pow((Math.abs(u)-.86)/.18,2))*.055*Math.exp(-Math.pow((z+.95)/.85,2))*Math.sin(Math.PI*Math.abs(u))/.426;
 const edge=sideX(H(z)-.055,z),x=u*(W(z)-(W(z)-edge)*smooth((Math.abs(u)-.75)/.25));
 return [x,H(z)-.055*u*u+crest,z];
}
function fasciaPoint(z,dir,u,v){
 const a=2*u-1,top=bodyTop(z,a),y=lerp(.265,top[1],v);
 return [lerp(a*sideX(y,z),top[0],smooth(v)),y,z+dir*.10*Math.pow(Math.max(0,1-a*a),.55)*Math.sin(Math.PI*v)];
}
function fasciaZ(z,dir,x,y){const a=clamp(x/(W(z)-.025),-1,1),v=clamp((y-.265)/(H(z)-.265),0,1);return z+dir*.10*Math.pow(Math.max(0,1-a*a),.55)*Math.sin(Math.PI*v)}
function patch(g,fn,nu=36,nv=12,material=paint){
 const v=[],uv=[],ix=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){v.push(...fn(i/nu,j/nv));uv.push(i/nu,j/nv)}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;ix.push(a,c,b,b,c,d)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();return mesh(g,geo,material);
}
function curve(fn,n=64){return Array.from({length:n+1},(_,i)=>fn(i/n))}
function panel(g,s,z0,z1,origin=[0,0,0],material=paint){
 return patch(g,(u,v)=>{const z=lerp(z0,z1,u),y=lerp(bottom(z),H(z)-.055,v);return[s*sideX(y,z)-origin[0],y-origin[1],z-origin[2]]},104,22,material);
}
function ellipseSweep(g,points,rx,ry,material=paint){
 const c=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),false,'centripetal'),steps=64,frames=c.computeFrenetFrames(steps,false),v=[],ix=[],sides=20;
 for(let i=0;i<=steps;i++){const p=c.getPointAt(i/steps);for(let j=0;j<sides;j++){const a=j/sides*Math.PI*2;v.push(...p.clone().addScaledVector(frames.normals[i],Math.cos(a)*rx).addScaledVector(frames.binormals[i],Math.sin(a)*ry).toArray())}}
 for(let i=0;i<steps;i++)for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides,c=a+sides,d=b+sides;ix.push(a,b,c,b,d,c)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(ix);geo.computeVertexNormals();return mesh(g,geo,material);
}
function replaceGeometry(p,build){for(const c of [...p.object.children])if(!c.userData.part)c.removeFromParent();build(p.object)}

export function buildExterior({part,bolts,byId,cabin}){
 const spec=(desc,more={})=>({exterior:true,source:0,evidence:'YU7 轮廓参考 / 曲面设计演绎',desc,specs:[['建模形式','程序化曲面 / 无外部模型'],['尺寸与细节','概念重建，非原厂 CAD']],...more});
 // Hide the old exposed sheet-metal faces beneath the removable skin, while
 // retaining the original door hinges, trim, motors and all component identities.
 for(const p of byId.values())if(/^(pillar[ABC][LR]|roofRail[LR]|header(Front|Middle|Rear)|hingePillar[LR]|cowl|sill[LR])$/.test(p.id))p.object.traverse(o=>{if(o.isMesh)o.userData.hideUnderSkin=true});
 for(const p of byId.values())if(p.motion==='door')for(const o of p.object.children)if(o.isMesh&&(o.material===M.body||o.material===M.chrome||o.material.color?.equals(M.body.color)))o.userData.hideUnderSkin=true;
 byId.get('rearClosure').object.traverse(o=>{if(o.isMesh&&o.material===M.body)o.userData.hideUnderSkin=true});
 part('bodyHood','流线型前舱盖','exterior',[0,0,0],[0,.65,-.35],g=>{
  patch(g,(u,v)=>bodyTop(lerp(-1.89,-.365,u),lerp(-.80,.80,v)),72,38);
  for(const s of[-1,1])tube(g,curve(t=>{const z=lerp(-1.87,-.36,t),p=bodyTop(z,s*.803);p[1]+=.003;return p}),.0022,piano);
  // Two shallow crown lines are surface creases, not separate floating strips.
  for(const s of[-1,1])patch(g,(u,v)=>{const z=lerp(-1.68,-.42,u),q=lerp(.47,.485,v)*s,p=bodyTop(z,q);p[1]+=.006*Math.sin(Math.PI*u);return p},48,3,paint);
  const logo=decal(g,'xiaomi',.115,.035,[0,H(-1.67)+.004,-1.67],{color:'#bdccc7',bold:true});logo.rotation.x=-Math.PI/2-.30;
 },spec('长车头、低鼻端和连续双曲面前舱盖。两侧翼子板隆起包围轮拱，前盖可单独拆开。'));
 for(const s of[-1,1]){
  const n=s<0?'L':'R',label=s<0?'左':'右';
  part('fenderFront'+n,label+'前翼子板与轮拱','exterior',[0,0,0],[s*.40,.08,-.12],g=>{
   panel(g,s,-1.89,-.315);
   patch(g,(u,v)=>bodyTop(lerp(-1.89,-.315,u),s*lerp(.812,1,v)),90,14);
   const q=curve(t=>{const a=lerp(0,Math.PI,t),z=exterior.frontAxle+Math.cos(a)*.435,y=.42+Math.sin(a)*.435;return[s*(sideX(y,z)+.003),y,z]},70);tube(g,q,.012,piano);
   for(const k of[-1,1])tube(g,[[s*sideX(.42,exterior.frontAxle+k*.435),.42,exterior.frontAxle+k*.435],[s*sideX(.267,exterior.frontAxle+k*.435),.267,exterior.frontAxle+k*.435]],.012,piano);
   // Flush fender air outlet behind the front wheel.
   const outlet=box(g,[.008,.105,.16],[s*.972,.71,-.43],piano,.012);outlet.rotation.z=-s*.09;
   for(let i=0;i<4;i++)rail(g,[[s*.981,.68+i*.018,-.49],[s*.981,.68+i*.018,-.38]],.003,.003,rimDark);
  },spec('饱满肩部与 U 形轮拱使用连续曲面，保留胎面和悬架空间；翼子板后缘含空气导出口。'));
  const front=byId.get('door'+n),rear=byId.get('doorRear'+n);
  for(const [p,z0,z1]of[[front,-.295,1.185],[rear,1.285,2.446]]){
   part(p.id+'Skin',(p===front?label+'前':label+'后')+'门外板曲面','exterior',[0,0,0],[s*.17,0,0],g=>{
    panel(g,s,z0,z1,p.base.toArray());
    const belt=curve(t=>{const z=lerp(z0,z1,t),y=H(z)-.041;return[s*(sideX(y,z)+.003)-p.base.x,y-p.base.y,z-p.base.z]});tube(g,belt,.004,piano);
    const handleZ=p===front?.87:1.72,handleY=.927,handleX=s*(sideX(handleY,handleZ)+.007)-p.base.x;
    box(g,[.009,.029,.175],[handleX,handleY-p.base.y,handleZ-p.base.z],piano,.009);
    box(g,[.011,.017,.153],[handleX+s*.003,handleY-p.base.y,handleZ-p.base.z],paint,.006);
    for(const z of[z0,z1])tube(g,curve(t=>{const y=lerp(bottom(z)+.005,H(z)-.05,t);return[s*(sideX(y,z)+.004)-p.base.x,y-p.base.y,z-p.base.z]},30),.0025,piano);
    if(p===rear){const pts=curve(t=>{const z=lerp(Math.max(z0,exterior.rearAxle-.433),Math.min(z1,exterior.rearAxle+.433),t),y=bottom(z);return[s*(sideX(y,z)+.004)-p.base.x,y-p.base.y,z-p.base.z]});tube(g,pts,.012,piano)}
   },spec('门板肩线、轻微内凹腰线和下裙面共同塑造体积。隐藏式门把手与分缝贴合表面，门外板跟随原有铰链一起开合。',{parent:p.id}));
  }
  part('bodyBelt'+n,label+'侧围与运动侧裙','exterior',[0,0,0],[s*.22,-.03,0],g=>{
   panel(g,s,1.19,1.28);
   patch(g,(u,v)=>{const z=lerp(-.43,1.64,u),y=lerp(.218,.295,v);return[s*(.953+.025*Math.sin(Math.PI*v)),y,z]},60,8,piano);
   tube(g,curve(t=>[s*.968,.284,lerp(-.40,1.64,t)]),.006,paint);
   // Gloss black B-pillar integrates with the frameless side glazing.
   patch(g,(u,v)=>{const y=lerp(1.01,1.60,u),z=lerp(1.177,1.29,v),x=lerp(.891,.79,u);return[s*x,y,z]},12,4,piano);
  },spec('黑色 B 柱与深色侧窗形成连续玻璃带，下侧裙收拢车体并连接前后轮拱。'));
  part('fenderRear'+n,label+'后翼子板与溜背侧围','exterior',[0,0,0],[s*.40,.06,.25],g=>{
   panel(g,s,2.449,3.065);
   patch(g,(u,v)=>{const z=lerp(2.27,2.87,u),upperY=lerp(1.535,1.02,u),upperX=lerp(.735,.847,u),lowerY=H(z)-.049;return[s*lerp(sideX(lowerY,z),upperX,v),lerp(lowerY,upperY,v),z+.035*Math.sin(Math.PI*v)*Math.sin(Math.PI*u)]},50,18);
   patch(g,(u,v)=>bodyTop(lerp(2.85,3.065,u),s*v),24,28);
   const q=curve(t=>{const z=lerp(2.449,exterior.rearAxle+.434,t),y=bottom(z);return[s*(sideX(y,z)+.004),y,z]});tube(g,q,.012,piano);
   tube(g,[[s*sideX(.42,2.515),.42,2.515],[s*sideX(.267,2.515),.267,2.515]],.012,piano);
   const z=2.63,y=.90;box(g,[.012,.09,.105],[s*(sideX(y,z)+.004),y,z],paint,.018);
  },spec('后肩在轮轴上方形成宽体体积，C 柱外饰顺着后风挡向尾部收紧。包含轮拱包边和充电盖外形。'));
  part('pillarCover'+n,label+'侧流线型立柱与顶边饰条','exterior',[0,0,0],[s*.17,.33,0],g=>{
   ellipseSweep(g,[cabin.nodes['cowl'+n],[s*.802,1.36,.015],cabin.nodes['aTop'+n]],.062,.055);
   ellipseSweep(g,[cabin.nodes['aTop'+n],cabin.nodes['bTop'+n],cabin.nodes['cTop'+n]],.040,.037,piano);
   ellipseSweep(g,[cabin.nodes['cTop'+n],[s*.78,1.26,2.57],cabin.nodes['rearBelt'+n]],.035,.036);
  },spec('A 柱外饰与车顶侧边连续过渡，圆滑外表包覆内部成形梁。保留原有装配节点与后倾方向。'));
  part('mirrorExterior'+n,label+'外后视镜','exterior',[s*.89,1.04,-.04],[s*.20,.05,0],g=>{
   ellipseSweep(g,[[0,-.015,.02],[s*.10,-.018,.07],[s*.16,.01,.04]],.018,.015,piano);
   const shell=mesh(g,new T.SphereGeometry(1,32,20),paint,[s*.16,.027,.015]);shell.scale.set(.122,.052,.084);
   const face=mesh(g,new T.SphereGeometry(1,28,16),rimMetal,[s*.16,.027,.075]);face.scale.set(.10,.039,.008);
   tube(g,[[s*.06,.019,-.035],[s*.15,.004,-.065],[s*.25,.018,-.026]],.0023,drl);
  },spec('细支臂外后视镜、椭圆镜壳、反射镜片与细条转向灯。'));
 }
 // The front fascia is one rounded continuous skin, with an inset lower intake.
 part('bumperFront','圆润前包围与主动进气区','exterior',[0,0,0],[0,-.04,-.48],g=>{
  patch(g,(u,v)=>fasciaPoint(-1.89,-1,u,v),60,32);
  patch(g,(u,v)=>{const a=2*u-1,x=a*(.61-.06*v),y=lerp(.34,.515,v);return[x,y,fasciaZ(-1.89,-1,x,y)-.008]},48,18,piano);
  for(let i=0;i<19;i++){const x=-.53+i*.059;tube(g,curve(t=>{const y=lerp(.352,.499,t);return[x,y,fasciaZ(-1.89,-1,x,y)-.012]},12),.003,rimDark)}
  tube(g,curve(t=>{const x=lerp(-.755,.755,t);return[x,.273,fasciaZ(-1.89,-1,x,.273)-.003]}),.013,piano);
  box(g,[.29,.07,.012],[0,.609,fasciaZ(-1.89,-1,0,.609)-.010],piano,.009);const plate=decal(g,'YU7',.24,.049,[0,.61,fasciaZ(-1.89,-1,0,.61)-.017],{color:'#d6e4dd',bold:true});plate.rotation.y=Math.PI;
 },spec('圆角鼻端、下进气口、前唇与车型铭牌共同形成完整车头。进气格栅为视觉结构，不模拟主动开闭。'));
 for(const s of[-1,1]){
  const n=s<0?'L':'R';
  part('headlamp'+n,(s<0?'左':'右')+'流线型 LED 前灯组','exterior',[0,0,0],[s*.08,.12,-.18],g=>{
   const lampPoint=(angle,r,offset)=>{const z=-1.645+.225*Math.cos(angle)*r,u=s*(.902+.074*Math.sin(angle)*r*(.84+.16*Math.cos(angle))),p=bodyTop(z,u);p[1]+=offset;return p};
   patch(g,(u,v)=>lampPoint(u*Math.PI*2,v,.009),80,12,piano);
   tube(g,curve(t=>lampPoint(t*Math.PI*2,.84,.017),80),.004,drl,true);
   for(const z of[-1.72,-1.59]){const p=bodyTop(z,s*.902);p[1]+=.017;const lens=mesh(g,new T.SphereGeometry(.030,24,16),rimDark,p);lens.scale.set(1,.18,1.2);const l=cyl(g,.016,.004,[p[0],p[1]+.006,p[2]],drl,32);l.rotation.x=-.35}
   const x=s*.62,y=.693;tube(g,curve(t=>{const xx=x+s*lerp(-.055,.055,t);return[xx,y,fasciaZ(-1.89,-1,xx,y)-.012]},20),.0025,drl);
  },spec('顺着前翼子板向后延伸的水滴灯腔、闭环日行灯、双透镜与前包围细灯带。灯面按车身曲率逐点贴合，内部为原创演绎。'));
 }
 part('bumperRear','一体式尾部与空气扩散器','exterior',[0,0,0],[0,-.02,.45],g=>{
  patch(g,(u,v)=>fasciaPoint(3.065,1,u,v),60,32);
  patch(g,(u,v)=>{const a=2*u-1,x=a*(.74-.07*v),y=lerp(.27,.43,v);return[x,y,fasciaZ(3.065,1,x,y)+.008]},40,12,piano);
  for(let i=-3;i<=3;i++)box(g,[.012,.035,.055],[i*.18,.290,fasciaZ(3.065,1,i*.18,.29)+.012],rimDark,.004);
  box(g,[.30,.08,.009],[0,.64,fasciaZ(3.065,1,0,.64)+.01],piano,.009);decal(g,'YU7',.23,.051,[0,.64,fasciaZ(3.065,1,0,.64)+.017],{color:'#cad7d0',bold:true});
  decal(g,'X I A O M I',.43,.045,[0,.88,fasciaZ(3.065,1,0,.88)+.008],{color:'#bccdc5'});
 },spec('收拢的圆角尾部、后牌照区、低位扩散器和垂直导流片补齐整车后边界。'));
 part('taillamp','环绕式贯穿尾灯','exterior',[0,0,0],[0,.10,.22],g=>{
  const path=curve(t=>{const a=lerp(-1,1,t),x=a*.833,y=.967-.030*Math.pow(a,4);return[x,y,fasciaZ(3.065,1,x,y)+.008]});tube(g,path,.015,piano);tube(g,path.map(p=>[p[0],p[1],p[2]+.018]),.0055,tailLED);
  for(const s of[-1,1])tube(g,[[s*.833,.937,3.072],[s*.90,.95,2.94],[s*.94,.966,2.76]],.0055,tailLED);
 },spec('贯穿灯带沿尾部曲面向两侧包围，亮度固定，仅用于外观展示。'));
 part('spoiler','后顶导流翼与高位制动灯','exterior',[0,0,0],[0,.25,.17],g=>{
  patch(g,(u,v)=>{const a=2*u-1;return[a*.78,1.535+.048*(1-a*a)-.035*v,2.26+.14*v]},42,12,piano);
  tube(g,curve(t=>[lerp(-.34,.34,t),1.525,2.405]),.004,tailLED);
 },spec('尾顶导流翼沿车顶曲线延伸，盖住后风挡上缘，带高位制动灯。'));
 part('roofHeaderSkin','弧形风挡上缘与前顶饰板','exterior',[0,0,0],[0,.28,0],g=>{
  patch(g,(u,v)=>{const a=2*u-1;return[a*.755,lerp(1.58,1.616+.047*(1-a*a),v)+.008*Math.sin(Math.PI*v),lerp(.322,.352,v)]},48,10);
 },spec('横贯前风挡上方的弧形过渡饰板，将前风挡、车顶玻璃与两侧 A 柱外饰连续连接。',{roofLift:true}));
 // Curved, dark glazing turns the exposed cage into a coherent greenhouse.
 replaceGeometry(byId.get('frame'),g=>{
  patch(g,(u,v)=>{const a=2*u-1,w=lerp(.85,.75,v);return[a*w,lerp(1.095,1.58,v)+.025*(1-a*a)*Math.sin(Math.PI*v),lerp(-.36,.33,v)-.055*(1-a*a)*Math.sin(Math.PI*v)]},48,36,glass);
  tube(g,[cabin.nodes.cowlL,cabin.nodes.cowlR],.008,piano);
 });
 for(const [id,z0,z1,w0,w1,y0,y1] of[['glassRoofF',.33,1.215,.75,.78,1.58,1.60],['glassRoofR',1.225,2.28,.78,.73,1.60,1.52]])replaceGeometry(byId.get(id),g=>{
  patch(g,(u,v)=>{const a=2*u-1;return[a*lerp(w0,w1,v),lerp(y0,y1,v)+.036+.047*(1-a*a),lerp(z0,z1,v)]},48,38,glass);
  for(const v of[0,1])tube(g,curve(t=>{const a=2*t-1;return[a*lerp(w0,w1,v),lerp(y0,y1,v)+.036+.047*(1-a*a),lerp(z0,z1,v)]}),.005,piano);
 });
 replaceGeometry(byId.get('rearGlass'),g=>{patch(g,(u,v)=>{const a=2*u-1;return[a*lerp(.73,.82,v),lerp(1.52,.98,v)+.038*(1-a*a),lerp(2.28,2.84,v)+.04*(1-a*a)*Math.sin(Math.PI*v)]},48,32,glass)});
 for(const p of byId.values())if(p.id.endsWith('Glass')&&p.parent?.startsWith('door'))p.object.traverse(o=>{if(o.isMesh&&o.material.transparent){o.material=glass}});
 part('roofSensor','车顶感知模组外罩','exterior',[0,1.66,.43],[0,.15,0],g=>{box(g,[.18,.045,.11],[0,0,0],piano,.018);box(g,[.15,.023,.009],[0,0,-.057],glass,.006)},spec('车顶前部低矮感知外罩，造型参考整车布局；未扩展辅助驾驶传感器内部结构。',{roofLift:true}));
 part('undertray','底部护板与电池舱外轮廓','exterior',[0,.185,.64],[0,-.12,0],g=>{box(g,[1.54,.10,2.47],[0,0,0],M.black,.04);for(const z of[-1.05,-.5,0,.5,1.05])box(g,[1.45,.012,.018],[0,-.055,z],rimDark,.003)},spec('平整底部轮廓将两轴之间的下车体连起来，仅作为车身外观和离地间隙的空间表达。'));
 for(const s of[-1,1])for(const [axle,z]of[['Front',exterior.frontAxle],['Rear',exterior.rearAxle]]){
  const n=s<0?'L':'R',id='wheel'+axle+n;
  part(id,(s<0?'左':'右')+(axle==='Front'?'前':'后')+'轮胎与锻造轮毂','exterior',[s*.895,.42,z],[s*.43,0,0],g=>{
   const wheel=new T.Group();wheel.rotation.z=-s*Math.PI/2;g.add(wheel);
   const profile=[[.265,-.116],[.328,-.12],[.36,-.104],[.373,-.067],[.375,0],[.373,.067],[.36,.104],[.328,.123],[.265,.123],[.265,-.116]];
   mesh(wheel,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),96),M.rubber);
   mesh(wheel,new T.LatheGeometry([[.243,-.11],[.261,-.11],[.268,.115],[.258,.132],[.243,.132]].map(p=>new T.Vector2(...p)),96),rimMetal);
   const rim=torus(wheel,.255,.006,[0,.136,0],rimMetal);rim.rotation.x=-Math.PI/2;
   const disc=cyl(wheel,.221,.012,[0,.089,0],brakeMetal,64);cyl(wheel,.075,.048,[0,.115,0],rimDark,48);cyl(wheel,.051,.010,[0,.146,0],rimMetal,40);
   for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5+.20;
    for(const offset of[-.055,.055]){
     const points=[[Math.cos(a)*.057,.143,Math.sin(a)*.057],[Math.cos(a+offset)*.16,.140,Math.sin(a+offset)*.16],[Math.cos(a+offset+.10)*.248,.129,Math.sin(a+offset+.10)*.248]];
     rail(wheel,points,.024,.012,rimMetal);
    }
    const a2=a+.25;const bolt=cyl(wheel,.008,.012,[Math.cos(a2)*.039,.156,Math.sin(a2)*.039],piano,6);
   }
   box(wheel,[.065,.035,.19],[.17,.111,0],caliper,.018);
   for(const y of[-.075,-.025,.025,.075]){const t=torus(wheel,.374,.0016,[0,y,0],piano);t.rotation.x=-Math.PI/2}
   const holeGeo=new T.CylinderGeometry(.0033,.0033,.001,8),holes=new T.InstancedMesh(holeGeo,piano,72),dummy=new T.Object3D();
   for(let i=0;i<72;i++){const a=i/36*Math.PI*2,r=i<36?.18:.205;dummy.position.set(Math.cos(a)*r,.096,Math.sin(a)*r);dummy.updateMatrix();holes.setMatrixAt(i,dummy.matrix)}wheel.add(holes);
   for(let i=0;i<48;i++){const a=i/48*Math.PI*2;const points=[-.085,.0,.085].map(y=>{const q=a+y*.8;return[Math.cos(q)*.3747,y,Math.sin(q)*.3747]});tube(wheel,points,.001,piano)}
   const lettering=decal(wheel,'E V   P E R F O R M A N C E',.28,.023,[0,.125,-.316],{color:'#86918d'});lettering.rotation.x=-Math.PI/2;
  },spec('宽胎、五组双辐轮毂、打孔制动盘和金色卡钳。圆形轮拱为车轮留出可见间隙；四轮接触同一地面。',{specs:[['轮毂级别','21 英寸（建模）'],['车轮外径','750 mm（建模）'],['轴距参考','3,000 mm'],['造型','原创轮辐 / 轮胎几何']]}));
 }
}
