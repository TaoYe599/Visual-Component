import * as T from 'three';
import {buildCabin,cabin} from './cabin.js';
import {buildExterior,exterior} from './exterior.js';
export {exterior};
export {cabin};
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {M,box,mesh,cyl,torus,tube,lathe,decal,display,pcb,connector,screw,speaker,loftDash} from './geometry.js';

export const categories={exterior:'车身与外观',display:'显示与交互',compute:'计算与通信',comfort:'声学与舒适',structure:'结构与内饰',fastener:'螺丝与紧固件'};
export const parts=[],byId=new Map(),root=new T.Group();
export const sources=[
 {title:'Xiaomi YU7 官方车型资料',url:'https://www.xiaomiev.com/yu7',detail:'天际屏：三块 Mini LED、1.1 m 显示宽度、108 PPD、1200 nits、903 分区；25 扬声器为高配配置。'},
 {title:'小米电子电气架构',url:'https://www.xiaomiev.com/eea',detail:'VCCD、DCD、ADD、T-Box 四合一中央计算模块；座舱采用第三代骁龙 8 移动平台。'},
 {title:'小米澎湃智能座舱',url:'https://www.xiaomiev.com/smartcabin',detail:'多屏联动、后排移动控制屏、语音交互与生态拓展。页面含不同车型/软件版本，功能按车型区分。'},
 {title:'Xiaomi 官方设计介绍视频',url:'https://www.youtube.com/watch?v=4GjyyTsCSs8',detail:'2025 年 YU7 设计介绍，提供车型背景。模型不包含视频资产。'},
 {title:'Xiaomi 官方座舱设计文章',url:'https://www.mi.com/sg/discover/article?id=4951',detail:'中控、后排扩展与 HyperVision 多屏布局，1.1 m 反射显示的设计说明。'}
];
function part(id,name,cat,pos,delta,build,extra={}){
 const g=new T.Group();g.name=id;g.position.fromArray(pos);if(extra.rot)g.rotation.set(...extra.rot);
 (extra.parent?byId.get(extra.parent).object:root).add(g);g.userData.part=id;
 const p={id,name,cat,object:g,parent:extra.parent||null,base:new T.Vector3(...pos),delta:new T.Vector3(...delta),baseQ:g.quaternion.clone(),amount:0,hidden:false,detached:false,context:false,phase:0,desc:'按新能源座舱常见结构进行程序化建模。',specs:[],evidence:'结构演绎',source:1,...extra};
 parts.push(p);byId.set(id,p);if(build)build(g,p);return p;
}
let fastenerCount=0;
function bolts(parent,coords,{axis='z',direction=1,size=1}={}){coords.forEach((pos,i)=>{const id='F'+String(++fastenerCount).padStart(3,'0');
 part(id,`${byId.get(parent).name} · 螺丝 ${i+1}`,'fastener',pos,axis==='x'?[direction*(.11+(i%3)*.018),0,0]:axis==='y'?[0,direction*(.11+(i%3)*.018),0]:[0,0,direction*(.11+(i%3)*.018)],g=>screw(g,size),{parent,rot:axis==='x'?[0,0,-direction*Math.PI/2]:axis==='z'?[direction*Math.PI/2,0,0]:[0,0,direction<0?Math.PI:0],phase:.06,fastener:true,desc:'独立螺纹、垫圈及六瓣内孔；旋出后沿轴线脱离。编号对应本概念模型中的装配位置。',specs:[['建模规格',size>1?'M6 × 16（示意）':'M3 × 8（示意）'],['位置 / 数量','设计演绎，非原厂 BOM'],['维修扭矩','未公开，不作设定']],evidence:'建模估算',source:null})})}
function corners(w,h,z=0){return[[-w/2,-h/2,z],[w/2,-h/2,z],[-w/2,h/2,z],[w/2,h/2,z]]}
function chip(g,pos,size,label){box(g,[size,.012,size],pos,M.chip,.001);const d=decal(g,label,size*.9,size*.24,[pos[0],pos[1]+.0061,pos[2]],{color:'#acbdc4'});d.rotation.x=-Math.PI/2;for(let i=0;i<6;i++)box(g,[.002,.003,.005],[pos[0]-size*.35+i*size*.14,pos[1],pos[2]+size*.5],M.silver,0)}

