import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {parts,byId,root,categories,sources,connections,countFasteners,cabin,exterior} from './model.js';
import {moduleViews,createModuleIndex} from './modules.js';

const ICON={cube:'M12 3 3 8v9l9 5 9-5V8z M3 8l9 5 9-5 M12 13v9 M7.5 5.5l9 5',display:'M3 4h18v13H3z M8 21h8 M12 17v4',compute:'M7 7h10v10H7z M9 1v4 M15 1v4 M9 19v4 M15 19v4 M1 9h4 M1 15h4 M19 9h4 M19 15h4',comfort:'M4 8v8 M8 5v14 M12 2v20 M16 6v12 M20 9v6',structure:'M4 4h16v5H4z M7 9v11 M17 9v11 M4 20h6 M14 20h6',fastener:'M8 3h8l2 4-2 3H8L6 7z M9 10v11 M15 10v11 M9 13h6 M9 17h6 M9 21h6',search:'m20 20-5-5 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',reset:'M4 10a8 8 0 1 1 1 8 M4 4v6h6',sun:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M12 1v3 M12 20v3 M1 12h3 M20 12h3 M4 4l2 2 M18 18l2 2 M4 20l2-2 M18 6l2-2',moon:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11',book:'M3 4h7l2 2 2-2h7v16h-7l-2 1-2-1H3z M12 6v15',focus:'M8 3H3v5 M16 3h5v5 M3 16v5h5 M16 21h5v-5 M12 8v8 M8 12h8',front:'M3 5h18v14H3z M7 9h10v6H7z',top:'M4 4h16v16H4z M4 8h16 M8 8v12 M16 8v12',tag:'M3 3h8l10 10-8 8L3 11z M7 7h.1',xray:'M3 12h18 M12 3v18 M5 5l14 14 M5 19 19 5',rotate:'M3 12a9 9 0 0 1 16-6 M19 2v4h-4 M21 12a9 9 0 0 1-16 6 M5 22v-4h4',camera:'M3 6h5l2-3h4l2 3h5v15H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',expand:'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6',close:'m6 6 12 12 M6 18 18 6',list:'M8 5h13 M8 12h13 M8 19h13 M3 5h.1 M3 12h.1 M3 19h.1',play:'m8 4 12 8-12 8z',pause:'M8 4v16 M16 4v16',network:'M4 4h5v5H4z M15 4h5v5h-5z M9 16h6v5H9z M7 9v3h10V9 M12 12v4'};
const icon=(name)=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[name]||ICON.cube}"/></svg>`;
const el=(id)=>document.getElementById(id);
const moduleIndex=createModuleIndex(parts,byId);
const state={selected:'bodyHood',module:'all',moduleOpacity:.02,explosion:0,doors:0,roof:0,exterior:true,shellOpacity:.12,contextOpacity:.02,mode:'assembly',theme:'dark',labels:false,xray:false,context:true,isolate:false,autoRotate:false,filter:'all',query:'',showFasteners:false,hidden:new Set(),overrides:new Map(),tour:false,tourStep:-1};
const guide=[
 {name:'从显示与交互开始',sub:'天际屏 · 中控 · 方向盘',part:'sky',explosion:.36},
 {name:'走进中央计算',sub:'四合一模块 · 芯片 · 散热',part:'computer',explosion:.78},
 {name:'读懂车内连接',sub:'CAN 网关 · 数据链路',part:'gateway',explosion:.90},
 {name:'探索舒适系统',sub:'空调 · 音响 · 无线充电',part:'hvac',explosion:.64},
 {name:'回到完整座舱',sub:'全舱结构 · 座椅 · 后排',part:'console',explosion:0}
];
el('app').innerHTML=`
 <header class="topbar">
  <div class="brand"><div class="brandmark">${icon('cube')}</div><div><div class="brand-name">COCKPIT ATLAS</div><div class="brand-sub">智能座舱 · 解构实验室</div></div></div>
  <div class="project-title"><b>Xiaomi YU7</b><span class="pill">纯电座舱 / 概念演绎</span></div>
  <div class="top-actions">
   <button id="inventoryOpen" class="mobile-only" aria-label="打开部件清单">${icon('list')}</button>
   <button id="detailOpen" class="mobile-only detail-open" aria-label="打开部件详情">${icon('cube')}</button>
   <button id="sourcesBtn" title="资料与建模说明">${icon('book')}<span class="text-label">资料与说明</span></button>
   <button id="themeBtn" aria-pressed="false" title="切换浅色白模">${icon('sun')}<span class="text-label">浅色白模</span></button>
  </div>
 </header>
 <main class="layout">
  <aside class="sidebar" id="inventory" aria-label="部件清单">
   <div class="section-title"><h2 id="inventoryTitle">部件清单</h2><span class="count" id="inventoryCount">${parts.length}</span><button class="icon-button mobile-only panel-close" id="inventoryClose" aria-label="关闭清单">${icon('close')}</button></div>
   <div class="search">${icon('search')}<input id="search" type="search" placeholder="搜索部件、CAN、螺丝…" aria-label="搜索部件"></div>
   <div class="filter-row" aria-label="部件筛选"><button data-filter="all" class="active">全部</button><button data-filter="compute">电子</button><button data-filter="comfort">舒适</button><button id="fastenerFilter" title="显示螺丝与紧固件">螺丝</button></div>
   <div class="parts-list" id="partsList"></div>
   <div class="inventory-foot"><strong>${parts.length-countFasteners} 个部件 · ${countFasteners} 颗独立螺丝</strong><br>可拆解或单独查看；眼睛图标切换可见性。<br>螺丝规格、孔位与内部布置为演绎。</div>
  </aside>
  <section class="workspace" id="workspace" aria-label="三维交互座舱">
   <div id="viewport"></div><div class="label-layer" id="labels"></div>
   <div class="scene-top"><div class="scene-heading"><div class="eyebrow">YU7 / ELECTRIC COCKPIT STUDY</div><h1>从车身，到座舱。</h1><p>YU7 灵感设计 · 翡翠绿金属漆 · 全车解构</p><div class="scene-discovery"><button id="showAllBtn" class="show-all-button" aria-describedby="visibleCount" title="显示座椅、风挡及全部隐藏部件，退出单独查看并调整视角">${icon('eye')}显示全部部件</button><output id="visibleCount" class="visible-count" aria-live="polite"></output></div><nav class="module-switcher" aria-label="按模块查看"><span>模块查看</span><div class="module-buttons">${Object.entries(moduleViews).map(([id,v])=>`<button data-module="${id}" aria-pressed="${id===state.module}" title="${v.hint}">${v.label}</button>`).join('')}</div></nav><div class="cabin-actions"><button id="exteriorBtn" class="exterior-button" aria-pressed="false" title="突出中控、仪表与主机；座椅和其他模块透明化">进入座舱</button><button id="doorsBtn" aria-pressed="false">打开四门</button><button id="roofBtn" aria-pressed="false">掀起天幕</button></div><div class="inspection-controls" id="inspectionControls" hidden><div class="inspection-row"><span id="inspectionStatus">座舱透视</span><button id="inspectSelectedBtn" aria-pressed="false">只看选中部件</button></div><div class="inspection-opacity"><label id="ghostLabel" for="ghostRange">外壳透明度</label><input id="ghostRange" type="range" min="55" max="99" value="88"><output id="ghostValue" for="ghostRange">88%</output></div><p id="inspectionHint">点击座舱部件或左侧清单，再单独查看。</p></div></div><div class="scene-status">PROCEDURAL MODEL<br><b id="poseStatus">ASSEMBLED</b></div></div>
   <div class="view-tools">
    <button class="icon-button" id="homeView" title="全局视角（R）" aria-label="全局视角">${icon('cube')}</button>
    <button class="icon-button" id="frontView" title="侧面结构：查看 A/B/C 柱" aria-label="侧面结构">${icon('front')}</button>
    <button class="icon-button" id="topView" title="俯视视角" aria-label="俯视视角">${icon('top')}</button>
    <div class="divider"></div>
    <button class="icon-button" id="labelsBtn" title="名称标注（L）" aria-label="切换名称标注" aria-pressed="false">${icon('tag')}</button>
    <button class="icon-button" id="xrayBtn" title="透明外壳（X）" aria-label="切换透明外壳" aria-pressed="false">${icon('xray')}</button>
    <button class="icon-button" id="rotateBtn" title="自动环绕" aria-label="切换自动环绕" aria-pressed="false">${icon('rotate')}</button>
    <div class="divider"></div>
    <button class="icon-button" id="captureBtn" title="保存当前三维视图" aria-label="保存三维截图">${icon('camera')}</button>
    <button class="icon-button" id="fullscreenBtn" title="全屏" aria-label="切换全屏">${icon('expand')}</button>
   </div>
   <div class="network-legend" id="networkLegend" hidden><strong>车内通信 · 逻辑示意</strong><div class="legend-items"><span><i style="background:#f5ad69"></i>CAN</span><span><i style="background:#70c8ff"></i>ETH</span><span><i style="background:#64e3c9"></i>VIDEO</span><span><i style="background:#d3a3f9"></i>LIN</span><span><i style="background:#edcd69"></i>AUDIO</span></div><p>光点表示信号方向。协议分配、时序与走线为教学抽象，非原车总线报文。</p></div>
   <div class="scene-metrics"><div class="metric"><div class="value">1.1<span>m</span></div><div class="label">天际全景显示</div></div><div class="metric"><div class="value">4<span>IN 1</span></div><div class="label">中央计算架构</div></div><div class="metric"><div class="value">25<span>单元</span></div><div class="label">高配音响参考</div></div></div>
   <div class="statsline" id="statsLine"></div>
   <div class="scene-hint"><span class="hint-keys">拖动</span> 旋转 · <span class="hint-keys">滚轮 / 双指</span> 缩放 · <span class="hint-keys">右键</span> 平移 · <span class="hint-keys">点击</span> <span id="clickHint">拆解</span></div>
   <div class="bottom-dock"><div class="mode-row"><div class="segmented" aria-label="展示模式"><button class="active" data-mode="assembly">装配视图</button><button data-mode="explode">拆解视图</button><button data-mode="network">电气链路</button></div><button class="reset-button" id="resetBtn">${icon('reset')}全部复位</button></div><div class="explode-row"><label for="explodeRange">分层拆解</label><input type="range" id="explodeRange" min="0" max="100" step="1" value="0" aria-label="全局拆解程度"><output id="explodeValue" class="range-value">0%</output></div><div class="dock-foot"><span id="selectionStatus">已选中 · 悬浮式中控屏总成</span><span id="isolateStatus">OFFLINE READY</span></div></div>
   <div class="toast" id="toast" role="status" aria-live="polite"></div><div class="hover-tip" id="hoverTip" hidden></div>
  </section>
  <aside class="rightbar" id="rightbar" aria-label="部件详情与操作引导">
   <div class="section-title"><h2>部件详情</h2><button id="detailClose" class="icon-button mobile-only panel-close" aria-label="关闭部件详情">${icon('close')}</button></div>
   <section id="detail"></section>
   <section class="guide"><div class="section-title"><h2 class="guide-title">探索路线</h2><button id="tourBtn" class="guide-toggle">自动导览</button></div><div class="guide-steps">${guide.map((s,i)=>`<button class="guide-step" data-step="${i}"><span class="step-num">${i+1}</span><span>${s.name}<small>${s.sub}</small></span></button>`).join('')}</div><p class="guide-note" id="guideNote">从一块屏幕开始，逐层探索座舱。也可以直接点击模型或清单中的任意部件。</p></section>
   <div class="toggle-row"><label for="contextToggle">显示完整乘员舱<input id="contextToggle" type="checkbox"></label><label for="fastenerToggle">显示紧固件清单<input id="fastenerToggle" type="checkbox"></label></div>
  </aside>
 </main>
 <div class="modal-backdrop" id="sourceModal" hidden><section class="modal" role="dialog" aria-modal="true" aria-labelledby="sourceTitle"><div class="modal-head"><h2 id="sourceTitle">有依据的架构，自由的设计。</h2><button class="icon-button" id="sourceClose" aria-label="关闭资料说明">${icon('close')}</button></div><p><strong>设计基准：Xiaomi YU7 新能源座舱。</strong>参考 YU7 高配全景显示、四合一中央计算和 25 扬声器配置，加入青绿氛围灯、分层悬浮与冷板流道等科幻表达。</p><p>官方可确认的型号与参数在部件详情中注明。<strong>乘员舱尺寸、梁柱截面、座椅与门内结构、机壳尺寸、PCB 布局、网关分区、扬声器位置及螺丝数量/孔位为可视化演绎</strong>，不构成原厂 CAD、维修手册或工程数据。天际显示区是反射成像的表达；CAN 网关在四合一模块内按功能分区展示。</p>${sources.map(s=>`<div class="reference"><a href="${s.url}" target="_blank" rel="noopener noreferrer">${s.title}</a><p>${s.detail}</p></div>`).join('')}<p class="modal-foot">资料查阅 / 结构修订：2026-11-30。原厂网页可能更新，车型、选装及软件配置存在差异。<br>Three.js r186.1 / MIT · 原生 HTML、CSS 与 JavaScript · 全部几何与屏幕图形在本地生成 · 无外部模型、字体或网络运行依赖。Three.js 许可完整保留在 HTML 文件内。</p></section></div>`;

