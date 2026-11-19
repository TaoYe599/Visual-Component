/**
 * HTML UI 层（编号信息卡版式，对齐 teardown 参考例的展示结构）：
 * 顶栏 / 01 液路状态（2D 原理图，随模拟点亮）/ 02 演示（序列按钮）/
 * 03 模拟控制 / 04 实时读数 / 05 部件清单 / 部件详情 /
 * 底部操作栏（播放/进度/倍速）/ 导览接管条 / 虚拟光标 / 标注层 / toast。
 */

const el = (tag, cls, html) => {
  const d = document.createElement(tag);
  if (cls) d.className = cls;
  if (html !== undefined) d.innerHTML = html;
  return d;
};

const SCHEMATIC_SVG = `
<svg id="cm-sc" viewBox="0 0 280 100" xmlns="http://www.w3.org/2000/svg">
  <g class="sc-node">
    <rect class="sc-tank" x="6" y="30" width="34" height="42" rx="4"/>
    <rect id="sc-water" x="9" y="46" width="28" height="23" rx="2"/>
    <text x="23" y="84" text-anchor="middle">水箱</text>
  </g>
  <path id="sc-p-in" class="sc-pipe" d="M40 51 H70"/>
  <g class="sc-node">
    <circle id="sc-pump" cx="80" cy="51" r="10"/>
    <text x="80" y="84" text-anchor="middle">泵</text>
  </g>
  <path id="sc-p-hp" class="sc-pipe" d="M90 51 H118"/>
  <g class="sc-node">
    <rect id="sc-tb" x="118" y="37" width="44" height="28" rx="3"/>
    <text x="140" y="84" text-anchor="middle">热块 1300W</text>
  </g>
  <path id="sc-p-brew" class="sc-pipe" d="M162 51 H194"/>
  <g class="sc-node">
    <path id="sc-group" d="M194 44 h16 l6 8 v8 h-22 z"/>
    <text x="206" y="84" text-anchor="middle">冲煮头</text>
  </g>
  <path id="sc-p-out" class="sc-pipe" d="M206 60 v10 m-8 0 h16"/>
  <g class="sc-node">
    <path id="sc-cup" d="M196 76 h20 l-3 12 h-14 z"/>
  </g>
  <path id="sc-p-steam" class="sc-pipe sc-steam" d="M140 37 V16 H222"/>
  <g class="sc-node">
    <circle id="sc-valve" cx="186" cy="16" r="5"/>
    <text x="186" y="10" text-anchor="middle">阀</text>
    <path id="sc-wand" d="M222 12 l6 24"/>
    <text x="238" y="24">蒸汽</text>
  </g>
  <text id="sc-brew-tag" x="252" y="60" class="sc-tag">待机</text>
</svg>`;