// Front instrument panel: width and construction are design estimates.
part('dash','环抱式仪表台上盖','structure',[0,0,0],[0,.46,-.2],g=>{loftDash(g);const seam=[];for(let i=0;i<30;i++){let x=-.78+i/29*1.56;seam.push([x,1.115+Math.cos(x*1.8)*.025,-.09])}tube(g,seam,.0008,M.seam)},
 {desc:'沿用 YU7 横向舒展的座舱布局。弧面仪表台、金属饰条及氛围光带为科幻化演绎；内部展开后可看到横梁、风道和计算模块。',specs:[['建模宽度','约 1,660 mm'],['表面','软质包覆 / 金属饰条'],['几何依据','比例演绎，非扫描模型']],phase:.08});
bolts('dash',[[-.73,1.025,.09],[.73,1.025,.09],[-.25,1.06,.1],[.25,1.06,.1]],{size:1.6});
part('beam','座舱承载横梁','structure',[0,.87,-.13],[0,-.12,-.2],g=>{
 const b=cyl(g,.025,1.59,[0,0,0],M.steel,24);b.rotation.z=Math.PI/2;
 for(const x of[-.68,-.35,.3,.68]){box(g,[.07,.18,.04],[x,-.055,.02],M.steel,.004);for(const y of[-.1,.005]){const h=cyl(g,.01,.006,[x,y,.043],M.black,20);h.rotation.x=Math.PI/2}}
 for(const x of[-.71,.71])box(g,[.12,.12,.08],[x,0,0],M.dark,.006);
 },{desc:'固定仪表台、转向柱和电子模块的承载结构。截面、支架和孔位为展示性重建。',specs:[['建模跨度','1,590 mm'],['用途','承载 / 支撑 / 定位']],source:null});
bolts('beam',[[-.68,-.1,.047],[-.35,-.1,.047],[.3,-.1,.047],[.68,-.1,.047]],{size:2});

part('sky','HyperVision 天际显示反射区','display',[0,1.235,-.25],[0,.70,-.30],g=>{
 box(g,[1.18,.145,.012],[0,0,0],M.black,.015);display(g,1.10,.103,[0,0,.007],'sky');
 tube(g,[[-.58,-.072,.004],[0,-.078,.005],[.58,-.072,.004]],.0025,M.chrome);
 },{rot:[-.18,0,0],desc:'三块 Mini LED 的图像反射到前风挡下方黑区。此处的画面板用于表现反射后的成像，不代表实车有一块外露横屏。',specs:[['显示宽度','1.1 m · 官方'],['清晰度','108 PPD · 官方'],['峰值亮度','1,200 nits · 官方'],['全局控光','903 分区 · 官方']],evidence:'官方参数 / 外形演绎',source:0,phase:.16});
for(let i=0;i<3;i++){
 const x=(i-1)*.36;
 part('projector'+i,['左侧','中央','右侧'][i]+' Mini LED 光学模组','display',[x,1.10,-.24],[(i-1)*.08,.19,-.1],g=>{
  box(g,[.32,.045,.105],[0,0,0],M.dark,.007);box(g,[.29,.004,.076],[0,.025,0],M.blue,.002);
  const s=box(g,[.284,.001,.065],[0,.028,0],M.optic,.002);for(let j=0;j<18;j++)box(g,[.002,.009,.09],[-.14+j*.016,-.024,0],M.steel,0);
 },{desc:'天际屏三路成像光源之一。展示采用独立光源、散热底座和反射区，光路与内部尺寸为可视化简化。',specs:[['显示技术','Mini LED · 官方'],['模组数量','3 路 · 官方'],['光路与尺寸','原理示意']],evidence:'官方架构 / 内部演绎',source:0,phase:.22});
 bolts('projector'+i,[[-.143,.027,-.041],[.143,.027,-.041],[-.143,.027,.041],[.143,.027,.041]],{axis:'y'});
}

part('screen','悬浮式中控屏总成','display',[.02,1.03,.28],[0,.16,.46],g=>{
 box(g,[.367,.239,.021],[0,0,0],M.silver,.012);box(g,[.36,.232,.01],[0,0,.012],M.black,.011);
 box(g,[.09,.13,.045],[0,-.11,-.045],M.dark,.007);
 },{rot:[-.12,0,0],desc:'YU7 悬浮式中控布局的科幻演绎。可继续拆分触控盖板、显示层、驱动板与背壳。画面由 Canvas 绘制，为交互演示界面。',specs:[['显示级别','16.1 英寸 / 3K（车型参考）'],['演示画面','本地绘制，非原车系统'],['背壳 / 孔位','建模估算']],source:4,evidence:'车型参考 / 分层演绎'});
