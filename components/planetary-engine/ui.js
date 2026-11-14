const ICONS = {
  labels: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 4.5h8.2L17 8.9 11.2 14H3z"/><circle cx="6.3" cy="8.9" r="1.2"/></svg>`,
  audio: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7.5h3L10 4v12l-4-3.5H3z"/><g class="sound-waves"><path d="M13 7.2a4 4 0 0 1 0 5.6"/><path d="M15.2 5a7.3 7.3 0 0 1 0 10"/></g><path class="sound-slash" d="M4 4 16 16"/></svg>`,
  rotate: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M15.8 7.2A6.3 6.3 0 1 0 16 12"/><path d="M16.2 3.8v4h-4"/></svg>`,
  sun: `<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="3.4"/><path d="M10 2.2v2M10 15.8v2M2.2 10h2M15.8 10h2M4.5 4.5l1.4 1.4M14.1 14.1l1.4 1.4M15.5 4.5l-1.4 1.4M5.9 14.1l-1.4 1.4"/></svg>`,
  moon: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M15.9 12.4A6.3 6.3 0 0 1 7.6 4.1a6.3 6.3 0 1 0 8.3 8.3Z"/></svg>`,
  fullscreen: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 3H3v4M13 3h4v4M7 17H3v-4M13 17h4v-4"/></svg>`,
  explode: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/><path d="M9 9 4.6 4.6M15 9l4.4-4.4M9 15l-4.4 4.4M15 15l4.4 4.4"/></svg>`,
  reset: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.1 9.3A7.2 7.2 0 1 1 5.3 15"/><path d="M5.2 4.9v4.5h4.5"/></svg>`,
  ignite: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.7 2.9c.6 4-2.7 5.1-2.7 8.2 0 1.1.6 2 1.6 2.3-.2-2 1-3.1 2.2-4.1 1 1.2 2.3 3 2.3 5.2A5.1 5.1 0 0 1 12 19.6a5.1 5.1 0 0 1-5.1-5.1c0-4.4 4.7-6.1 6.8-11.6Z"/></svg>`,
  launch: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V5M7.5 9.5 12 5l4.5 4.5"/><path d="M5 16.5v3h14v-3"/></svg>`,
  focus: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7V3h4M13 3h4v4M3 13v4h4M13 17h4v-4"/><circle cx="10" cy="10" r="2.2"/></svg>`,
  close: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg>`,
  chevron: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m6.5 8 3.5 3.5L13.5 8"/></svg>`,
};

function icon(name) {
  return ICONS[name] || '';
}

function partRows(part) {
  return part.metrics.map(([label, value]) => `
    <div class="spec-row"><span>${label}</span><b>${value}</b></div>
  `).join('');
}

function partList(parts) {
  return parts.map((part) => `
    <button class="part-item" type="button" data-part-id="${part.id}" aria-pressed="false">
      <span class="part-number">${part.index}</span>
      <span class="part-copy">
        <strong>${part.cn}</strong>
        <small>${part.en} · ${part.spec}</small>
      </span>
      <span class="part-indicator" aria-hidden="true"><i></i></span>
    </button>
  `).join('');
}

function annotationList(parts) {
  return parts.map((part) => `
    <button class="annotation" type="button" data-part-id="${part.id}" data-offset-x="${part.labelOffset[0]}" data-offset-y="${part.labelOffset[1]}" aria-label="查看${part.cn}">
      <span class="annotation-index">${part.index}</span>
      <span class="annotation-copy">
        <strong>${part.cn}</strong>
        <small>${part.spec}</small>
      </span>
      <span class="annotation-action">拆解</span>
    </button>
  `).join('');
}

function overviewTemplate(engineStats) {
  return `
    <div class="engine-overview">
      <div class="overview-main">
        <div class="engine-gauge" id="engine-gauge" style="--value: 0%">
          <span class="gauge-orbit"></span>
          <span class="gauge-center"><b>07</b><small>PE</small></span>
        </div>
        <div class="overview-heading">
          <span class="micro-label">ENGINE ASSEMBLY</span>
          <div class="engine-title-row"><h2>07 号机</h2><span class="status-chip" id="overview-state"><i></i>待机</span></div>
          <p>太行山阵列 / 北半球</p>
        </div>
      </div>
      <div class="telemetry-list">
        <div class="telemetry-row"><span>推力输出 <em>THRUST</em></span><b id="tel-thrust">0.00 <small>TN</small></b></div>
        <div class="telemetry-row"><span>核心温度 <em>CORE</em></span><b id="tel-temp">4.2 <small>K</small></b></div>
        <div class="telemetry-row"><span>约束场强 <em>FIELD</em></span><b id="tel-field">0.0 <small>T</small></b></div>
        <div class="telemetry-row"><span>矢量偏角 <em>VECTOR</em></span><b id="tel-vector">0.000 <small>°</small></b></div>
      </div>
      <div class="integrity-row">
        <span>结构完整度</span>
        <div class="thin-bar"><i id="integrity-bar"></i></div>
        <b id="integrity-value">98.6%</b>
      </div>
      <div class="overview-foot"><span>程序化结构扫描</span><span>${engineStats.components} 总成 / ${Number(engineStats.bolts).toLocaleString('en-US')} 紧固单元</span></div>
    </div>
  `;
}

