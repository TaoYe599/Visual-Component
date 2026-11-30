import { ZONES, UNITS, PROCESS_STAGES, PRODUCTS, SOURCES, TOURS } from './data.js';

const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const zoneIcon = { tankfarm: 'overview', primary: 'plant', conversion: 'route', petrochem: 'cube', utilities: 'gauge' };
const partIcons = { shell: 'cube', internals: 'overview', head: 'overview', structure: 'plant', piping: 'route', equipment: 'gauge', catalyst: 'cube', utilities: 'link' };
const mapPositions = {
  tankfarm: { left: 3, top: 62, width: 38, height: 32 },
  primary: { left: 3, top: 6, width: 31, height: 53 },
  conversion: { left: 36, top: 6, width: 37, height: 53 },
  petrochem: { left: 76, top: 6, width: 21, height: 88 },
  utilities: { left: 36, top: 62, width: 37, height: 32 }
};

export class RefineryUI {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.data = { zones: ZONES, units: UNITS, stages: PROCESS_STAGES, products: PRODUCTS, sources: SOURCES, tours: TOURS };
    this.zone = 'all';
    this.stage = 'all';
    this.view = 'overview';
    this.selectedId = null;
    this.detailTab = 'overview';
    this.activePart = -1;
    this.query = '';
    this.load = 1;
    this.speed = 1;
    this.labels = new Map();
    this.el = {
      app: document.querySelector('#app'),
      unitList: document.querySelector('#unit-list'),
      unitCount: document.querySelector('#unit-count'),
      zoneFilters: document.querySelector('#zone-filters'),
      search: document.querySelector('#unit-search'),
      detail: document.querySelector('#detail-panel'),
      detailBody: document.querySelector('#detail-body'),
      processChain: document.querySelector('#process-chain'),
      map: document.querySelector('#mini-map'),
      mapCamera: document.querySelector('.map-camera'),
      worldLabels: document.querySelector('#world-labels'),
      insights: document.querySelector('#insights-panel'),
      simulation: document.querySelector('#simulation-panel'),
      tourPanel: document.querySelector('#tour-panel'),
      about: document.querySelector('#about-modal'),
      loading: document.querySelector('#loading-screen'),
      toast: document.querySelector('#toast')
    };
    this.renderZoneFilters();
    this.renderUnitList();
    this.renderProcessStages();
    this.renderMap();
    this.renderInsights();
    this.renderSources();
    this.bindEvents();
    this.el.unitCount.textContent = String(UNITS.length);
  }

  renderZoneFilters() {
    const zones = [{ id: 'all', label: '全部' }, ...ZONES];
    this.el.zoneFilters.innerHTML = zones.map((zone) => `<button class="zone-filter ${zone.id === this.zone ? 'active' : ''}" data-zone="${zone.id}">${zone.label}</button>`).join('');
  }

  renderUnitList() {
    const query = this.query.trim().toLowerCase();
    const filtered = UNITS.filter((unit) => {
      if (this.zone !== 'all' && unit.zone !== this.zone) return false;
      if (!query) return true;
      return [unit.id, unit.name, unit.en, unit.type, unit.zone, ...unit.tags, ...unit.inputs, ...unit.outputs].join(' ').toLowerCase().includes(query);
    });
    this.el.unitCount.textContent = String(filtered.length);
    this.el.unitList.innerHTML = filtered.length ? filtered.map((unit) => {
      const zone = ZONES.find((item) => item.id === unit.zone);
      return `<button class="unit-item ${unit.id === this.selectedId ? 'active' : ''}" data-unit="${unit.id}" title="${unit.name} · ${unit.en}">
        <span class="unit-icon" style="color:${zone?.color ?? '#44e2c2'}">${icon(zoneIcon[unit.zone] ?? 'plant')}</span>
        <span class="unit-copy"><strong>${unit.name}</strong><span>${unit.id} · ${unit.type}</span></span>
        ${icon('chevron')}
      </button>`;
    }).join('') : '<div class="no-results">没有匹配的装置<br>试试“催化”“乙烯”或装置代码</div>';
    this.el.map.querySelectorAll('.map-zone').forEach((button) => button.classList.toggle('active', button.dataset.zone === this.zone));
  }

  renderProcessStages() {
    this.el.processChain.innerHTML = PROCESS_STAGES.map((stage, index) => `<button class="process-stage ${stage.id === this.stage ? 'active' : ''}" data-stage="${stage.id}" title="${stage.description}">
      <span class="stage-node">${String(index + 1).padStart(2, '0')}</span>
      <strong>${stage.label}</strong><span>${stage.short}</span>
    </button>`).join('');
  }

  renderMap() {
    this.el.map.innerHTML = ZONES.map((zone) => {
      const position = mapPositions[zone.id];
      return `<button class="map-zone ${zone.id === this.zone ? 'active' : ''}" data-zone="${zone.id}" style="left:${position.left}%;top:${position.top}%;width:${position.width}%;height:${position.height}%;color:${zone.color}">${zone.label}</button>`;
    }).join('') + '<span class="map-camera"></span>';
    this.el.mapCamera = this.el.map.querySelector('.map-camera');
  }

  renderSources() {
    const container = document.querySelector('#source-list');
    container.replaceChildren();
    for (const source of SOURCES) {
      const link = document.createElement('a');
      link.href = source.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const title = document.createElement('span');
      title.textContent = source.title;
      const org = document.createElement('span');
      org.textContent = source.org;
      link.append(title, org);
      container.append(link);
    }
  }

  selectUnit(id, open = true) {
    const unit = UNITS.find((item) => item.id === id);
    if (!unit) return;
    this.selectedId = id;
    this.activePart = -1;
    this.renderUnitList();
    this.updateLabelSelection();
    const zone = ZONES.find((item) => item.id === unit.zone);
    document.querySelector('#detail-zone').textContent = zone?.label ?? '';
    document.querySelector('#detail-code').textContent = unit.id;
    document.querySelector('#detail-en').textContent = unit.en.toUpperCase();
    document.querySelector('#detail-name').textContent = unit.name;
    document.querySelector('#detail-status').textContent = unit.status;
    document.querySelector('#detail-location').textContent = `${zone?.label ?? ''} · ${unit.type}`;
    document.querySelector('#detail-cover').style.background = `radial-gradient(circle at 76% 22%, ${zone?.color ?? '#44e2c2'}33, transparent 38%), linear-gradient(135deg, #132c34, #0b181e 68%)`;
    const parts = this.callbacks.getParts?.(id) ?? [];
    document.querySelector('#part-count').textContent = String(parts.length);
    this.renderDetail();
    if (open) this.el.detail.classList.remove('closed');
    this.updateToolStates();
  }

  renderDetail() {
    const unit = UNITS.find((item) => item.id === this.selectedId);
    if (!unit) return;
    document.querySelectorAll('.detail-tab').forEach((button) => button.classList.toggle('active', button.dataset.detailTab === this.detailTab));
    if (this.detailTab === 'overview') this.renderOverview(unit);
    if (this.detailTab === 'process') this.renderProcess(unit);
    if (this.detailTab === 'parts') this.renderParts(unit);
  }

  renderOverview(unit) {
    const reactions = {
      'FCC-301': '重馏分 → 汽油 + LPG + LCO；催化剂失活后烧焦再生。',
      'LPG-602': 'n-C₄H₁₀ ⇌ i-C₄H₁₀；精馏回收的异丁烷与 C3/C4 烯烃共同进入烷基化。',
      'H2-502': 'CH₄ + H₂O ⇌ CO + 3H₂；CO + H₂O → CO₂ + H₂，再由 PSA 提纯氢气。',
      'HDT-401': '含硫/含氮馏分 + H₂ → 精制油 + H₂S/NH₃。',
      'HCU-402': '重质油 + H₂ → 石脑油 + 航煤 + 柴油。',
      'REFORM-501': '低辛烷值石脑油 → 高辛烷值芳烃料 + H₂。',
      'ALK-601': '异丁烷 + C₃/C₄ 烯烃 → 烷基化油。',
      'SRU-701': '2H₂S + SO₂ → 3S + 2H₂O（Claus 催化段）。',
      'CRACK-801': '石脑油 + 蒸汽 → 乙烯 + 丙烯 + 裂解汽油（高温自由基反应）。',
      'PE-901': 'n CH₂=CH₂ → [–CH₂–CH₂–]ₙ（聚乙烯）。',
      'PP-951': 'n CH₂=CH–CH₃ → [–CH₂–CH(CH₃)–]ₙ（聚丙烯）。'
    };
    this.el.detailBody.innerHTML = `
      <p class="detail-description">${unit.description}</p>
      <div class="metric-grid">${unit.metrics.map((metric) => `<div class="metric-card"><span>${metric.label}</span><strong>${metric.value}<small>${metric.unit}</small></strong></div>`).join('')}</div>
      <div class="detail-section"><div class="detail-section-title">物料边界</div><div class="io-grid">
        <div class="io-block"><h4>${icon('arrow')}输入物料</h4><ul>${unit.inputs.map((item) => `<li>${item}</li>`).join('')}</ul></div>
        <div class="io-block"><h4>${icon('route')}输出产品</h4><ul>${unit.outputs.map((item) => `<li>${item}</li>`).join('')}</ul></div>
      </div></div>
      ${reactions[unit.id] ? `<div class="detail-section"><div class="reaction-box"><strong>核心反应 / 转化</strong><p>${reactions[unit.id]}</p></div></div>` : ''}
      <div class="detail-section"><div class="detail-section-title">过程标签</div><div class="tag-row">${unit.tags.map((tag) => `<span class="tag">${tag}</span>`).join('')}</div></div>
      <div class="detail-section"><div class="detail-section-title">模型边界</div><p class="detail-description">所有温度、压力与收率均为教学性概念范围，不代表真实装置设定值或设计参数。</p></div>`;
  }

  renderProcess(unit) {
    this.el.detailBody.innerHTML = `<div class="detail-section" style="margin-top:0"><div class="detail-section-title">工艺路径</div><div class="process-steps">${unit.process.map((step, index) => `<div class="process-step"><span class="step-number">${String(index + 1).padStart(2, '0')}</span><p>${step}</p></div>`).join('')}</div></div>
      <div class="detail-section"><div class="reaction-box"><strong>学习提示</strong><p>点击下方“追踪此装置”可在全园区流股中突出相关工艺路径；拆解后观察壳体、内件和管线的空间关系。</p><button class="text-button" data-trace-unit="${unit.id}" style="margin-top:9px">${icon('route')}追踪此装置</button></div></div>`;
  }

  renderParts(unit) {
    const parts = this.callbacks.getParts?.(unit.id) ?? [];
    this.el.detailBody.innerHTML = `<div class="detail-section" style="margin-top:0"><div class="detail-section-title">可拆解部件</div><div class="parts-list">${parts.map((part, index) => `<button class="part-item ${index === this.activePart ? 'active' : ''}" data-part="${index}">
      <span class="part-icon">${icon(partIcons[part.kind] ?? 'cube')}</span>
      <span class="part-copy"><strong>${part.name}</strong><span>${part.description}</span></span>${icon('chevron')}
    </button>`).join('')}</div></div>
    <div class="detail-section"><p class="detail-description">点击任一部件会突出其三维包围框，并自动进入拆解状态，便于观察内件与外部结构的装配关系。</p></div>`;
  }

  setDetailTab(tab) {
    this.detailTab = tab;
    this.renderDetail();
  }

  setZone(zone) {
    this.zone = zone;
    this.renderZoneFilters();
    this.renderUnitList();
    this.el.map.querySelectorAll('.map-zone').forEach((button) => button.classList.toggle('active', button.dataset.zone === zone));
  }

  setStage(stage) {
    this.stage = stage;
    this.renderProcessStages();
  }

  setView(view) {
    this.view = view;
    this.el.app.dataset.view = view;
    document.querySelectorAll('.view-tab').forEach((button) => button.classList.toggle('active', button.dataset.view === view));
    this.el.insights.hidden = view !== 'insights';
    if (view === 'process') this.el.detail.classList.add('closed');
  }

  updateToolStates() {
    const states = this.callbacks.getToolStates?.() ?? {};
    document.querySelector('#autorotate-button').classList.toggle('active', Boolean(states.autoRotate));
    document.querySelector('#explode-button').classList.toggle('active', Boolean(states.exploded));
    document.querySelector('#xray-button').classList.toggle('active', Boolean(states.xray));
    document.querySelector('#flow-button').classList.toggle('active', states.flow !== false);
    const explodeText = document.querySelector('#detail-explode span');
    if (explodeText) explodeText.textContent = states.exploded ? '合拢设备' : '拆解设备';
  }

  createWorldLabels(labels) {
    this.labels.clear();
    this.el.worldLabels.replaceChildren();
    for (const label of labels) {
      const element = document.createElement('div');
      element.className = 'world-label';
      element.dataset.unit = label.id;
      element.innerHTML = `<i></i><span>${label.name}</span><small>${label.code}</small>`;
      element.addEventListener('click', () => this.callbacks.select?.(label.id));
      this.el.worldLabels.append(element);
      this.labels.set(label.id, element);
    }
  }

  updateLabelSelection() {
    this.labels.forEach((element, id) => element.classList.toggle('selected', id === this.selectedId));
  }

  positionLabels(projected) {
    for (const item of projected) {
      const element = this.labels.get(item.id);
      if (!element) continue;
      element.style.left = `${item.x}px`;
      element.style.top = `${item.y}px`;
      element.style.opacity = item.visible ? '' : '0';
      element.style.pointerEvents = item.visible ? '' : 'none';
    }
  }

  updateMapCamera(position) {
    if (!this.el.mapCamera) return;
    const x = Math.max(2, Math.min(98, (position.x + 112) / 224 * 100));
    const y = Math.max(2, Math.min(98, (position.z + 78) / 156 * 100));
    this.el.mapCamera.style.left = `${x}%`;
    this.el.mapCamera.style.top = `${y}%`;
  }

  renderInsights() {
    const width = 460;
    const height = 176;
    const startX = 64;
    const endX = 294;
    const paths = PRODUCTS.map((product, index) => {
      const y = 9 + index * 18;
      const midY = y + 5;
      const thickness = Math.max(2, product.share * 0.2);
      const d = `M ${startX} ${88 - thickness} C 150 ${88 - thickness}, 205 ${midY - thickness}, ${endX} ${midY - thickness} L ${endX} ${midY + thickness} C 205 ${midY + thickness}, 150 ${88 + thickness}, ${startX} ${88 + thickness} Z`;
      return `<path d="${d}" fill="${product.color}" opacity="${0.18 + product.share / 130}"/><rect x="${endX + 4}" y="${y}" width="${Math.max(12, product.share * 2.2)}" height="11" rx="2" fill="${product.color}"/><text x="${endX + product.share * 2.2 + 12}" y="${y + 8}" fill="#91a6ae" font-size="7.5">${product.name}</text><text x="442" y="${y + 8}" text-anchor="end" fill="#d4e1e5" font-size="7.5">${product.share.toFixed(1)}%</text>`;
    }).join('');
    document.querySelector('#sankey-visual').innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="原油到九类产品的质量收率估算"><defs><linearGradient id="sankey-fill" x1="0" x2="1"><stop stop-color="#ffad57"/><stop offset="1" stop-color="#44e2c2"/></linearGradient></defs><text x="13" y="17" fill="#5c737d" font-size="7" letter-spacing="1">CRUDE FEED</text><rect x="13" y="53" width="51" height="70" rx="6" fill="url(#sankey-fill)" opacity=".85"/><text x="38.5" y="84" text-anchor="middle" fill="#071014" font-size="9" font-weight="600">原油</text><text x="38.5" y="98" text-anchor="middle" fill="#071014" font-size="7">6 Mt/a</text><text x="294" y="8" fill="#5c737d" font-size="7" letter-spacing="1">PRODUCT OUTPUT</text>${paths}</svg>`;
    const factor = this.load;
    document.querySelector('#product-table').innerHTML = PRODUCTS.map((product) => `<div class="product-row"><i style="background:${product.color}"></i><span title="${product.description}">${product.name}<small style="color:var(--faint);margin-left:5px">${product.en}</small></span><strong>${(product.annual * factor).toLocaleString('zh-CN', { maximumFractionDigits: 0 })}</strong><em>${product.unit}</em></div>`).join('');
  }

  updateTelemetry(load) {
    this.load = load;
    document.querySelector('#kpi-feed').innerHTML = `${(120 * load).toFixed(0)}<small>kb/d</small>`;
    document.querySelector('#kpi-feed-delta').textContent = `模拟负荷 ${Math.round(load * 100)}%`;
    document.querySelector('#kpi-olefins').innerHTML = `${(0.76 * load).toFixed(2)}<small>Mt/a</small>`;
    document.querySelector('#product-mix').innerHTML = PRODUCTS.map((product) => `<i style="width:${product.share}%;background:${product.color}"></i>`).join('');
    this.renderInsights();
  }

  setSpeed(speed) {
    this.speed = speed;
    document.querySelector('#speed-value').textContent = `${speed.toFixed(1)}×`;
    document.querySelector('#speed-slider').style.setProperty('--range-progress', `${(speed - 0.2) / 2.8 * 100}%`);
  }

  setLoad(load) {
    this.load = load;
    document.querySelector('#load-value').textContent = `${Math.round(load * 100)}%`;
    document.querySelector('#load-slider').style.setProperty('--range-progress', `${(load * 100 - 60) / 60 * 100}%`);
    this.updateTelemetry(load);
  }

  showTourMenu() {
    document.querySelector('.tour-menu')?.remove();
    const menu = document.createElement('div');
    menu.className = 'tour-menu glass-panel';
    menu.innerHTML = `<span class="eyebrow">SELECT A JOURNEY</span>${TOURS.map((tour) => `<button data-tour="${tour.id}"><span><strong>${tour.title}</strong><small>${tour.steps.length} 个观察节点</small></span>${icon('chevron')}</button>`).join('')}`;
    document.querySelector('.process-dock').append(menu);
    menu.querySelectorAll('[data-tour]').forEach((button) => button.addEventListener('click', () => {
      this.callbacks.tour?.(button.dataset.tour);
      menu.remove();
    }));
    setTimeout(() => {
      const close = (event) => {
        if (!menu.contains(event.target) && !event.target.closest('#tour-button')) menu.remove();
        document.removeEventListener('pointerdown', close);
      };
      document.addEventListener('pointerdown', close);
    }, 0);
  }

  showTour(tour, index) {
    const step = tour.steps[index];
    this.el.tourPanel.hidden = false;
    document.querySelector('#tour-progress-text').textContent = `步骤 ${index + 1} / ${tour.steps.length}`;
    document.querySelector('#tour-progress-bar').style.width = `${(index + 1) / tour.steps.length * 100}%`;
    document.querySelector('#tour-title').textContent = step.title;
    document.querySelector('#tour-description').textContent = step.description;
    document.querySelector('#tour-prev').disabled = index === 0;
    document.querySelector('#tour-next').innerHTML = index === tour.steps.length - 1 ? `完成导览${icon('check')}` : `下一步${icon('arrow')}`;
  }

  hideTour() {
    this.el.tourPanel.hidden = true;
  }

  showAbout(open = true) {
    this.el.about.hidden = !open;
  }

  closeDetail() {
    this.el.detail.classList.add('closed');
    this.activePart = -1;
  }

  toggleMobileNav() {
    document.querySelector('#navigation-panel').classList.toggle('open');
  }

  toggleSimulation() {
    const content = this.el.simulation.querySelector('.simulation-content');
    const button = document.querySelector('#simulation-toggle');
    const open = content.hidden;
    content.hidden = !open;
    button.textContent = open ? '收起' : '展开';
  }

  setLoading(percent, stage) {
    document.querySelector('#loading-progress').style.width = `${percent}%`;
    document.querySelector('#loading-percent').textContent = `${Math.round(percent)}%`;
    if (stage) document.querySelector('#loading-stage').textContent = stage;
  }

  finishLoading() {
    this.setLoading(100, '数字孪生已就绪');
    setTimeout(() => this.el.loading.classList.add('done'), 180);
  }

  showFallback() {
    this.el.loading.classList.add('done');
    const fallback = document.querySelector('#webgl-fallback');
    const concept = document.querySelector('#fallback-concept');
    fallback.style.setProperty('--fallback-image', `url("${concept.currentSrc || concept.src}")`);
    fallback.hidden = false;
  }

  toast(message) {
    clearTimeout(this.toastTimer);
    this.el.toast.textContent = message;
    this.el.toast.classList.add('visible');
    this.toastTimer = setTimeout(() => this.el.toast.classList.remove('visible'), 2600);
  }

  bindEvents() {
    this.el.search.addEventListener('input', () => {
      this.query = this.el.search.value;
      this.renderUnitList();
    });
    this.el.zoneFilters.addEventListener('click', (event) => {
      const button = event.target.closest('[data-zone]');
      if (!button) return;
      this.setZone(button.dataset.zone);
      this.callbacks.zone?.(button.dataset.zone);
    });
    this.el.unitList.addEventListener('click', (event) => {
      const button = event.target.closest('[data-unit]');
      if (button) this.callbacks.select?.(button.dataset.unit);
    });
    this.el.map.addEventListener('click', (event) => {
      const button = event.target.closest('[data-zone]');
      if (!button) return;
      this.setZone(button.dataset.zone);
      this.callbacks.zone?.(button.dataset.zone);
    });
    this.el.processChain.addEventListener('click', (event) => {
      const button = event.target.closest('[data-stage]');
      if (button) this.callbacks.stage?.(button.dataset.stage);
    });
    document.querySelectorAll('.view-tab').forEach((button) => button.addEventListener('click', () => this.callbacks.view?.(button.dataset.view)));
    document.querySelectorAll('.detail-tab').forEach((button) => button.addEventListener('click', () => this.setDetailTab(button.dataset.detailTab)));
    this.el.detailBody.addEventListener('click', (event) => {
      const part = event.target.closest('[data-part]');
      if (part) {
        this.activePart = Number(part.dataset.part);
        this.callbacks.part?.(this.selectedId, this.activePart);
        this.renderParts(UNITS.find((unit) => unit.id === this.selectedId));
        this.callbacks.explode?.(true);
      }
      const trace = event.target.closest('[data-trace-unit]');
      if (trace) this.callbacks.trace?.(trace.dataset.traceUnit);
    });
    const click = (selector, callback) => document.querySelector(selector)?.addEventListener('click', callback);
    click('#theme-toggle', () => this.callbacks.theme?.());
    click('#capture-button', () => this.callbacks.capture?.());
    click('#fullscreen-button', () => this.callbacks.fullscreen?.());
    click('#mobile-menu-button', () => this.toggleMobileNav());
    click('#autorotate-button', () => this.callbacks.autoRotate?.());
    click('#explode-button', () => this.callbacks.explode?.());
    click('#xray-button', () => this.callbacks.xray?.());
    click('#flow-button', () => this.callbacks.flow?.());
    click('#reset-view-button', () => this.callbacks.reset?.());
    click('#detail-close', () => this.closeDetail());
    click('#detail-explode', () => this.callbacks.explode?.());
    click('#detail-focus', () => this.callbacks.focus?.(this.selectedId));
    click('#map-reset', () => this.callbacks.reset?.());
    click('#tour-button', () => this.showTourMenu());
    click('#dock-info', () => this.callbacks.about?.(true));
    click('#tour-close', () => this.callbacks.tourClose?.());
    click('#tour-prev', () => this.callbacks.tourStep?.(-1));
    click('#tour-next', () => this.callbacks.tourStep?.(1));
    click('#about-close', () => this.callbacks.about?.(false));
    click('#about-start', () => this.callbacks.about?.(false));
    click('#simulation-toggle', () => this.toggleSimulation());
    click('#fallback-retry', () => location.reload());
    document.querySelector('#load-slider').addEventListener('input', (event) => {
      const load = Number(event.target.value) / 100;
      this.setLoad(load);
      this.callbacks.load?.(load);
    });
    document.querySelector('#speed-slider').addEventListener('input', (event) => {
      const speed = Number(event.target.value);
      this.setSpeed(speed);
      this.callbacks.speed?.(speed);
    });
    document.addEventListener('keydown', (event) => {
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
        if (event.key === 'Escape') target.blur();
        return;
      }
      if (event.key === '/') {
        event.preventDefault();
        this.el.search.focus();
      }
      if (event.key === 'Escape') {
        this.showAbout(false);
        this.hideTour();
        this.closeDetail();
        document.querySelector('#navigation-panel').classList.remove('open');
      }
    });
    this.el.about.addEventListener('click', (event) => {
      if (event.target === this.el.about) this.callbacks.about?.(false);
    });
    this.setLoad(1);
    this.setSpeed(1);
  }
}