part('touch','触控盖板与黑色边框','display',[0,0,.023],[0,0,.12],g=>{
 box(g,[.358,.23,.002],[0,0,0],M.glass,.01);for(const x of[-.177,.177])box(g,[.003,.213,.001],[x,0,0],M.black,.001);
 },{parent:'screen',desc:'触控盖板作为独立零件向外展开。叠层厚度及光学贴合关系为展示性简化。',specs:[['结构','盖板 / 触控层'],['建模厚度','2 mm（示意）']],source:null,phase:.05});
part('lcd','中控显示模组','display',[0,0,.019],[0,0,.066],g=>{box(g,[.349,.219,.004],[0,0,0],M.black,.003);display(g,.345,.215,[0,0,.0021],'main')},
 {parent:'screen',desc:'显示层与触控玻璃分离呈现。图形完全在本地生成，不调用地图或车机服务。',specs:[['画面比例','16 : 10'],['驱动连接','屏后排线（示意）']],source:null,phase:.17});
part('screenpcb','中控屏驱动板 / FPC','display',[0,0,-.013],[0,0,-.09],g=>{
 const b=new T.Group();b.rotation.x=Math.PI/2;g.add(b);pcb(b,.29,.16,[0,0,0],11);chip(b,[.01,.01,0],.03,'T-CON');
 box(g,[.035,.13,.001],[.05,-.025,.006],M.copper,.002);connector(g,[.1,-.075,0],.04);
 },{parent:'screen',desc:'屏幕驱动板、排线和接插件用于说明显示层的电气连接；器件布局为设计演绎。',specs:[['组件','驱动 IC / 电源 / 排线'],['连接','显示链路，协议未假定']],source:null,phase:.3});
bolts('screen',corners(.329,.198,-.018));

part('wheel','多功能方向盘','display',[-.48,.94,.45],[-.18,.01,.40],g=>{
 const pts=[];for(let i=0;i<96;i++){const a=i/96*Math.PI*2;let y=Math.sin(a)*.177;if(y<-.147)y=-.147;pts.push([Math.cos(a)*.18,y,0])}tube(g,pts,.018,M.leather,true);
 for(const x of[-.095,.095]){const s=box(g,[.15,.034,.033],[x,-.02,.001],M.dark,.009);s.rotation.z=x>0?.10:-.10}
 const spoke=box(g,[.032,.115,.028],[0,-.093,0],M.silver,.006);spoke.rotation.z=.02;
 torus(g,.177,.0012,[0,0,.014],M.seam);
 },{rot:[-.22,0,0],desc:'保留圆形多功能方向盘与怀挡布局。轮缘、按键、气囊盖和转向柱可以分别拆解。',specs:[['建模直径','约 396 mm'],['交互','轮缘 / 按键 / 气囊分层'],['材质','皮革 / 金属（演绎）']],source:0});
part('airbag','方向盘气囊盖','display',[0,-.015,.028],[0,.025,.15],g=>{box(g,[.143,.103,.045],[0,0,0],M.skin,.027);decal(g,'xiaomi',.072,.016,[0,.005,.023],{color:'#becfd4'});decal(g,'AIRBAG',.041,.007,[0,-.027,.023])},
 {parent:'wheel',desc:'方向盘中心盖的展示模型，内部气囊折叠和发生器未进行工程还原。',specs:[['功能','乘员约束系统盖板'],['结构','展示性外形']],source:null});
for(const side of[-1,1])part(side<0?'wheelL':'wheelR',side<0?'左侧多功能按键':'右侧多功能按键','display',[side*.1,-.01,.024],[side*.03,.02,.10],g=>{box(g,[.058,.039,.012],[0,0,0],M.black,.007);const b=cyl(g,.008,.021,[0,0,.009],M.chrome,20);b.rotation.z=Math.PI/2;for(let i of[-1,1])box(g,[.008,.005,.002],[i*.02,0,.008],M.silver,.001)},
 {parent:'wheel',desc:'方向盘按键通过车内控制网络连接。滚轮和功能键的形状为简化模型。',specs:[['输入','滚轮 / 机械按键'],['通信','车内控制网络（示意）']],source:null});
bolts('wheel',corners(.115,.076,-.019));
part('column','转向柱与怀挡机构','structure',[-.48,.85,.20],[-.13,-.12,.05],g=>{const c=cyl(g,.029,.23,[0,0,0],M.steel);c.rotation.x=Math.PI/2;box(g,[.15,.10,.14],[0,0,.065],M.black,.02);tube(g,[[.06,.015,.07],[.12,.035,.08],[.15,.03,.08]],.008,M.black);box(g,[.035,.018,.024],[.15,.03,.08],M.black,.006)},
 {desc:'转向支撑、柱罩及怀挡机构，位置按座舱布局演绎。',specs:[['换挡形式','怀挡布局'],['承载','仪表横梁支架']],source:0});

