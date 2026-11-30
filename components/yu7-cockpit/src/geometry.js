import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const materials=[];
export function mat(color,roughness=.5,metalness=.1,extra={}){
 const m=new T.MeshStandardMaterial({color,roughness,metalness,...extra});
 m.userData.original={color:m.color.clone(),emissive:m.emissive.clone(),metalness,roughness,map:m.map,transparent:m.transparent,opacity:m.opacity};
 materials.push(m);return m;
}
export const M={
 body:mat('#305b65',.38,.45),trim:mat('#677d7f',.78,.04),seat:mat('#918575',.92,.02),seatSide:mat('#434e50',.85,.03),
 glazing:mat('#91c0ca',.12,.26,{transparent:true,opacity:.12,depthWrite:false,side:T.DoubleSide}),
 skin:mat('#292e34',.84,.05),leather:mat('#333d45',.8,.03),seam:mat('#718590',.7),
 black:mat('#10181f',.56,.12),dark:mat('#1d2831',.45,.42),silver:mat('#aebec5',.3,.8),
 steel:mat('#637986',.38,.8),chrome:mat('#c6d9de',.2,.95),green:mat('#134638',.61,.22),
 blue:mat('#173e54',.55,.2),chip:mat('#141d28',.56,.22),gold:mat('#cea65e',.32,.75),
 copper:mat('#a86d39',.42,.7),cyan:mat('#51dfc5',.24,.4,{emissive:'#21bdb1',emissiveIntensity:.55}),
 orange:mat('#ef9b61',.4,.2,{emissive:'#a94e18',emissiveIntensity:.15}),
 glass:mat('#16333b',.13,.65,{transparent:true,opacity:.24,depthWrite:false}),
 optic:mat('#72e9e7',.1,.7,{emissive:'#27c8d7',emissiveIntensity:.7}),
 white:mat('#d4dfe2',.72,.03),red:mat('#f26760',.55,.2),rubber:mat('#12191e',.94,0)
};
const boxCache=new Map();
export function box(parent,size,pos=[0,0,0],material=M.dark,r=.008){
 const key=[...size,r].join(',');let geo=boxCache.get(key);
 if(!geo){geo=r>0?new RoundedBoxGeometry(...size,2,Math.min(r,...size.map(s=>s*.45))):new T.BoxGeometry(...size);boxCache.set(key,geo)}
 return mesh(parent,geo,material,pos);
}
export function mesh(parent,geo,material,pos=[0,0,0]){const m=new T.Mesh(geo,material);m.position.fromArray(pos);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
export function cyl(parent,r,h,pos=[0,0,0],material=M.steel,segments=32,r2=r){return mesh(parent,new T.CylinderGeometry(r,r2,h,segments),material,pos)}
export function torus(parent,r,t,pos=[0,0,0],material=M.silver,arc=Math.PI*2){return mesh(parent,new T.TorusGeometry(r,t,8,64,arc),material,pos)}
export function tube(parent,points,r=.003,material=M.black,closed=false){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed,'catmullrom',.2);
 return mesh(parent,new T.TubeGeometry(curve,Math.max(24,points.length*8),r,6,closed),material);
}
// A formed rectangular member. Each supplied section is exact: no spline overshoot
// at a body joint, unlike a decorative tube passing through approximate points.
export function rail(parent,points,width=.07,depth=.06,material=M.body){
 const ps=points.map(p=>new T.Vector3(...p)),v=[],idx=[];
 ps.forEach((p,i)=>{
  const tangent=ps[Math.min(i+1,ps.length-1)].clone().sub(ps[Math.max(0,i-1)]).normalize();
  const ref=Math.abs(tangent.x)>.9?new T.Vector3(0,0,1):new T.Vector3(1,0,0);
  const u=ref.addScaledVector(tangent,-ref.dot(tangent)).normalize(),n=new T.Vector3().crossVectors(tangent,u).normalize();
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])v.push(...p.clone().addScaledVector(u,a*width/2).addScaledVector(n,b*depth/2).toArray());
 });
 for(let i=0;i<ps.length-1;i++)for(let j=0;j<4;j++){const a=i*4+j,b=i*4+(j+1)%4,c=a+4,d=b+4;idx.push(a,c,b,b,c,d)}
 idx.push(0,1,2,0,2,3);const k=(ps.length-1)*4;idx.push(k,k+2,k+1,k,k+3,k+2);
 for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+2]]=[idx[i+2],idx[i]];
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();return mesh(parent,geo,material);
}
const sheetMaterials=new WeakMap();
export function surface(parent,points,material=M.glazing){
 if(material.side!==T.DoubleSide){if(!sheetMaterials.has(material)){const m=material.clone();m.side=T.DoubleSide;sheetMaterials.set(material,m)}material=sheetMaterials.get(material)}
 const geo=new T.BufferGeometry(),idx=[];for(let i=1;i<points.length-1;i++)idx.push(0,i,i+1);
 geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));geo.setIndex(idx);geo.computeVertexNormals();return mesh(parent,geo,material);
}
export function ribbon(parent,points,width=.04,material=M.black){
 const p=points.map(v=>new T.Vector3(...v)),v=[],idx=[];
 for(let i=0;i<p.length;i++){const tangent=p[Math.min(i+1,p.length-1)].clone().sub(p[Math.max(0,i-1)]).normalize();const side=new T.Vector3(1,0,0).addScaledVector(tangent,-tangent.x).normalize();v.push(...p[i].clone().addScaledVector(side,-width/2).toArray(),...p[i].clone().addScaledVector(side,width/2).toArray());if(i<p.length-1)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();const m=material.clone();m.side=T.DoubleSide;return mesh(parent,geo,m);
}
export function lathe(parent,profile,pos,material){return mesh(parent,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),40),material,pos)}
export function decal(parent,text,width,height,pos,opts={}){
 const c=document.createElement('canvas');c.width=opts.resolution||512;c.height=Math.round(c.width*height/width);
 const x=c.getContext('2d');if(opts.bg){x.fillStyle=opts.bg;x.fillRect(0,0,c.width,c.height)}
 x.fillStyle=opts.color||'#b9cdd6';x.textAlign='center';x.textBaseline='middle';x.font=`${opts.bold?'600':'400'} ${Math.floor(c.height*.53)}px Arial,Microsoft YaHei,sans-serif`;x.fillText(text,c.width/2,c.height/2,c.width*.94);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 const material=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide});
 const m=mesh(parent,new T.PlaneGeometry(width,height),material,pos);m.castShadow=false;return m;
}
export function screenTexture(kind){
 const c=document.createElement('canvas');c.width=kind==='sky'?2048:1024;c.height=kind==='sky'?192:640;
 const x=c.getContext('2d'),w=c.width,h=c.height;
 const bg=x.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#07161e');bg.addColorStop(.6,'#142e3b');bg.addColorStop(1,'#0d1c28');x.fillStyle=bg;x.fillRect(0,0,w,h);
 x.font='500 22px Arial';x.fillStyle='#9eb9c3';
 if(kind==='sky'){
  x.fillText('P',55,48);x.fillStyle='#e5fafb';x.font='600 95px Arial';x.fillText('0',120,132);x.font='20px Arial';x.fillStyle='#9ec6c9';x.fillText('km/h',197,132);
  x.fillStyle='#66e3ca';x.fillRect(310,90,130,5);x.font='26px Arial';x.fillText('82%',310,66);x.fillStyle='#c9dfe4';x.fillText('驻车 · 演示',310,140);
  x.strokeStyle='#4ce1ca';x.lineWidth=7;x.beginPath();x.moveTo(620,156);x.lineTo(720,90);x.lineTo(860,90);x.lineTo(940,44);x.stroke();
  x.fillStyle='#ecf5f5';x.font='29px Arial';x.fillText('城市探索',1040,86);x.font='21px Arial';x.fillStyle='#86aeb8';x.fillText('HyperVision   /   PANORAMIC',1040,126);
  x.strokeStyle='#315461';x.lineWidth=1;for(let i=0;i<30;i++){x.beginPath();x.moveTo(1500+i*10,125);x.lineTo(1500+i*10,125-Math.sin(i*.6)*26-30);x.stroke()}
  x.fillStyle='#d9eef1';x.font='25px Arial';x.fillText('NEON HORIZON',1840,83,180);x.fillStyle='#6fe1cf';x.fillText('21.0°',1840,137);
 }else if(kind==='rear'){
  x.fillStyle='#dff5f4';x.font='50px Arial';x.fillText('舒适空间',72,112);x.font='95px Arial';x.fillText('21.0°',72,275);x.font='28px Arial';x.fillStyle='#8badb9';x.fillText('CLIMATE     /     AUTO',72,330);
  for(let i=0;i<3;i++){x.fillStyle='#274551';x.beginPath();x.roundRect(70+i*300,420,250,130,20);x.fill();x.fillStyle='#6ae3cb';x.font='28px Arial';x.fillText(['座椅','音乐','灯光'][i],145+i*300,495)}
 }else{
  x.fillText('P     82%    528 km',36,42);x.textAlign='right';x.fillText('10:28    ◉',984,42);x.textAlign='left';
  // Procedural stylised map, not a live map or copied OEM UI.
  x.save();x.beginPath();x.roundRect(28,70,605,492,18);x.clip();x.fillStyle='#132a35';x.fillRect(28,70,605,492);
  x.strokeStyle='#254552';x.lineWidth=16;for(let i=0;i<10;i++){x.beginPath();x.moveTo(i*105-220,50);x.lineTo(i*105+70,580);x.stroke()}
  for(let i=0;i<7;i++){x.beginPath();x.moveTo(0,110+i*80);x.lineTo(680,35+i*80);x.stroke()}
  x.strokeStyle='#6ce6cd';x.lineWidth=9;x.lineJoin='round';x.beginPath();x.moveTo(280,500);x.lineTo(240,375);x.lineTo(415,350);x.lineTo(365,210);x.lineTo(535,187);x.stroke();x.fillStyle='#99ffeb';x.beginPath();x.moveTo(279,465);x.lineTo(258,505);x.lineTo(290,500);x.fill();
  x.fillStyle='#ddf6f4';x.font='28px Arial';x.fillText('探索下一程',65,122);x.font='18px Arial';x.fillStyle='#83aab8';x.fillText('CONCEPT NAVIGATION',65,153);x.restore();
  x.fillStyle='#213b48';x.beginPath();x.roundRect(654,70,342,280,18);x.fill();
  x.fillStyle='#63dbc9';x.font='21px Arial';x.fillText('NOW PLAYING',682,112);x.fillStyle='#d8ebec';x.font='29px Arial';x.fillText('Neon Horizon',682,241);x.font='20px Arial';x.fillStyle='#8eaeb9';x.fillText('Ambient / 04:28',682,279);x.fillStyle='#8ae9d8';x.fillRect(683,313,272,3);
  x.fillStyle='#213b48';x.beginPath();x.roundRect(654,368,342,194,18);x.fill();x.fillStyle='#dbeff0';x.font='27px Arial';x.fillText('座舱舒适',680,412);x.fillStyle='#67dfca';x.font='58px Arial';x.fillText('21.0°',680,492);x.font='18px Arial';x.fillStyle='#9cb8c2';x.fillText('AUTO     双区空调',680,532);
  x.fillStyle='#b4d0d7';x.font='22px Arial';x.fillText('⌂       导航       媒体       车辆       应用',55,611);x.textAlign='right';x.fillText('21.0°   ❄',970,611);
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex;
}
export function display(parent,w,h,pos,kind){const material=mat('#ffffff',.35,.1,{map:screenTexture(kind),emissive:'#ffffff',emissiveMap:null,emissiveIntensity:.8});material.emissiveMap=material.map;material.userData.screen=true;return mesh(parent,new T.PlaneGeometry(w,h),material,pos)}
export function pcb(parent,w,d,pos,seed=1){
 box(parent,[w,.006,d],pos,M.green,.002);
 let rng=seed;const rand=()=>{rng=(rng*1664525+1013904223)>>>0;return rng/4294967296};
 const geo=new T.BoxGeometry(1,1,1),inst=new T.InstancedMesh(geo,M.chip,90),solder=new T.InstancedMesh(geo,M.gold,90),dummy=new T.Object3D();
 for(let i=0;i<90;i++){const x=pos[0]+(rand()-.5)*w*.9,z=pos[2]+(rand()-.5)*d*.9,s=.003+rand()*.008;
  dummy.position.set(x,pos[1]+.005,z);dummy.scale.set(s,.003,s*.5);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);
  dummy.position.y+=.0003;dummy.scale.set(s*1.4,.001,s*.57);dummy.updateMatrix();solder.setMatrixAt(i,dummy.matrix);
 }parent.add(inst,solder);
 const points=[];for(let i=0;i<22;i++){const x=pos[0]+(rand()-.5)*w*.9,z=pos[2]+(rand()-.5)*d*.9;points.push(x,pos[1]+.0032,z,x+.012,pos[1]+.0032,z,x+.012,pos[1]+.0032,z,x+.012,pos[1]+.0032,z+.017)}
 const trace=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points,3)),new T.LineBasicMaterial({color:'#548b59',transparent:true,opacity:.65}));parent.add(trace);
}
export function connector(parent,pos,w=.04,color=M.black){
 box(parent,[w,.018,.025],pos,color,.002);box(parent,[w*.85,.009,.002],[pos[0],pos[1],pos[2]+.013],M.rubber,.001);
 for(let i=0;i<8;i++)box(parent,[.0015,.003,.003],[pos[0]-w*.35+i*w*.1,pos[1],pos[2]+.014],M.gold,0);
 box(parent,[w*.5,.004,.013],[pos[0],pos[1]+.01,pos[2]],M.steel,.001);
}
let screwGeo;
export function screw(parent,scale=1){
 if(!screwGeo){
  const shaft=new T.CylinderGeometry(.0013,.0013,.008,12);shaft.translate(0,-.004,0);
  const head=new T.CylinderGeometry(.0027,.0029,.0018,20);head.translate(0,.0009,0);
  const ring=new T.CylinderGeometry(.0031,.0031,.0005,20);
  const path=[];for(let i=0;i<=96;i++){const a=i/96*Math.PI*12;path.push(new T.Vector3(Math.cos(a)*.0014,-.0008-i/96*.0068,Math.sin(a)*.0014))}
  const thread=new T.TubeGeometry(new T.CatmullRomCurve3(path),96,.00022,3,false);
  screwGeo=mergeGeometries([shaft,head,ring,thread]);
 }
 const s=mesh(parent,screwGeo,M.silver);s.scale.setScalar(scale);
 const shape=new T.Shape();for(let i=0;i<24;i++){const a=i/24*Math.PI*2,r=(i%4===0||i%4===3?.00135:.00083)*scale;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?shape.lineTo(x,y):shape.moveTo(x,y)}shape.closePath();
 const slot=mesh(parent,new T.ShapeGeometry(shape),M.black,[0,.00183*scale,0]);slot.rotation.x=-Math.PI/2;
}
export function speaker(parent,r=.045){
 const base=cyl(parent,r,.018,[0,0,0],M.black);base.rotation.x=Math.PI/2;
 const cone=lathe(parent,[[0,0],[r*.25,-.003],[r*.7,.008],[r*.93,.01],[r,.005]],[0,0,.016],M.leather);cone.rotation.x=Math.PI/2;
 torus(parent,r*.92,.003,[0,0,.022],M.rubber);const dome=mesh(parent,new T.SphereGeometry(r*.22,16,8),M.dark,[0,0,.023]);dome.scale.z=.4;
 for(let i=0;i<4;i++){const a=i*Math.PI/2;const b=cyl(parent,.002,.001,[Math.cos(a)*r*.8,Math.sin(a)*r*.8,.024],M.silver,10);b.rotation.x=Math.PI/2}
}
export function loftDash(parent){
 const v=[],idx=[],n=36;
 for(let i=0;i<=n;i++){const x=-.83+i/n*1.66,curve=Math.cos(x*1.8)*.035;
  const ring=[[x,1.035+curve,.055+curve],[x,1.14+curve,-.13],[x,1.12,-.39+Math.abs(x)*.12],[x,.92,-.34+Math.abs(x)*.10],[x,.87,.015+curve]];ring.forEach(p=>v.push(...p));
 }
 for(let i=0;i<n;i++)for(let j=0;j<5;j++){const a=i*5+j,b=i*5+(j+1)%5,c=(i+1)*5+j,d=(i+1)*5+(j+1)%5;idx.push(a,b,c,b,d,c)}
 for(const i of[0,n])for(let j=1;j<4;j++)idx.push(i*5,i*5+j,i*5+j+1);
 for(let i=0;i<idx.length;i+=3){const a=idx[i];idx[i]=idx[i+2];idx[i+2]=a}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();mesh(parent,g,M.skin);
 const pts=[];for(let i=0;i<=30;i++){const x=-.81+i/30*1.62;pts.push([x,1.018+Math.cos(x*1.8)*.035,.069+Math.cos(x*1.8)*.035])}
 tube(parent,pts,.005,M.steel);tube(parent,pts.map(p=>[p[0],p[1]-.008,p[2]+.002]),.0018,M.cyan);
}
