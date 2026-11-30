import { ASSEMBLIES, GUIDE_STEPS, LABEL_IDS, MODEL_META, PART_BY_ID } from './data.js';

const ICONS = {
  labels: '<svg viewBox="0 0 24 24"><path d="M4 5h9l7 7-9 9-7-7z"/><circle cx="8" cy="9" r="1.4"/></svg>',
  theme: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/></svg>',
  fullscreen: '<svg viewBox="0 0 24 24"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.2"/></svg>',
  explode: '<svg viewBox="0 0 24 24"><path d="m12 3 8 4-8 4-8-4zM4 12l8 4 8-4M4 17l8 4 8-4"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="m8 5 11 7-11 7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>',
  rotate: '<svg viewBox="0 0 24 24"><path d="M20 8a8 8 0 1 0 .2 7M20 3v5h-5"/></svg>',
  reset: '<svg viewBox="0 0 24 24"><path d="M4 9a8 8 0 1 1 .3 7M4 4v5h5"/></svg>',
  focus: '<svg viewBox="0 0 24 24"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/><circle cx="12" cy="12" r="3"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/></svg>',
  layers: '<svg viewBox="0 0 24 24"><path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>',
  chevron: '<svg viewBox="0 0 24 24"><path d="m8 5 7 7-7 7"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>',
  screw: '<svg viewBox="0 0 24 24"><path d="M7 3h10v5H7zM9 8v12h6V8M8 12h8M8 16h8"/></svg>',
};

const icon = (name) => ICONS[name] || '';
const pad = (value) => String(value).padStart(3, '0');

function partRows(part) {
  const rows = part.metrics.length ? part.metrics : [
    ['规格', part.spec],
    ['所属总成', ASSEMBLIES.find((assembly) => assembly.id === part.assembly)?.cn || '—'],
    ['装配层级', `${part.tier + 1} / 5`],
  ];
  return rows.map(([label, value]) => `<div class="spec-row"><span>${label}</span><b>${value}</b></div>`).join('');
}

function overviewTemplate(meta, stats) {
  return `
    <div class="calibre-overview">
      <div class="calibre-seal"><span>AW</span><small>01</small></div>
      <div class="calibre-copy"><span class="micro-label">AUTOMATIC CALIBRE</span><h3>机械之心</h3><p>一枚机芯，从发条到擒纵的完整能量路径。</p></div>
      <div class="overview-specs">
        <div><span>机芯直径</span><b>${meta.movementDiameter}<small>mm</small></b></div>
        <div><span>机芯厚度</span><b>${meta.movementThickness}<small>mm</small></b></div>
        <div><span>振动频率</span><b>4<small>Hz</small></b></div>
        <div><span>动力储存</span><b>${meta.powerReserve}<small>h</small></b></div>
      </div>
      <div class="overview-flow"><span>发条</span><i></i><span>轮系</span><i></i><span>擒纵</span><i></i><span>摆轮</span></div>
      <div class="overview-foot"><span>${stats.parts} 个部件</span><span>${stats.fasteners} 颗独立螺丝</span><span>${stats.jewels} 钻</span></div>
    </div>`;
}