export function createUI(app, opts) {
  const o = {
    onSelect: () => {},
    onHover: () => {},
    onFocus: () => {},
    onExplodeAssembly: () => {},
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
    onBrew: () => {},
    onSteam: () => {},
    onHotwater: () => {},
    onDial: () => {},
    onRefuel: () => {},
    onResetSim: () => {},
    ...opts,
  };

  /* ---------------- 顶栏 ---------------- */
  const topbar = el('div', 'cm-topbar');
  topbar.innerHTML = `
    <div class="cm-brand">
      <span class="cm-brand-mark">DT</span>
      <div class="cm-brand-text">
        <strong>德龙 Dedica EC685 <i>/</i></strong>
        <em>PUMP ESPRESSO · INTERACTIVE TEARDOWN</em>
      </div>
    </div>
    <div class="cm-topright">
      <nav class="cm-topnav">
        <button class="cm-btn" data-act="parts">清单</button>
        <button class="cm-btn" data-act="guide">引导</button>
        <span class="cm-sep"></span>
        <button class="cm-btn" data-act="flow">液路 <kbd>X</kbd></button>
        <button class="cm-btn" data-act="explode">全拆解 <kbd>E</kbd></button>
        <button class="cm-btn" data-act="labels">标注 <kbd>L</kbd></button>
        <button class="cm-btn" data-act="theme">白模 <kbd>T</kbd></button>
        <button class="cm-btn" data-act="rotate">旋转</button>
        <button class="cm-btn" data-act="reset">复位 <kbd>R</kbd></button>
        <button class="cm-btn cm-icon" data-act="sound" title="声音 (M)">🔊</button>
      </nav>
      <span class="cm-bigindex">685</span>
    </div>`;
  app.appendChild(topbar);

  /* ---------------- 导览接管条 + 虚拟光标 ---------------- */
  const tourChip = el('button', 'cm-tourchip');
  tourChip.innerHTML = `<i></i>自动演示 · 点击接管`;
  tourChip.addEventListener('click', () => o.onTourToggle());
  app.appendChild(tourChip);

  const cursor = el('div', 'cm-cursor', '<span></span>');
  app.appendChild(cursor);

  /* ---------------- 右侧：01-04 卡片 ---------------- */
  const guidePanel = el('aside', 'cm-panel cm-panel-right');
  guidePanel.innerHTML = `
    <div class="cm-guide-scroll">
      <section class="cm-card">
        <header><i>01</i><h3>液路状态</h3><span class="cm-tag" id="cm-sc-state">待机</span></header>
        <div class="cm-schematic">${SCHEMATIC_SVG}</div>
      </section>
      <section class="cm-card">
        <header><i>02</i><h3>演示</h3><span class="cm-tag" id="cm-seq-tag">自动导览</span></header>
        <div class="cm-seqbtns">
          <button class="cm-sbtn" data-seq="espresso">从磨豆开始<br><kbd>磨→压→萃</kbd></button>
          <button class="cm-sbtn" data-seq="brew">萃取一杯<br><kbd>预浸→主萃</kbd></button>
          <button class="cm-sbtn" data-seq="steam">蒸汽打奶<br><kbd>B5+旋钮</kbd></button>
          <button class="cm-sbtn" data-seq="flow">液路原理<br><kbd>透视</kbd></button>
          <button class="cm-sbtn" data-seq="explode">全拆解<br><kbd>层级展开</kbd></button>
        </div>
      </section>
      <section class="cm-card">
        <header><i>03</i><h3>模拟控制</h3><span class="cm-tag">REAL MACHINE</span></header>
        <div class="cm-simbtns">
          <button class="cm-sbtn" data-sim="power">电源<br><kbd>A6</kbd></button>
          <button class="cm-sbtn" data-sim="single">单杯<br><kbd>B1</kbd></button>
          <button class="cm-sbtn" data-sim="double">双杯<br><kbd>B3</kbd></button>
          <button class="cm-sbtn" data-sim="steam">蒸汽<br><kbd>B5</kbd></button>
          <button class="cm-sbtn" data-sim="hotwater">热水<br><kbd>A11</kbd></button>
          <button class="cm-sbtn" data-sim="refuel">注水<br><kbd>1.1L</kbd></button>
        </div>
        <div class="cm-slider-row">
          <label>蒸汽 / 热水旋钮 <span class="cm-dial-val" id="cm-dial-val">关闭</span></label>
          <input type="range" id="cm-dial" min="0" max="100" value="0">
        </div>
        <div class="cm-slider-row">
          <label>音量 <span class="cm-dial-val" id="cm-vol-val">75%</span></label>
          <input type="range" id="cm-vol" min="0" max="100" value="75">
        </div>
      </section>
      <section class="cm-card">
        <header><i>04</i><h3>实时读数</h3><span class="cm-tag">LIVE</span></header>
        <div class="cm-readouts">
          <div><i>热块温度</i><b id="ro-temp">24.0 °C</b></div>
          <div><i>泵压</i><b id="ro-press">0.0 bar</b></div>
          <div><i>咖啡流量</i><b id="ro-flow">0.0 ml/s</b></div>
          <div><i>出杯量</i><b id="ro-cup">0 / 30 ml</b></div>
          <div><i>水箱余量</i><b id="ro-tank">700 ml</b></div>
          <div><i>蒸汽流量</i><b id="ro-steam">0.0 g/s</b></div>
          <div><i>奶温 / 奶泡</i><b id="ro-milk">6 °C · 0%</b></div>
          <div><i>累计萃取</i><b id="ro-brews">0 杯</b></div>
        </div>
        <div class="cm-phase" id="cm-phase">待机 — 按电源开始</div>
      </section>
    </div>`;
  app.appendChild(guidePanel);

  /* ---------------- 左侧：05 部件清单 ---------------- */
  const listPanel = el('aside', 'cm-panel cm-panel-left');
  listPanel.innerHTML = `
    <header><i>05</i><h3>部件清单</h3><span class="cm-tag" id="cm-part-count"></span></header>
    <div class="cm-list-scroll" id="cm-list"></div>
    <footer>点击行定位部件 · 悬停 3D 高亮</footer>`;
  app.appendChild(listPanel);

  /* ---------------- 底部操作栏 ---------------- */
  const opbar = el('div', 'cm-opbar');
  opbar.innerHTML = `
    <button class="cm-play" id="cm-play" title="播放 / 暂停 (空格)">▶</button>
    <div class="cm-opmeta">
      <b id="cm-seq-name">自动导览</b>
      <em id="cm-seq-phase">等待开始</em>
    </div>
    <div class="cm-track" id="cm-track"><span id="cm-track-fill"></span></div>
    <div class="cm-speeds">
      <button data-speed="0.5">0.5×</button>
      <button data-speed="1" class="on">1×</button>
      <button data-speed="2">2×</button>
    </div>`;
  app.appendChild(opbar);

  /* ---------------- 页脚元信息 ---------------- */
  const meta = el('div', 'cm-meta');
  meta.innerHTML = `<span>TEARDOWN STUDY · PROCEDURAL MODEL · 101 PARTS</span><span>SCALE 1 : 1 mm · 依据官方说明书与实机拆解资料</span>`;
  app.appendChild(meta);

  /* ---------------- 部件详情 ---------------- */
  const detail = el('aside', 'cm-panel cm-detail');
  detail.innerHTML = `
    <header>
      <span class="cm-detail-index" id="cm-detail-index">--</span>
      <div class="cm-detail-names"><h3 id="cm-detail-cn"></h3><em id="cm-detail-en"></em></div>
      <button class="cm-close" id="cm-detail-close">✕</button>
    </header>
    <div class="cm-detail-body">
      <div class="cm-detail-spec" id="cm-detail-spec"></div>
      <div class="cm-detail-group" id="cm-detail-group"></div>
      <p class="cm-detail-text" id="cm-detail-text"></p>
      <div class="cm-metrics" id="cm-detail-metrics"></div>
      <div class="cm-detail-actions">
        <button class="cm-sbtn" id="cm-detail-explode">拆解此总成</button>
        <button class="cm-sbtn" id="cm-detail-focus">镜头聚焦</button>
      </div>
    </div>`;
  app.appendChild(detail);

  /* ---------------- toast ---------------- */
  const toastBox = el('div', 'cm-toasts');
  app.appendChild(toastBox);
  let toastTimer = null;
  const toast = (msg, ms = 2200) => {
    toastBox.innerHTML = `<span>${msg}</span>`;
    toastBox.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastBox.classList.remove('on'), ms);
  };

  /* ---------------- 标注层 ---------------- */
  const labelLayer = el('div', 'cm-labels');
  app.appendChild(labelLayer);

  /* ---------------- 部件清单 ---------------- */
  const listEl = listPanel.querySelector('#cm-list');
  const rows = new Map();
  function buildList(parts, assemblies) {
    const byGroup = new Map();
    for (const p of parts) {
      if (!byGroup.has(p.assembly)) byGroup.set(p.assembly, []);
      byGroup.get(p.assembly).push(p);
    }
    const fasteners = parts.filter((p) => p.fastener).length;
    listPanel.querySelector('#cm-part-count').textContent = `${parts.length} 项 · 紧固件 ${fasteners}`;
    for (const asm of assemblies) {
      const items = byGroup.get(asm.id) || [];
      if (!items.length) continue;
      const group = el('div', 'cm-group');
      const head = el('button', 'cm-group-head');
      head.innerHTML = `<span class="cm-idx">${asm.index}</span><b>${asm.cn}</b><i>${items.length}</i>`;
      const body = el('div', 'cm-group-body');
      for (const p of items) {
        const row = el('button', 'cm-row' + (p.fastener ? ' cm-fastener' : ''));
        row.innerHTML = `<span>${p.cn}</span><em>${p.fastener ? '紧固件' : '部件'}</em>`;
        row.addEventListener('click', () => o.onSelect(p.id, true));
        row.addEventListener('mouseenter', () => o.onHover(p.id));
        row.addEventListener('mouseleave', () => o.onHover(null));
        rows.set(p.id, row);
        body.appendChild(row);
      }
      head.addEventListener('click', () => group.classList.toggle('fold'));
      group.append(head, body);
      listEl.appendChild(group);
    }
  }

  /* ---------------- 液路原理图 ---------------- */
  const sc = {
    state: guidePanel.querySelector('#cm-sc-state'),
    water: guidePanel.querySelector('#sc-water'),
    pump: guidePanel.querySelector('#sc-pump'),
    tb: guidePanel.querySelector('#sc-tb'),
    pIn: guidePanel.querySelector('#sc-p-in'),
    pHp: guidePanel.querySelector('#sc-p-hp'),
    pBrew: guidePanel.querySelector('#sc-p-brew'),
    pOut: guidePanel.querySelector('#sc-p-out'),
    pSteam: guidePanel.querySelector('#sc-p-steam'),
    valve: guidePanel.querySelector('#sc-valve'),
    cup: guidePanel.querySelector('#sc-cup'),
    brewTag: guidePanel.querySelector('#sc-brew-tag'),
  };
  function updateSchematic(s) {
    sc.water.setAttribute('height', String(Math.max(2, 23 * s.tankPct)));
    sc.water.setAttribute('y', String(69 - Math.max(2, 23 * s.tankPct)));
    sc.pump.classList.toggle('on', s.pumpOn);
    sc.tb.classList.toggle('hot', s.heaterOn);
    sc.tb.classList.toggle('ready', s.power && !s.heating);
    sc.pIn.classList.toggle('on', s.pumpOn);
    sc.pHp.classList.toggle('on', s.pumpOn);
    const brewing = s.mode === 'brew' && (s.phase === 'preinfuse' || s.phase === 'main');
    sc.pBrew.classList.toggle('on', brewing);
    sc.pBrew.classList.toggle('coffee', brewing && s.phase === 'main');
    sc.pOut.classList.toggle('on', brewing && s.flowMls > 0);
    sc.pOut.classList.toggle('coffee', brewing && s.phase === 'main');
    sc.pSteam.classList.toggle('on', s.steamGs > 0);
    sc.valve.classList.toggle('on', s.dial > 0.35);
    sc.cup.classList.toggle('fill', s.cupMl > 2);
    const tag = !s.power ? '待机'
      : s.preinfusing ? '预浸泡'
      : s.mode === 'brew' && s.phase === 'pause' ? '浸润停顿'
      : s.brewing ? `主萃取 ${Math.round(s.brewProgress * 100)}%`
      : s.mode === 'steam' ? (s.steamReady ? '蒸汽就绪' : '蒸汽升温')
      : s.mode === 'hotwater' ? '出热水'
      : s.heating ? '预热中'
      : '就绪';
    sc.brewTag.textContent = tag;
    sc.state.textContent = tag;
  }

  /* ---------------- 详情 ---------------- */
  const dIndex = detail.querySelector('#cm-detail-index');
  const dCn = detail.querySelector('#cm-detail-cn');
  const dEn = detail.querySelector('#cm-detail-en');
  const dSpec = detail.querySelector('#cm-detail-spec');
  const dGroup = detail.querySelector('#cm-detail-group');
  const dText = detail.querySelector('#cm-detail-text');
  const dMetrics = detail.querySelector('#cm-detail-metrics');
  const btnExplode = detail.querySelector('#cm-detail-explode');
  const btnFocus = detail.querySelector('#cm-detail-focus');
  let currentAsm = null;

  function showDetail(part, asm) {
    detail.classList.add('on');
    dIndex.textContent = asm ? asm.index : '--';
    dCn.textContent = part.cn;
    dEn.textContent = part.en;
    dSpec.textContent = part.spec || '';
    dGroup.textContent = asm ? `${asm.index} · ${asm.cn} / ${asm.en}` : '';
    dText.textContent = asm ? asm.detail : '';
    dMetrics.innerHTML = '';
    if (asm) {
      for (const [k, v] of asm.metrics) dMetrics.appendChild(el('div', 'cm-metric', `<i>${k}</i><b>${v}</b>`));
    }
    currentAsm = asm ? asm.id : null;
    btnExplode.textContent = part.exploded ? '收回此总成' : '拆解此总成';
  }
  const hideDetail = () => detail.classList.remove('on');
  detail.querySelector('#cm-detail-close').addEventListener('click', () => o.onSelect(null));
  btnExplode.addEventListener('click', () => currentAsm && o.onExplodeAssembly(currentAsm));
  btnFocus.addEventListener('click', () => o.onSelect(o.selectedId, true));

  /* ---------------- 引导步骤（萃取流程 6 步，供详情/演示共用） ---------------- */
  const stepsEl = guidePanel.querySelector('.cm-guide-scroll');
  const STEP_DEFS = [
    ['装入手柄与粉碗', '51 mm 卡口向右旋紧'],
    ['开机', 'A6 主开关 → 白灯自检'],
    ['预热等待', '按键灯闪烁 → 常亮（约 40 s）'],
    ['萃取', 'B1 单杯 / B3 双杯：预浸泡 → 主萃取'],
    ['蒸汽打奶', 'B5 + 旋钮 A11（CAPPUCCINO 档）'],
    ['完成清倒', '清倒集水盘 · 观察除垢灯'],
  ];
  function setGuide(flags) { /* 步骤清单已由液路状态卡+演示卡取代，保留兼容 */ void stepsEl; void STEP_DEFS; void flags; }

  /* ---------------- 读数 ---------------- */
  const ro = {
    temp: guidePanel.querySelector('#ro-temp'),
    press: guidePanel.querySelector('#ro-press'),
    flow: guidePanel.querySelector('#ro-flow'),
    cup: guidePanel.querySelector('#ro-cup'),
    tank: guidePanel.querySelector('#ro-tank'),
    steam: guidePanel.querySelector('#ro-steam'),
    milk: guidePanel.querySelector('#ro-milk'),
    brews: guidePanel.querySelector('#ro-brews'),
  };
  const phaseEl = guidePanel.querySelector('#cm-phase');
  function updateSim(s) {
    ro.temp.textContent = `${s.tempC.toFixed(1)} °C`;
    ro.press.textContent = `${s.pressure.toFixed(1)} bar`;
    ro.flow.textContent = `${s.flowMls.toFixed(1)} ml/s`;
    ro.cup.textContent = s.brewing || s.mode === 'brew' ? `${Math.round(s.cupMl)} / ${Math.round(s.cupTarget || 30)} ml` : `${Math.round(s.cupMl)} ml`;
    ro.tank.textContent = `${Math.round(s.tankMl)} ml`;
    ro.steam.textContent = `${s.steamGs.toFixed(1)} g/s`;
    ro.milk.textContent = `${Math.round(s.milkTempC)} °C · ${Math.round(s.milkFroth * 100)}%`;
    ro.brews.textContent = `${s.brewCount} 杯`;
    let ph;
    if (!s.power) ph = '待机 — 按电源或点「演示」';
    else if (s.heating) ph = '加热中… 按键灯闪烁';
    else if (s.steamHeating) ph = '升温至蒸汽温度…';
    else if (s.preinfusing) ph = '预浸泡中 — 低压润湿粉层';
    else if (s.brewing) ph = `主萃取 — ${s.brewKind === 'double' ? '双杯' : '单杯'} ${Math.round(s.brewProgress * 100)}%`;
    else if (s.mode === 'brew' && s.phase === 'pause') ph = '预浸泡完成 — 短暂停顿';
    else if (s.mode === 'steam') ph = s.steamReady ? '蒸汽就绪 — 开旋钮打奶' : '蒸汽加热中…';
    else if (s.mode === 'hotwater') ph = '出热水 — 旋钮控制流量';
    else if (s.descaleDue) ph = '除垢提醒：B7 橙灯亮';
    else ph = '就绪 — 可萃取 / 打奶';
    phaseEl.textContent = ph;
    phaseEl.dataset.mode = s.descaleDue && !s.power ? 'warn' : s.mode;
    updateSchematic(s);
    const btn = (k, on) => guidePanel.querySelector(`[data-sim="${k}"]`)?.classList.toggle('on', on);
    btn('power', s.power);
    btn('steam', s.mode === 'steam');
    btn('hotwater', s.mode === 'hotwater');
  }

  /* ---------------- 操作栏 / 序列 ---------------- */
  const playBtn = opbar.querySelector('#cm-play');
  const seqName = opbar.querySelector('#cm-seq-name');
  const seqPhase = opbar.querySelector('#cm-seq-phase');
  const trackFill = opbar.querySelector('#cm-track-fill');
  const track = opbar.querySelector('#cm-track');
  const seqTag = guidePanel.querySelector('#cm-seq-tag');
  playBtn.addEventListener('click', () => o.onPlayPause());
  track.addEventListener('click', (e) => {
    const r = track.getBoundingClientRect();
    o.onSeek((e.clientX - r.left) / r.width);
  });
  opbar.querySelector('.cm-speeds').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    for (const x of opbar.querySelectorAll('.cm-speeds button')) x.classList.toggle('on', x === b);
    o.onSpeed(parseFloat(b.dataset.speed));
  });

  function setSeqInfo(info) {
    if (!info) {
      playBtn.textContent = '▶';
      return;
    }
    playBtn.textContent = info.paused ? '▶' : '⏸';
    seqName.textContent = info.running || info.progress < 1 ? info.name : '自动导览';
    seqPhase.textContent = !info.running && info.progress >= 1 ? '序列完成 — 自动导览继续' : info.paused ? '已暂停' : `${Math.round(info.progress * 100)}%`;
    trackFill.style.width = `${(info.progress * 100).toFixed(1)}%`;
    seqTag.textContent = info.running ? `演示 · ${info.name}` : '自动导览';
    for (const b of guidePanel.querySelectorAll('[data-seq]')) {
      b.classList.toggle('on', info.running && b.dataset.seq === info.key);
    }
  }

  function setTour(on) {
    tourChip.classList.toggle('on', on);
    tourChip.innerHTML = on ? `<i></i>自动演示 · 点击接管` : `▶ 重新演示`;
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
    if (act === 'parts') listPanel.classList.toggle('open');
    else if (act === 'guide') guidePanel.classList.toggle('open');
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
    const b = e.target.closest('[data-sim]');
    if (!b) return;
    const s = b.dataset.sim;
    if (s === 'power') o.onPower();
    else if (s === 'single') o.onBrew('single');
    else if (s === 'double') o.onBrew('double');
    else if (s === 'steam') o.onSteam();
    else if (s === 'hotwater') o.onHotwater();
    else if (s === 'refuel') o.onRefuel();
    else if (s === 'resetsim') o.onResetSim();
  });

  const dialVal = guidePanel.querySelector('#cm-dial-val');
  const dialInput = guidePanel.querySelector('#cm-dial');
  dialInput.addEventListener('input', () => {
    const v = dialInput.value / 100;
    o.onDial(v);
    dialVal.textContent = v < 0.15 ? '关闭' : v < 0.5 ? '热水' : v < 0.9 ? '蒸汽' : '全开蒸汽';
  });
  const volVal = guidePanel.querySelector('#cm-vol-val');
  const volInput = guidePanel.querySelector('#cm-vol');
  volInput.addEventListener('input', () => {
    const v = volInput.value / 100;
    o.onVolume(v);
    volVal.textContent = `${Math.round(v * 100)}%`;
  });

  const setExplodeBtn = (on) => { explodeOn = on; btnFor('explode').classList.toggle('on', on); };
  const setLabelsBtn = (on) => { labelsOn = on; btnFor('labels').classList.toggle('on', on); };
  const setThemeBtn = (light) => btnFor('theme').textContent = light ? '夜景 T' : '白模 T';
  const setRotateBtn = (on) => btnFor('rotate').classList.toggle('on', on);
  const setFlowBtn = (on) => btnFor('flow').classList.toggle('on', on);
  const setSoundBtn = (on) => { const b = btnFor('sound'); b.textContent = on ? '🔊' : '🔇'; };

  function highlightRow(id) {
    for (const [, row] of rows) row.classList.remove('sel');
    if (id && rows.has(id)) {
      const row = rows.get(id);
      row.classList.add('sel');
      row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      const g = row.closest('.cm-group');
      if (g) g.classList.remove('fold');
    }
  }

  /* ---------------- 标注 ---------------- */
  const labelEls = new Map();
  function buildLabels(assemblies) {
    for (const asm of assemblies) {
      const d = el('div', 'cm-label', `<i>${asm.index}</i><b>${asm.cn}</b><span>${asm.en}</span>`);
      d.addEventListener('click', () => o.onFocus(asm.id));
      labelLayer.appendChild(d);
      labelEls.set(asm.id, d);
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
  const mobileBar = el('div', 'cm-mobilebar');
  mobileBar.innerHTML = `<button data-act="parts">清单</button><button data-act="guide">引导</button><button data-act="flow">液路</button>`;
  app.appendChild(mobileBar);
  mobileBar.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'parts') listPanel.classList.toggle('open');
    else if (b.dataset.act === 'guide') guidePanel.classList.toggle('open');
    else o.onFlow();
  });

  return {
    buildList,
    buildLabels,
    showDetail,
    hideDetail,
    setGuide,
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
    setSeqInfo,
    setTour,
    setCursor,
    get selectedId() { return o.selectedId; },
    detail,
    listPanel,
    guidePanel,
    tourChip,
    setDialInput: (v) => { dialInput.value = Math.round(v * 100); dialVal.textContent = v < 0.15 ? '关闭' : v < 0.5 ? '热水' : v < 0.9 ? '蒸汽' : '全开蒸汽'; },
  };
}
