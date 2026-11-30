import * as T from 'three';
import {M,box,cyl,tube,rail,surface,ribbon,speaker,decal} from './geometry.js';

// Metres. -Z is forward, +Z is rearward. These are shared concept packaging
// datums, not Xiaomi CAD dimensions. Every body joint uses these same points.
export const cabin={
 floorY:.18,frontZ:-.42,rearZ:2.88,seatCenters:[[-.46,.53,.79],[.46,.53,.79],[0,.54,1.94]],
 nodes:{},members:[],speakerMounts:[],seats:5,doors:4,
 description:'两排五座乘员舱；结构尺寸与截面为概念重建，不作原厂或强度数据。'
};
for(const s of[-1,1]){
 const n=s<0?'L':'R';
 Object.assign(cabin.nodes,{
  ['sillF'+n]:[s*.88,.24,-.35],['sillB'+n]:[s*.88,.24,1.22],['sillC'+n]:[s*.88,.24,2.58],
  ['cowl'+n]:[s*.85,1.095,-.36],['aTop'+n]:[s*.75,1.58,.33],
  ['bTop'+n]:[s*.78,1.60,1.22],['cTop'+n]:[s*.73,1.52,2.28],['rearBelt'+n]:[s*.82,.98,2.84]
 });
}
export function buildCabin({part,bolts,byId}){
 const N=cabin.nodes;
 const extra=(desc,specs=[],more={})=>({context:true,source:null,evidence:'结构与尺寸 · 概念重建',desc,specs:[...specs,['尺寸依据','统一空间约束，非原厂 CAD']],...more});
 const member=(id,name,keys,delta,width,depth)=>{
  const points=keys.map(k=>N[k]);cabin.members.push({id,nodes:keys,points,width,depth});
  return part(id,name,'structure',[0,0,0],delta,g=>{rail(g,points,width,depth,M.body);rail(g,points.map(p=>[p[0]*.986,p[1]-.008,p[2]]),width*.63,depth*.75,M.trim)},extra('与相邻构件共用装配节点的成形梁。装配时端点连续，拆解位移仅用于观察连接关系。',[['构件','闭口截面 / 内饰包覆'],['连接','共享立柱、顶梁、门槛节点']]));
 };
 part('floor','完整乘员舱地板与地毯','structure',[0,0,0],[0,-.16,0],g=>{
  box(g,[1.78,.055,3.30],[0,.165,1.23],M.dark,.055);
  box(g,[1.64,.016,2.82],[0,.201,1.01],M.black,.035);
  for(const x of[-.46,.46])for(const z of[.11,1.47]){box(g,[.57,.012,.69],[x,.218,z],M.rubber,.028);for(let i=0;i<11;i++)box(g,[.49,.002,.012],[x,.226,z-.25+i*.05],M.dark,.003)}
  for(const x of[-.58,.58])for(const z of[.54,1.01])box(g,[.10,.05,.08],[x,.218,z],M.steel,.006);
 },extra('连续地板覆盖前围、前排脚坑、后排脚坑和后舱。四条座椅导轨落在地板安装座上，前围、门槛和立柱均有连接。',[['建模范围','约 1.78 × 3.30 m'],['布局','两排五座 / 平整后排脚部空间']]));
 for(const s of[-1,1]){
  const n=s<0?'L':'R',label=s<0?'左':'右';
  member('sill'+n,label+'侧门槛纵梁',['sillF'+n,'sillB'+n,'sillC'+n],[s*.12,-.12,0],.12,.13);
  member('hingePillar'+n,label+'前围侧柱 / 铰链座',['sillF'+n,'cowl'+n],[s*.16,0,-.16],.10,.10);
  member('pillarA'+n,label+'侧 A 柱',['cowl'+n,'aTop'+n],[s*.25,.30,-.16],.075,.082);
  member('pillarB'+n,label+'侧 B 柱',['sillB'+n,'bTop'+n],[s*.30,.12,0],.085,.10);
  member('pillarC'+n,label+'侧 C 柱',['sillC'+n,'cTop'+n],[s*.28,.18,.18],.13,.12);
  member('roofRail'+n,label+'侧车顶纵梁',['aTop'+n,'bTop'+n,'cTop'+n],[s*.18,.55,0],.085,.065);
  part('sillTrim'+n,label+'侧迎宾踏板','structure',[s*.84,.314,1.08],[s*.19,.10,0],g=>{box(g,[.075,.014,2.50],[0,0,0],M.silver,.009);const d=decal(g,'X I A O M I   /   C O C K P I T',.43,.024,[0,.009,-.60],{color:'#264a4e'});d.rotation.set(-Math.PI/2,0,Math.PI/2)},extra('门槛上表面的迎宾饰板，覆盖纵梁安装区域。'));
 }
 member('cowl','前风挡下横梁 / 前围上沿',['cowlL','cowlR'],[0,.13,-.24],.10,.08);
 member('headerFront','前顶横梁',['aTopL','aTopR'],[0,.53,-.07],.10,.065);
 member('headerMiddle','B 柱车顶横梁',['bTopL','bTopR'],[0,.62,0],.075,.055);
 member('headerRear','后顶横梁',['cTopL','cTopR'],[0,.50,.10],.10,.065);
 for(const [id,z]of[['crossFront',.48],['crossRear',1.96]])part(id,id==='crossFront'?'前排座椅地板横梁':'后排座椅地板横梁','structure',[0,.16,z],[0,-.20,0],g=>{box(g,[1.64,.075,.11],[0,0,0],M.steel,.008);for(const x of[-.58,-.34,.34,.58])box(g,[.10,.045,.08],[x,.055,0],M.body,.006)},extra('横梁在座椅下方与左右门槛相交，支撑座椅安装座。'));
 part('bulkhead','前围隔板与脚坑隔音层','structure',[0,0,0],[0,0,-.38],g=>{
  rail(g,[[-.81,.20,-.35],[-.81,.80,-.39],[-.81,1.06,-.36]],.045,.065,M.dark);
  surface(g,[[-.83,.20,-.36],[.83,.20,-.36],[.83,1.09,-.40],[-.83,1.09,-.40]],M.dark);
  box(g,[1.56,.43,.022],[0,.49,-.36],M.black,.03);
  box(g,[.24,.10,.03],[-.48,.70,-.34],M.rubber,.01);
 },extra('前围上接风挡下横梁，下接连续地板，两侧接前围侧柱。仪表台与 HVAC 布置在隔板的乘员侧。'));
 part('frame','前风挡玻璃与黑色陶瓷边带','structure',[0,0,0],[0,.33,-.48],g=>{
  surface(g,[N.cowlL,N.cowlR,N.aTopR,N.aTopL],M.glazing);
  const boundary=[N.cowlL,N.cowlR,N.aTopR,N.aTopL,N.cowlL];tube(g,boundary,.007,M.black);
  surface(g,[[-.83,1.105,-.351],[.83,1.105,-.351],[.813,1.205,-.207],[-.813,1.205,-.207]],M.black);
 },extra('风挡下沿固定在前围横梁，上沿固定在前顶横梁，两侧贴合 A 柱。上沿向车尾倾斜；不再与车身脱离。',[['安装','A 柱 + 前围 + 前顶横梁闭环'],['角度','约 35° 对水平面（建模）']],{glazing:true}));
 // Reflection image follows the windscreen, rather than floating as an extra screen.
 const sky=byId.get('sky');byId.get('frame').object.add(sky.object);sky.parent='frame';sky.context=true;
 sky.base.set(0,1.177,-.233);sky.object.position.copy(sky.base);sky.object.rotation.x=Math.atan2(.69,.485);sky.baseQ.copy(sky.object.quaternion);
 part('headliner','车顶内衬与侧沿饰板','structure',[0,0,0],[0,.64,0],g=>{
  for(const s of[-1,1])rail(g,[[s*.685,1.55,.37],[s*.72,1.566,1.22],[s*.675,1.487,2.23]],.12,.022,M.trim);
  box(g,[1.42,.022,.105],[0,1.54,.39],M.trim,.012);box(g,[1.46,.022,.085],[0,1.56,1.22],M.trim,.009);box(g,[1.33,.022,.11],[0,1.48,2.23],M.trim,.01);
 },extra('环形顶棚内衬围绕两片天幕玻璃布置，为阅读灯、扬声器和拉手提供安装面。',[],{roofLift:true}));
 for(const [id,name,ps]of[
  ['glassRoofF','前排全景天幕玻璃',[[-.70,1.582,.39],[.70,1.582,.39],[.737,1.604,1.18],[-.737,1.604,1.18]]],
  ['glassRoofR','后排全景天幕玻璃',[[-.737,1.604,1.27],[.737,1.604,1.27],[.69,1.524,2.24],[-.69,1.524,2.24]]]
 ])part(id,name,'structure',[0,0,0],[0,.90,id.endsWith('R')?.12:0],g=>{surface(g,ps,M.glazing);tube(g,[...ps,ps[0]],.006,M.black)},extra('玻璃嵌在顶纵梁和横梁围成的开口内。透明程度为便于观察内部的展示设置；可掀起观察座椅与顶棚附件。',[['构成','玻璃 / 密封边'],['依据','YU7 全景天幕布局参考']],{source:0,roofLift:true,glazing:true}));
 const overhead=byId.get('roof');byId.get('headliner').object.add(overhead.object);overhead.parent='headliner';overhead.base.set(0,1.515,.40);overhead.object.position.copy(overhead.base);
 part('mirror','车内后视镜与风挡支座','display',[0,1.405,.265],[0,-.05,.24],g=>{rail(g,[[0,.02,-.03],[0,.08,.02]],.026,.022,M.black);box(g,[.245,.070,.028],[0,0,.035],M.black,.018);box(g,[.222,.053,.002],[0,0,.051],M.silver,.01)},extra('后视镜支座贴合前风挡内侧，镜体朝向后排。'));
 for(const s of[-1,1]){
  const n=s<0?'L':'R';
  part('visor'+n,(s<0?'主驾':'副驾')+'遮阳板','comfort',[s*.41,1.514,.42],[0,-.18,.06],g=>{box(g,[.29,.024,.15],[0,0,0],M.trim,.015);box(g,[.13,.003,.07],[0,-.014,0],M.dark,.006);rail(g,[[s*.11,.012,-.052],[s*.11,.03,-.082]],.013,.013,M.chrome)},extra('与前顶内衬安装座连接的遮阳板和化妆镜盖。',[],{parent:'headliner'}));
  for(const z of[.78,1.86])part('grab'+n+Math.round(z*100),(s<0?'左':'右')+(z<1?'前':'后')+'顶棚拉手','comfort',[s*.675,1.515,z],[s*.06,-.13,0],g=>{tube(g,[[0,0,-.065],[-s*.035,-.035,-.052],[-s*.035,-.035,.052],[0,0,.065]],.008,M.trim);for(const k of[-.065,.065])box(g,[.035,.016,.035],[0,0,k],M.dark,.006)},extra('拉手两端固定于顶棚侧沿，不悬浮在乘员空间。',[],{parent:'headliner'}));
 }
 // Four frameless doors: origin is the vertical hinge axis. Children use door-local
 // coordinates, so glass, trim, window lift and speakers follow the door's rotation.
 const doorMounts=[];
 for(const s of[-1,1])for(const rear of[false,true]){
  const n=s<0?'L':'R',id=(rear?'doorRear':'door')+n,z0=rear?1.28:-.30,len=rear?1.20:1.46,label=(s<0?'左':'右')+(rear?'后':'前');
  part(id,label+'门壳与铰链总成','structure',[s*.885,.25,z0],[s*.63,0,rear?.12:-.08],g=>{
   const inside=-s*.012,outside=s*.066;
   const outline=[[inside,.075,.04],[inside,.64,.035],[inside,.72,.22],[inside,.72,len-.08],[inside,.61,len],[inside,.11,len-.06]];
   surface(g,outline,M.body);surface(g,outline.map(p=>[outside,p[1],p[2]]).reverse(),M.body);
   for(let i=0;i<outline.length;i++){const a=outline[i],b=outline[(i+1)%outline.length];surface(g,[a,b,[outside,b[1],b[2]],[outside,a[1],a[2]]],M.body)}
   tube(g,[...outline.map(p=>[-s*.021,p[1],p[2]]),[-s*.021,outline[0][1],outline[0][2]]],.006,M.rubber);
   rail(g,[[0,.39,.10],[0,.44,len-.14]],.036,.045,M.steel);
   for(const y of[.15,.53]){box(g,[.08,.055,.045],[-s*.014,y,0],M.steel,.004);cyl(g,.009,.072,[0,y,.002],M.chrome,16)}
   box(g,[.014,.032,.16],[outside+s*.004,.60,len-.30],M.chrome,.009);
  },extra('完整门壳绕前缘的竖直铰链轴开合；玻璃、内饰、升降器和扬声器均随门运动。门体与 A/B 柱、门槛及密封边共同闭合。',[['机构','双铰链 / 门锁 / 升降玻璃'],['开门角','约 62°（展示限位）']],{motion:'door',openAngle:s*1.08,hinge:[s*.885,.25,z0]}));
  part(id+'Trim',label+'门内饰与储物格','structure',[0,0,0],[-s*.16,.025,0],g=>{
   box(g,[.040,.50,len-.13],[-s*.045,.37,len/2],M.seatSide,.018);
   rail(g,[[-s*.065,.65,.09],[-s*.065,.66,len-.14]],.037,.05,M.dark);
   tube(g,[[-s*.085,.59,.11],[-s*.085,.585,len*.50],[-s*.08,.61,len-.14]],.0022,M.cyan);
   box(g,[.10,.075,len*.49],[-s*.085,.44,len*.55],M.seat,.019);
   box(g,[.065,.016,.16],[-s*.11,.485,len*.50],M.black,.005);
   for(let i=0;i<(rear?1:4);i++)box(g,[.027,.006,.018],[-s*.112,.496,len*.46+i*.025],M.chrome,.003);
   box(g,[.035,.025,.12],[-s*.082,.55,len*.79],M.chrome,.008);
   box(g,[.08,.11,len*.48],[-s*.076,.16,len*.67],M.dark,.018);
   box(g,[.035,.005,len*.40],[-s*.092,.216,len*.67],M.black,.006);
  },extra('内饰、扶手、车窗开关、内拉手和下储物格与门壳贴合。',[['内部','扬声器 / 线束 / 防撞梁']],{parent:id}));
  const glass=rear?
   [[-s*.005,.74,.01],[-s*.105,1.335,.01],[-s*.145,1.25,.95],[-s*.045,.74,1.13]]:
   [[-s*.025,.76,.005],[-s*.047,.88,.015],[-s*.135,1.30,.63],[-s*.105,1.34,1.48],[-s*.005,.74,1.48]];
  part(id+'Glass',label+'无框侧窗玻璃','structure',[0,0,0],[0,.34,0],g=>{surface(g,glass,M.glazing);tube(g,[...glass,glass[0]],.0035,M.black)},extra('上沿与车顶密封条、A/B/C 柱轮廓相接，关闭时覆盖完整侧窗开口；随门铰链转动。',[['形式','无框侧窗布局'],['厚度','曲面玻璃简化']],{parent:id,glazing:true}));
  part(id+'Lift',label+'玻璃升降器与电机','comfort',[0,0,0],[-s*.10,0,.02],g=>{for(const z of[.26,len-.25])rail(g,[[0,.19,z],[0,.64,z]],.018,.020,M.steel);rail(g,[[0,.24,.26],[0,.59,len-.25]],.014,.013,M.chrome);rail(g,[[0,.59,.26],[0,.24,len-.25]],.014,.013,M.chrome);box(g,[.035,.08,.10],[-s*.01,.31,len*.52],M.dark,.008);cyl(g,.027,.045,[-s*.015,.32,len*.5],M.steel,20)},extra('门内导轨、电机和升降传动的简化结构，装配时收在门壳与内饰之间。',[],{parent:id,phase:.25}));
  part(id+'Latch',label+'门锁与锁扣','structure',[0,.56,len-.04],[s*.12,0,.08],g=>{box(g,[.041,.085,.040],[0,0,0],M.steel,.006);box(g,[.025,.034,.044],[0,0,.006],M.black,.004)},extra('锁体位于车门后缘；开合动画以铰链为转轴。',[],{parent:id}));
  bolts(id+'Trim',[[-s*.069,.19,.13],[-s*.069,.19,len-.16],[-s*.069,.62,len-.14]],{axis:'x',direction:-s,size:1.3});
  doorMounts.push({id,s,rear,len});
 }
 // Seat rail contact is at y=.244, the same height as the floor mounting pads.
 for(const s of[-1,1]){
  const n=s<0?'L':'R',id='seat'+n;
  part(id,(s<0?'主驾':'副驾')+'舒适座椅 / 坐垫底座','comfort',[s*.46,.53,.79],[s*.29,.16,.14],g=>{
   for(const x of[-.14,.14]){box(g,[.037,.038,.56],[x,-.263,0],M.steel,.004);box(g,[.030,.035,.40],[x,-.228,.025],M.chrome,.004)}
   box(g,[.38,.12,.37],[0,-.145,.035],M.dark,.018);
   for(const x of[-.17,.17])rail(g,[[x,-.21,-.16],[x,-.075,.16]],.025,.025,M.steel);
   box(g,[.44,.105,.51],[0,0,0],M.seat,.040);
   for(const x of[-.208,.208])box(g,[.070,.12,.48],[x,.032,0],M.seatSide,.028);
   for(let i=0;i<9;i++)tube(g,[[-.15,.056,-.205+i*.045],[0,.059,-.205+i*.045],[.15,.056,-.205+i*.045]],.001,M.seam);
   box(g,[.023,.025,.065],[s*.248,-.02,.01],M.chrome,.006);
   box(g,[.025,.07,.035],[-s*.245,.015,.18],M.black,.006);box(g,[.02,.012,.025],[-s*.245,.055,.18],M.red,.003);
  },extra('坐垫、两条导轨、升降支架和地板安装座连续连接。靠背、头枕及通风组件可分别拆解。',[['安装高度','座垫顶面约 0.59 m（模型）'],['位置','前排双独立座椅']]));
  part(id+'Back',(s<0?'主驾':'副驾')+'座椅靠背','comfort',[0,.37,.195],[0,.18,.19],g=>{
   box(g,[.445,.64,.105],[0,0,0],M.seat,.041);for(const x of[-.205,.205])box(g,[.075,.59,.13],[x,0,-.005],M.seatSide,.029);
   for(let i=0;i<9;i++)tube(g,[[-.15,-.25+i*.06,-.054],[0,-.25+i*.06,-.060],[.15,-.25+i*.06,-.054]],.001,M.seam);
   box(g,[.33,.30,.022],[0,-.11,.064],M.dark,.02);box(g,[.28,.085,.016],[0,-.16,.078],M.black,.01);
  },extra('靠背下缘与坐垫后部衔接，向车尾后倾；背面含储物袋。',[],{parent:id,rot:[.12,0,0]}));
  part(id+'Head',(s<0?'主驾':'副驾')+'头枕与支撑杆','comfort',[0,.43,0],[0,.20,0],g=>{for(const x of[-.075,.075])cyl(g,.006,.12,[x,-.09,0],M.chrome,12);box(g,[.28,.18,.12],[0,0,0],M.seat,.033)},extra('头枕金属杆插入靠背上沿，两侧音响单元安装在头枕内。',[],{parent:id+'Back'}));
  part(id+'fan',(s<0?'主驾':'副驾')+'座椅通风模块','comfort',[0,-.067,0],[0,-.13,0],g=>{box(g,[.21,.028,.20],[0,0,0],M.dark,.012);cyl(g,.066,.031,[0,0,0],M.black,32);for(let i=0;i<9;i++){const a=i*Math.PI*2/9;const b=box(g,[.013,.006,.04],[Math.cos(a)*.04,-.019,Math.sin(a)*.04],M.silver,.002);b.rotation.y=-a}},extra('离心风机与座垫空气分配层位于坐垫下方。',[],{parent:id}));
  bolts(id,[[-.14,-.241,-.22],[.14,-.241,-.22],[-.14,-.241,.22],[.14,-.241,.22]],{axis:'y',size:2});
  part('beltFront'+n,(s<0?'主驾':'副驾')+'三点式安全带','comfort',[0,0,0],[s*.17,0,.06],g=>{
   box(g,[.05,.11,.075],[s*.819,.40,1.23],M.dark,.009);box(g,[.045,.06,.075],[s*.79,1.30,1.22],M.black,.01);
   ribbon(g,[[s*.79,1.29,1.20],[s*.78,.93,1.20],[s*.78,.48,1.18],[s*.80,.30,1.19]],.038);
   box(g,[.05,.035,.017],[s*.78,.80,1.20],M.chrome,.003);
  },extra('卷收器与上导向环安装于 B 柱，织带沿柱侧收纳，锁扣固定在座椅内侧。',[['约束关系','B 柱 → 导向环 → 地板 / 座椅锁扣']]));
 }
 part('seatRear','后排三人座椅坐垫与底座','comfort',[0,.54,1.94],[0,.14,.40],g=>{
  box(g,[1.32,.065,.35],[0,-.31,.07],M.steel,.009);
  box(g,[1.43,.20,.42],[0,-.19,.06],M.dark,.025);box(g,[1.47,.11,.52],[0,0,0],M.seat,.04);
  for(const x of[-.72,-.245,.245,.72])box(g,[.043,.11,.48],[x,.028,0],M.seatSide,.016);
  for(const x of[-.48,0,.48])for(let i=0;i<7;i++)tube(g,[[x-.18,.06,-.19+i*.06],[x,.064,-.19+i*.06],[x+.18,.06,-.19+i*.06]],.001,M.seam);
  for(const x of[-.28,.28,.64]){box(g,[.025,.042,.032],[x,.067,.20],M.black,.003);box(g,[.020,.010,.025],[x,.091,.20],M.red,.002)}
 },extra('后排坐垫跨接后排地板横梁，提供三个座位；坐垫、左右分段靠背和三个头枕独立建模。',[['座位数','后排 3 座'],['脚部空间','前后排坐垫之间约 0.6 m（模型）']]));
 for(const [suffix,x,w]of[['L',-.245,.96],['R',.485,.48]]){
  const id='rearBack'+suffix;
  part(id,suffix==='L'?'后排左侧 / 中央分段靠背':'后排右侧分段靠背','comfort',[x,.34,.205],[suffix==='L'?-.10:.10,.16,.13],g=>{box(g,[w,.61,.12],[0,0,0],M.seat,.04);for(const xx of[-w/2+.025,w/2-.025])box(g,[.055,.56,.13],[xx,0,-.008],M.seatSide,.02);for(let i=0;i<8;i++)tube(g,[[-w/2+.07,-.22+i*.06,-.061],[w/2-.07,-.22+i*.06,-.061]],.001,M.seam)},extra('分段后排靠背与坐垫衔接，朝车尾后倾，为后三个乘员提供支撑。',[],{parent:'seatRear',rot:[.16,0,0]}));
 }
 for(const [i,x,parent]of[[0,-.235,'rearBackL'],[1,.245,'rearBackL'],[2,0,'rearBackR']])part('rearHead'+i,['后排左','后排中','后排右'][i]+'头枕','comfort',[x,.40,0],[0,.18,0],g=>{for(const q of[-.055,.055])cyl(g,.005,.12,[q,-.10,0],M.chrome,12);box(g,[i===1?.22:.27,.16,.11],[0,0,0],M.seat,.029)},extra('后排头枕通过两根支撑杆连接对应靠背。',[],{parent}));
 part('rearArmrest','后排中央扶手与杯架','comfort',[.245,-.025,-.077],[0,-.06,-.30],g=>{box(g,[.25,.35,.045],[0,0,0],M.seatSide,.018);box(g,[.14,.035,.012],[0,.08,-.03],M.dark,.007)},extra('后排中央扶手以收起状态嵌在中间靠背；拆解后可查看组件。',[],{parent:'rearBackL'}));
 bolts('seatRear',[[-.60,-.08,-.16],[.60,-.08,-.16],[-.60,-.08,.16],[.60,-.08,.16]],{axis:'y',size:2});
 for(const s of[-1,1]){
  const n=s<0?'L':'R';
  part('quarter'+n,(s<0?'左':'右')+'后舱轮罩与侧围内饰','structure',[0,0,0],[s*.30,0,.15],g=>{
   box(g,[.17,.43,.58],[s*.76,.53,2.56],M.seatSide,.04);box(g,[.20,.055,.55],[s*.76,.77,2.56],M.dark,.02);
   rail(g,[[s*.83,.77,2.37],[s*.82,.98,2.84]],.085,.065,M.trim);
  },extra('后舱侧围连接 C 柱、地板与尾部饰板，为后环绕音响提供封闭安装面。'));
  part('beltRear'+n,(s<0?'左':'右')+'后排安全带','comfort',[0,0,0],[s*.18,0,.14],g=>{
   box(g,[.05,.08,.05],[s*.755,1.22,2.37],M.black,.008);
   ribbon(g,[[s*.755,1.22,2.37],[s*.71,.92,2.26],[s*.70,.62,2.19],[s*.75,.37,2.26]],.037);
  },extra('后排外侧安全带上导向安装于 C 柱饰板，织带沿后排座椅外侧收纳。'));
 }
 part('beltRearCenter','后排中央安全带','comfort',[0,0,0],[0,.12,.10],g=>{ribbon(g,[[.18,.285,-.073],[.18,.02,-.074],[.18,-.28,-.074]],.036);box(g,[.045,.025,.02],[.18,-.17,-.082],M.chrome,.002)},extra('中央织带和卷收机构集成于后排靠背，避免无支撑的悬空固定点。',[],{parent:'rearBackL'}));
 part('cargoFloor','后舱行李厢盖板','structure',[0,.32,2.61],[0,.18,.35],g=>{box(g,[1.36,.025,.48],[0,0,0],M.black,.018);box(g,[.09,.005,.035],[0,.015,.14],M.dark,.005);for(const x of[-.62,.62])for(const z of[-.18,.18]){const a=cyl(g,.015,.005,[x,.016,z],M.chrome,16);a.scale.z=.65}},extra('后排靠背之后的行李厢盖板、拉手与固定环，向下连接连续地板。'));
 part('rearClosure','尾门内饰与后舱闭合板','structure',[0,0,0],[0,.02,.52],g=>{
  box(g,[1.67,.63,.055],[0,.59,2.86],M.seatSide,.04);box(g,[1.18,.34,.022],[0,.59,2.82],M.dark,.02);
  rail(g,[N.cTopL,N.rearBeltL,N.rearBeltR,N.cTopR],.065,.065,M.body);
  tube(g,[[-.70,.28,2.82],[.70,.28,2.82],[.80,.95,2.80]],.007,M.rubber);
 },extra('尾部闭合总成把左右后侧围、后顶横梁与地板围合，构成完整乘员舱后边界。'));
 part('rearGlass','后风挡玻璃','structure',[0,0,0],[0,.23,.30],g=>{surface(g,[N.cTopL,N.cTopR,N.rearBeltR,N.rearBeltL],M.glazing);tube(g,[N.cTopL,N.cTopR,N.rearBeltR,N.rearBeltL,N.cTopL],.006,M.black);for(let i=0;i<7;i++){const t=(i+1)/8,y=1.52-.54*t,z=2.28+.56*t,x=.73+.09*t;tube(g,[[-x,y,z],[x,y,z]],.0007,M.copper)}},extra('后风挡四边贴合尾门与后顶横梁，带后窗加热线的展示几何。',[],{parent:'rearClosure',glazing:true}));
 // Front console is already part of the electronics model; extend its support
 // down to the floor instead of leaving its base above the cabin.
 part('consoleBase','中央扶手台支座与后排风道','structure',[0,0,0],[0,-.09,.16],g=>{box(g,[.24,.12,.72],[0,.275,.61],M.dark,.025);tube(g,[[0,.30,.34],[0,.30,.76],[0,.43,.90]],.045,M.black)},extra('扶手台底座落在地板中央，后排风道在台内延伸至后排出风口。'));
 part('rearVent','后排双出风口','comfort',[0,.48,.98],[0,.05,.22],g=>{box(g,[.23,.075,.045],[0,0,0],M.black,.009);for(const x of[-.06,.06])for(let i=0;i<5;i++)box(g,[.082,.004,.028],[x,-.023+i*.012,.022],M.steel,.001)},extra('后排出风口与中央扶手内部风道相接，位于后排控制屏下方。'));
 // Exactly 25 speakers, each attached to a named physical mounting surface.
 let spIndex=0;
 const sp=(parent,pos,r,name,rot=[0,0,0])=>{
  const id='sp'+spIndex++;
  part(id,name,'comfort',pos,new T.Vector3(0,0,.13).applyEuler(new T.Euler(...rot)).toArray(),g=>{speaker(g,r);const grill=new T.Group();g.add(grill);for(let i=-3;i<=3;i++){const h=Math.sqrt(Math.max(0,r*r*.78-i*i*r*r/16));if(h>0)rail(grill,[[i*r/4,-h,.027],[i*r/4,h,.027]],.0014,.0014,M.steel)}},extra('声学单元固定在对应安装面上，随父组件一起拆解或开合。25 单元数量参考高配资料，声道位置和口径为概念布置。',[['安装载体',byId.get(parent).name],['建模口径',Math.round(r*2000)+' mm'],['系统规模','25 扬声器 · 高配参考']],{parent,rot,source:0,evidence:'数量有据 / 安装位置演绎'}));
  cabin.speakerMounts.push({id,parent,pos});
 };
 for(const s of[-1,1]){
  const n=s<0?'L':'R';
  sp('dash',[s*.74,1.136,-.23],.025,(s<0?'左':'右')+'前台高音',[-Math.PI/2,0,0]);
  sp('dash',[s*.62,1.166,-.18],.037,(s<0?'左':'右')+'前台中音',[-Math.PI/2,0,0]);
  for(const rear of[false,true]){const id=(rear?'doorRear':'door')+n;sp(id,[-s*.084,.25,.27],.074,(s<0?'左':'右')+(rear?'后':'前')+'门低音',[0,-s*Math.PI/2,0]);sp(id,[-s*.084,.56,.17],.032,(s<0?'左':'右')+(rear?'后':'前')+'门中高音',[0,-s*Math.PI/2,0]);}
  for(const x of[-.095,.095])sp('seat'+n+'Head',[x,.005,-.054],.023,(s<0?'主驾':'副驾')+'头枕声道',[0,Math.PI,0]);
  for(const z of[.72,1.94])sp('headliner',[s*.66,z<1?1.541:1.495,z],.033,(s<0?'左':'右')+(z<1?'前':'后')+'天空声道',[Math.PI/2,0,0]);
  for(const z of[2.40,2.70])sp('quarter'+n,[s*.664,.67,z],.04,(s<0?'左':'右')+'后舱环绕',[0,-s*Math.PI/2,0]);
 }
 sp('dash',[0,1.182,-.17],.044,'仪表台中置声道',[-Math.PI/2,0,0]);
}