// A single four-domain computer, with logical internal partitions.
part('computer','四合一中央计算模块','compute',[.40,.75,-.16],[.68,.12,.18],g=>{
 box(g,[.32,.027,.255],[0,-.048,0],M.silver,.009);for(const x of[-.164,.164])box(g,[.012,.105,.255],[x,0,0],M.steel,.002);
 for(let i=0;i<6;i++)connector(g,[-.125+i*.05,-.015,.141],.035,i%2?M.black:M.blue);
 },{desc:'以 YU7 官方四合一架构为依据，将 VCCD、DCD、ADD 和 T-Box 在同一机壳内分层展示。内部板形、位置和器件为概念重建。',specs:[['集成架构','VCCD + DCD + ADD + T-Box'],['座舱 SoC','第三代骁龙 8 移动平台'],['座舱工艺','4 nm'],['机壳尺寸','320 × 255 mm（建模）']],evidence:'官方架构 / 内部演绎',source:1,phase:.2});
part('lid','计算模块散热上盖','compute',[0,.057,0],[0,.28,0],g=>{
 box(g,[.33,.012,.26],[0,0,0],M.steel,.007);for(let i=0;i<25;i++)box(g,[.005,.017,.22],[-.15+i*.0125,.013,0],M.silver,.001);
 const l=decal(g,'CENTRAL COMPUTE / 4 IN 1',.23,.016,[0,.024,.0],{color:'#ecf4f7',bg:'#1b303b'});l.rotation.x=-Math.PI/2;
 },{parent:'computer',desc:'铝合金散热翅片与盖板。翅片数量、孔位和热设计为概念示意。',specs:[['材质','铝合金（建模）'],['散热','导热接触 / 翅片']],source:null,phase:.08});
bolts('lid',[[-.151,.009,-.116],[0,.009,-.116],[.151,.009,-.116],[-.151,.009,.116],[0,.009,.116],[.151,.009,.116]],{axis:'y'});
part('dcd','DCD 座舱域主板','compute',[0,.018,0],[0,.15,.07],g=>{
 pcb(g,.30,.23,[0,0,0],73);chip(g,[-.025,.011,-.025],.045,'SD 8 GEN 3');chip(g,[.06,.009,-.03],.026,'MEM');chip(g,[.075,.009,.045],.024,'UFS');
 for(let i=0;i<5;i++)cyl(g,.004,.01,[-.13+i*.022,.01,.095],M.silver,12);connector(g,[.07,.012,-.12],.06);
 },{parent:'computer',desc:'承担多屏图形、语音与车机应用的计算功能。骁龙平台来自官方；内存容量与器件型号没有公开核对，不在模型中指定。',specs:[['SoC','第三代骁龙 8 · 官方'],['制程','4 nm · 官方'],['内部布局','概念示意']],source:1,evidence:'官方参数 / PCB 演绎',phase:.25});
part('soc','座舱 SoC 封装','compute',[-.025,.024,-.025],[0,.08,0],g=>{box(g,[.044,.004,.044],[0,0,0],M.chrome,.002);const d=decal(g,'SNAPDRAGON',.041,.009,[0,.0021,0],{color:'#203c45'});d.rotation.x=-Math.PI/2},
 {parent:'dcd',desc:'独立可选的座舱 SoC 封装展示。只分离封装视觉层，不表示芯片在维修中可直接拔出。',specs:[['平台','Snapdragon 8 Gen 3'],['封装尺寸','44 × 44 mm（演示放大）']],source:1,evidence:'官方型号 / 封装演绎',phase:.4});
bolts('dcd',[[-.135,.005,-.1],[.135,.005,-.1],[-.135,.005,.1],[.135,.005,.1]],{axis:'y'});
part('add','ADD 辅助驾驶域板','compute',[0,-.012,0],[0,-.02,-.29],g=>{pcb(g,.29,.22,[0,0,0],94);chip(g,[.01,.012,0],.065,'NVIDIA THOR');for(const x of[-.11,.1])chip(g,[x,.009,0],.025,'MEM');connector(g,[-.06,.013,-.115],.055)},
 {parent:'computer',desc:'官方四合一模块中的辅助驾驶功能域。与座舱计算分区并列展示，不把辅助驾驶算力当成座舱算力。',specs:[['平台','NVIDIA DRIVE AGX Thor'],['功能','辅助驾驶计算'],['PCB','概念结构，非原厂布板']],source:1,evidence:'官方架构 / 内部演绎',phase:.4});
