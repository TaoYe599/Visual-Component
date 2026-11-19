/**
 * WebAudio 全程序化合成声景（无任何外部音频文件）。
 * 声部与 flow.js 状态一一对应：
 * - 厂区底噪：深棕噪声低通（大型工厂持续嗡鸣）
 * - 泵区：50/100 Hz 锯齿 + 25 Hz 幅度调制（原油泵运行）
 * - 火炬：低频噪声轰鸣 + 缓慢起伏（连续燃烧）
 * - 加热炉：带通火焰噪声 + 随机爆裂感
 * - 再生器主风：宽频气流声（风量随再生流量）
 * - 蒸汽泄放：高频带通嘶声（开车阶段出现）
 * - 交互提示音 / 巡览提示音
 * 浏览器自动播放策略：首次用户手势后 ensure() 才启动。
 */
export function createAudioEngine() {
  let ctx = null;
  let master = null;
  let muted = false;
  let volume = 0.75;
  const g = {};

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
    } catch (e) {
      return false;
    }
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // 公共噪声缓冲（2 s 白噪声，循环）
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    noise.start();

    const bp = (type, freq, q = 0.7) => {
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      return f;
    };

    // —— 厂区底噪
    g.amb = ctx.createGain();
    g.amb.gain.value = 0;
    const ambLp = bp('lowpass', 140, 0.5);
    noise.connect(ambLp);
    ambLp.connect(g.amb);
    g.amb.connect(master);

    // —— 泵区
    g.pump = ctx.createGain();
    g.pump.gain.value = 0;
    const pumpLp = bp('lowpass', 900, 0.8);
    g.pump.connect(pumpLp);
    pumpLp.connect(master);
    for (const [freq, det, k] of [[50, 0, 0.5], [100.7, 4, 0.28]]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = freq;
      o.detune.value = det;
      const og = ctx.createGain();
      og.gain.value = k;
      o.connect(og);
      og.connect(g.pump);
      o.start();
    }
    const am = ctx.createOscillator();
    am.frequency.value = 25;
    const amGain = ctx.createGain();
    amGain.gain.value = 0.3;
    am.connect(amGain);
    amGain.connect(g.pump.gain);
    am.start();

    // —— 火炬轰鸣
    g.flare = ctx.createGain();
    g.flare.gain.value = 0;
    const flareLp = bp('lowpass', 420, 1.4);
    noise.connect(flareLp);
    flareLp.connect(g.flare);
    g.flare.connect(master);
    const flareLfo = ctx.createOscillator();
    flareLfo.frequency.value = 0.4;
    const flareLfoG = ctx.createGain();
    flareLfoG.gain.value = 120;
    flareLfo.connect(flareLfoG);
    flareLfoG.connect(flareLp.frequency);
    flareLfo.start();

    // —— 加热炉火焰
    g.fire = ctx.createGain();
    g.fire.gain.value = 0;
    const fireBp = bp('bandpass', 760, 1.0);
    noise.connect(fireBp);
    fireBp.connect(g.fire);
    g.fire.connect(master);

    // —— 再生器主风
    g.air = ctx.createGain();
    g.air.gain.value = 0;
    const airBp = bp('bandpass', 1900, 0.5);
    noise.connect(airBp);
    airBp.connect(g.air);
    g.air.connect(master);

    // —— 蒸汽嘶声
    g.steam = ctx.createGain();
    g.steam.gain.value = 0;
    const steamHp = bp('highpass', 2600, 0.6);
    noise.connect(steamHp);
    steamHp.connect(g.steam);
    g.steam.connect(master);

    applyMaster();
    return true;
  }

  const now = () => (ctx ? ctx.currentTime : 0);
  const ramp = (param, v, tc = 0.09) => param.setTargetAtTime(v, now(), tc);
  function applyMaster() {
    if (master) ramp(master.gain, muted ? 0 : volume, 0.05);
  }

  /** 每帧随 flow 状态驱动声部。 */
  function update(s) {
    if (!ctx) return;
    const run = s.run ? 1 : 0;
    ramp(g.amb.gain, 0.05 * run + 0.012, 0.5);
    ramp(g.pump.gain, Math.min(1, s.crudeFeed || 0) * 0.085 * run, 0.12);
    ramp(g.flare.gain, (0.05 + (s.flare || 0) * 0.1) * run, 0.2);
    ramp(g.fire.gain, (s.furnace || 0) * 0.075 * run, 0.18);
    ramp(g.air.gain, (s.regenGlow || 0) * 0.06 * run, 0.2);
    ramp(g.steam.gain, (s.steamMain || 0) * 0.02 * run, 0.3);
  }

  /** 短提示音（点击/巡览节拍）。 */
  function click(freq = 1500, ms = 90) {
    if (!ctx || muted) return;
    const t = now();
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * 0.62, t + ms / 1000);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.1, t);
    og.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000 + 0.02);
    o.connect(og);
    og.connect(master);
    o.start(t);
    o.stop(t + ms / 1000 + 0.05);
  }

  /** 巡览节拍低音提示。 */
  function beat() {
    if (!ctx || muted) return;
    const t = now();
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(392, t);
    o.frequency.setValueAtTime(523, t + 0.12);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.08, t);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    o.connect(og);
    og.connect(master);
    o.start(t);
    o.stop(t + 0.45);
  }

  return {
    ensure,
    update,
    click,
    beat,
    toggleMute() {
      muted = !muted;
      applyMaster();
      return !muted;
    },
    setVolume(v) {
      volume = Math.max(0, Math.min(1, v));
      applyMaster();
    },
    get on() {
      return !muted;
    },
  };
}
