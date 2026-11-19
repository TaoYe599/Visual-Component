/**
 * HTML UI 层（编号卡片版式，对齐 teardown 参考例的展示结构）：
 * 顶栏 / 01 全厂原理（2D 总流程图，随开车逐级点亮）/ 02 实时读数 /
 * 03 装置清单 / 单元详情 / 编号讲解卡（巡览）/ 介质图例 /
 * 底部操作栏（开车·播放/进度/倍速）/ 导览接管条 / 虚拟光标 / 标注层 / toast。
 */

const el = (tag, cls, html) => {
  const d = document.createElement(tag);
  if (cls) d.className = cls;
  if (html !== undefined) d.innerHTML = html;
  return d;
};

/* ---------------- 2D 全厂总流程原理图 ---------------- */

const SCHEMATIC_SVG = `
<svg id="rf-sc" viewBox="0 0 300 178" xmlns="http://www.w3.org/2000/svg">
  <g class="sc-pipes">
    <path id="sp-crude" class="sc-pipe" d="M30 84 H44"/>
    <path id="sp-crude2" class="sc-pipe" d="M70 84 H84"/>
    <path id="sp-desalt" class="sc-pipe" d="M100 84 H112"/>
    <path id="sp-adu" class="sc-pipe" d="M100 88 H106 V78 H112"/>
    <path id="sp-naph" class="sc-pipe" d="M134 48 H150"/>
    <path id="sp-reform" class="sc-pipe" d="M178 26 H210 V58"/>
    <path id="sp-h2" class="sc-pipe sc-h2" d="M164 34 V84"/>
    <path id="sp-kero" class="sc-pipe" d="M134 60 H150 V70 H246"/>
    <path id="sp-diesel" class="sc-pipe" d="M134 72 H148 V92 H164"/>
    <path id="sp-dout" class="sc-pipe" d="M176 98 H190 V104 H230 V76 H246"/>
    <path id="sp-resid" class="sc-pipe" d="M134 88 H140 V120"/>
    <path id="sp-vac" class="sc-pipe" d="M152 126 H164"/>
    <path id="sp-vgo" class="sc-pipe" d="M175 108 V85 H196"/>
    <path id="sp-roil" class="sc-pipe" d="M211 74 V64"/>
    <path id="sp-gaso" class="sc-pipe" d="M222 57 H246"/>
    <path id="sp-coker" class="sc-pipe" d="M175 138 H196"/>
    <path id="sp-cb" class="sc-pipe" d="M209 140 H259 V84"/>
    <path id="sp-acid" class="sc-pipe sc-acid" d="M182 98 H188 V148 H143 V152"/>
    <path id="sp-tail" class="sc-pipe sc-acid" d="M156 158 H166"/>
    <path id="sp-load" class="sc-pipe" d="M259 84 V108"/>
    <path id="sp-out" class="sc-pipe sc-gaso2" d="M272 70 H286"/>
  </g>
  <g class="sc-nodes">
    <g class="sc-node"><rect x="4" y="66" width="26" height="36" rx="3"/><text x="17" y="112" text-anchor="middle">原油罐</text></g>
    <g class="sc-node"><rect x="44" y="76" width="26" height="16" rx="3"/><text x="57" y="112" text-anchor="middle">电脱盐</text></g>
    <g class="sc-node"><rect x="84" y="78" width="16" height="14" rx="2"/><text x="92" y="112" text-anchor="middle">常压炉</text></g>
    <g class="sc-node sc-tall"><rect x="112" y="42" width="22" height="54" rx="3"/><text x="123" y="112" text-anchor="middle">常压塔</text></g>
    <g class="sc-node"><rect x="136" y="120" width="16" height="12" rx="2"/><text x="144" y="112" text-anchor="middle">减压炉</text></g>
    <g class="sc-node"><rect x="164" y="108" width="22" height="30" rx="3"/><text x="175" y="152" text-anchor="middle">减压塔</text></g>
    <g class="sc-node"><rect x="196" y="74" width="30" height="22" rx="3"/><text x="211" y="112" text-anchor="middle">FCC 两器</text></g>
    <g class="sc-node"><rect x="196" y="50" width="26" height="14" rx="3"/><text x="209" y="42" text-anchor="middle">分馏·稳定</text></g>
    <g class="sc-node"><rect x="150" y="18" width="28" height="16" rx="3"/><text x="164" y="12" text-anchor="middle">催化重整</text></g>
    <g class="sc-node"><rect x="164" y="84" width="24" height="14" rx="3"/><text x="176" y="112" text-anchor="middle">加氢精制</text></g>
    <g class="sc-node"><rect x="196" y="140" width="26" height="12" rx="3"/><text x="209" y="166" text-anchor="middle">延迟焦化</text></g>
    <g class="sc-node"><rect x="130" y="152" width="26" height="12" rx="3"/><text x="130" y="176" text-anchor="middle">硫回收</text></g>
    <g class="sc-node"><circle cx="172" cy="161" r="6"/><path d="M172 152 v-4" /><text x="186" y="163">火炬</text></g>
    <g class="sc-node sc-blend"><rect x="246" y="58" width="26" height="26" rx="3"/><text x="259" y="48" text-anchor="middle">调和罐区</text></g>
    <g class="sc-node"><rect x="246" y="108" width="26" height="12" rx="3"/><text x="259" y="134" text-anchor="middle">装车台</text></g>
    <text x="290" y="74" class="sc-tag">国VI</text>
  </g>
  <text id="rf-sc-state" x="6" y="14" class="sc-state">运行中</text>
</svg>`;