bolts('add',[[-.13,.005,-.09],[.13,.005,-.09],[-.13,.005,.09],[.13,.005,.09]],{axis:'y'});
part('gateway','VCCD / CAN 网关功能区','compute',[-.07,-.032,.03],[-.21,-.06,.15],g=>{
 pcb(g,.125,.15,[0,0,0],32);chip(g,[0,.008,-.025],.025,'GATEWAY');for(let i=0;i<3;i++)chip(g,[-.04+i*.038,.007,.035],.014,'CAN');connector(g,[0,.01,.082],.08,M.orange);
 },{parent:'computer',desc:'将用户关心的 CAN 盒功能以网关分区呈现，归入四合一计算模块。CAN 收发器、速率及路由为教学抽象；不声称 YU7 有独立的外置 CAN 解码盒。',specs:[['功能','整车控制 / 总线网关示意'],['归属','四合一模块内的逻辑分区'],['演示总线','CAN / LIN / Ethernet'],['协议与针脚','未公开核对，不定义针脚']],source:1,evidence:'功能演绎',phase:.4});
part('tbox','T-Box 通信分区','compute',[.088,-.031,-.032],[.20,-.08,-.09],g=>{
 pcb(g,.105,.12,[0,0,0],53);box(g,[.075,.012,.07],[0,.011,0],M.silver,.003);const d=decal(g,'T-BOX',.065,.018,[0,.0175,0],{color:'#315765'});d.rotation.x=-Math.PI/2;
 for(const x of[-.024,.024]){const a=cyl(g,.006,.014,[x,.012,.066],M.gold,16);a.rotation.x=Math.PI/2}
 },{parent:'computer',desc:'四合一中央计算中的车联网通信功能区。屏蔽罩、射频接口与板形为概念建模。',specs:[['归属','四合一中央计算'],['功能','车联网 / 射频连接'],['内部器件','演绎']],source:1,evidence:'官方架构 / 内部演绎',phase:.4});
part('coldplate','中央计算液冷底板','compute',[0,-.067,0],[0,-.15,0],g=>{
 box(g,[.32,.012,.245],[0,0,0],M.steel,.006);tube(g,[[-.13,.009,-.09],[-.13,.009,.08],[-.07,.009,.08],[-.07,.009,-.08],[0,.009,-.08],[0,.009,.08],[.07,.009,.08],[.07,.009,-.08],[.13,.009,-.08],[.13,.009,.09]],.003,M.copper);
 for(const x of[-.11,.11]){const c=cyl(g,.009,.028,[x,0,.134],M.silver,16);c.rotation.x=Math.PI/2}
 },{parent:'computer',desc:'液冷流道用于解释集中式计算的散热方式，属于本作品的科幻扩展。并非对实车冷却结构的测绘。',specs:[['冷却方式','冷板流道（概念）'],['流量 / 温度','未模拟工程热工参数']],source:null,evidence:'科幻扩展',phase:.35});

part('harness','座舱主线束与配电连接','compute',[0,0,0],[0,-.17,-.13],g=>{
 tube(g,[[-.75,.78,-.12],[-.40,.80,-.12],[0,.78,-.08],[.40,.72,-.12],[.75,.78,-.10]],.012,M.black);
 for(let i=0;i<12;i++){let x=-.68+i*.12;box(g,[.008,.029,.029],[x,.79,-.12],M.dark,.001)}
 for(let i=0;i<5;i++){let x=-.55+i*.25;tube(g,[[x,.79,-.1],[x,.73,.0],[x+.03,.70,.07]],.005,i%2?M.orange:M.blue);connector(g,[x+.03,.70,.08],.028)}
 },{desc:'扎带、护套、分支线束与连接器均为本地几何。链路模式在此基础上显示逻辑信号流，不表示真实线束长度或针脚。',specs:[['对象','低压电源 / 数据线束'],['可视化','逻辑通信，非电气仿真']],source:null});
part('antenna','车联网 / GNSS 天线','compute',[.68,1.14,-.22],[.28,.16,-.12],g=>{box(g,[.06,.012,.05],[0,0,0],M.black,.006);box(g,[.028,.007,.028],[0,.01,0],M.white,.001);tube(g,[[0,0,.025],[.02,-.02,.05],[.04,-.04,.02]],.0016,M.gold)},
 {desc:'组合天线用于呈现 T-Box 的射频链路，安装位置为展示布局。',specs:[['功能','无线通信 / 卫星定位'],['位置','概念布局']],source:null});
