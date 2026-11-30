// Functional viewing groups are independent of scene parenting: a headrest
// loudspeaker belongs to audio even though it moves with the seat assembly.
export const moduleViews={
 all:{label:'整车',part:'bodyHood',direction:[4.8,1.85,-5.8],hint:'显示完整车辆与全部部件。'},
 cockpit:{label:'座舱系统',part:'screen',direction:[1.5,1.15,4],frameRoots:['dash','sky','screen','wheel','console','computer'],hint:'中控、仪表 / 天际屏、方向盘与计算主机清晰；座椅、车身及其他模块透明。'},
 compute:{label:'计算通信',part:'computer',direction:[2.1,1.6,3.8],frameRoots:['computer','harness','dms','usb','antenna'],hint:'中央计算、CAN 网关、T-Box、摄像头和接口；其余模块透明。'},
 seating:{label:'座椅内饰',part:'seatL',direction:[3.2,2.2,-4],hint:'两排座椅、头枕、安全带和内饰；其余模块透明。'},
 comfort:{label:'舒适系统',part:'hvac',direction:[3.1,2.6,4.6],hint:'空调风道、25 个扬声器、功放、无线充电和座椅通风；其余模块透明。'},
 body:{label:'车身结构',part:'bodyHood',direction:[4.8,1.85,-5.8],hint:'外覆盖件、车轮、玻璃与梁柱骨架；座舱设备和座椅透明。'}
};

export function createModuleIndex(parts,byId){
 const primary=new Map();
 const cockpitRoots=new Set(['dash','beam','column','console','consoleBase','pedals','glovebox','kneepanel']);
 function classify(p){
  if(primary.has(p.id))return primary.get(p.id);
  let name;
  if(p.exterior||p.glazing)name='body';
  else if(p.fastener&&p.parent)name=classify(byId.get(p.parent));
  else if(/^sp\d+$/.test(p.id)||/^seat[LR]fan$/.test(p.id)||/^charge[LR]$/.test(p.id))name='comfort';
  else if(cockpitRoots.has(p.id)||p.cat==='display')name='cockpit';
  else if(p.cat==='compute')name='compute';
  else if(/^(seat[LR]|seatRear|rearBack[LR]|rearHead\d|rearArmrest|belt.+|visor[LR]|grab.+|headliner|door(?:Rear)?[LR]Trim|quarter[LR]|cargoFloor)$/.test(p.id))name='seating';
  else if(p.parent)name=classify(byId.get(p.parent));
  else if(p.cat==='comfort')name='comfort';
  else name='body';
  primary.set(p.id,name);return name;
 }
 parts.forEach(classify);
 const members=new Map(Object.keys(moduleViews).map(id=>[id,new Set(parts.filter(p=>id==='all'||primary.get(p.id)===id||(id==='cockpit'&&primary.get(p.id)==='compute')).map(p=>p.id))]));
 return{primary,members,contains:(module,id)=>members.get(module)?.has(id)??false};
}