export function createUI(app, opts) {
  const o = {
    onSelect: () => {},
    onHover: () => {},
    onFocus: () => {},
    onExplodeUnit: () => {},
    onExplodeAll: () => {},
    onTheme: () => {},
    onLabels: () => {},
    onReset: () => {},
    onAutoRotate: () => {},
    onFlow: () => {},
    onSound: () => {},
    onVolume: () => {},
    onSequence: () => {},
    onPlayPause: () => {},
    onSeek: () => {},
    onSpeed: () => {},
    onTourToggle: () => {},
    onPower: () => {},
    ...opts,
  };

  /* ---------------- 顶栏 ---------------- */
  const topbar = el('div', 'rf-topbar');
  topbar.innerHTML = `
    <div class="rf-brand">
      <span class="rf-brand-mark">RF</span>
      <div class="rf-brand-text">
        <strong>石油炼化全流程 <i>/</i> REFINERY</strong>
        <em>CRUDE → GASOLINE / DIESEL · 分馏 · 裂化 · 催化化学</em>
      </div>
    </div>
    <div class="rf-topright">
      <nav class="rf-topnav">
        <button class="rf-btn" data-act="list">清单</button>
        <button class="rf-btn" data-act="power" id="rf-power-btn">开车 <kbd>P</kbd></button>
        <span class="rf-sep"></span>
        <button class="rf-btn" data-act="flow">流程 <kbd>X</kbd></button>
        <button class="rf-btn" data-act="explode">全拆解 <kbd>E</kbd></button>
        <button class="rf-btn" data-act="labels">标注 <kbd>L</kbd></button>
        <button class="rf-btn" data-act="theme">日景 <kbd>T</kbd></button>
        <button class="rf-btn" data-act="rotate">旋转</button>
        <button class="rf-btn" data-act="reset">复位 <kbd>R</kbd></button>
        <button class="rf-btn rf-icon" data-act="sound" title="声音 (M)">🔊</button>
      </nav>
      <span class="rf-bigindex">RF</span>
    </div>`;
  app.appendChild(topbar);

  /* ---------------- 导览接管条 + 虚拟光标 ---------------- */
  const tourChip = el('button', 'rf-tourchip');
  tourChip.innerHTML = `<i></i>自动演示 · 点击接管`;
  tourChip.addEventListener('click', () => o.onTourToggle());
  app.appendChild(tourChip);

  const cursor = el('div', 'rf-cursor', '<span></span>');
  app.appendChild(cursor);

  /* ---------------- 右侧：01-02 卡片 ---------------- */
  const guidePanel = el('aside', 'rf-panel rf-panel-right');
  guidePanel.innerHTML = `
    <div class="rf-guide-scroll">
      <section class="rf-card">
        <header><i>01</i><h3>全厂原理</h3><span class="rf-tag" id="rf-sc-state">运行中</span></header>
        <div class="rf-schematic">${SCHEMATIC_SVG}</div>
      </section>
      <section class="rf-card">
        <header><i>02</i><h3>演示</h3><span class="rf-tag" id="rf-seq-tag">自动导览</span></header>
        <div class="rf-seqbtns">
          <button class="rf-sbtn" data-seq="overview">全厂总览<br><kbd>黄昏运转</kbd></button>
          <button class="rf-sbtn" data-seq="crude">原油进厂<br><kbd>储运区</kbd></button>
          <button class="rf-sbtn" data-seq="desalt">电脱盐<br><kbd>预处理</kbd></button>
          <button class="rf-sbtn" data-seq="distill">常减压蒸馏<br><kbd>分馏主线</kbd></button>
          <button class="rf-sbtn" data-seq="fcc">催化裂化<br><kbd>两器循环</kbd></button>
          <button class="rf-sbtn" data-seq="hydro">加氢精制<br><kbd>国VI 脱硫</kbd></button>
          <button class="rf-sbtn" data-seq="reform">催化重整<br><kbd>辛烷值</kbd></button>
          <button class="rf-sbtn" data-seq="sulfur">硫回收·火炬<br><kbd>Claus</kbd></button>
          <button class="rf-sbtn" data-seq="blend">调和出厂<br><kbd>国VI 装车</kbd></button>
        </div>
      </section>
      <section class="rf-card">
        <header><i>03</i><h3>实时读数</h3><span class="rf-tag">LIVE</span></header>
        <div class="rf-readouts">
          <div><i>原油加工量</i><b id="ro-tp">--</b></div>
          <div><i>常压塔顶</i><b id="ro-adu">--</b></div>
          <div><i>减压残压</i><b id="ro-vdu">--</b></div>
          <div><i>提升管反应</i><b id="ro-r301">--</b></div>
          <div><i>再生器</i><b id="ro-r302">--</b></div>
          <div><i>加氢反应</i><b id="ro-r401">--</b></div>
          <div><i>重整一反</i><b id="ro-r501">--</b></div>
          <div><i>硫回收 / 液硫</i><b id="ro-sru">--</b></div>
        </div>
        <div class="rf-phase" id="rf-phase">全厂运行中 — 点击「开车/停车」切换</div>
      </section>
    </div>`;
  app.appendChild(guidePanel);

  /* ---------------- 左侧：04 装置清单 ---------------- */
  const listPanel = el('aside', 'rf-panel rf-panel-left');
  listPanel.innerHTML = `
    <header><i>04</i><h3>装置清单</h3><span class="rf-tag" id="rf-unit-count"></span></header>
    <div class="rf-list-scroll" id="rf-list"></div>
    <footer>点击行定位装置 · 悬停 3D 高亮</footer>`;
  app.appendChild(listPanel);

  /* ---------------- 编号讲解卡（巡览） ---------------- */
  const infoCard = el('aside', 'rf-infocard');
  infoCard.innerHTML = `
    <header><i id="rf-info-idx">--</i><h3 id="rf-info-title"></h3></header>
    <p id="rf-info-text"></p>
    <footer>自动演示 · <button class="rf-info-play" id="rf-info-play">暂停</button></footer>`;
  app.appendChild(infoCard);
  infoCard.querySelector('#rf-info-play').addEventListener('click', () => o.onPlayPause());

  /* ---------------- 介质图例 ---------------- */
  const legend = el('div', 'rf-legend');
  legend.innerHTML = `
    <span><i style="background:#7a6244"></i>原油</span>
    <span><i style="background:#d9c37a"></i>石脑油/重整</span>
    <span><i style="background:#ff8a3d"></i>汽油/裂化</span>
    <span><i style="background:#c98a3a"></i>柴油</span>
    <span><i style="background:#8fd0ff"></i>氢气</span>
    <span><i style="background:#c8d84a"></i>酸性气</span>
    <span><i style="background:#7ec8d8"></i>蒸汽</span>
    <span><i style="background:#ffd23f"></i>硫磺</span>
    <span><i style="background:#b0b4b8"></i>烟气/主风</span>`;
  app.appendChild(legend);

  /* ---------------- 底部操作栏 ---------------- */
  const opbar = el('div', 'rf-opbar');
  opbar.innerHTML = `
    <button class="rf-play" id="rf-play" title="播放 / 暂停 (空格)">▶</button>
    <div class="rf-opmeta">
      <b id="rf-seq-name">自动导览</b>
      <em id="rf-seq-phase">等待开始</em>
    </div>
    <div class="rf-track" id="rf-track"><span id="rf-track-fill"></span></div>
    <div class="rf-speeds">
      <button data-speed="0.5">0.5×</button>
      <button data-speed="1" class="on">1×</button>
      <button data-speed="2">2×</button>
    </div>`;
  app.appendChild(opbar);

  /* ---------------- 页脚元信息 ---------------- */
  const meta = el('div', 'rf-meta');
  meta.innerHTML = `<span>PETROCHEMICAL PLANT · PROCEDURAL MODEL · 53 UNITS</span><span>SCALE 1:1 m · 典型设计参数 · 教学演示用非工程依据</span>`;
  app.appendChild(meta);

  /* ---------------- 单元详情 ---------------- */
  const detail = el('aside', 'rf-panel rf-detail');
  detail.innerHTML = `
    <header>
      <span class="rf-detail-index" id="rf-detail-index">--</span>
      <div class="rf-detail-names"><h3 id="rf-detail-cn"></h3><em id="rf-detail-en"></em></div>
      <button class="rf-close" id="rf-detail-close">✕</button>
    </header>
    <div class="rf-detail-body">
      <div class="rf-detail-spec" id="rf-detail-spec"></div>
      <div class="rf-detail-group" id="rf-detail-group"></div>
      <p class="rf-detail-text" id="rf-detail-text"></p>
      <div class="rf-metrics" id="rf-detail-metrics"></div>
      <div class="rf-reactions" id="rf-detail-reactions"></div>
      <div class="rf-detail-actions">
        <button class="rf-sbtn" id="rf-detail-explode">拆解此单元</button>
        <button class="rf-sbtn" id="rf-detail-focus">镜头聚焦</button>
      </div>
    </div>`;
  app.appendChild(detail);

  /* ---------------- toast ---------------- */
  const toastBox = el('div', 'rf-toasts');
  app.appendChild(toastBox);
  let toastTimer = null;
  const toast = (msg, ms = 2200) => {
    toastBox.innerHTML = `<span>${msg}</span>`;
    toastBox.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastBox.classList.remove('on'), ms);
  };

  /* ---------------- 标注层 ---------------- */
  const labelLayer = el('div', 'rf-labels');
  app.appendChild(labelLayer);

  /* ---------------- 装置清单 ---------------- */
  const listEl = listPanel.querySelector('#rf-list');
  const rows = new Map();
  function buildList(parts, zones) {
    const byZone = new Map();
    for (const p of parts) {
      if (!byZone.has(p.def.zone)) byZone.set(p.def.zone, []);
      byZone.get(p.def.zone).push(p);
    }
    listPanel.querySelector('#rf-unit-count').textContent = `${parts.length} 个单元`;
    for (const zone of zones) {
      const items = byZone.get(zone.id) || [];
      if (!items.length) continue;
      const group = el('div', 'rf-group');
      const head = el('button', 'rf-group-head');
      head.innerHTML = `<span class="rf-idx">${zone.index}</span><b>${zone.cn}</b><i>${items.length}</i>`;
      const body = el('div', 'rf-group-body');
      for (const p of items) {
        const row = el('button', 'rf-row');
        row.innerHTML = `<span>${p.def.code} · ${p.def.cn}</span><em>${p.def.spec || ''}</em>`;
        row.addEventListener('click', () => o.onSelect(p.id, true));
        row.addEventListener('mouseenter', () => o.onHover(p.id));
        row.addEventListener('mouseleave', () => o.onHover(null));
        rows.set(p.id, row);
        body.appendChild(row);
      }
      head.addEventListener('click', () => {
        group.classList.toggle('fold');
        if (!group.classList.contains('fold')) o.onFocus(zone.id);
      });
      group.append(head, body);
      listEl.appendChild(group);
    }
  }

  /* ---------------- 2D 原理图 ---------------- */
  const PIPE_ON = {
    'sp-crude': 'crudeIn', 'sp-crude2': 'crudeFeed', 'sp-desalt': 'desaltOut',
    'sp-adu': 'aduFeed', 'sp-naph': 'naphOvh', 'sp-reform': 'naphReform',
    'sp-h2': 'h2Net', 'sp-kero': 'keroDraw', 'sp-diesel': 'dieselRaw',
    'sp-dout': 'dieselOut', 'sp-resid': 'residFeed', 'sp-vac': 'vacFeed',
    'sp-vgo': 'vgoToFcc', 'sp-roil': 'rOil', 'sp-gaso': 'fccBlend',
    'sp-coker': 'cokerFeed', 'sp-cb': 'cokerA', 'sp-acid': 'acidHydro',
    'sp-tail': 'tailGas', 'sp-load': 'loadGaso', 'sp-out': 'loadGaso',
  };
  const scStateEls = [guidePanel.querySelector('#rf-sc-state'), document.getElementById('rf-sc-state')];
  function updateSchematic(s) {
    for (const [pid, sid] of Object.entries(PIPE_ON)) {
      const elm = document.getElementById(pid);
      if (elm) elm.classList.toggle('on', (s[sid] || 0) > 0.3);
    }
    const tag = !s.run ? '停车' : s.startupProgress < 1 ? `开车 ${Math.round(s.startupProgress * 100)}%` : '运行中';
    for (const elm of scStateEls) if (elm) elm.textContent = tag;
  }

  /* ---------------- 详情 ---------------- */
  const dIndex = detail.querySelector('#rf-detail-index');
  const dCn = detail.querySelector('#rf-detail-cn');
  const dEn = detail.querySelector('#rf-detail-en');
  const dSpec = detail.querySelector('#rf-detail-spec');
  const dGroup = detail.querySelector('#rf-detail-group');
  const dText = detail.querySelector('#rf-detail-text');
  const dMetrics = detail.querySelector('#rf-detail-metrics');
  const dReactions = detail.querySelector('#rf-detail-reactions');
  const btnExplode = detail.querySelector('#rf-detail-explode');
  const btnFocus = detail.querySelector('#rf-detail-focus');
  let currentUnit = null;

  function showDetail(part, zone) {
    const def = part.def;
    detail.classList.add('on');
    dIndex.textContent = zone ? zone.index : '--';
    dCn.textContent = def.code + ' ' + def.cn;
    dEn.textContent = def.en;
    dSpec.textContent = def.spec || '';
    dGroup.textContent = zone ? `${zone.index} · ${zone.cn} / ${zone.en}` : '';
    dText.textContent = def.detail || '';
    dMetrics.innerHTML = '';
    for (const [k, v] of def.metrics || []) dMetrics.appendChild(el('div', 'rf-metric', `<i>${k}</i><b>${v}</b>`));
    dReactions.innerHTML = '';
    for (const r of def.reactions || []) {
      dReactions.appendChild(el('div', 'rf-reaction', `<b>${r.eq}</b><span>${r.note}</span>`));
    }
    currentUnit = part.id;
    btnExplode.textContent = state_has(part.id) ? '收回此单元' : '拆解此单元';
  }
  const state_has = (id) => window.__STATE ? window.__STATE.explodedUnits.has(id) || window.__STATE.explodeAll : false;
  const hideDetail = () => detail.classList.remove('on');
  detail.querySelector('#rf-detail-close').addEventListener('click', () => o.onSelect(null));
  btnExplode.addEventListener('click', () => currentUnit && o.onExplodeUnit(currentUnit));
  btnFocus.addEventListener('click', () => { if (currentUnit) o.onSelect(currentUnit, true); });

  /* ---------------- 讲解卡 ---------------- */
  const infoIdx = infoCard.querySelector('#rf-info-idx');
  const infoTitle = infoCard.querySelector('#rf-info-title');
  const infoText = infoCard.querySelector('#rf-info-text');
  const infoPlay = infoCard.querySelector('#rf-info-play');
  let infoOn = false;
  function showInfoCard(card) {
    if (!card) { infoCard.classList.remove('on'); infoOn = false; return; }
    infoIdx.textContent = card.idx;
    infoTitle.textContent = card.title;
    infoText.textContent = card.text;
    infoCard.classList.add('on');
    infoOn = true;
  }
  function setInfoPaused(paused) {
    infoPlay.textContent = paused ? '播放' : '暂停';
  }

  /* ---------------- 读数 ---------------- */
  const ro = {
    tp: guidePanel.querySelector('#ro-tp'),
    adu: guidePanel.querySelector('#ro-adu'),
    vdu: guidePanel.querySelector('#ro-vdu'),
    r301: guidePanel.querySelector('#ro-r301'),
    r302: guidePanel.querySelector('#ro-r302'),
    r401: guidePanel.querySelector('#ro-r401'),
    r501: guidePanel.querySelector('#ro-r501'),
    sru: guidePanel.querySelector('#ro-sru'),
  };
  const phaseEl = guidePanel.querySelector('#rf-phase');
  const fmtUnit = (u) => {
    if (!u) return '--';
    if (!u.active) return u.kpa ? '101.3 kPa' : `${Math.round(u.temp)} °C · 停运`;
    const t = u.kpa ? `${u.temp.toFixed(1)} kPa` : `${Math.round(u.temp)} °C`;
    return `${t} · ${u.press ? u.press.toFixed(2) + ' MPa' : '常压'}`;
  };
  function updateSim(s) {
    ro.tp.textContent = s.run ? `${s.throughput.toFixed(1)} ×10⁴ t/a` : '0（停车）';
    ro.adu.textContent = fmtUnit(s.units.c201);
    ro.vdu.textContent = fmtUnit(s.units.c202);
    ro.r301.textContent = fmtUnit(s.units.r301);
    ro.r302.textContent = fmtUnit(s.units.r302);
    ro.r401.textContent = fmtUnit(s.units.r401);
    ro.r501.textContent = fmtUnit(s.units.r501);
    ro.sru.textContent = s.units.f801 && s.units.f801.active ? `${Math.round(s.units.f801.temp)} °C · ${Math.round(s.units.v801.temp)} °C 液硫` : '停运';
    let ph;
    if (!s.run) ph = '停车 — 按「开车」或 P 键启动开车序列';
    else if (s.startupProgress < 1) ph = `开车中 ${Math.round(s.startupProgress * 100)}% — 流线逐级建立`;
    else ph = '全厂满负荷运行 — X 键看介质流线';
    phaseEl.textContent = ph;
    updateSchematic(s);
  }

  /* ---------------- 操作栏 / 序列 ---------------- */
  const playBtn = opbar.querySelector('#rf-play');
  const seqName = opbar.querySelector('#rf-seq-name');
  const seqPhase = opbar.querySelector('#rf-seq-phase');
  const trackFill = opbar.querySelector('#rf-track-fill');
  const track = opbar.querySelector('#rf-track');
  const seqTag = guidePanel.querySelector('#rf-seq-tag');
  playBtn.addEventListener('click', () => o.onPlayPause());
  track.addEventListener('click', (e) => {
    const r = track.getBoundingClientRect();
    o.onSeek((e.clientX - r.left) / r.width);
  });
  opbar.querySelector('.rf-speeds').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    for (const x of opbar.querySelectorAll('.rf-speeds button')) x.classList.toggle('on', x === b);
    o.onSpeed(parseFloat(b.dataset.speed));
  });

  function setSeqInfo(info) {
    if (!info) {
      playBtn.textContent = '▶';
      return;
    }
    playBtn.textContent = info.paused ? '▶' : '⏸';
    setInfoPaused(info.paused);
    seqName.textContent = info.running || info.progress < 1 ? info.name : '自动导览';
    seqPhase.textContent = !info.running && info.progress >= 1 ? '序列完成 — 自动导览继续' : info.paused ? '已暂停' : `${Math.round(info.progress * 100)}%`;
    trackFill.style.width = `${(info.progress * 100).toFixed(1)}%`;
    seqTag.textContent = info.running ? `演示 · ${info.name}` : '自动导览';
    for (const b of guidePanel.querySelectorAll('[data-seq]')) {
      b.classList.toggle('on', info.running && b.dataset.seq === info.key);
    }
    if (!info.running) showInfoCard(null);
  }

  function setTour(on) {
    tourChip.classList.toggle('on', on);
    tourChip.innerHTML = on ? `<i></i>自动演示 · 点击接管` : `▶ 重新演示`;
    listPanel.classList.toggle('hidden-by-tour', on);
    if (!on) showInfoCard(null);
  }

  /* ---------------- 虚拟光标 ---------------- */
  function setCursor(x, y, press) {
    cursor.style.transform = `translate(${x}px, ${y}px)`;
    cursor.classList.toggle('press', !!press);
    cursor.classList.toggle('hidden', x < -100);
  }

  /* ---------------- 顶栏 / 事件 ---------------- */
  let explodeOn = false;
  let labelsOn = true;
  const btnFor = (act) => topbar.querySelector(`[data-act="${act}"]`);
  topbar.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'list') listPanel.classList.toggle('open');
    else if (act === 'power') o.onPower();
    else if (act === 'flow') o.onFlow();
    else if (act === 'sound') o.onSound();
    else if (act === 'explode') { explodeOn = !explodeOn; b.classList.toggle('on', explodeOn); o.onExplodeAll(explodeOn); }
    else if (act === 'labels') { labelsOn = !labelsOn; b.classList.toggle('on', labelsOn); o.onLabels(labelsOn); }
    else if (act === 'theme') o.onTheme();
    else if (act === 'rotate') b.classList.toggle('on', o.onAutoRotate());
    else if (act === 'reset') o.onReset();
  });
  guidePanel.addEventListener('click', (e) => {
    const seqBtn = e.target.closest('[data-seq]');
    if (seqBtn) { o.onSequence(seqBtn.dataset.seq); return; }
  });

  const setExplodeBtn = (on) => { explodeOn = on; btnFor('explode').classList.toggle('on', on); };
  const setLabelsBtn = (on) => { labelsOn = on; btnFor('labels').classList.toggle('on', on); };
  const setThemeBtn = (day) => btnFor('theme').textContent = day ? '黄昏 T' : '日景 T';
  const setRotateBtn = (on) => btnFor('rotate').classList.toggle('on', on);
  const setFlowBtn = (on) => btnFor('flow').classList.toggle('on', on);
  const setSoundBtn = (on) => { const b = btnFor('sound'); b.textContent = on ? '🔊' : '🔇'; };
  const setRunBtn = (running) => {
    const b = document.getElementById('rf-power-btn');
    if (b) {
      b.innerHTML = running ? '停车 <kbd>P</kbd>' : '开车 <kbd>P</kbd>';
      b.classList.toggle('on', running);
    }
  };

  function highlightRow(id) {
    for (const [, row] of rows) row.classList.remove('sel');
    if (id && rows.has(id)) {
      const row = rows.get(id);
      row.classList.add('sel');
      row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      const g = row.closest('.rf-group');
      if (g) g.classList.remove('fold');
    }
  }

  /* ---------------- 标注 ---------------- */
  const labelEls = new Map();
  function buildLabels(zones) {
    for (const zone of zones) {
      const d = el('div', 'rf-label', `<i>${zone.index}</i><b>${zone.cn}</b><span>${zone.en}</span>`);
      d.addEventListener('click', () => o.onFocus(zone.id));
      labelLayer.appendChild(d);
      labelEls.set(zone.id, d);
    }
  }
  function updateLabels(projectFn, visible) {
    labelLayer.style.display = visible ? '' : 'none';
    if (!visible) return;
    for (const [id, d] of labelEls) {
      const pt = projectFn(id);
      if (!pt) { d.style.opacity = '0'; d.style.pointerEvents = 'none'; continue; }
      d.style.transform = `translate(${pt.x}px, ${pt.y}px)`;
      d.style.opacity = pt.behind ? '0.25' : '1';
      d.style.pointerEvents = 'auto';
    }
  }

  /* ---------------- 移动端 ---------------- */
  const mobileBar = el('div', 'rf-mobilebar');
  mobileBar.innerHTML = `<button data-act="list">清单</button><button data-act="guide">数据</button><button data-act="flow">流程</button>`;
  app.appendChild(mobileBar);
  mobileBar.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'list') listPanel.classList.toggle('open');
    else if (b.dataset.act === 'guide') guidePanel.classList.toggle('open');
    else o.onFlow();
  });

  return {
    buildList,
    buildLabels,
    showDetail,
    hideDetail,
    showInfoCard,
    updateSim,
    updateLabels,
    highlightRow,
    toast,
    setExplodeBtn,
    setLabelsBtn,
    setThemeBtn,
    setRotateBtn,
    setFlowBtn,
    setSoundBtn,
    setRunBtn,
    setSeqInfo,
    setTour,
    setCursor,
    detail,
    listPanel,
    guidePanel,
    tourChip,
  };
}