let renderer,scene,camera,controls,ground,grid,keyLight,selectionBox,networkGroup,raycaster,stageRing;
let cameraTween=null,globalTween=null,doorTween=null,roofTween=null,captureTime=null,tourStart=0,lastTime=performance.now(),frame=0,toastTimer,materials=[],lineItems=[],pickables=[];
const pointer=new T.Vector2(),temp=new T.Vector3(),tmpBox=new T.Box3();
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const tweenDuration=reduced?0:850;
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const escaped=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function toast(text){el('toast').textContent=text;el('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el('toast').classList.remove('show'),2800)}
function owns(p,id){let at=byId.get(id);while(at){if(at.id===p.id)return true;at=byId.get(at.parent)}return false}
function ancestors(p){const result=[];while(p.parent){p=byId.get(p.parent);result.push(p)}return result}
function inModule(p){return moduleIndex.contains(state.module,p.id)}
// Visibility is reserved for explicit hide controls. Inspection uses materials,
// so the surrounding assemblies stay in place and remain available to restore.
function ghostOpacity(p){
 const selected=owns(byId.get(state.selected),p.id);
 if(state.isolate)return selected?null:state.contextOpacity;
 if(state.module!=='all'&&!inModule(p))return state.moduleOpacity;
 if((state.xray||state.mode==='network')&&(p.exterior||p.cat==='structure'||p.id==='lid'))return .16;
 return null;
}
function updateInspectionControls(){
 const active=state.module!=='all'||state.isolate;
 el('inspectionControls').hidden=!active;
 el('workspace').classList.toggle('inspecting',active);
 el('inspectionStatus').textContent=state.isolate?'单独查看 · '+byId.get(state.selected).name:moduleViews[state.module].label+' · '+parts.filter(p=>inModule(p)&&!p.fastener).length+' 个部件';
 el('inspectSelectedBtn').textContent=state.isolate?(state.module!=='all'?'返回当前模块':'退出单独查看'):'只看选中部件';
 el('inspectSelectedBtn').setAttribute('aria-pressed',String(state.isolate));
 el('ghostLabel').textContent=state.isolate?'其余部件透明度':'其他模块透明度';
 const transparency=Math.round((1-(state.isolate?state.contextOpacity:state.moduleOpacity))*100);
 el('ghostRange').value=transparency;el('ghostValue').textContent=transparency+'%';
 el('inspectionHint').textContent=state.isolate?'选中部件清晰显示，其余保留为透明参照。':moduleViews[state.module].hint;
 el('clickHint').textContent=active?'选择部件':'拆解';
 document.querySelectorAll('[data-module]').forEach(b=>{const selected=b.dataset.module===state.module;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected))});
}
function selectModule(id){
 if(!renderer||!moduleViews[id])return;stopTour();captureTime=null;state.module=id;state.exterior=id==='all'||id==='body';state.context=true;state.isolate=false;state.xray=false;state.hidden.clear();
 state.selected=moduleViews[id].part;state.labels=id!=='all';state.filter='all';state.query='';state.showFasteners=false;
 el('search').value='';el('fastenerToggle').checked=false;el('fastenerFilter').classList.remove('active');
 document.querySelectorAll('[data-filter]').forEach(b=>b.classList.toggle('active',b.dataset.filter==='all'));
 el('labelsBtn').classList.toggle('active',state.labels);el('labelsBtn').setAttribute('aria-pressed',String(state.labels));el('xrayBtn').classList.remove('active');el('xrayBtn').setAttribute('aria-pressed','false');
 applyVisibility();applyMaterials();renderList();renderDetail();home();
 el('inventory').classList.remove('open');el('rightbar').classList.remove('open');
 toast(id==='all'?'整车视图 · 已恢复全部模块材质':moduleViews[id].label+' · 其余模块已透明化');
}
function toggleIsolation(){
 if(!renderer)return;stopTour();captureTime=null;state.isolate=!state.isolate;
 if(state.isolate){state.context=true;state.hidden.clear();}
 applyVisibility();applyMaterials();renderList();renderDetail();
 state.isolate?focus(byId.get(state.selected)):home();
 toast(state.isolate?'选中部件清晰显示 · 其余部件透明化':'已退出单独查看');
}
function renderList(){
 const q=state.query.toLowerCase().trim();
 const list=parts.filter(p=>(q||inModule(p))&&(state.showFasteners||q||!p.fastener)&&(!state.showFasteners||q||p.fastener)&&(state.filter==='all'||p.cat===state.filter||p.fastener&&state.showFasteners)&&(!q||`${p.name} ${p.id} ${p.desc} ${p.specs.flat().join(' ')}`.toLowerCase().includes(q)));
 el('inventoryTitle').textContent=q?'搜索结果':state.module==='all'?'部件清单':moduleViews[state.module].label+'清单';
 el('inventoryCount').textContent=list.length;
 el('partsList').innerHTML=list.length?Object.entries(categories).map(([cat,label])=>{
  const group=list.filter(p=>p.cat===cat);return group.length?`<div class="part-group"><div class="group-heading">${icon(cat)}<span>${label}</span><span>${group.length}</span></div>${group.map(p=>`<div class="part-row ${p.id===state.selected?'selected':''} ${state.hidden.has(p.id)?'off':''}" data-row="${p.id}"><button class="part-main" data-part="${p.id}" title="${escaped(p.name)}" aria-label="选择并拆解 ${escaped(p.name)}"><span class="part-icon">${icon(p.cat)}</span><span>${p.name}<small>${p.fastener?p.id:p.id.toUpperCase()}${p.context?' · 全舱':''}</small></span></button><button class="part-visibility" data-visibility="${p.id}" title="${state.hidden.has(p.id)?'显示':'隐藏'}部件" aria-label="${state.hidden.has(p.id)?'显示':'隐藏'} ${escaped(p.name)}" aria-pressed="${state.hidden.has(p.id)}">${icon('eye')}</button></div>`).join('')}</div>`:'';
 }).join(''):'<div class="empty-state">没有找到匹配的部件。<br>可搜索“屏幕”“CAN”“螺丝”。</div>';
 document.querySelectorAll('[data-part]').forEach(b=>b.addEventListener('click',()=>{select(b.dataset.part,true);el('inventory').classList.remove('open')}));
 document.querySelectorAll('[data-visibility]').forEach(b=>b.addEventListener('click',()=>{
  const id=b.dataset.visibility;state.hidden.has(id)?state.hidden.delete(id):state.hidden.add(id);applyVisibility();renderList();
 }));
}
function renderDetail(){
 const p=byId.get(state.selected);const e=Math.round(p.amount*100);
 el('detail').innerHTML=`<div class="detail-kicker"><span>${categories[p.cat]}</span><span id="partPose">${e<1?'已装配':e>99?'已分离':'拆解中'}</span></div><div class="detail-hero"><span class="part-code">${p.id.toUpperCase()}</span>${icon(p.cat)}</div><h3 class="detail-title">${p.name}</h3><span class="evidence-badge">${p.evidence}</span><p class="detail-desc">${p.desc}</p><dl class="specs">${p.specs.map(([k,v])=>`<div class="spec-row"><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><div class="detail-actions"><button class="primary" id="detachBtn">${p.amount>.5?'装回部件':'拆解部件'}</button><button id="focusBtn">聚焦</button><button id="isolateBtn" title="选中部件清晰显示，其余部件透明化" aria-pressed="${state.isolate}">${state.isolate?'退出单独查看':'单独查看'}</button></div>${p.source!==null?`<a class="source-link" href="${sources[p.source].url}" target="_blank" rel="noopener noreferrer">查看参考资料</a>`:'<span class="source-link">尺寸 / 结构为建模演绎</span>'}`;
 el('detachBtn').addEventListener('click',()=>detach(p));el('focusBtn').addEventListener('click',()=>focus(p));el('isolateBtn').addEventListener('click',toggleIsolation);
 el('selectionStatus').textContent='已选中 · '+p.name;
 el('isolateStatus').textContent=state.isolate?'单独查看 · 其余透明':state.module!=='all'?moduleViews[state.module].label+' · 其余模块透明':'OFFLINE READY';
 if(renderer===null)['detachBtn','focusBtn','isolateBtn'].forEach(id=>el(id).disabled=true);
}
function applyVisibility(){
 if(!renderer)return;
 for(const p of parts){
  const an=ancestors(p);p.visible=!state.hidden.has(p.id)&&!an.some(a=>state.hidden.has(a.id))&&(state.context||(!p.context&&!an.some(a=>a.context)));
  for(const o of p.renderables)o.visible=p.visible&&!(o.userData.hideUnderSkin&&state.exterior&&!state.isolate&&state.mode==='assembly');
 }
 el('contextToggle').checked=state.context;el('exteriorBtn').textContent=state.module==='all'?'进入座舱系统':'返回整车';el('exteriorBtn').setAttribute('aria-pressed',String(state.module!=='all'));if(grid)grid.visible=state.module==='all'&&state.mode!=='assembly';if(stageRing)stageRing.visible=false;
 const visible=parts.filter(p=>p.visible).length;
 el('visibleCount').textContent=`${visible} / ${parts.length} 件可见`;
 el('showAllBtn').classList.toggle('all-visible',visible===parts.length);
 updateInspectionControls();
}
function applyMaterials(){
 if(!renderer)return;
 const white=state.theme==='light';
 for(const p of parts){p.ghostOpacity=ghostOpacity(p);p.ghost=p.ghostOpacity!==null;
  for(const o of p.renderables){if(o.isMesh)o.castShadow=p.ghost?false:o.userData.baseCastShadow;o.userData.ghost=p.ghost;}
 }
 for(const {m,original,p} of materials){
  const chosen=state.selected===p.id,ghost=p.ghost;
  if(m.color){m.color.copy(original.color);if(p.id==='floor'&&state.exterior)m.color.set('#182128');if(white)m.color.set(p.fastener?'#7f959e':original.screen?'#95b2be':p.cat==='compute'?'#bdcbd4':p.cat==='structure'?'#c7d1d8':'#d4dce1');}
  if('map'in m)m.map=white||ghost?null:original.map;
  if(m.emissive){m.emissive.copy(original.emissive);m.emissiveIntensity=original.emissiveIntensity;
   if(white||ghost){m.emissive.set(0);m.emissiveIntensity=0;}
   if(chosen&&!ghost&&(!p.exterior||state.labels)){m.emissive.set(white?'#138775':'#22c5ac');m.emissiveIntensity=.12;}
  }
  if('metalness'in m){m.metalness=white?.15:original.metalness;m.roughness=white?.7:original.roughness;}
  if(ghost){m.color?.set(white?'#6e9f9d':'#6daea9');if('metalness'in m){m.metalness=.03;m.roughness=.78;}}
  if('envMapIntensity'in m)m.envMapIntensity=ghost?.15:original.envMapIntensity;
  if('clearcoat'in m)m.clearcoat=ghost?0:original.clearcoat;
  const transparent=ghost||original.transparent;
  if(m.transparent!==transparent)m.needsUpdate=true;
  m.opacity=ghost?p.ghostOpacity:original.opacity;m.transparent=transparent;m.depthWrite=ghost?false:original.depthWrite;m.forceSinglePass=ghost||original.forceSinglePass;m.needsUpdate=true;
 }
 selectionBox.material.color.set(white?'#168a7f':'#6ae4cb');
}
function detach(p){
 stopTour();const value=p.amount>.5?0:1;
 state.overrides.set(p.id,{from:p.amount,to:value,start:performance.now(),duration:tweenDuration});
 if(!value){for(const child of parts)if(owns(p,child.id)&&child.id!==p.id)state.overrides.set(child.id,{from:child.amount,to:0,start:performance.now(),duration:tweenDuration});}
 toast(`${p.name} · ${value?'展开':'装回'}`);
}
function select(id,animate=false){
 const p=byId.get(id);if(!p)return;
 const viewOnly=state.module!=='all'||state.isolate;
 stopTour();state.selected=id;const previousModule=state.module;
 if((state.module==='all'&&!p.exterior)||!inModule(p))state.module=moduleIndex.primary.get(id);
 state.exterior=state.module==='all'||state.module==='body';state.hidden.delete(id);ancestors(p).forEach(a=>state.hidden.delete(a.id));
 if(p.context||ancestors(p).some(a=>a.context))state.context=true;
 if(animate&&renderer&&!viewOnly){
  // Expose nested assemblies before a selected PCB or screw is translated.
  if(p.cat==='compute'&&ancestors(p).some(a=>a.id==='computer')){
   state.overrides.set('computer',{from:byId.get('computer').amount,to:1,start:performance.now(),duration:tweenDuration});
   state.overrides.set('lid',{from:byId.get('lid').amount,to:1,start:performance.now(),duration:tweenDuration});
  }
  detach(p);
 }
 applyVisibility();applyMaterials();renderDetail();if(state.module!==previousModule)renderList();else updateRowSelection();
 if(state.isolate&&renderer)focus(p);
 if(window.innerWidth<=1000)el('rightbar').classList.add('open');
}
function updateRowSelection(){document.querySelectorAll('[data-row]').forEach(b=>b.classList.toggle('selected',b.dataset.row===state.selected))}
function setExplosion(value,animate=true){
 state.overrides.clear();value=T.MathUtils.clamp(value,0,1);globalTween=animate?{from:state.explosion,to:value,start:performance.now(),duration:tweenDuration}:null;if(!animate)state.explosion=value;
}
function setMode(mode){
 stopTour();state.mode=mode;state.isolate=false;setExplosion(mode==='assembly'?0:mode==='explode'?1:.72);
 document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));
 el('networkLegend').hidden=mode!=='network';applyVisibility();applyMaterials();renderDetail();home(mode==='assembly'?0:1);
}
function showAllParts(){
 if(!renderer)return;
 stopTour();captureTime=null;state.context=true;state.module='all';state.exterior=true;state.isolate=false;state.hidden.clear();state.autoRotate=false;
 state.filter='all';state.query='';state.showFasteners=false;el('search').value='';el('fastenerToggle').checked=false;
 document.querySelectorAll('[data-filter]').forEach(b=>b.classList.toggle('active',b.dataset.filter==='all'));el('fastenerFilter').classList.remove('active');
 el('rotateBtn').classList.remove('active');el('rotateBtn').setAttribute('aria-pressed','false');
 // Keep the global assembly/explosion mode while leaving any single-part study.
 setExplosion(globalTween?.to??state.explosion,false);
 applyVisibility();applyMaterials();renderList();renderDetail();pose(performance.now());
 el('inventory').classList.remove('open');el('rightbar').classList.remove('open');
 home();toast(`已显示全部 ${parts.length} 件 · 两排五座完整乘员舱`);
}
function updateCabinButtons(){
 const doors=doorTween?.to??state.doors,roof=roofTween?.to??state.roof;
 el('doorsBtn').textContent=doors?'关闭四门':'打开四门';el('doorsBtn').setAttribute('aria-pressed',String(!!doors));
 el('roofBtn').textContent=roof?'装回天幕':'掀起天幕';el('roofBtn').setAttribute('aria-pressed',String(!!roof));
}
function toggleExterior(){
 selectModule(state.module==='all'?'cockpit':'all');
}
function toggleCabin(kind){
 if(!renderer)return;stopTour();captureTime=null;state.context=true;state.isolate=false;state.hidden.clear();state.mode='assembly';
 setExplosion(0);el('networkLegend').hidden=true;document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode==='assembly'));
 const active=kind==='doors'?(doorTween?.to??state.doors):(roofTween?.to??state.roof);
 const tween={from:state[kind],to:active?0:1,start:performance.now(),duration:tweenDuration};
 if(kind==='doors')doorTween=tween;else roofTween=tween;
 updateCabinButtons();applyVisibility();applyMaterials();renderList();renderDetail();home(0);
 toast(kind==='doors'?(active?'四门回到密封位置':'四门绕铰链打开，可观察两排内饰'):(active?'天幕与内衬已回到顶梁安装位置':'天幕与内衬向上展开，车身顶梁保留'));
}
function reset(){
 state.module='all';
 stopTour();state.mode='assembly';state.xray=false;state.isolate=false;state.context=true;state.exterior=true;state.labels=false;el('labelsBtn').classList.remove('active');el('labelsBtn').setAttribute('aria-pressed','false');state.doors=0;state.roof=0;doorTween=roofTween=null;updateCabinButtons();state.autoRotate=false;state.hidden.clear();state.overrides.clear();state.selected='bodyHood';state.filter='all';state.showFasteners=false;state.query='';el('search').value='';el('fastenerToggle').checked=false;
 document.querySelectorAll('[data-filter]').forEach(b=>b.classList.toggle('active',b.dataset.filter==='all'));el('fastenerFilter').classList.remove('active');
 setExplosion(0);el('networkLegend').hidden=true;document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode==='assembly'));
 ['xrayBtn','rotateBtn'].forEach(id=>{el(id).classList.remove('active');el(id).setAttribute('aria-pressed','false')});
 applyVisibility();applyMaterials();renderList();renderDetail();home(0);toast('座舱已复位');
}

function initScene(){
 renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.setClearColor(0x000000,0);
 renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-label','交互式座舱模型。左键旋转，滚轮缩放，右键平移。通过左侧清单也可选择所有部件。');el('viewport').appendChild(renderer.domElement);
 scene=new T.Scene();scene.add(root);camera=new T.PerspectiveCamera(33,1,.005,60);
 const env=new RoomEnvironment();const pmrem=new T.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(env,.04).texture;env.dispose();pmrem.dispose();scene.environmentIntensity=.72;
 scene.add(new T.HemisphereLight('#d8edff','#152635',1.1));
 keyLight=new T.DirectionalLight('#e7f6ff',3);keyLight.position.set(-2,4,3);keyLight.castShadow=true;keyLight.shadow.mapSize.set(2048,2048);keyLight.shadow.camera.left=-4;keyLight.shadow.camera.right=4;keyLight.shadow.camera.top=4;keyLight.shadow.camera.bottom=-4;keyLight.shadow.normalBias=.005;keyLight.shadow.bias=-.0002;scene.add(keyLight);
 const rim=new T.DirectionalLight('#d7fff0',1.5);rim.position.set(1,2,-3);scene.add(rim);
 const fill=new T.DirectionalLight('#bac7d6',.75);fill.position.set(3,.6,2);scene.add(fill);
 ground=new T.Mesh(new T.PlaneGeometry(200,200),new T.ShadowMaterial({color:'#000000',opacity:.15}));ground.rotation.x=-Math.PI/2;ground.position.y=.045;ground.receiveShadow=true;scene.add(ground);
 grid=new T.GridHelper(6,60,'#35515c','#233a47');grid.material.transparent=true;grid.material.opacity=.23;grid.position.y=.046;scene.add(grid);
 const ring=new T.Mesh(new T.RingGeometry(2.9,2.903,144),new T.MeshBasicMaterial({color:'#325b64',transparent:true,opacity:.45,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(0,.047,.28);scene.add(ring);stageRing=ring;
 controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.90,.16);controls.enableDamping=true;controls.dampingFactor=.08;controls.minDistance=.04;controls.maxDistance=12;controls.maxPolarAngle=Math.PI*.91;controls.rotateSpeed=.65;controls.panSpeed=.7;controls.zoomSpeed=.85;
 controls.addEventListener('start',()=>{cameraTween=null;stopTour()});
 camera.position.set(1.8,1.75,2.85);controls.update();
 selectionBox=new T.Box3Helper(new T.Box3(),0x6ae4cb);selectionBox.material.transparent=true;selectionBox.material.opacity=.45;selectionBox.material.depthTest=false;selectionBox.renderOrder=30;scene.add(selectionBox);
 raycaster=new T.Raycaster();
 // Each part owns its drawables; parent groups stay visible so nested parts can be isolated.
 parts.forEach(p=>{p.renderables=[];p.materialCache=new Map()});
 root.traverse(o=>{
  if(!o.isMesh&&!o.isLineSegments&&!o.isLine)return;let a=o;while(a&&!a.userData.part)a=a.parent;if(!a)return;const p=byId.get(a.userData.part);p.renderables.push(o);o.userData.owner=p.id;
  if(o.isMesh){pickables.push(o);o.userData.baseCastShadow=o.castShadow;}
  const clone=base=>{if(p.materialCache.has(base.uuid))return p.materialCache.get(base.uuid);
   const m=base.clone();p.materialCache.set(base.uuid,m);materials.push({m,p,original:{color:base.color?.clone(),emissive:base.emissive?.clone(),emissiveIntensity:base.emissiveIntensity,roughness:base.roughness,metalness:base.metalness,map:base.map,screen:base.userData.screen,glazing:base.userData.glazing,opacity:base.opacity,transparent:base.transparent,depthWrite:base.depthWrite,envMapIntensity:base.envMapIntensity,clearcoat:base.clearcoat,forceSinglePass:base.forceSinglePass}});return m};
  o.material=Array.isArray(o.material)?o.material.map(clone):clone(o.material);
 });
 buildNetwork();resize();new ResizeObserver(resize).observe(el('viewport'));applyVisibility();applyMaterials();home(0,0);
 setupPointer();renderer.domElement.addEventListener('webglcontextlost',ev=>{ev.preventDefault();toast('图形上下文暂时丢失，请重新载入页面恢复三维视图。')});
 renderer.domElement.addEventListener('webglcontextrestored',()=>{toast('三维渲染已恢复')});
 requestAnimationFrame(loop);
}
function resize(){if(!renderer)return;const r=el('viewport').getBoundingClientRect();renderer.setSize(Math.max(1,r.width),Math.max(1,r.height));camera.aspect=r.width/r.height;camera.updateProjectionMatrix()}
function moveCamera(position,target,duration=900){if(!camera||!controls)return;cameraTween={p0:camera.position.clone(),p1:new T.Vector3(...position),t0:controls.target.clone(),t1:new T.Vector3(...target),start:performance.now(),duration:reduced?0:duration}}
function home(exp=state.explosion,duration=900){
 fitAllVisible({explosion:exp,doors:doorTween?.to??state.doors,roof:roofTween?.to??state.roof,duration});
}
function fitAllVisible({explosion=state.explosion,doors=state.doors,roof=state.roof,direction=null,duration=900}={}){
 if(!camera)return;
 const saved=parts.map(p=>[p.object.position.clone(),p.object.quaternion.clone(),p.amount]);
 positionParts(explosion,doors,roof,performance.now(),true);
 const bounds=new T.Box3(),corners=[];root.updateMatrixWorld(true);
 const frameRoots=moduleViews[state.module].frameRoots;
 for(const p of parts)if(p.visible&&inModule(p)&&(!frameRoots||frameRoots.some(id=>owns(byId.get(id),p.id))))for(const o of p.renderables)if(o.isMesh&&o.visible){
  let b;if(o.isInstancedMesh){o.computeBoundingBox();b=o.boundingBox}else{if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();b=o.geometry.boundingBox}
  for(const x of[b.min.x,b.max.x])for(const y of[b.min.y,b.max.y])for(const z of[b.min.z,b.max.z]){const v=new T.Vector3(x,y,z).applyMatrix4(o.matrixWorld);bounds.expandByPoint(v);corners.push(v)}
 }
 parts.forEach((p,i)=>{p.object.position.copy(saved[i][0]);p.object.quaternion.copy(saved[i][1]);p.amount=saved[i][2]});root.updateMatrixWorld(true);
 frameCorners(bounds,corners,direction,duration);
}
function frameCorners(bounds,corners,direction=null,duration=900){
 if(bounds.isEmpty())return;
 const center=bounds.getCenter(new T.Vector3()),dir=new T.Vector3(...(direction||moduleViews[state.module].direction)).normalize();
 const right=new T.Vector3().crossVectors(camera.up,dir).normalize(),up=new T.Vector3().crossVectors(dir,right).normalize();
 const rect=el('viewport').getBoundingClientRect(),header=document.querySelector('.scene-top').getBoundingClientRect();
 const topPad=Math.min(rect.height*.52,header.bottom-rect.top+16),bottomPad=Math.min(88,rect.height*.14),leftPad=16,rightPad=58;
 const xMin=-1+2*leftPad/rect.width,xMax=1-2*rightPad/rect.width,yMin=-1+2*bottomPad/rect.height,yMax=1-2*topPad/rect.height;
 const xShift=(rightPad-leftPad)/rect.width,yShift=(topPad-bottomPad)/rect.height;
 const tanY=Math.tan(T.MathUtils.degToRad(camera.fov/2)),tanX=tanY*camera.aspect;
 let distance=.1;
 // Per-mesh corners avoid the empty high corners of one large cabin box.
 for(const corner of corners){
  const v=corner.sub(center),vx=v.dot(right),vy=v.dot(up),vz=v.dot(dir);
  distance=Math.max(distance,(vx+xMax*tanX*vz)/((xMax+xShift)*tanX),(-vx-xMin*tanX*vz)/((-xMin-xShift)*tanX),(vy+yMax*tanY*vz)/((yMax+yShift)*tanY),(-vy-yMin*tanY*vz)/((-yMin-yShift)*tanY),vz+.1);
 }
 distance*=1.04;controls.maxDistance=Math.max(controls.maxDistance,distance*1.1);
 const target=center.clone().addScaledVector(right,xShift*distance*tanX).addScaledVector(up,yShift*distance*tanY);
 moveCamera(target.clone().addScaledVector(dir,distance).toArray(),target.toArray(),duration);
}
function focus(p){
 if(!camera)return;root.updateMatrixWorld(true);const bb=new T.Box3();p.object.traverse(o=>{if(o.isMesh&&o.visible)bb.expandByObject(o)});if(bb.isEmpty())bb.setFromObject(p.object);
 const corners=[];for(const x of[bb.min.x,bb.max.x])for(const y of[bb.min.y,bb.max.y])for(const z of[bb.min.z,bb.max.z])corners.push(new T.Vector3(x,y,z));
 const dir=camera.position.clone().sub(controls.target).normalize();if(Math.abs(dir.y)<.2)dir.y=.3;dir.normalize();frameCorners(bb,corners,dir.toArray());
}
function front(){fitAllVisible({direction:[3.8,.30,.02]})}
function top(){fitAllVisible({direction:[.001,1,.001]})}
function setTheme(){
 state.theme=state.theme==='dark'?'light':'dark';const light=state.theme==='light';document.body.classList.toggle('light',light);
 el('themeBtn').innerHTML=icon(light?'moon':'sun')+`<span class="text-label">${light?'深色科技':'浅色白模'}</span>`;el('themeBtn').setAttribute('aria-pressed',String(light));el('themeBtn').title=light?'切换深色科技':'切换浅色白模';
 if(renderer){renderer.toneMappingExposure=light?.78:1.15;scene.environmentIntensity=light?.45:.72;keyLight.intensity=light?2.2:3;grid.material.opacity=light?.15:.23;grid.material.color.set(light?'#92adb9':'#667b87');ground.material.opacity=light?.13:.15;applyMaterials()}
}
function buildNetwork(){
 const colors={CAN:'#f5ad69',ETH:'#70c8ff',VIDEO:'#64e3c9',LIN:'#d3a3f9',AUDIO:'#edcd69',RF:'#ff8da4'};
 networkGroup=new T.Group();networkGroup.visible=false;scene.add(networkGroup);
 connections.forEach((c,i)=>{
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(33*3),3));
  const line=new T.Line(geo,new T.LineBasicMaterial({color:colors[c.type],transparent:true,opacity:.85,depthTest:false}));line.renderOrder=15;networkGroup.add(line);
  const dot=new T.Mesh(new T.SphereGeometry(.008,8,6),new T.MeshBasicMaterial({color:colors[c.type],depthTest:false}));dot.renderOrder=16;networkGroup.add(dot);
  lineItems.push({...c,line,dot,curve:null,index:i});
 });
}
function endpoint(id){const p=byId.get(id);return p.object.localToWorld(p.anchor.clone())}
function updateNetwork(t){
 networkGroup.visible=state.mode==='network';if(!networkGroup.visible)return;
 for(const c of lineItems){
  const a=endpoint(c.a),b=endpoint(c.b),mid=a.clone().lerp(b,.5);mid.z+=.13;mid.y+=.07;
  c.curve=new T.QuadraticBezierCurve3(a,mid,b);const arr=c.line.geometry.attributes.position.array;
  for(let i=0;i<=32;i++){const p=c.curve.getPoint(i/32);arr[i*3]=p.x;arr[i*3+1]=p.y;arr[i*3+2]=p.z}
  c.line.geometry.attributes.position.needsUpdate=true;c.line.geometry.computeBoundingSphere();c.dot.position.copy(c.curve.getPoint((t*.22+c.index*.137)%1));
  c.line.visible=c.dot.visible=byId.get(c.a).visible&&byId.get(c.b).visible&&inModule(byId.get(c.a))&&inModule(byId.get(c.b))&&(!state.isolate||(owns(byId.get(state.selected),c.a)&&owns(byId.get(state.selected),c.b)));
 }
}
const labelIds=['pillarAL','seatRear','seatL','glassRoofR','sky','computer','gateway','hvac','wheel','rear'];
const labelButtons=new Map();
for(const id of labelIds){const p=byId.get(id),b=document.createElement('button');b.className='floating-label';b.textContent=p.name.replace('总成','');b.dataset.label=id;b.addEventListener('click',()=>select(id,true));el('labels').appendChild(b);labelButtons.set(id,b)}
const selectedLabel=document.createElement('button');selectedLabel.className='floating-label selected';selectedLabel.addEventListener('click',()=>{const p=byId.get(state.selected);state.module!=='all'||state.isolate?focus(p):detach(p)});el('labels').appendChild(selectedLabel);
function updateLabels(){
 const rect=el('viewport').getBoundingClientRect(),occupied=[];
 const show=(p,b,selected=false)=>{
  if(!state.labels||!p.visible||(!selected&&p.ghost)){b.hidden=true;return}
  const world=endpoint(p.id),v=world.clone().project(camera);let x=(v.x*.5+.5)*rect.width,y=(-v.y*.5+.5)*rect.height;
  // Offset labels outside the geometry; avoid the heading and the toolbar.
  const off=p.id==='sky'?-34:p.id==='wheel'?34:p.id==='screen'?42:p.id==='computer'?31:-24;
  y+=off;
  const labelTop=document.querySelector('.scene-top').getBoundingClientRect().bottom-rect.top+10;
  if(v.z>1||v.z<-1||x<35||x>rect.width-30||y<labelTop||y>rect.height-66){b.hidden=true;return}
  if(!selected&&!state.xray&&state.mode!=='network'&&((p.id==='gateway'&&state.explosion<.38)||(p.id==='hvac'&&p.amount<.25)||(p.id==='amp'&&p.amount<.25)||(p.id==='computer'&&p.amount<.25))){b.hidden=true;return}
  const width=Math.min(210,b.textContent.length*12+22);x=T.MathUtils.clamp(x,width/2+6,rect.width-width/2-10);
  for(let attempt=0;attempt<3;attempt++){if(!occupied.some(o=>Math.abs(o.x-x)<(o.w+width)/2+8&&Math.abs(o.y-y)<30))break;y+=31}
  if(y>rect.height-61){b.hidden=true;return}
  if(occupied.some(o=>Math.abs(o.x-x)<(o.w+width)/2+8&&Math.abs(o.y-y)<29)){b.hidden=true;return}
  b.hidden=false;b.style.left=x+'px';b.style.top=y+'px';b.classList.toggle('selected',selected);occupied.push({x,y,w:width});
 };
 selectedLabel.textContent=byId.get(state.selected).name;show(byId.get(state.selected),selectedLabel,true);
 for(const [id,b]of labelButtons){if(id===state.selected){b.hidden=true;continue}show(byId.get(id),b)}
}
function setupPointer(){
 let down=null;const canvas=renderer.domElement;
 const hit=ev=>{const r=canvas.getBoundingClientRect();pointer.set((ev.clientX-r.left)/r.width*2-1,-(ev.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(pickables,false);return hits.find(h=>{
  const p=byId.get(h.object.userData.owner);return p.visible&&h.object.visible&&!p.ghost;
 })};
 canvas.addEventListener('pointerdown',ev=>{down={x:ev.clientX,y:ev.clientY,id:ev.pointerId,button:ev.button,time:performance.now()};el('hoverTip').hidden=true});
 canvas.addEventListener('pointermove',ev=>{
  if(down)return;const h=hit(ev);canvas.style.cursor=h?'pointer':'grab';el('hoverTip').hidden=!h;if(!h)return;
  const p=byId.get(h.object.userData.owner),r=el('workspace').getBoundingClientRect();el('hoverTip').innerHTML=`${p.name}<small>${p.id.toUpperCase()} · ${state.module!=='all'||state.isolate?'点击选择':p.amount>.5?'点击装回':'点击拆解'}</small>`;el('hoverTip').style.left=Math.min(ev.clientX-r.left+14,r.width-220)+'px';el('hoverTip').style.top=ev.clientY-r.top+16+'px';
 });
 canvas.addEventListener('pointerup',ev=>{
  if(down&&down.button===0&&ev.pointerId===down.id&&Math.hypot(ev.clientX-down.x,ev.clientY-down.y)<6&&performance.now()-down.time<500){const h=hit(ev);if(h)select(h.object.userData.owner,true)}down=null;
 });
 canvas.addEventListener('pointercancel',()=>down=null);canvas.addEventListener('pointerleave',()=>{el('hoverTip').hidden=true;down=null});
 canvas.addEventListener('dblclick',ev=>{const h=hit(ev);if(h)focus(byId.get(h.object.userData.owner))});
}
function positionParts(explosion,doors,roof,now,deterministic=false){
 for(const p of parts){
  let amount=T.MathUtils.smoothstep(explosion,p.phase*.55,.78+p.phase*.22);
  const a=state.overrides.get(p.id);if(a&&!deterministic){const t=a.duration?T.MathUtils.clamp((now-a.start)/a.duration,0,1):1;amount=T.MathUtils.lerp(a.from,a.to,ease(t))}
  p.amount=amount;p.object.position.copy(p.base).addScaledVector(p.delta,amount);p.object.quaternion.copy(p.baseQ);
  if(p.motion==='door')p.object.rotateY(p.openAngle*doors*(1-amount));
  if(p.roofLift)p.object.position.y+=roof*.62*(1-amount);
  if(p.fastener)p.object.rotateY(-Math.PI*8*amount);
 }
 root.updateMatrixWorld(true);
}
function pose(now,deterministic=false){
 if(globalTween&&!deterministic){const a=globalTween,t=a.duration?T.MathUtils.clamp((now-a.start)/a.duration,0,1):1;state.explosion=T.MathUtils.lerp(a.from,a.to,ease(t));if(t===1)globalTween=null}
 for(const kind of['doors','roof']){const a=kind==='doors'?doorTween:roofTween;if(a&&!deterministic){const t=a.duration?T.MathUtils.clamp((now-a.start)/a.duration,0,1):1;state[kind]=T.MathUtils.lerp(a.from,a.to,ease(t));if(t===1){if(kind==='doors')doorTween=null;else roofTween=null}}}
 positionParts(state.explosion,state.doors,state.roof,now,deterministic);
 const p=byId.get(state.selected);tmpBox.makeEmpty();for(const o of p.renderables){if(o.isMesh&&o.visible)tmpBox.expandByObject(o)}
 if(tmpBox.isEmpty())selectionBox.visible=false;else{selectionBox.visible=state.labels&&p.visible;selectionBox.box.copy(tmpBox).expandByScalar(p.fastener?.001:.006)}
 el('explodeRange').value=Math.round(state.explosion*100);el('explodeValue').textContent=Math.round(state.explosion*100)+'%';
 el('poseStatus').textContent=state.mode==='network'?'NETWORK VIEW':state.explosion>.1?'EXPLODED':state.overrides.size?'COMPONENT STUDY':'ASSEMBLED';
 if(el('partPose'))el('partPose').textContent=p.amount<.01?'已装配':p.amount>.99?'已分离':'拆解中';if(el('detachBtn'))el('detachBtn').textContent=p.amount>.5?'装回部件':'拆解部件';
}
// A small hierarchical tour: root task -> five independent inspect tasks.
// The same pose state drives the model, labels, counts and UI.
function runGuide(index,auto=false){
 state.module=['cockpit','compute','compute','comfort','cockpit'][index];
 if(!auto)stopTour();const step=guide[index];state.tourStep=index;state.selected=step.part;state.isolate=false;state.context=true;state.exterior=false;state.labels=true;el('labelsBtn').classList.add('active');el('labelsBtn').setAttribute('aria-pressed','true');state.doors=0;state.roof=0;doorTween=roofTween=null;updateCabinButtons();state.hidden.clear();state.mode=index===2?'network':index===4?'assembly':'explode';
 setExplosion(step.explosion);el('networkLegend').hidden=state.mode!=='network';document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===state.mode));
 document.querySelectorAll('[data-step]').forEach(b=>b.classList.toggle('current',Number(b.dataset.step)===index));
 el('guideNote').textContent=step.name+'：'+byId.get(step.part).desc;
 applyVisibility();applyMaterials();renderDetail();renderList();home(step.explosion);toast(step.name);
}
function stopTour(){if(!state.tour)return;state.tour=false;el('tourBtn').textContent='自动导览'}
function toggleTour(){if(state.tour){stopTour();toast('导览已暂停，可自由探索');return}state.tour=true;tourStart=performance.now();state.tourStep=-1;el('tourBtn').textContent='暂停导览';runGuide(0,true)}
function loop(now){
 if(captureTime!==null){renderer.render(scene,camera);requestAnimationFrame(loop);return}
 const dt=Math.min((now-lastTime)/1000,.05);lastTime=now;
 if(state.tour){const step=Math.max(0,Math.floor((now-tourStart)/6500));if(step>=guide.length){stopTour();toast('导览完成，可继续选择任意部件')}else if(step!==state.tourStep)runGuide(step,true)}
 pose(now);
 if(cameraTween){const a=cameraTween,t=a.duration?T.MathUtils.clamp((now-a.start)/a.duration,0,1):1;camera.position.lerpVectors(a.p0,a.p1,ease(t));controls.target.lerpVectors(a.t0,a.t1,ease(t));if(t===1)cameraTween=null}
 controls.autoRotate=state.autoRotate&&!cameraTween;controls.autoRotateSpeed=.5;controls.update(dt);updateNetwork(now/1000);updateLabels();renderer.render(scene,camera);
 if(frame++%60===0)el('statsLine').textContent=`${parts.filter(p=>p.visible&&!p.ghost).length} 件清晰 · ${parts.filter(p=>p.visible&&p.ghost).length} 件透明`;
 requestAnimationFrame(loop);
}

renderList();renderDetail();
try{initScene()}catch(error){console.error(error);el('viewport').innerHTML=`<div class="error-panel"><h2>三维画面暂时无法启动</h2><p>此页面需要 WebGL 2。请使用支持硬件加速的新版本 Chrome 或 Edge。部件清单、参数与资料仍可阅读。</p><button id="reloadBtn">重新载入</button></div>`;el('reloadBtn').onclick=()=>location.reload();renderer=null;el('workspace').classList.add('no-webgl');document.querySelectorAll('.view-tools button,[data-module],[data-mode],#explodeRange,#tourBtn,[data-step],#showAllBtn,#doorsBtn,#roofBtn,#exteriorBtn,#inspectSelectedBtn,#ghostRange').forEach(b=>b.disabled=true);el('visibleCount').textContent='三维未启用';renderDetail()}

el('search').addEventListener('input',ev=>{state.query=ev.target.value;renderList()});
document.addEventListener('pointerdown',()=>captureTime=null,true);
document.addEventListener('keydown',()=>captureTime=null,true);
document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{state.filter=b.dataset.filter;state.showFasteners=false;el('fastenerToggle').checked=false;el('fastenerFilter').classList.remove('active');document.querySelectorAll('[data-filter]').forEach(x=>x.classList.toggle('active',x===b));renderList()}));
function toggleFasteners(value){state.showFasteners=value;state.filter='all';el('fastenerToggle').checked=value;el('fastenerFilter').classList.toggle('active',value);document.querySelectorAll('[data-filter]').forEach(b=>b.classList.toggle('active',!value&&b.dataset.filter==='all'));renderList()}
el('fastenerFilter').addEventListener('click',()=>toggleFasteners(!state.showFasteners));el('fastenerToggle').addEventListener('change',ev=>toggleFasteners(ev.target.checked));
el('contextToggle').addEventListener('change',ev=>{state.context=ev.target.checked;applyVisibility();home()});
el('showAllBtn').addEventListener('click',showAllParts);
el('exteriorBtn').addEventListener('click',toggleExterior);
document.querySelectorAll('[data-module]').forEach(b=>b.addEventListener('click',()=>selectModule(b.dataset.module)));
el('inspectSelectedBtn').addEventListener('click',toggleIsolation);
el('ghostRange').addEventListener('input',ev=>{const opacity=1-Number(ev.target.value)/100;if(state.isolate)state.contextOpacity=opacity;else state.moduleOpacity=opacity;applyMaterials();updateInspectionControls()});
el('doorsBtn').addEventListener('click',()=>toggleCabin('doors'));el('roofBtn').addEventListener('click',()=>toggleCabin('roof'));
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
el('explodeRange').addEventListener('input',ev=>{stopTour();setExplosion(Number(ev.target.value)/100,false);state.mode=state.explosion===0?'assembly':state.mode==='network'?'network':'explode';document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===state.mode));applyMaterials()});
el('resetBtn').addEventListener('click',reset);el('homeView').addEventListener('click',()=>home());el('frontView').addEventListener('click',front);el('topView').addEventListener('click',top);
el('themeBtn').addEventListener('click',setTheme);
el('labelsBtn').addEventListener('click',()=>{state.labels=!state.labels;el('labelsBtn').classList.toggle('active',state.labels);el('labelsBtn').setAttribute('aria-pressed',state.labels)});
el('xrayBtn').addEventListener('click',()=>{state.xray=!state.xray;el('xrayBtn').classList.toggle('active',state.xray);el('xrayBtn').setAttribute('aria-pressed',state.xray);applyMaterials()});
el('rotateBtn').addEventListener('click',()=>{state.autoRotate=!state.autoRotate;el('rotateBtn').classList.toggle('active',state.autoRotate);el('rotateBtn').setAttribute('aria-pressed',state.autoRotate)});
el('captureBtn').addEventListener('click',()=>{
 if(!renderer){toast('当前没有可用的三维画面');return}renderer.render(scene,camera);const out=document.createElement('canvas');out.width=renderer.domElement.width;out.height=renderer.domElement.height;const c=out.getContext('2d');c.fillStyle=state.theme==='dark'?'#0b141c':'#edf3f6';c.fillRect(0,0,out.width,out.height);c.drawImage(renderer.domElement,0,0);c.fillStyle=state.theme==='dark'?'#b9dfd9':'#2d7165';c.font='17px Arial';c.fillText('COCKPIT ATLAS / Xiaomi YU7 · Concept Study',22,out.height-24);
 const a=document.createElement('a');a.download='YU7-cockpit-'+state.mode+'.png';a.href=out.toDataURL('image/png');a.click();toast('已保存当前三维视图 PNG');
});
el('fullscreenBtn').addEventListener('click',async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{toast('当前窗口不支持全屏；可在独立浏览器中打开 HTML')}});
el('tourBtn').addEventListener('click',toggleTour);document.querySelectorAll('[data-step]').forEach(b=>b.addEventListener('click',()=>runGuide(Number(b.dataset.step))));
let modalFocus=null;
function showSources(){modalFocus=document.activeElement;el('sourceModal').hidden=false;el('sourceClose').focus()}
function hideSources(){el('sourceModal').hidden=true;modalFocus?.focus()}
el('sourcesBtn').addEventListener('click',showSources);el('sourceClose').addEventListener('click',hideSources);el('sourceModal').addEventListener('click',ev=>{if(ev.target===el('sourceModal'))hideSources()});
el('inventoryOpen').addEventListener('click',()=>{el('rightbar').classList.remove('open');el('inventory').classList.toggle('open')});el('inventoryClose').addEventListener('click',()=>el('inventory').classList.remove('open'));el('detailOpen').addEventListener('click',()=>{el('inventory').classList.remove('open');el('rightbar').classList.toggle('open')});el('detailClose').addEventListener('click',()=>el('rightbar').classList.remove('open'));
document.addEventListener('keydown',ev=>{
 if(!el('sourceModal').hidden){
  if(ev.key==='Escape')hideSources();if(ev.key==='Tab'){const list=[...el('sourceModal').querySelectorAll('a,button')];if(ev.shiftKey&&document.activeElement===list[0]){ev.preventDefault();list.at(-1).focus()}else if(!ev.shiftKey&&document.activeElement===list.at(-1)){ev.preventDefault();list[0].focus()}}return;
 }
 if(ev.key==='Escape'){el('inventory').classList.remove('open');el('rightbar').classList.remove('open');if(state.isolate){state.isolate=false;applyVisibility();applyMaterials();renderDetail();home()}return}
 if(ev.target.matches('input,textarea,select')||ev.ctrlKey||ev.metaKey||ev.altKey)return;
 if(ev.key.toLowerCase()==='r')reset();if(ev.key.toLowerCase()==='l')el('labelsBtn').click();if(ev.key.toLowerCase()==='x')el('xrayBtn').click();if(ev.key.toLowerCase()==='f')focus(byId.get(state.selected));if(ev.key.toLowerCase()==='e')setMode(state.mode==='explode'?'assembly':'explode');
});

// Public inspection/capture API. render(t) is deterministic: t in [0,6] maps
// to the same explosion pose and camera, without integrating prior frames.
window.SIM={
 render(t=0){if(!renderer)return;captureTime=t;stopTour();globalTween=null;cameraTween=null;doorTween=roofTween=null;state.doors=0;state.roof=0;state.overrides.clear();state.autoRotate=false;state.explosion=T.MathUtils.clamp(t/6,0,1);controls.enableDamping=false;controls.autoRotate=false;controls.update();camera.position.set(4.3,3.6,6.3);controls.target.set(0,1,1.1);pose(t*1000,true);controls.update();controls.enableDamping=true;updateNetwork(t);updateLabels();renderer.render(scene,camera)},
 inspect(){return{parts:parts.length,fasteners:countFasteners,selected:state.selected,module:state.module,moduleOpacity:state.moduleOpacity,explosion:state.explosion,theme:state.theme,mode:state.mode,doors:state.doors,roof:state.roof,exterior:state.exterior,isolate:state.isolate,shellOpacity:state.shellOpacity,contextOpacity:state.contextOpacity,context:state.context,tour:state.tour,visible:parts.filter(p=>p.visible).length,renderer:!!renderer,calls:renderer?.info.render.calls,triangles:renderer?.info.render.triangles,items:parts.map(p=>({id:p.id,name:p.name,module:moduleIndex.primary.get(p.id),inModule:inModule(p),parent:p.parent,amount:p.amount,visible:p.visible,ghost:!!p.ghost,ghostOpacity:p.ghostOpacity??null,base:p.base.toArray(),position:p.object.position.toArray(),quaternion:p.object.quaternion.toArray(),exterior:!!p.exterior,motion:p.motion||null,hinge:p.hinge||null}))}},
 select(id){select(id,false)},selectModule,focus(id){select(id,false);focus(byId.get(id))},reset,
 get modules(){return Object.entries(moduleViews).map(([id,v])=>({id,label:v.label,members:[...moduleIndex.members.get(id)]}))},
 project(id){if(!camera)return null;const p=endpoint(id).project(camera),r=renderer.domElement.getBoundingClientRect();return{x:r.left+(p.x+1)*.5*r.width,y:r.top+(1-p.y)*.5*r.height}},
 get exterior(){return exterior},get cabin(){return cabin},get camera(){return camera},get controls(){return controls},get scene(){return scene}
};