part('dms','驾驶员监测摄像头','compute',[-.48,1.095,.15],[-.18,.20,.15],g=>{
 box(g,[.05,.025,.025],[0,0,0],M.black,.008);const l=cyl(g,.008,.004,[0,0,.015],M.optic,24);l.rotation.x=Math.PI/2;
 for(const x of[-.018,.018]){const p=cyl(g,.0025,.003,[x,0,.015],M.red,12);p.rotation.x=Math.PI/2}
 },{desc:'概念化的驾驶员监测光学模组，包含镜头与红外照明外形。位置、数量和内部方案未按实车拆机确认。',specs:[['功能','舱内视觉感知'],['结构','镜头 / 红外发射器（示意）']],source:null,evidence:'功能演绎'});
part('roof','顶置语音 / 阅读灯模组','compute',[0,1.55,-.12],[0,.14,-.07],g=>{
 box(g,[.18,.025,.09],[0,0,0],M.dark,.014);for(const x of[-.055,.055])box(g,[.035,.003,.05],[x,-.015,0],M.white,.006);
 for(let i=0;i<6;i++){let h=cyl(g,.002,.002,[-.025+i*.01,-.014,.02],M.black,10);}
 },{desc:'顶置麦克风、阅读灯和控制模块作为一个总成展示。内部结构和安装坐标为演绎。',specs:[['组成','麦克风 / 阅读灯 / 控制板'],['语音','多场景语音交互']],source:2,context:true});

part('hvac','空调箱与风门壳体','comfort',[0,.67,-.20],[0,-.12,-.24],g=>{
 box(g,[.31,.23,.25],[0,0,0],M.black,.035);for(let i=0;i<6;i++)box(g,[.318,.009,.255],[0,-.085+i*.034,0],M.dark,.004);
 tube(g,[[-.13,.05,0],[-.28,.18,-.03],[-.52,.27,.0],[-.71,.30,.08]],.025,M.black);tube(g,[[.13,.05,0],[.28,.18,-.03],[.52,.27,.0],[.71,.30,.08]],.025,M.black);
 },{desc:'用于展示新能源车座舱空气处理、风门和左右送风路径。箱体及风管按功能演绎。',specs:[['功能','送风 / 温度与风向调节'],['建模尺寸','310 × 230 × 250 mm']],source:null});
part('blower','空调离心鼓风机','comfort',[-.23,-.015,.01],[-.13,-.02,.21],g=>{
 const a=cyl(g,.075,.075,[0,0,0],M.dark,40);a.rotation.x=Math.PI/2;
 const disc=cyl(g,.064,.006,[0,0,.043],M.black,32);disc.rotation.x=Math.PI/2;
 for(let i=0;i<32;i++){let a=i/32*Math.PI*2;const blade=box(g,[.003,.024,.038],[Math.cos(a)*.052,Math.sin(a)*.052,.055],M.silver,.001);blade.rotation.z=a-.3}
 const hub=cyl(g,.017,.02,[0,0,.06],M.steel);hub.rotation.x=Math.PI/2;
 },{parent:'hvac',desc:'可观察蜗壳、叶轮和轮毂。叶片与尺寸用于说明离心送风原理。',specs:[['原理','离心式送风'],['建模叶片','32 片（示意）']],source:null});
part('evaporator','空调换热芯体','comfort',[0,0,.08],[0,.02,.25],g=>{
 box(g,[.22,.16,.025],[0,0,0],M.steel,.003);for(let i=0;i<35;i++)box(g,[.003,.15,.032],[-.104+i*.0061,0,0],M.silver,0);
 tube(g,[[-.09,-.075,0],[-.12,-.1,0],[-.12,-.1,.1]],.006,M.silver);
 },{parent:'hvac',desc:'换热翅片和管路的功能展示模型，不模拟制冷剂或真实热泵循环。',specs:[['组成','换热翅片 / 管路'],['尺寸','220 × 160 mm（建模）']],source:null});
for(const side of[-1,1])part('vent'+(side<0?'L':'R'),side<0?'左侧隐藏式出风口':'右侧隐藏式出风口','comfort',[side*.56,1.01,.10],[side*.15,.04,.18],g=>{
 box(g,[.43,.037,.045],[0,0,0],M.black,.009);for(let i=0;i<17;i++)box(g,[.004,.025,.032],[-.19+i*.024,0,.012],M.steel,.001);
 },{desc:'扁平隐藏式出风口，与仪表台饰条整合。叶片分布为设计演绎。',specs:[['建模宽度','430 mm'],['组成','风道出口 / 导流叶片']],source:null});

