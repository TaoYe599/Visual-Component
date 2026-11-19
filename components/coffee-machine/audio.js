/**
 * WebAudio 实时合成音效（无任何外部音频文件）。
 * 声部与 flow.js 状态一一对应：
 * - 泵：ULKA 振动泵的机械嗡鸣（50/100 Hz 锯齿 + 25 Hz 幅度调制）
 * - 蒸汽：带通噪声嘶声，音量随蒸汽流量
 * - 水流：低通噪声 + 频率摆动（汩汩声），音量随咖啡流量
 * - 加热：100 Hz 微弱电流 hum，加热元件导通时出现
 * - 按键：短促蜂鸣（跟随真实软触键）
 * 浏览器自动播放策略：首次用户手势后 ensure() 才启动。
 */
export function createAudioEngine() {
  let ctx = null;
  let master = null;
  let muted = false;
  let volume = 0.75;
  const g = {}; // 声部增益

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

    // 公共噪声缓冲
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buf;
    noiseSrc.loop = true;
    noiseSrc.start();

    // —— 泵：50/100 Hz 锯齿 + 幅度调制 → 低通
    g.pump = ctx.createGain();
    g.pump.gain.value = 0;
    const pumpLp = ctx.createBiquadFilter();
    pumpLp.type = 'lowpass';
    pumpLp.frequency.value = 1100;
    pumpLp.Q.value = 0.7;
    g.pump.connect(pumpLp);
    pumpLp.connect(master);
    for (const [freq, det] of [[50, 0], [100.5, 3]]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = freq;
      o.detune.value = det;
      const og = ctx.createGain();
      og.gain.value = freq === 50 ? 0.55 : 0.3;
      o.connect(og);
      og.connect(g.pump);
      o.start();
    }
    // 幅度调制（振动泵的脉动感）
    const am = ctx.createOscillator();
    am.frequency.value = 25;
    const amGain = ctx.createGain();
    amGain.gain.value = 0.35;
    am.connect(amGain);
    amGain.connect(g.pump.gain);
    am.start();

    // —— 蒸汽：带通噪声
    g.steam = ctx.createGain();
    g.steam.gain.value = 0;
    const steamBp = ctx.createBiquadFilter();
    steamBp.type = 'bandpass';
    steamBp.frequency.value = 2600;
    steamBp.Q.value = 0.6;
    const steamHp = ctx.createBiquadFilter();
    steamHp.type = 'highpass';
    steamHp.frequency.value = 900;
    noiseSrc.connect(steamBp);
    steamBp.connect(steamHp);
    steamHp.connect(g.steam);
    g.steam.connect(master);

    // —— 水流：低通噪声 + 频率摆动
    g.water = ctx.createGain();
    g.water.gain.value = 0;
    const waterLp = ctx.createBiquadFilter();
    waterLp.type = 'lowpass';
    waterLp.frequency.value = 520;
    waterLp.Q.value = 2.2;
    noiseSrc.connect(waterLp);
    waterLp.connect(g.water);
    g.water.connect(master);
    const wobble = ctx.createOscillator();
    wobble.frequency.value = 6.5;
    const wobbleGain = ctx.createGain();
    wobbleGain.gain.value = 180;
    wobble.connect(wobbleGain);
    wobbleGain.connect(waterLp.frequency);
    wobble.start();

    // —— 磨豆机：高频噪声 + 电机锯齿
    g.grind = ctx.createGain();
    g.grind.gain.value = 0;
    const grindBp = ctx.createBiquadFilter();
    grindBp.type = 'bandpass';
    grindBp.frequency.value = 3400;
    grindBp.Q.value = 1.1;
    noiseSrc.connect(grindBp);
    grindBp.connect(g.grind);
    g.grind.connect(master);
    const grindOsc = ctx.createOscillator();
    grindOsc.type = 'sawtooth';
    grindOsc.frequency.value = 88;
    const grindOscG = ctx.createGain();
    grindOscG.gain.value = 0.18;
    grindOsc.connect(grindOscG);
    grindOscG.connect(g.grind);
    grindOsc.start();

    // —— 加热 hum：100 Hz 三角波
    g.heat = ctx.createGain();
    g.heat.gain.value = 0;
    const hum = ctx.createOscillator();
    hum.type = 'triangle';
    hum.frequency.value = 100;
    const humLp = ctx.createBiquadFilter();
    humLp.type = 'lowpass';
    humLp.frequency.value = 300;
    hum.connect(humLp);
    humLp.connect(g.heat);
    g.heat.connect(master);
    hum.start();

    applyMaster();
    return true;
  }

  const now = () => (ctx ? ctx.currentTime : 0);
  const ramp = (param, v, tc = 0.09) => param.setTargetAtTime(v, now(), tc);

  function applyMaster() {
    if (!master) return;
    ramp(master.gain, muted ? 0 : volume, 0.05);
  }

  /** 每帧随 flow 状态驱动各声部（extra.grinding：磨豆机道具）。 */
  function update(s, extra = {}) {
    if (!ctx) return;
    ramp(g.pump.gain, s.pumpOn ? 0.10 + 0.05 * Math.min(1, s.pressure / 15) : 0, 0.06);
    ramp(g.steam.gain, Math.min(1, s.steamGs / 3.2) * 0.16, 0.12);
    ramp(g.water.gain, Math.min(1, s.flowMls / 3) * 0.09, 0.1);
    ramp(g.heat.gain, s.heaterOn ? 0.018 : 0, 0.4);
    ramp(g.grind.gain, extra.grinding ? 0.13 : 0, 0.09);
  }

  /** 软触键蜂鸣。 */
  function click(freq = 1650) {
    if (!ctx || muted) return;
    const t = now();
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * 0.6, t + 0.07);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.12, t);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    o.connect(og);
    og.connect(master);
    o.start(t);
    o.stop(t + 0.1);
  }

  return {
    ensure,
    update,
    click,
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
