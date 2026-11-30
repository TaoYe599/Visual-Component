/**
 * 演示导览层（对齐 teardown 参考例的 auto tour 概念）：
 * - 9 个演示序列（开场 / 原油 / 脱盐 / 蒸馏 / FCC / 加氢 / 重整 / 硫回收 / 调和）：
 *   每段是带时间轴的动作脚本（镜头编排 + 真实 DOM 交互 + 编号讲解卡）；
 * - 自动导览：闲置时按工艺流程顺序循环演示；任何真实输入立即接管，闲置 35 s 恢复。
 * 序列动作通过回调注入（cam / click / call / flow），本文件不碰 Three.js。
 */

const clamp01 = (x) => Math.min(1, Math.max(0, x));

export function createTour(hooks) {
  const h = {
    cam: () => {},
    click: () => {},
    call: () => {},
    flow: () => null,
    onSeqStart: () => {},
    onSeqEnd: () => {},
    onPhase: () => {},
    ...hooks,
  };

  const SEQ_DEFS = {
    overview: {
      title: '一座炼厂的一天', dur: 18,
      beats: [
        { at: 0.2, fn: () => { h.call('desel'); h.call('flowOff'); h.call('prime'); h.call('info', { idx: '01', title: '黄昏 · 全厂运行', text: '原油从罐区到出厂要经过：储运 → 电脱盐 → 常减压蒸馏 → 催化改质（FCC/重整/加氢/焦化）→ 硫回收 → 调和装车。跟随流程走一遍。' }); } },
        { at: 0.6, fn: () => { h.cam([430, 320, 620], [0, 40, 20], 3.2); } },
        { at: 6.5, fn: () => { h.cam([-420, 200, 420], [-80, 40, -60], 4.0); } },
        { at: 12.5, fn: () => { h.cam([300, 180, -420], [160, 40, -80], 4.2); } },
      ],
    },
    crude: {
      title: '原油进厂', dur: 20,
      beats: [
        { at: 0.2, fn: () => { h.call('info', { idx: '02', title: '原油储运区', text: '5×10⁴ m³ 外浮顶罐 ×2。浮盘随液面升降、消除气相空间，蒸发损耗比固定顶罐低约 90%；静置沉降后切除罐底明水。' }); } },
        { at: 0.6, fn: () => { h.cam([-340, 110, 60], [-225, 16, -55], 3.0); } },
        { at: 4.5, fn: () => { h.call('sel', 't101'); } },
        { at: 9.5, fn: () => { h.cam([-260, 30, -10], [-200, 6, -58], 2.6); h.call('sel', 'p101'); } },
        { at: 15, fn: () => { h.call('desel'); h.cam([-300, 80, 80], [-160, 10, -80], 3.0); } },
      ],
    },
    desalt: {
      title: '电脱盐 · 第一道工序', dur: 20,
      beats: [
        { at: 0.2, fn: () => { h.call('info', { idx: '03', title: '电脱盐脱水', text: '注水把盐溶进水相，破乳剂破乳，1.0–1.5 kV/cm 强电场让微小水滴聚结沉降。脱后含盐 <3 mg/L——防止后续设备结垢与氯腐蚀的关键一步。' }); } },
        { at: 0.6, fn: () => { h.cam([-70, 36, -40], [-135, 6, -95], 2.8); } },
        { at: 4.5, fn: () => { h.call('sel', 'c101'); } },
        { at: 6.5, fn: () => { h.call('explodeUnit', 'c101'); } },
        { at: 13, fn: () => { h.call('explodeUnit', 'c101'); h.call('desel'); } },
        { at: 15, fn: () => { h.cam([-60, 55, -130], [-100, 10, -110], 2.8); } },
      ],
    },
    distill: {
      title: '常减压蒸馏 · 按沸点切分', dur: 28,
      beats: [
        { at: 0.2, fn: () => { h.call('info', { idx: '04', title: '常压蒸馏', text: '原油加热到 360 °C 汽化进塔，沿 48 层塔盘向上温度递减：塔顶石脑油 → 一线煤油 → 二线柴油 → 塔底重油。蒸馏不改变分子，只做物理切分。' }); } },
        { at: 0.8, fn: () => { h.cam([40, 90, -20], [-60, 30, -100], 3.4); } },
        { at: 5, fn: () => { h.call('sel', 'f101'); } },
        { at: 9.5, fn: () => { h.call('desel'); h.cam([-10, 70, -40], [-42, 24, -100], 2.8); h.call('sel', 'c201'); } },
        { at: 11, fn: () => { h.call('explodeUnit', 'c201'); } },
        { at: 17, fn: () => { h.call('explodeUnit', 'c201'); h.call('sel', 'c202'); h.cam([-8, 50, 20], [-62, 14, -35], 3.0); } },
        { at: 23, fn: () => { h.call('info', { idx: '05', title: '减压深拔', text: '残压 3–5 kPa 下重油在 395 °C 就汽化——避免超过 420 °C 的临界分解温度。VGO 送催化裂化，渣油送焦化。' }); } },
        { at: 26.5, fn: () => { h.call('desel'); } },
      ],
    },
    fcc: {
      title: '催化裂化 · 两器循环', dur: 26,
      beats: [
        { at: 0.2, fn: () => { h.call('flowOn'); h.call('info', { idx: '06', title: 'FCC：汽油的发动机', text: 'VGO 在 USY 分子筛催化剂上 2–4 秒裂化为汽油/柴油/液化气：C₁₆H₃₄ → C₈H₁₈ + C₈H₁₆。积碳后催化剂在再生器 650–720 °C 烧焦复活，两器之间以剂油比 5–8 循环。' }); } },
        { at: 0.8, fn: () => { h.cam([10, 90, 30], [85, 30, -76], 3.2); } },
        { at: 5, fn: () => { h.call('sel', 'r301'); } },
        { at: 7, fn: () => { h.call('explodeUnit', 'r301'); h.cam([35, 70, -20], [70, 30, -76], 2.6); } },
        { at: 13, fn: () => { h.call('explodeUnit', 'r301'); h.call('sel', 'r302'); h.cam([80, 70, -20], [105, 24, -76], 2.6); } },
        { at: 19, fn: () => { h.call('desel'); h.cam([66, 80, 40], [85, 30, -60], 3.0); } },
      ],
    },
    hydro: {
      title: '加氢精制 · 国VI 的底线', dur: 20,
      beats: [
        { at: 0.2, fn: () => { h.call('info', { idx: '07', title: '柴油加氢脱硫', text: 'R–SH + H₂ → R–H + H₂S。Ni-Mo 硫化态催化剂、320–400 °C、6–10 MPa 氢分压，脱硫率 >99%，产品硫 <10 ppm。氢气来自重整副产。' }); } },
        { at: 0.8, fn: () => { h.cam([-190, 50, 140], [-235, 14, 67], 3.0); } },
        { at: 5, fn: () => { h.call('sel', 'r401'); } },
        { at: 7, fn: () => { h.call('explodeUnit', 'r401'); h.cam([-215, 35, 100], [-242, 14, 67], 2.6); } },
        { at: 14, fn: () => { h.call('explodeUnit', 'r401'); h.call('desel'); h.cam([-180, 60, 140], [-215, 16, 70], 3.0); } },
      ],
    },
    reform: {
      title: '催化重整 · 辛烷值工厂', dur: 20,
      beats: [
        { at: 0.2, fn: () => { h.call('info', { idx: '08', title: '石脑油 → 高辛烷值汽油', text: 'Pt-Re 双金属催化剂上环烷烃脱氢芳构化（环己烷 → 苯 + 3H₂）、烷烃异构化，RON 90 → 105。三反三炉串联——脱氢吸热，每段都要再热；副产氢气供养全厂。' }); } },
        { at: 0.8, fn: () => { h.cam([150, 45, -20], [210, 8, -84], 3.0); } },
        { at: 5, fn: () => { h.call('sel', 'r501'); } },
        { at: 9.5, fn: () => { h.call('sel', 'r503'); h.cam([270, 35, -40], [235, 8, -84], 2.6); } },
        { at: 15, fn: () => { h.call('desel'); h.cam([230, 60, -130], [210, 16, -84], 3.0); } },
      ],
    },
    sulfur: {
      title: '硫回收 · 与火炬', dur: 20,
      beats: [
        { at: 0.2, fn: () => { h.call('info', { idx: '09', title: 'Claus 硫回收', text: '2H₂S + SO₂ → 3S↓ + 2H₂O。酸性气按 2:1 配比在氧化铝催化段生成硫磺（回收率 94–97%，尾气加氢后 >99.9%）。尾气与安全泄放气最后经火炬 60 m 高空完全燃烧。' }); } },
        { at: 0.8, fn: () => { h.cam([170, 45, 130], [230, 12, 60], 3.0); } },
        { at: 5, fn: () => { h.call('sel', 'f801'); } },
        { at: 9.5, fn: () => { h.call('sel', 'v801'); h.cam([280, 35, 130], [240, 6, 95], 2.6); } },
        { at: 14, fn: () => { h.call('desel'); h.call('sel', 'flare'); h.cam([170, 70, -90], [255, 50, -154], 3.2); } },
      ],
    },
    blend: {
      title: '调和出厂', dur: 18,
      beats: [
        { at: 0.2, fn: () => { h.call('info', { idx: '10', title: '汽油/柴油调和装车', text: '汽油 = 重整油 + FCC 汽油按 RON 在线调和；柴油按十六烷值调和。国VI：硫 <10 ppm、苯 <1%、烯烃 <18%。密闭鹤管装车，油气回收 ≥95%。' }); } },
        { at: 0.8, fn: () => { h.cam([-60, 70, 320], [-170, 12, 210], 3.2); } },
        { at: 5, fn: () => { h.call('sel', 'v701'); } },
        { at: 9.5, fn: () => { h.call('sel', 'load701'); h.cam([-60, 40, 280], [-40, 8, 212], 2.6); } },
        { at: 14, fn: () => { h.call('desel'); h.cam([430, 320, 620], [0, 40, 20], 3.6); } },
      ],
    },
  };

  let seq = null;
  let tour = { on: false, idx: 0, gap: 0 };
  const listeners = { seq: [], tour: [] };
  const emit = (k, ...a) => listeners[k].forEach((f) => f(...a));

  function startSequence(key, { silent = false } = {}) {
    const def = SEQ_DEFS[key];
    if (!def) return false;
    seq = { key, def, t: 0, applied: new Set(), paused: false, speed: 1 };
    if (!silent) emit('seq', { name: def.title, key, running: true, progress: 0, paused: false });
    h.onSeqStart(key, def.title);
    return true;
  }
  function stopSequence() {
    if (!seq) return;
    const s = seq;
    seq = null;
    emit('seq', { name: s.def.title, key: s.key, running: false, progress: 1, paused: false });
    h.onSeqEnd();
  }
  function seekSequence(frac) {
    if (!seq) return;
    seq.t = clamp01(frac) * seq.def.dur;
    for (let i = 0; i < seq.def.beats.length; i++) {
      const b = seq.def.beats[i];
      if (b.at <= seq.t && !seq.applied.has(i)) { b.fn(); seq.applied.add(i); }
    }
  }

  function update(dt) {
    if (tour.on && !seq) {
      tour.gap -= dt;
      if (tour.gap <= 0) {
        const keys = Object.keys(SEQ_DEFS);
        const k = keys[tour.idx % keys.length];
        tour.idx += 1;
        startSequence(k, { silent: true });
      }
    }
    if (!seq) return null;
    const s = seq;
    if (!s.paused) s.t += dt * s.speed;
    for (let i = 0; i < s.def.beats.length; i++) {
      const b = s.def.beats[i];
      if (b.at <= s.t && !s.applied.has(i)) { s.applied.add(i); b.fn(); }
    }
    const done = s.t >= s.def.dur;
    const info = { name: s.def.title, key: s.key, running: !done, progress: clamp01(s.t / s.def.dur), paused: s.paused, speed: s.speed, t: s.t, dur: s.def.dur };
    h.onPhase(info);
    if (done) {
      stopSequence();
      if (tour.on) tour.gap = 1.6;
    }
    return info;
  }

  function startTour() {
    tour.on = true;
    tour.idx = 0;
    tour.gap = 0.6;
    emit('tour', true);
  }
  function stopTour() {
    tour.on = false;
    emit('tour', false);
  }

  return {
    SEQ_DEFS,
    startSequence,
    stopSequence,
    seekSequence,
    update,
    startTour,
    stopTour,
    get touring() { return tour.on; },
    set speed(v) { if (seq) seq.speed = v; },
    togglePause() { if (seq) seq.paused = !seq.paused; return seq ? seq.paused : false; },
    on(k, f) { listeners[k].push(f); },
  };
}