part('console','悬浮式中央扶手台','structure',[0,.44,.69],[0,-.10,.21],g=>{
 box(g,[.32,.26,.68],[0,0,0],M.black,.045);box(g,[.34,.045,.67],[0,.135,0],M.leather,.025);
 for(const x of[-.08,.08]){const h=cyl(g,.054,.035,[x,.151,.05],M.black,40);torus(g,.048,.003,[x,.171,.05],M.chrome).rotation.x=Math.PI/2}
 box(g,[.305,.07,.22],[0,.168,.22],M.leather,.025);tube(g,[[-.145,.18,.22],[0,.205,.22],[.145,.18,.22]],.001,M.seam);
 },{desc:'双无线充电、杯架、扶手、后排控制屏组成的中央岛台。比例和表面按科幻风格再设计。',specs:[['组成','充电 / 储物 / 后排控制'],['建模长度','680 mm']],source:0});
for(const side of[-1,1]){
 const id='charge'+(side<0?'L':'R');
 part(id,side<0?'左无线充电模组':'右无线充电模组','comfort',[side*.077,.17,-.18],[side*.065,.16,-.02],g=>{
  box(g,[.132,.012,.21],[0,0,0],M.dark,.015);for(let k=0;k<5;k++){const c=torus(g,.029+k*.0027,.0009,[0,.007,0],M.copper);c.rotation.x=Math.PI/2}
  const d=decal(g,'WIRELESS',.082,.016,[0,.007,-.078],{color:'#73caba'});d.rotation.x=-Math.PI/2;
  for(let i=0;i<10;i++)box(g,[.003,.014,.12],[-.05+i*.011,-.011,0],M.steel,.001);
 },{parent:'console',desc:'双机位无线充电的独立线圈、托板和散热结构。内部绕组与风冷布局为概念剖解。',specs:[['原理','电磁感应充电'],['组成','线圈 / 隔磁 / 散热'],['功率','未将不同配置混为固定值']],source:null});
 bolts(id,[[-.055,.008,-.09],[.055,.008,-.09],[-.055,.008,.09],[.055,.008,.09]],{axis:'y'});
}
part('rear','后排移动控制屏','display',[0,.10,.352],[0,.17,.28],g=>{
 box(g,[.16,.091,.013],[0,0,0],M.silver,.012);box(g,[.156,.087,.005],[0,0,.008],M.black,.009);display(g,.147,.078,[0,0,.011],'rear');
 },{parent:'console',rot:[-.12,0,0],desc:'可拆卸后排控制屏的展示模型。屏幕用于表现后排温度、座椅和媒体控制入口。',specs:[['车型参考','6.68 英寸'],['功能','后排控车 / 媒体 / 舒适'],['内部结构','简化模型']],source:2,evidence:'车型参考 / 结构演绎'});
bolts('rear',corners(.14,.071,-.009));
part('usb','USB-C 与低压接口板','compute',[0,-.02,.34],[0,-.02,.20],g=>{box(g,[.15,.035,.015],[0,0,0],M.dark,.005);for(const x of[-.04,.04]){box(g,[.017,.008,.003],[x,0,.009],M.chrome,.003);box(g,[.012,.004,.003],[x,0,.011],M.black,.001)}},
 {parent:'console',desc:'后排 USB-C 接口与低压供电连接，内部布板和供电参数未按实物核实。',specs:[['接口','USB-C × 2（展示）'],['针脚 / 功率','不作工程定义']],source:null});

part('amp','多通道音频功放','comfort',[-.48,.50,-.12],[-.48,-.12,.18],g=>{
 box(g,[.20,.035,.14],[0,0,0],M.silver,.006);for(let i=0;i<16;i++)box(g,[.004,.015,.13],[-.09+i*.012,.022,0],M.steel,.001);
 connector(g,[0,-.005,.081],.10);const d=decal(g,'SPATIAL AUDIO',.15,.015,[0,.03,.0],{bg:'#1b303b'});d.rotation.x=-Math.PI/2;
 },{desc:'多声道音频的功率输出模块，作为概念座舱的独立功能模块呈现；实车功放位置与通道拆分未核对。',specs:[['音响参考','25 扬声器 / Dolby Atmos'],['功率 / 通道数','不设未经核对的数值']],source:0,evidence:'官方音响规格 / 布局演绎'});
bolts('amp',[[-.085,.02,-.057],[.085,.02,-.057],[-.085,.02,.057],[.085,.02,.057]],{axis:'y'});

part('pedals','踏板与驾驶侧支架','structure',[-.49,.32,-.03],[-.15,-.08,.10],g=>{for(const x of[-.055,.07]){tube(g,[[x,.06,-.04],[x,-.015,.04],[x,-.06,.1]],.008,M.steel);box(g,[x<0?.09:.045,.065,.014],[x,-.055,.105],M.rubber,.007);for(let i=0;i<4;i++)box(g,[x<0?.07:.03,.003,.004],[x,-.076+i*.014,.114],M.steel,.001)}},
 {desc:'纯电动车的制动与加速踏板布局。转轴和支架为演示模型。',specs:[['布局','制动 / 加速双踏板'],['尺寸','建模估算']],source:null});