export function createUI({ parts, stats, meta, on }) {
  const app = document.getElementById('app');
  const existingCanvas = document.getElementById('gl');
  const partIndex = new Map(parts.map((part, index) => [part.id, index + 1]));
  const assemblyRows = ASSEMBLIES.map((assembly) => {
    const items = parts.filter((part) => part.assembly === assembly.id);
    return `
      <section class="assembly-group" data-assembly="${assembly.id}" style="--assembly-color:${assembly.color}">
        <button class="assembly-heading" type="button" aria-expanded="true">
          <span class="assembly-index">${assembly.index}</span>
          <span class="assembly-name"><b>${assembly.cn}</b><small>${assembly.en}</small></span>
          <span class="assembly-count">${pad(items.length)}</span>
          <span class="assembly-chevron">${icon('chevron')}</span>
        </button>
        <div class="assembly-parts">
          ${items.map((part) => `
            <button class="part-item ${part.fastener ? 'is-fastener' : ''}" type="button" data-part-id="${part.id}" aria-pressed="false">
              <span class="part-number">${pad(partIndex.get(part.id))}</span>
              <span class="part-copy"><strong>${part.cn}</strong><small>${part.spec}</small></span>
              <span class="part-state" aria-hidden="true"></span>
            </button>`).join('')}
        </div>
      </section>`;
  }).join('');

  const annotations = LABEL_IDS.map((id) => {
    const part = PART_BY_ID.get(id);
    return `<button class="annotation" type="button" data-part-id="${id}" data-label-id="${id}">
      <span class="annotation-index">${pad(partIndex.get(id))}</span>
      <span class="annotation-copy"><strong>${part.cn}</strong><small>${part.spec}</small></span>
    </button>`;
  }).join('');

  app.innerHTML = `
    <div class="stage-wash" aria-hidden="true"></div>
    <div class="stage-vignette" aria-hidden="true"></div>
    <div class="stage-grain" aria-hidden="true"></div>
    <div class="viewport-reticle" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <svg class="leader-lines" id="leader-lines" aria-hidden="true"></svg>
    <div class="annotation-layer" id="annotation-layer">${annotations}</div>

    <div class="boot-screen" id="boot-screen">
      <div class="boot-orbit"><i></i><span>AW</span></div>
      <div class="boot-copy"><span class="micro-label">AUREL · CALIBRE AW–01</span><h2>机芯装配中</h2><div class="boot-progress"><i></i></div><p>PROCEDURAL GEOMETRY / NO EXTERNAL MODELS</p></div>
    </div>

    <header class="topbar">
      <div class="brand-lockup">
        <div class="brand-seal" aria-hidden="true"><span>A</span><i></i></div>
        <div class="brand-copy">
          <span class="micro-label">AUREL HOROLOGY <i>/</i> INTERACTIVE CALIBRE</span>
          <h1>机械机芯 <span>拆解图谱</span></h1>
        </div>
      </div>
      <div class="header-specs">
        <div><span>CALIBRE</span><b>AW–01</b></div>
        <div><span>DIAMETER</span><b>25.6 <small>mm</small></b></div>
        <div><span>FREQUENCY</span><b>4 <small>Hz</small></b></div>
      </div>
      <div class="header-actions">
        <button class="icon-button mobile-only" type="button" data-action="toggle-inventory" aria-label="打开部件清单">${icon('labels')}<span>清单</span></button>
        <button class="icon-button mobile-only" type="button" data-action="toggle-guide" aria-label="打开操作引导">${icon('info')}<span>引导</span></button>
        <button class="icon-button focus-button" type="button" data-action="toggle-focus" aria-pressed="false" title="隐藏两侧面板，专注查看模型">${icon('eye')}<span>专注</span></button>
        <button class="icon-button is-active" type="button" data-action="toggle-labels" aria-pressed="true" title="显示或隐藏标注 (L)">${icon('labels')}<span>标注</span></button>
        <button class="icon-button" type="button" data-action="toggle-xray" aria-pressed="false" title="隐藏表盘与表镜，透视机芯 (X)">${icon('layers')}<span>透视</span></button>
        <button class="icon-button" type="button" data-action="toggle-theme" aria-pressed="false" title="切换深色 / 白模主题 (T)">${icon('theme')}<span data-theme-label>白模</span></button>
        <button class="icon-button square-button" type="button" data-action="fullscreen" title="全屏查看">${icon('fullscreen')}</button>
        <button class="icon-button square-button" type="button" data-action="show-info" title="模型说明与参考">${icon('info')}</button>
      </div>
    </header>

    <div class="view-switch" role="group" aria-label="预设视角">
      <button type="button" data-view="front">整表</button>
      <button type="button" data-view="movement" class="is-active">机芯</button>
      <button type="button" data-view="back">底盖</button>
    </div>

    <aside class="panel inventory-panel" id="inventory-panel" aria-label="部件清单">
      <div class="panel-heading">
        <div><span class="micro-label">COMPONENT INDEX / BOM</span><h2>部件清单</h2></div>
        <span class="panel-count">${pad(stats.parts)}</span>
      </div>
      <div class="inventory-tools">
        <label class="search-field"><span>${icon('search')}</span><input type="search" id="part-search" placeholder="搜索部件 / 规格" aria-label="搜索部件"></label>
        <button class="fastener-filter" type="button" data-action="filter-fasteners" aria-pressed="false" title="仅显示独立螺丝">${icon('screw')}<span>螺丝</span></button>
      </div>
      <div class="parts-list" id="parts-list">${assemblyRows}</div>
      <div class="inventory-footer">
        <div><span>独立紧固件</span><b>${stats.fasteners}</b></div>
        <div><span>宝石轴承</span><b>${stats.jewels}</b></div>
        <div><span>模型精度</span><b>0.05 <small>mm</small></b></div>
      </div>
    </aside>

    <aside class="right-rail" id="right-rail" aria-label="部件详情与操作引导">
      <section class="panel detail-panel" id="detail-panel">
        <div class="detail-topline"><span class="micro-label" id="detail-kicker">CALIBRE OVERVIEW</span><button class="bare-button" type="button" data-action="clear-selection" aria-label="关闭部件详情">${icon('close')}</button></div>
        <div class="detail-body" id="detail-body">${overviewTemplate(meta, stats)}</div>
        <div class="detail-actions" id="detail-actions" hidden>
          <button class="primary-button" type="button" data-action="explode-part">${icon('explode')}<span>拆解此部件</span></button>
          <button class="secondary-button" type="button" data-action="focus-part">${icon('focus')}<span>聚焦</span></button>
        </div>
        <div class="detail-note"><i></i><span>教学模型 · 非品牌 CAD / 非工程图纸</span></div>
      </section>

      <section class="panel guide-panel" id="guide-panel">
        <div class="panel-heading compact">
          <div><span class="micro-label">GUIDED EXPLORATION</span><h2>操作引导</h2></div>
          <span class="guide-step-count" id="guide-step-count">01 / 06</span>
        </div>
        <div class="guide-current">
          <span class="guide-flag" id="guide-flag">STEP 01</span>
          <h3 id="guide-title">${GUIDE_STEPS[0].title}</h3>
          <p id="guide-text">${GUIDE_STEPS[0].text}</p>
        </div>
        <div class="guide-dots" id="guide-dots">
          ${GUIDE_STEPS.map((step, index) => `<button type="button" data-guide-step="${index}" class="${index === 0 ? 'is-active' : ''}" aria-label="${step.title}"><span>${String(index + 1).padStart(2, '0')}</span></button>`).join('')}
        </div>
        <div class="guide-controls">
          <button class="secondary-button" type="button" data-action="guide-prev" aria-label="上一步">${icon('chevron')}</button>
          <button class="primary-button" type="button" data-action="guide-play"><span>开始导览</span>${icon('play')}</button>
          <button class="secondary-button next" type="button" data-action="guide-next" aria-label="下一步">${icon('chevron')}</button>
        </div>
        <div class="guide-shortcuts">
          <span><kbd>拖拽</kbd>旋转</span><span><kbd>滚轮</kbd>缩放</span><span><kbd>点击</kbd>拆解</span>
          <span><kbd>E</kbd>全拆解</span><span><kbd>Space</kbd>运转</span><span><kbd>R</kbd>复位</span>
        </div>
      </section>
    </aside>

    <div class="scale-readout" aria-hidden="true"><span>MODEL SCALE</span><b>1 : 1</b><i></i><small>mm / PROCEDURAL</small></div>
    <div class="axis-gizmo" aria-hidden="true"><span class="axis-y">Y</span><span class="axis-x">X</span><span class="axis-z">Z</span><i></i></div>

    <div class="interaction-hint" id="interaction-hint"><span></span>拖拽旋转 · 点击部件拆解 ·「专注」可隐藏两侧面板<span></span></div>

    <section class="command-dock" aria-label="拆解与视图控制">
      <div class="dock-progress">
        <div class="dock-progress-label"><span>拆解进度 <em>EXPLODED VIEW</em></span><b id="explode-percent">38%</b></div>
        <input id="explode-range" type="range" min="0" max="100" step="1" value="38" aria-label="拆解进度">
      </div>
      <div class="dock-divider"></div>
      <div class="dock-actions">
        <button class="dock-action" type="button" data-action="toggle-explode" aria-pressed="false">${icon('explode')}<span>全拆解</span><kbd>E</kbd></button>
        <button class="dock-action is-active" type="button" data-action="toggle-movement" aria-pressed="true">${icon('pause')}<span>机芯运转</span></button>
        <button class="dock-action" type="button" data-action="toggle-auto-rotate" aria-pressed="false">${icon('rotate')}<span>自动旋转</span></button>
        <button class="dock-action" type="button" data-action="reset-view">${icon('reset')}<span>复位</span><kbd>R</kbd></button>
      </div>
    </section>

    <div class="toast" id="toast" role="status" aria-live="polite"></div>
    <div class="mobile-backdrop" id="mobile-backdrop" data-action="close-panels"></div>

    <dialog class="info-dialog" id="info-dialog">
      <div class="dialog-heading"><div><span class="micro-label">MODEL NOTES / SOURCES</span><h2>关于 AW–01</h2></div><button class="bare-button" type="button" data-action="close-info" aria-label="关闭说明">${icon('close')}</button></div>
      <p>这是一枚<strong>程序化自动机械机芯教学模型</strong>。表壳、表盘、齿轮、游丝、夹板、红宝石轴承、25 颗蓝钢螺丝与表链均由 JavaScript 生成，不加载任何外部 3D 模型、贴图或音频。</p>
      <div class="dialog-specs"><div><span>机芯</span><b>Ø25.6 × 4.6 mm</b></div><div><span>频率</span><b>28,800 VPH / 4 Hz</b></div><div><span>轮系</span><b>64 → 80 → 75 → 80 → 15 T</b></div><div><span>轴承</span><b>25 颗红宝石</b></div></div>
      <h3>参数与结构参考</h3>
      <ul class="source-list">
        <li><a href="https://calibercorner.com/eta-caliber-2824-2/" target="_blank" rel="noreferrer">ETA 2824-2 公开规格：25.6 mm、4.6 mm、25 钻、4 Hz、约 38 小时</a></li>
        <li><a href="https://www.rolex.com/watchmaking/features/movements/perpetual-rotor" target="_blank" rel="noreferrer">Rolex 官方：Perpetual rotor 自动上链机构</a></li>
        <li><a href="https://www.watchuseek.com/threads/understanding-and-repairing-automatic-movement-diagram-in-hand-long-read.786317/" target="_blank" rel="noreferrer">自动机芯拆解与维修结构图解</a></li>
      </ul>
      <p class="dialog-disclaimer">${meta.disclaimer} 页面中的振幅、部分结构细节和装饰性尺寸为可视化简化，不用于维修、公差或制造计算。</p>
      <div class="dialog-footer"><span>THREE.JS / WEBGL / CANVAS TEXTURES</span><button class="primary-button" type="button" data-action="close-info">开始探索</button></div>
    </dialog>
    <noscript>此交互页面需要启用 JavaScript。</noscript>
  `;
  if (existingCanvas) app.prepend(existingCanvas);

  const refs = {
    canvas: document.getElementById('gl'),
    boot: document.getElementById('boot-screen'),
    inventory: document.getElementById('inventory-panel'),
    rightRail: document.getElementById('right-rail'),
    detailBody: document.getElementById('detail-body'),
    detailKicker: document.getElementById('detail-kicker'),
    detailActions: document.getElementById('detail-actions'),
    partsList: document.getElementById('parts-list'),
    search: document.getElementById('part-search'),
    fastenerFilter: document.querySelector('.fastener-filter'),
    labels: new Map([...document.querySelectorAll('[data-label-id]')].map((element) => [element.dataset.labelId, element])),
    leaderLines: document.getElementById('leader-lines'),
    explodeRange: document.getElementById('explode-range'),
    explodePercent: document.getElementById('explode-percent'),
    explodeButton: document.querySelector('[data-action="toggle-explode"]'),
    movementButton: document.querySelector('[data-action="toggle-movement"]'),
    rotateButton: document.querySelector('[data-action="toggle-auto-rotate"]'),
    labelsButton: document.querySelector('[data-action="toggle-labels"]'),
    xrayButton: document.querySelector('[data-action="toggle-xray"]'),
    focusButton: document.querySelector('[data-action="toggle-focus"]'),
    themeButton: document.querySelector('[data-action="toggle-theme"]'),
    themeLabel: document.querySelector('[data-theme-label]'),
    guideCount: document.getElementById('guide-step-count'),
    guideFlag: document.getElementById('guide-flag'),
    guideTitle: document.getElementById('guide-title'),
    guideText: document.getElementById('guide-text'),
    guideDots: [...document.querySelectorAll('[data-guide-step]')],
    guidePlay: document.querySelector('[data-action="guide-play"]'),
    toast: document.getElementById('toast'),
    backdrop: document.getElementById('mobile-backdrop'),
    info: document.getElementById('info-dialog'),
  };

  let selectedId = null;
  let fastenerOnly = false;
  let toastTimer = 0;

  function selectPart(id, openMobile = true) {
    selectedId = id;
    document.querySelectorAll('.part-item').forEach((element) => {
      const active = element.dataset.partId === id;
      element.classList.toggle('is-selected', active);
      element.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('.annotation').forEach((element) => element.classList.toggle('is-selected', element.dataset.partId === id));
    if (!id) {
      refs.detailKicker.textContent = 'CALIBRE OVERVIEW';
      refs.detailBody.innerHTML = overviewTemplate(meta, stats);
      refs.detailActions.hidden = true;
      return;
    }
    const part = PART_BY_ID.get(id);
    const assembly = ASSEMBLIES.find((item) => item.id === part.assembly);
    refs.detailKicker.textContent = `${assembly.index} / ${assembly.en}`;
    refs.detailBody.innerHTML = `
      <div class="part-dossier">
        <div class="dossier-title-row"><span class="dossier-number">${pad(partIndex.get(id))}</span><span class="dossier-type">${part.fastener ? 'FASTENER' : 'COMPONENT'}</span></div>
        <h3>${part.cn}</h3><span class="dossier-en">${part.en}</span>
        <p>${part.description}</p>
        <div class="spec-table">${partRows(part)}</div>
        <div class="assembly-chip" style="--assembly-color:${assembly.color}"><i></i>${assembly.cn}</div>
      </div>`;
    refs.detailActions.hidden = false;
    refs.rightRail.classList.remove('show-guide');
    if (openMobile && window.innerWidth <= 900) openPanel('detail');
  }

  function hoverPart(id) {
    document.querySelectorAll('.part-item').forEach((element) => element.classList.toggle('is-hovered', element.dataset.partId === id));
  }

  function setExplode(value) {
    const percent = Math.round(value * 100);
    refs.explodeRange.value = percent;
    refs.explodePercent.textContent = `${percent}%`;
    refs.explodeButton.classList.toggle('is-active', value > 0.55);
    refs.explodeButton.setAttribute('aria-pressed', String(value > 0.55));
    refs.explodeButton.querySelector('span').textContent = value > 0.55 ? '合拢装配' : '全拆解';
  }

  function setPartExploded(id, exploded) {
    if (id !== selectedId) return;
    const button = refs.detailActions.querySelector('[data-action="explode-part"] span');
    if (button) button.textContent = exploded ? '收回此部件' : '拆解此部件';
  }

  function setTheme(light) {
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
    refs.themeButton.setAttribute('aria-pressed', String(light));
    refs.themeLabel.textContent = light ? '深色' : '白模';
  }

  function setLabels(visible) {
    refs.labelsButton.classList.toggle('is-active', visible);
    refs.labelsButton.setAttribute('aria-pressed', String(visible));
    document.getElementById('annotation-layer').classList.toggle('is-hidden', !visible);
    refs.leaderLines.classList.toggle('is-hidden', !visible);
  }

  function setXray(active) {
    refs.xrayButton.classList.toggle('is-active', active);
    refs.xrayButton.setAttribute('aria-pressed', String(active));
    refs.xrayButton.querySelector('span').textContent = active ? '退出透视' : '透视';
  }

  function setFocusMode(active) {
    app.classList.toggle('focus-mode', active);
    refs.focusButton.classList.toggle('is-active', active);
    refs.focusButton.setAttribute('aria-pressed', String(active));
    refs.focusButton.querySelector('span').textContent = active ? '退出专注' : '专注';
  }

  function setPlaying(playing) {
    refs.movementButton.classList.toggle('is-active', playing);
    refs.movementButton.setAttribute('aria-pressed', String(playing));
    refs.movementButton.innerHTML = `${icon(playing ? 'pause' : 'play')}<span>${playing ? '机芯运转' : '机芯暂停'}</span>`;
  }

  function setAutoRotate(active) {
    refs.rotateButton.classList.toggle('is-active', active);
    refs.rotateButton.setAttribute('aria-pressed', String(active));
  }

  function setView(view) {
    document.querySelectorAll('[data-view]').forEach((button) => button.classList.toggle('is-active', button.dataset.view === view));
  }

  function setGuideStep(index, touring = false) {
    const step = GUIDE_STEPS[index];
    refs.guideCount.textContent = `${String(index + 1).padStart(2, '0')} / ${String(GUIDE_STEPS.length).padStart(2, '0')}`;
    refs.guideFlag.textContent = `STEP ${String(index + 1).padStart(2, '0')}`;
    refs.guideTitle.textContent = step.title;
    refs.guideText.textContent = step.text;
    refs.guideDots.forEach((button, i) => button.classList.toggle('is-active', i === index));
    refs.guidePlay.innerHTML = `<span>${touring ? '暂停导览' : '开始导览'}</span>${icon(touring ? 'pause' : 'play')}`;
  }

  function setTourPlaying(playing) {
    refs.guidePlay.innerHTML = `<span>${playing ? '暂停导览' : '继续导览'}</span>${icon(playing ? 'pause' : 'play')}`;
  }

  function toast(message, duration = 2400) {
    window.clearTimeout(toastTimer);
    refs.toast.textContent = message;
    refs.toast.classList.add('is-visible');
    toastTimer = window.setTimeout(() => refs.toast.classList.remove('is-visible'), duration);
  }

  function setReady() {
    refs.boot.classList.add('is-ready');
    window.setTimeout(() => refs.boot.remove(), 900);
    document.getElementById('interaction-hint').classList.add('is-ready');
  }

  function openPanel(panel) {
    if (window.innerWidth > 900) return;
    refs.rightRail.classList.toggle('show-guide', panel === 'guide');
    refs.rightRail.classList.add('is-open');
    refs.inventory.classList.remove('is-open');
    refs.backdrop.classList.add('is-visible');
  }

  function openInventory(open) {
    if (window.innerWidth > 900) return;
    refs.inventory.classList.toggle('is-open', open);
    refs.rightRail.classList.remove('is-open');
    refs.backdrop.classList.toggle('is-visible', open);
  }

  function closePanels() {
    refs.inventory.classList.remove('is-open');
    refs.rightRail.classList.remove('is-open');
    refs.backdrop.classList.remove('is-visible');
  }

  function filterParts() {
    const query = refs.search.value.trim().toLowerCase();
    let visibleCount = 0;
    document.querySelectorAll('.assembly-group').forEach((group) => {
      let groupVisible = 0;
      group.querySelectorAll('.part-item').forEach((item) => {
        const part = PART_BY_ID.get(item.dataset.partId);
        const matchQuery = !query || `${part.cn} ${part.en} ${part.spec}`.toLowerCase().includes(query);
        const matchFastener = !fastenerOnly || part.fastener;
        const visible = matchQuery && matchFastener;
        item.hidden = !visible;
        if (visible) groupVisible++;
      });
      group.hidden = groupVisible === 0;
      group.classList.toggle('is-collapsed', !!query && groupVisible > 0);
      visibleCount += groupVisible;
    });
    refs.fastenerFilter.classList.toggle('is-active', fastenerOnly);
    refs.fastenerFilter.setAttribute('aria-pressed', String(fastenerOnly));
    if (query && visibleCount === 0) toast('没有找到匹配部件');
  }

  app.addEventListener('click', (event) => {
    const partButton = event.target.closest('[data-part-id]');
    if (partButton) {
      on.select(partButton.dataset.partId, true);
      return;
    }
    const guideStep = event.target.closest('[data-guide-step]');
    if (guideStep) {
      on.guideStep(Number(guideStep.dataset.guideStep));
      return;
    }
    const view = event.target.closest('[data-view]');
    if (view) {
      on.view(view.dataset.view);
      return;
    }
    const action = event.target.closest('[data-action]');
    if (!action) return;
    const name = action.dataset.action;
    if (name === 'filter-fasteners') fastenerOnly = !fastenerOnly;
    if (name === 'toggle-inventory') on.action(name);
    else if (name === 'toggle-guide') on.action(name);
    else if (name === 'close-panels') closePanels();
    else if (name === 'show-info') refs.info.showModal();
    else if (name === 'close-info') refs.info.close();
    else on.action(name);
    if (name === 'filter-fasteners') filterParts();
  });

  refs.search.addEventListener('input', filterParts);
  refs.explodeRange.addEventListener('input', () => on.explode(Number(refs.explodeRange.value) / 100));
  document.querySelectorAll('.assembly-heading').forEach((button) => {
    button.addEventListener('click', () => {
      const group = button.closest('.assembly-group');
      const collapsed = group.classList.toggle('is-collapsed');
      button.setAttribute('aria-expanded', String(!collapsed));
    });
  });
  refs.info.addEventListener('click', (event) => {
    if (event.target === refs.info) refs.info.close();
  });

  return {
    refs, selectPart, hoverPart, setExplode, setPartExploded, setTheme, setLabels, setXray, setFocusMode,
    setPlaying, setAutoRotate, setView, setGuideStep, setTourPlaying, toast, setReady,
    openInventory, openPanel, closePanels, filterParts,
  };
}