export function createUI({ parts, engineStats, on }) {
  const app = document.getElementById('app');
  app.innerHTML = `
    <canvas id="gl" aria-label="行星发动机三维拆解视图"></canvas>
    <div class="stage-wash"></div>
    <div class="stage-vignette"></div>
    <div class="stage-grain"></div>
    <div class="scanlines"></div>
    <div class="viewport-reticle" aria-hidden="true">
      <i class="reticle-tl"></i><i class="reticle-tr"></i><i class="reticle-bl"></i><i class="reticle-br"></i>
    </div>

    <svg class="leader-lines" id="leader-lines" aria-hidden="true"></svg>
    <div class="annotation-layer" id="annotation-layer">
      ${annotationList(parts)}
      <span class="annotation-anchor" id="annotation-anchor"></span>
    </div>

    <div class="boot-screen" id="boot-screen">
      <div class="boot-noise"></div>
      <div class="boot-topline"><span>UEG // EARTH ENGINE CORPS</span><span>DEEP STRUCTURE SCAN</span></div>
      <div class="boot-center">
        <div class="boot-seal"><span>UEG</span><i></i></div>
        <div class="boot-copy">
          <span class="micro-label">PLANETARY ENGINE ASSEMBLY 07</span>
          <h2>结构扫描就绪</h2>
          <div class="boot-progress"><i></i></div>
          <div class="boot-meta"><span>PROCEDURAL MESH / 3D</span><span id="boot-count">009 总成</span></div>
        </div>
      </div>
      <div class="boot-bottom"><span>点击部件 · 拆解总成 · 首次交互后启用配乐</span><span>DRAG TO ORBIT / SCROLL TO ZOOM</span></div>
    </div>

    <header class="topbar">
      <div class="brand-lockup">
        <div class="ueg-seal" aria-hidden="true"><span>UEG</span><i></i></div>
        <div class="brand-copy">
          <div class="brand-eyebrow">地球发动机工程处 <span>/</span> EARTH ENGINE CORPS</div>
          <h1>行星发动机 <span class="title-slash">/</span> 拆解矩阵</h1>
        </div>
      </div>
      <div class="header-stats">
        <div class="header-stat"><span>SITE / 站点</span><b>太行山阵列 · 07</b></div>
        <div class="header-stat"><span>DESIGN SCALE / 设计高度</span><b>11,000 m</b></div>
      </div>
      <div class="header-actions">
        <button type="button" class="icon-button is-active" data-action="toggle-labels" aria-pressed="true" title="显示/隐藏三维标注">
          ${icon('labels')}<span>标注</span>
        </button>
        <button type="button" class="icon-button audio-button is-active" data-action="toggle-audio" aria-pressed="true" title="配乐已开启，点击静音">
          ${icon('audio')}<span>配乐</span>
        </button>
        <button type="button" class="icon-button" data-action="toggle-auto-rotate" aria-pressed="false" title="自动旋转视角">
          ${icon('rotate')}<span>巡航</span>
        </button>
        <button type="button" class="icon-button theme-button" data-action="toggle-theme" aria-pressed="false" title="切换白模/夜景">
          <span class="theme-icon theme-icon-moon">${icon('moon')}</span><span class="theme-icon theme-icon-sun">${icon('sun')}</span><span data-theme-label>白模</span>
        </button>
        <button type="button" class="icon-button square-button" data-action="fullscreen" title="全屏">
          ${icon('fullscreen')}
        </button>
        <button type="button" class="mobile-action" data-action="toggle-inventory">清单</button>
        <button type="button" class="mobile-action" data-action="toggle-guide">引导</button>
      </div>
    </header>

    <aside class="side-rail side-rail-left" aria-label="部件清单">
      <section class="panel inventory-panel">
        <div class="panel-heading">
          <div>
            <span class="micro-label">COMPONENT INDEX / BOM</span>
            <h2>部件清单</h2>
          </div>
          <span class="panel-count">${String(parts.length).padStart(2, '0')}</span>
        </div>
        <div class="inventory-help"><span class="help-beam"></span>选择任一总成，查看结构并执行独立拆解</div>
        <div class="parts-list" role="list">
          ${partList(parts)}
        </div>
        <div class="inventory-footer">
          <div class="inventory-total"><span>紧固单元</span><b>${Number(engineStats.bolts).toLocaleString('en-US')}</b></div>
          <div class="inventory-total"><span>扫描精度</span><b>0.2 mm</b></div>
        </div>
      </section>
      <div class="side-signature"><span>PE-07</span><i></i><span>ASSEMBLY BLUEPRINT</span></div>
    </aside>

    <aside class="side-rail side-rail-right" aria-label="系统信息与操作引导">
      <section class="panel dossier-panel" id="dossier-panel">
        <div class="panel-heading compact">
          <div>
            <span class="micro-label" id="dossier-kicker">LIVE TELEMETRY</span>
            <h2 id="dossier-title">系统总览</h2>
          </div>
          <span class="live-tag"><i></i>LIVE</span>
        </div>
        <div class="dossier-body" id="dossier-body">
          ${overviewTemplate(engineStats)}
        </div>
      </section>

      <section class="panel guide-panel">
        <div class="panel-heading compact">
          <div>
            <span class="micro-label">CONTROL GUIDE</span>
            <h2>操作引导</h2>
          </div>
          <span class="guide-hint">02 / 04</span>
        </div>
        <div class="guide-list">
          <div class="guide-item"><kbd>拖拽</kbd><span>环绕观察</span><em>ORBIT</em></div>
          <div class="guide-item"><kbd>滚轮</kbd><span>缩放视角</span><em>ZOOM</em></div>
          <div class="guide-item"><kbd>点击</kbd><span>选择 / 拆解</span><em>INSPECT</em></div>
          <div class="guide-item"><kbd>数字键</kbd><span>定位总成</span><em>JUMP</em></div>
        </div>
        <div class="guide-shortcuts">
          <span><kbd>E</kbd>全拆解</span><span><kbd>R</kbd>复位</span><span><kbd>I</kbd>点火</span><span><kbd>X</kbd>发射</span><span><kbd>T</kbd>标注</span><span><kbd>M</kbd>静音</span>
        </div>
        <div class="guide-audio">
          <div class="audio-strip-head">
            <span class="audio-strip-title"><span class="audio-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>配乐 <em>ADAPTIVE SCORE</em></span>
            <span class="audio-strip-state" data-audio-status>等待交互</span>
          </div>
          <label class="audio-volume">
            <span>VOL</span>
            <input type="range" min="0" max="100" value="62" step="1" data-audio-volume aria-label="配乐音量">
          </label>
        </div>
        <div class="guide-procedure">
          <div class="procedure-head"><span>推荐流程</span><em>OPERATION CHAIN</em></div>
          <div class="procedure-grid">
            <div class="procedure-step" data-step="0"><i>01</i><span>结构检查</span></div>
            <div class="procedure-step" data-step="1"><i>02</i><span>总成拆解</span></div>
            <div class="procedure-step" data-step="2"><i>03</i><span>点火试验</span></div>
            <div class="procedure-step" data-step="3"><i>04</i><span>行星推进</span></div>
          </div>
        </div>
        <div class="guide-footer">
          <span>视觉重建 · 非工程数据</span>
          <button type="button" class="text-button" data-action="fullscreen">进入全屏 ${icon('focus')}</button>
        </div>
      </section>
    </aside>

    <div class="altitude-scale" aria-hidden="true">
      <div class="altitude-title">HEIGHT / 高度</div>
      <div class="altitude-line">
        <span style="bottom: 100%"><b>11,000</b><i></i></span>
        <span style="bottom: 75%"><b>8,250</b><i></i></span>
        <span style="bottom: 50%"><b>5,500</b><i></i></span>
        <span style="bottom: 25%"><b>2,750</b><i></i></span>
        <span style="bottom: 0%"><b>0</b><i></i></span>
      </div>
    </div>

    <div class="sequence-hud" id="sequence-hud" hidden>
      <div class="sequence-top">
        <span class="sequence-flag" id="sequence-flag">LIVE TEST</span>
        <div class="sequence-heading">
          <span class="micro-label" id="sequence-kicker">SEQUENCE / 01</span>
          <h3 id="sequence-title">点火序列</h3>
        </div>
        <div class="sequence-clock"><span id="sequence-cue">预冷循环</span><b id="sequence-clock">T+00.0</b></div>
      </div>
      <div class="sequence-steps" id="sequence-steps"></div>
      <div class="sequence-bar"><i id="sequence-bar"></i></div>
    </div>

    <div class="interaction-hint" id="interaction-hint">
      <span class="hint-line"></span><span>拖拽旋转视角 · 点击部件开始拆解</span><span class="hint-line"></span>
    </div>

    <section class="command-dock" aria-label="操作控制">
      <div class="dock-progress">
        <div class="dock-progress-label"><span>拆解进度 <em>DISASSEMBLY</em></span><b id="explode-percent">00%</b></div>
        <div class="dock-bar"><i id="explode-bar"></i><span></span><span></span><span></span></div>
      </div>
      <div class="dock-actions">
        <button type="button" class="command-button command-explode" data-action="toggle-explode">
          <span class="command-icon">${icon('explode')}</span>
          <span class="command-label"><b>全拆解</b><small>E &nbsp; EXPLODE ALL</small></span>
        </button>
        <button type="button" class="command-button" data-action="reset">
          <span class="command-icon">${icon('reset')}</span>
          <span class="command-label"><b>复位</b><small>R &nbsp; RESET</small></span>
        </button>
        <button type="button" class="command-button command-ignite" data-action="ignite">
          <span class="command-icon">${icon('ignite')}</span>
          <span class="command-label"><b>点火</b><small>I &nbsp; IGNITION TEST</small></span>
        </button>
        <button type="button" class="command-button command-launch" data-action="launch">
          <span class="command-icon">${icon('launch')}</span>
          <span class="command-label"><b>发射</b><small>X &nbsp; PUSH VECTOR</small></span>
        </button>
      </div>
      <div class="dock-mode" id="dock-mode">
        <span class="dock-led"></span>
        <div><span>MODE / 当前模式</span><b id="mode-label">结构待机</b></div>
      </div>
    </section>

    <div class="ignition-wash" id="ignition-wash"></div>
    <div class="mobile-backdrop" data-action="close-mobile-panels"></div>
    <div class="toast" id="toast" role="status"><span class="toast-mark"></span><span id="toast-text"></span></div>
    <div class="corner-note corner-note-left">PROCEDURAL MESH / NO EXTERNAL MODEL</div>
    <div class="corner-note corner-note-right">40°21′N · 114°08′E / ALT 1,240 M</div>
  `;

  const refs = {
    canvas: app.querySelector('#gl'),
    boot: app.querySelector('#boot-screen'),
    parts: app.querySelector('.parts-list'),
    partItems: [...app.querySelectorAll('.part-item')],
    annotations: [...app.querySelectorAll('.annotation')],
    annotationLayer: app.querySelector('#annotation-layer'),
    annotationAnchor: app.querySelector('#annotation-anchor'),
    leaders: app.querySelector('#leader-lines'),
    dossierBody: app.querySelector('#dossier-body'),
    dossierKicker: app.querySelector('#dossier-kicker'),
    dossierTitle: app.querySelector('#dossier-title'),
    explodeBar: app.querySelector('#explode-bar'),
    explodePercent: app.querySelector('#explode-percent'),
    modeLabel: app.querySelector('#mode-label'),
    dockMode: app.querySelector('#dock-mode'),
    toggleExplode: app.querySelector('[data-action="toggle-explode"]'),
    igniteButton: app.querySelector('[data-action="ignite"]'),
    launchButton: app.querySelector('[data-action="launch"]'),
    themeButton: app.querySelector('[data-action="toggle-theme"]'),
    labelsButton: app.querySelector('[data-action="toggle-labels"]'),
    rotateButton: app.querySelector('[data-action="toggle-auto-rotate"]'),
    sequenceHud: app.querySelector('#sequence-hud'),
    sequenceFlag: app.querySelector('#sequence-flag'),
    sequenceKicker: app.querySelector('#sequence-kicker'),
    sequenceTitle: app.querySelector('#sequence-title'),
    sequenceCue: app.querySelector('#sequence-cue'),
    sequenceClock: app.querySelector('#sequence-clock'),
    sequenceSteps: app.querySelector('#sequence-steps'),
    sequenceBar: app.querySelector('#sequence-bar'),
    wash: app.querySelector('#ignition-wash'),
    toast: app.querySelector('#toast'),
    toastText: app.querySelector('#toast-text'),
    interactionHint: app.querySelector('#interaction-hint'),
    procedureSteps: [...app.querySelectorAll('.procedure-step')],
    mobileActions: [...app.querySelectorAll('.mobile-action')],
    audioButtons: [...app.querySelectorAll('[data-action="toggle-audio"]')],
    audioStatus: app.querySelector('[data-audio-status]'),
    audioBars: app.querySelector('.audio-bars'),
    audioVolume: app.querySelector('[data-audio-volume]'),
    gauge: null,
  };
  refs.audioVolume?.addEventListener('input', (event) => {
    const value = Number(event.target.value);
    event.target.style.setProperty('--audio-level', `${value}%`);
    emit('audioVolume', value / 100);
  });
  refs.audioVolume?.style.setProperty('--audio-level', `${refs.audioVolume.value}%`);
  const leaderPaths = new Map();
  const SVG_NS = 'http://www.w3.org/2000/svg';
  for (const annotation of refs.annotations) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('class', 'leader-path');
    refs.leaders.append(path);
    leaderPaths.set(annotation.dataset.partId, path);
  }
  const annotationMap = new Map(refs.annotations.map((node) => [node.dataset.partId, node]));
  const partMap = new Map(parts.map((part) => [part.id, part]));

  let toastTimer = 0;
  let selectedId = null;
  let selectedExploded = false;
  let labelsOn = true;
  let autoRotate = false;
  let theme = 'dark';
  let currentSequence = null;

  const emit = (name, ...args) => {
    if (typeof on?.[name] === 'function') on[name](...args);
  };

  app.addEventListener('click', (event) => {
    const partTarget = event.target.closest('[data-part-id]');
    if (partTarget) {
      const id = partTarget.dataset.partId;
      emit('selectPart', id, partTarget.classList.contains('annotation') ? 'annotation' : 'list');
      event.preventDefault();
      return;
    }
    const actionTarget = event.target.closest('[data-action]');
    if (!actionTarget) return;
    const action = actionTarget.dataset.action;
    if (action === 'deselect') emit('deselect');
    else if (action === 'focus-part') emit('focusPart');
    else if (action === 'toggle-part') emit('toggleSelectedPart');
    else if (action === 'toggle-labels') emit('toggleLabels');
    else if (action === 'toggle-auto-rotate') emit('toggleAutoRotate');
    else if (action === 'toggle-audio') emit('toggleAudio');
    else if (action === 'toggle-theme') emit('toggleTheme');
    else if (action === 'fullscreen') emit('fullscreen');
    else if (action === 'toggle-explode') emit('toggleExplode');
    else if (action === 'reset') emit('reset');
    else if (action === 'ignite') emit('ignite');
    else if (action === 'launch') emit('launch');
    else if (action === 'toggle-inventory') {
      app.classList.toggle('is-inventory-open');
      app.classList.remove('is-guide-open');
      syncMobileActions();
    } else if (action === 'toggle-guide') {
      app.classList.toggle('is-guide-open');
      app.classList.remove('is-inventory-open');
      syncMobileActions();
    } else if (action === 'close-mobile-panels') {
      if (app.classList.contains('has-selection')) emit('deselect');
      app.classList.remove('is-inventory-open', 'is-guide-open');
      syncMobileActions();
    }
    event.preventDefault();
  });
  for (const item of refs.partItems) {
    item.addEventListener('pointerenter', () => emit('hoverPart', item.dataset.partId));
    item.addEventListener('pointerleave', () => emit('hoverPart', null));
  }
  for (const annotation of refs.annotations) {
    annotation.addEventListener('pointerenter', () => emit('hoverPart', annotation.dataset.partId));
    annotation.addEventListener('pointerleave', () => emit('hoverPart', null));
  }

  function syncMobileActions() {
    const inventoryButton = app.querySelector('[data-action="toggle-inventory"]');
    const guideButton = app.querySelector('[data-action="toggle-guide"]');
    inventoryButton?.classList.toggle('is-active', app.classList.contains('is-inventory-open'));
    guideButton?.classList.toggle('is-active', app.classList.contains('is-guide-open'));
  }

  function updateDossier() {
    if (!selectedId) {
      refs.dossierKicker.textContent = 'LIVE TELEMETRY';
      refs.dossierTitle.textContent = '系统总览';
      refs.dossierBody.innerHTML = overviewTemplate(engineStats);
      refs.gauge = app.querySelector('#engine-gauge');
      return;
    }
    const part = partMap.get(selectedId);
    refs.dossierKicker.textContent = 'COMPONENT FILE / 档案';
    refs.dossierTitle.textContent = '部件详情';
    refs.dossierBody.innerHTML = `
      <article class="part-dossier">
        <div class="dossier-title-row">
          <span class="dossier-number">${part.index}</span>
          <div>
            <span class="micro-label">${part.en}</span>
            <h3>${part.cn}</h3>
          </div>
          <button type="button" class="dossier-close" data-action="deselect" aria-label="关闭部件详情">${icon('close')}</button>
        </div>
        <div class="part-spec-line">${part.spec}</div>
        <p class="part-detail">${part.detail}</p>
        <div class="part-material"><span>主体材料</span><b>${part.material}</b></div>
        <div class="spec-table">${partRows(part)}</div>
        <div class="dossier-actions">
          <button type="button" class="soft-button" data-action="focus-part">${icon('focus')}聚焦部件</button>
          ${part.fixed
            ? '<button type="button" class="soft-button primary-soft" disabled>永久锚固</button>'
            : `<button type="button" class="soft-button primary-soft" data-action="toggle-part">${selectedExploded ? '收起总成' : '展开总成'}</button>`}
        </div>
        <div class="dossier-note">${part.fixed ? '永久锚固 · 不参与机械拆解' : `装配向量 / X ${part.explodeOffset.x} · Y ${part.explodeOffset.y} · Z ${part.explodeOffset.z}`}</div>
      </article>
    `;
  }

  updateDossier();
  return {
    refs,
    annotationMap,
    setBootDone() {
      refs.boot.classList.add('is-done');
    },
    setTheme(nextTheme) {
      theme = nextTheme;
      document.documentElement.dataset.theme = nextTheme;
      refs.themeButton.classList.toggle('is-active', nextTheme === 'light');
      refs.themeButton.setAttribute('aria-pressed', String(nextTheme === 'light'));
      refs.themeButton.querySelector('[data-theme-label]').textContent = nextTheme === 'light' ? '夜景' : '白模';
      const themeIcon = nextTheme === 'light' ? '.theme-icon-sun' : '.theme-icon-moon';
      refs.themeButton.querySelectorAll('.theme-icon').forEach((node) => {
        node.style.display = node.matches(themeIcon) ? 'flex' : 'none';
      });
    },
    setLabels(onState) {
      labelsOn = onState;
      refs.labelsButton.classList.toggle('is-active', labelsOn);
      refs.labelsButton.setAttribute('aria-pressed', String(labelsOn));
      refs.annotationLayer.classList.toggle('is-hidden', !labelsOn);
      refs.leaders.classList.toggle('is-hidden', !labelsOn);
    },
    setAutoRotate(onState) {
      autoRotate = onState;
      refs.rotateButton.classList.toggle('is-active', autoRotate);
      refs.rotateButton.setAttribute('aria-pressed', String(autoRotate));
    },
    setAudio({ enabled, playing, status }) {
      refs.audioButtons.forEach((button) => {
        button.classList.toggle('is-active', !!enabled);
        button.classList.toggle('is-playing', !!enabled && !!playing);
        button.setAttribute('aria-pressed', String(!!enabled));
        button.title = enabled
          ? (playing ? '配乐正在播放，点击静音' : '配乐已开启，首次交互后播放；点击静音')
          : '配乐已静音，点击开启';
        button.setAttribute('aria-label', button.title);
      });
      if (refs.audioStatus) refs.audioStatus.textContent = status;
      if (refs.audioBars) refs.audioBars.classList.toggle('is-playing', !!enabled && !!playing);
    },
    setSelection(id, exploded) {
      selectedId = id;
      selectedExploded = !!exploded;
      app.classList.toggle('has-selection', !!id);
      if (id) {
        app.classList.remove('is-inventory-open', 'is-guide-open');
        syncMobileActions();
      }
      for (const item of refs.partItems) {
        const isSelected = item.dataset.partId === id;
        item.classList.toggle('is-selected', isSelected);
        item.setAttribute('aria-pressed', String(isSelected));
      }
      for (const [partId, annotation] of annotationMap) {
        annotation.classList.toggle('is-selected', partId === id);
      }
      updateDossier();
    },
    setPartStates(states, percent, allExploded) {
      for (const item of refs.partItems) {
        const state = states.get(item.dataset.partId);
        if (!state) continue;
        item.classList.toggle('is-exploded', !!state.exploded);
        item.classList.toggle('is-selected', !!state.selected);
        const marker = item.querySelector('.part-indicator');
        marker.querySelector('i').textContent = state.exploded ? '拆' : '';
      }
      for (const [partId, annotation] of annotationMap) {
        const state = states.get(partId);
        annotation.classList.toggle('is-exploded', !!state?.exploded);
      }
      refs.explodeBar.style.width = `${percent}%`;
      refs.explodePercent.textContent = `${String(Math.round(percent)).padStart(2, '0')}%`;
      refs.toggleExplode.classList.toggle('is-active', allExploded);
      refs.toggleExplode.querySelector('.command-label b').textContent = allExploded ? '全部合拢' : '全拆解';
      refs.toggleExplode.querySelector('.command-label small').innerHTML = allExploded ? 'E &nbsp; COLLAPSE ALL' : 'E &nbsp; EXPLODE ALL';
    },
    setMode(key, label, detail = '') {
      refs.modeLabel.textContent = label;
      refs.dockMode.dataset.mode = key;
      refs.dockMode.title = detail;
      app.dataset.mode = key;
      refs.igniteButton.classList.toggle('is-active', key === 'ignition');
      refs.launchButton.classList.toggle('is-active', key === 'launch');
      refs.igniteButton.classList.toggle('is-running', key === 'ignition');
      refs.launchButton.classList.toggle('is-running', key === 'launch');
      refs.igniteButton.setAttribute('aria-pressed', String(key === 'ignition'));
      refs.launchButton.setAttribute('aria-pressed', String(key === 'launch'));
      refs.igniteButton.querySelector('.command-label b').textContent = key === 'ignition' ? '终止点火' : '点火';
      refs.launchButton.querySelector('.command-label b').textContent = key === 'launch' ? '终止推进' : '发射';
      refs.igniteButton.querySelector('.command-label small').innerHTML = key === 'ignition' ? 'I &nbsp; ABORT TEST' : 'I &nbsp; IGNITION TEST';
      refs.launchButton.querySelector('.command-label small').innerHTML = key === 'launch' ? 'X &nbsp; ABORT PUSH' : 'X &nbsp; PUSH VECTOR';
      const activeStep = key === 'launch' ? 3 : key === 'ignition' ? 2 : key === 'structure' ? 1 : 0;
      refs.procedureSteps.forEach((step, index) => {
        step.classList.toggle('is-active', index === activeStep);
        step.classList.toggle('is-done', index < activeStep || (key === 'structure' && index === 0));
      });
    },
    setTelemetry(values) {
      const set = (selector, value, unit) => {
        const node = app.querySelector(selector);
        if (node) node.innerHTML = `${value} <small>${unit}</small>`;
      };
      set('#tel-thrust', values.thrust, 'TN');
      set('#tel-temp', values.temp, values.tempUnit || 'K');
      set('#tel-field', values.field, 'T');
      set('#tel-vector', values.vector, '°');
      if (refs.gauge) refs.gauge.style.setProperty('--value', `${Math.max(0, Math.min(100, values.percent ?? 0))}%`);
      const integrity = app.querySelector('#integrity-bar');
      if (integrity) integrity.style.width = `${values.integrity ?? 98.6}%`;
      const integrityValue = app.querySelector('#integrity-value');
      if (integrityValue) integrityValue.textContent = `${values.integrity ?? 98.6}%`;
      const stateChip = app.querySelector('#overview-state');
      if (stateChip) {
        stateChip.innerHTML = `<i></i>${values.stateLabel || '待机'}`;
      }
    },
    setSequence(sequence) {
      currentSequence = sequence;
      app.classList.toggle('is-sequencing', !!sequence);
      if (!sequence) {
        refs.sequenceHud.hidden = true;
        refs.sequenceHud.classList.remove('is-launch');
        return;
      }
      refs.sequenceHud.hidden = false;
      refs.sequenceHud.classList.toggle('is-launch', sequence.mode === 'launch');
      refs.sequenceFlag.textContent = sequence.flag || 'LIVE TEST';
      refs.sequenceKicker.textContent = sequence.kicker || 'SEQUENCE / 01';
      refs.sequenceTitle.textContent = sequence.title;
      refs.sequenceCue.textContent = sequence.cue;
      refs.sequenceClock.textContent = sequence.clock;
      refs.sequenceBar.style.width = `${sequence.progress}%`;
      const key = `${sequence.mode}-${sequence.steps.join('|')}`;
      if (refs.sequenceSteps.dataset.key !== key) {
        refs.sequenceSteps.dataset.key = key;
        refs.sequenceSteps.innerHTML = sequence.steps.map((step, i) => `
          <div class="sequence-step" data-step="${i}"><span>${String(i + 1).padStart(2, '0')}</span><b>${step}</b></div>
        `).join('');
      }
      const stepNodes = [...refs.sequenceSteps.children];
      stepNodes.forEach((node, i) => {
        node.classList.toggle('is-done', i < sequence.stepIndex);
        node.classList.toggle('is-active', i === sequence.stepIndex);
      });
    },
    setWash(amount, launch = false) {
      refs.wash.style.opacity = String(Math.min(0.92, Math.max(0, amount)));
      refs.wash.classList.toggle('is-launch', launch);
    },
    setReticleActivity(level) {
      app.style.setProperty('--activity', String(level));
    },
    toast(message, kind = 'info', duration = 2600) {
      clearTimeout(toastTimer);
      refs.toastText.textContent = message;
      refs.toast.dataset.kind = kind;
      refs.toast.classList.add('is-visible');
      toastTimer = setTimeout(() => refs.toast.classList.remove('is-visible'), duration);
    },
    hideHint() {
      refs.interactionHint.classList.add('is-hidden');
    },
    updateAnnotations(anchors, states) {
      if (!labelsOn) return;
      const narrow = window.innerWidth <= 900;
      const compact = window.innerWidth <= 1120;
      const leftEdge = narrow
        ? 22
        : (app.querySelector('.side-rail-left')?.getBoundingClientRect().right ?? 300) + 22;
      const rightEdge = narrow
        ? window.innerWidth - 22
        : (app.querySelector('.side-rail-right')?.getBoundingClientRect().left ?? window.innerWidth - 300) - 22;
      const safeTop = narrow ? 92 : 112;
      const safeBottom = window.innerHeight - (narrow ? 104 : 158);
      const labelWidth = narrow ? 155 : compact ? 176 : 196;
      const labelHeight = narrow ? 39 : 44;
      const pending = [];
      for (const [id, anchor] of anchors) {
        const annotation = annotationMap.get(id);
        const path = leaderPaths.get(id);
        if (!annotation || !path) continue;
        if (!anchor.visible) {
          annotation.classList.add('is-hidden');
          path.setAttribute('d', '');
          continue;
        }
        annotation.classList.remove('is-hidden');
        const offsetX = Number(annotation.dataset.offsetX);
        const offsetY = Number(annotation.dataset.offsetY);
        const side = offsetX >= 0 ? 1 : -1;
        const rawLeft = side > 0 ? anchor.x + offsetX : anchor.x + offsetX - labelWidth;
        let left = Math.min(Math.max(rawLeft, leftEdge), Math.max(leftEdge, rightEdge - labelWidth));
        const desiredTop = Math.min(Math.max(anchor.y + offsetY - labelHeight / 2, safeTop), safeBottom - labelHeight);
        pending.push({
          id,
          annotation,
          path,
          anchor,
          left,
          top: desiredTop,
          side,
          height: labelHeight,
          state: states?.get(id),
        });
      }

      // The projected anchors often converge around the vertical engine. Stack
      // each screen-side group so every label remains readable and clickable.
      const groups = new Map();
      for (const item of pending) {
        const groupKey = item.left + labelWidth / 2 < window.innerWidth / 2 ? 'left' : 'right';
        if (!groups.has(groupKey)) groups.set(groupKey, []);
        groups.get(groupKey).push(item);
      }
      for (const group of groups.values()) {
        group.sort((a, b) => a.top - b.top);
        const gap = 5;
        let cursor = safeTop;
        for (const item of group) {
          item.top = Math.max(item.top, cursor);
          cursor = item.top + item.height + gap;
        }
        let ceiling = safeBottom;
        for (let i = group.length - 1; i >= 0; i--) {
          group[i].top = Math.min(group[i].top, ceiling - group[i].height);
          ceiling = group[i].top - gap;
        }
        if (group.length && group[0].top < safeTop) {
          const totalHeight = group.reduce((sum, item) => sum + item.height, 0);
          const tightGap = Math.max(2, Math.min(gap, (safeBottom - safeTop - totalHeight) / Math.max(1, group.length - 1)));
          let y = safeTop;
          for (const item of group) {
            item.top = y;
            y += item.height + tightGap;
          }
        }
      }

      let hasSelected = false;
      for (const item of pending) {
        const { id, annotation, path, anchor, left, top, side, state } = item;
        const endX = side > 0 ? left : left + labelWidth;
        const endY = top + labelHeight / 2;
        annotation.style.left = `${left}px`;
        annotation.style.top = `${top}px`;
        annotation.style.width = `${labelWidth}px`;
        const elbowX = endX - side * 16;
        path.setAttribute('d', `M ${anchor.x.toFixed(1)} ${anchor.y.toFixed(1)} L ${elbowX.toFixed(1)} ${endY.toFixed(1)} L ${endX.toFixed(1)} ${endY.toFixed(1)}`);
        path.classList.toggle('is-selected', !!state?.selected);
        path.classList.toggle('is-exploded', !!state?.exploded);
        annotation.classList.toggle('is-selected', !!state?.selected);
        annotation.classList.toggle('is-exploded', !!state?.exploded);
        annotation.style.setProperty('--line-side', side);
        if (state?.selected) {
          hasSelected = true;
          refs.annotationAnchor.style.opacity = '1';
          refs.annotationAnchor.style.left = `${anchor.x}px`;
          refs.annotationAnchor.style.top = `${anchor.y}px`;
        }
      }
      if (!hasSelected) refs.annotationAnchor.style.opacity = '0';
    },
    setExplodeAnimation(percent) {
      refs.explodeBar.style.width = `${percent}%`;
      refs.explodePercent.textContent = `${String(Math.round(percent)).padStart(2, '0')}%`;
    },
  };
}