part('glovebox','副驾手套箱与下饰板','structure',[.48,.80,.01],[.34,-.06,.35],g=>{
 box(g,[.63,.23,.24],[0,0,0],M.skin,.028);box(g,[.53,.145,.012],[0,-.015,.125],M.leather,.015);
 box(g,[.08,.008,.008],[0,.035,.133],M.steel,.003);tube(g,[[-.29,.105,.11],[0,.109,.13],[.29,.105,.11]],.002,M.chrome);
 },{desc:'包覆仪表台电子模块的副驾下饰板、手套箱盖与开启把手。可拆解以观察内部结构。',specs:[['建模宽度','630 mm'],['结构','盖板 / 下饰板 / 把手']],source:null});
bolts('glovebox',corners(.56,.18,.127),{size:1.3});
part('kneepanel','主驾膝部饰板与检修盖','structure',[-.48,.75,.015],[-.30,-.09,.26],g=>{
 box(g,[.55,.19,.22],[0,0,0],M.skin,.027);box(g,[.33,.10,.012],[-.04,-.018,.113],M.leather,.012);
 },{desc:'驾驶侧下饰板与检修盖。拆开后可观察转向柱支架、线束和音频功能模块。',specs:[['建模宽度','550 mm'],['结构','饰板 / 检修盖']],source:null});
bolts('kneepanel',corners(.48,.14,.117),{size:1.3});
buildCabin({part,bolts,byId});
buildExterior({part,bolts,byId,cabin});

export const connections=[
 {a:'gateway',b:'dcd',type:'CAN',label:'整车状态 / 车机控制'},
 {a:'dcd',b:'lcd',type:'VIDEO',label:'中控显示'},
 {a:'dcd',b:'projector0',type:'VIDEO',label:'全景显示 · 左'},
 {a:'dcd',b:'projector1',type:'VIDEO',label:'全景显示 · 中'},
 {a:'dcd',b:'projector2',type:'VIDEO',label:'全景显示 · 右'},
 {a:'dcd',b:'rear',type:'ETH',label:'后排交互'},
 {a:'gateway',b:'wheel',type:'LIN',label:'按键输入'},
 {a:'gateway',b:'hvac',type:'CAN',label:'舒适控制'},
 {a:'tbox',b:'dcd',type:'ETH',label:'车联网'},
 {a:'add',b:'gateway',type:'ETH',label:'功能域通信'},
 {a:'dms',b:'dcd',type:'VIDEO',label:'舱内感知'},
 {a:'roof',b:'dcd',type:'AUDIO',label:'语音输入'},
 {a:'dcd',b:'amp',type:'AUDIO',label:'音频链路'},
 {a:'amp',b:'sp0',type:'AUDIO',label:'扬声器输出'},
 {a:'gateway',b:'chargeL',type:'CAN',label:'充电状态'},
 {a:'tbox',b:'antenna',type:'RF',label:'射频连接'}
];
root.updateMatrixWorld(true);
// Batch static geometry inside each independently movable part. This preserves
// per-part picking and animation while reducing draw calls substantially.
for(const p of parts){
 const buckets=new Map(),inverse=p.object.matrixWorld.clone().invert();
 p.object.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material)||o.material.transparent)return;
  let a=o;while(a&&!a.userData.part)a=a.parent;if(a!==p.object)return;
  const key=o.material.uuid+(o.userData.hideUnderSkin?'_underSkin':'');if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(o);
 });
 for(const objects of buckets.values()){
  if(objects.length<2)continue;
  const geometries=objects.map(o=>{
   const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
   if(!g.attributes.normal)g.computeVertexNormals();if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
   g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));return g;
  });
  const merged=mergeGeometries(geometries);geometries.forEach(g=>g.dispose());if(!merged)continue;
  const m=new T.Mesh(merged,objects[0].material);m.userData.hideUnderSkin=objects[0].userData.hideUnderSkin;m.castShadow=true;m.receiveShadow=true;p.object.add(m);objects.forEach(o=>o.removeFromParent());
 }
}
root.updateMatrixWorld(true);
parts.forEach(p=>{const bb=new T.Box3().setFromObject(p.object);p.anchor=p.object.worldToLocal(bb.getCenter(new T.Vector3()));p.initialSize=bb.getSize(new T.Vector3());});
export const countFasteners=fastenerCount;
