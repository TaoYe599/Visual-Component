/**
 * 演示导览层（对齐 teardown 参考例的 auto tour 概念）：
 * - 演示序列（萃取 / 打奶 / 液路 / 拆解）：每段是带时间轴的动作脚本
 *   （镜头编排 + 真实 DOM 点击驱动模拟），支持播放/暂停/进度/倍速；
 * - 自动导览：闲置时虚拟光标接管页面，把序列挨个演一遍并循环；
 *   任何真实输入立即接管，闲置 35 s 后自动恢复。
 * 序列动作通过回调注入（cam / click / flow / ui），本文件不碰 Three.js。
 */

const clamp01 = (x) => Math.min(1, Math.max(0, x));

export function createTour(hooks) {
  const h = {
    cam: () => {},             // cam(pos, target, dur)
    click: () => {},           // click(selector) → 返回是否命中
    call: () => {},            // call(fn) 直接执行（flow/ui 操作）
    flow: () => null,          // flow.state 快照
    onSeqStart: () => {},      // 序列开始（UI 高亮/操作栏标题）
    onSeqEnd: () => {},
    onPhase: () => {},         // 每帧阶段文本
    ...hooks,
  };

  /* ---------------- 序列脚本 ---------------- */
  // 每拍：{ at, fn }；at 秒。相机拍由 seq 相对时间驱动。
  const SEQ_DEFS = {
    espresso: {
      title: '从磨豆开始', dur: 56,
      beats: [
        { at: 0.2, fn: () => { h.cam([-380, 260, 700], [-80, 120, 90], 2.2); } },
        { at: 2.0, fn: () => { h.call('pfOut'); } },
        { at: 4.4, fn: () => { h.cam([-320, 170, 430], [-150, 82, 105], 2.0); } },
        { at: 5.6, fn: () => { h.call('grindOn'); } },
        { at: 10.2, fn: () => { h.call('grindOff'); } },
        { at: 10.8, fn: () => { h.cam([-330, 130, 390], [-150, 72, 102], 1.6); } },
        { at: 11.8, fn: () => { h.call('tampDown'); } },
        { at: 13.6, fn: () => { h.call('tampUp'); } },
        { at: 15.0, fn: () => { h.call('pfIn'); } },
        { at: 17.6, fn: () => { h.cam([380, 290, 720], [0, 170, 40], 2.2); } },
        { at: 18.8, fn: () => { if (!h.flow().power) h.click('[data-sim="power"]'); } },
        { at: 19.6, fn: () => { h.call('prime'); } },
        { at: 20.6, fn: () => { h.click('[data-sim="single"]'); } },
        { at: 22.2, fn: () => { h.cam([330, 195, 530], [0, 116, 100], 2.2); } },
        { at: 31.0, fn: () => { h.cam([400, 220, 580], [0, 112, 80], 3.0); } },
        { at: 40.0, fn: () => { h.cam([330, 180, 470], [0, 100, 108], 2.4); } },
        { at: 51.0, fn: () => { h.cam([560, 330, 800], [0, 150, 0], 2.4); } },
      ],
    },
    brew: {
      title: '萃取一杯', dur: 36,
      beats: [
        { at: 0.2, fn: () => { h.cam([560, 330, 800], [0, 150, 0], 1.6); } },
        { at: 1.4, fn: () => { if (!h.flow().power) h.click('[data-sim="power"]'); } },
        { at: 2.2, fn: () => { h.call('prime'); } },
        { at: 3.4, fn: () => { h.cam([330, 300, 640], [-14, 258, 88], 1.4); } },        // 看按键灯
        { at: 5.6, fn: () => { h.cam([430, 230, 660], [0, 160, 60], 1.6); } },
        { at: 6.8, fn: () => { h.click('[data-sim="single"]'); } },                     // B1
        { at: 8.2, fn: () => { h.cam([280, 170, 500], [0, 112, 100], 2.2); } },         // 预浸泡特写
        { at: 14.5, fn: () => { h.cam([210, 140, 470], [0, 96, 110], 2.4); } },         // 主萃取特写
        { at: 23, fn: () => { h.cam([420, 200, 620], [0, 120, 60], 3.0); } },           // 拉开看整机
        { at: 31, fn: () => { h.cam([560, 330, 800], [0, 150, 0], 2.4); } },
      ],
    },
    steam: {
      title: '蒸汽打奶', dur: 20,
      beats: [
        { at: 0.2, fn: () => { if (!h.flow().power) { h.click('[data-sim="power"]'); h.call('prime'); } } },
        { at: 1.0, fn: () => { h.cam([640, 300, 420], [60, 190, 20], 1.8); } },         // 移向蒸汽侧
        { at: 2.2, fn: () => { h.click('[data-sim="steam"]'); h.call('primeSteam'); } },
        { at: 3.6, fn: () => { h.cam([720, 240, 330], [80, 150, 45], 2.0); } },         // 蒸汽棒特写
        { at: 5.0, fn: () => { h.call('dial', 0.95); } },                               // 全开蒸汽
        { at: 6.2, fn: () => { h.cam([700, 170, 380], [85, 80, 70], 2.2); } },          // 拉花缸
        { at: 14, fn: () => { h.call('dial', 0); } },
        { at: 15.2, fn: () => { h.click('[data-sim="steam"]'); } },
        { at: 16, fn: () => { h.cam([560, 330, 800], [0, 150, 0], 2.0); } },
      ],
    },
    flow: {
      title: '液路原理', dur: 18,
      beats: [
        { at: 0.2, fn: () => { if (!h.flow().power) { h.click('[data-sim="power"]'); h.call('prime'); } } },
        { at: 0.8, fn: () => { h.cam([500, 340, 780], [0, 148, -8], 1.8); } },
        { at: 1.6, fn: () => { h.call('flowOn'); } },
        { at: 3.0, fn: () => { h.click('[data-sim="single"]'); } },                     // 让水路亮起来
        { at: 4.4, fn: () => { h.cam([380, 300, 700], [0, 150, -10], 2.4); } },
        { at: 9.0, fn: () => { h.cam([430, 260, 560], [-10, 160, 0], 2.4); } },
        { at: 14.6, fn: () => { h.click('[data-sim="single"]'); h.call('flowOff'); } },
        { at: 15.6, fn: () => { h.cam([560, 330, 800], [0, 150, 0], 1.8); } },
      ],
    },
    explode: {
      title: '全拆解', dur: 17,
      beats: [
        { at: 0.2, fn: () => { h.cam([760, 430, 900], [0, 140, 0], 2.0); } },
        { at: 1.6, fn: () => { h.call('explodeOn'); } },
        { at: 2.6, fn: () => { h.cam([700, 460, 820], [0, 150, -10], 3.2); } },
        { at: 7.5, fn: () => { h.cam([820, 300, 700], [0, 150, 0], 3.0); } },
        { at: 12, fn: () => { h.call('explodeOff'); } },
        { at: 13.4, fn: () => { h.cam([560, 330, 800], [0, 150, 0], 2.0); } },
      ],
    },
  };

  /* ---------------- 播放器 ---------------- */
  let seq = null;            // { key, def, t, applied:Set, paused, speed }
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
    // 重放已越过但未应用的拍（快进模拟状态），相机拍直接跳
    for (let i = 0; i < seq.def.beats.length; i++) {
      const b = seq.def.beats[i];
      if (b.at <= seq.t && !seq.applied.has(i)) { b.fn(); seq.applied.add(i); }
    }
  }

  function update(dt) {
    // 自动导览调度
    if (tour.on) {
      if (!seq) {
        tour.gap -= dt;
        if (tour.gap <= 0) {
          const keys = ['espresso', 'steam', 'flow', 'explode'];
          const k = keys[tour.idx % keys.length];
          tour.idx += 1;
          startSequence(k, { silent: true });
        }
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
      if (tour.on) tour.gap = 2.2;
    }
    return info;
  }

  /* ---------------- 自动导览 ---------------- */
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
