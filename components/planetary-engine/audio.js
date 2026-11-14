/**
 * Procedural adaptive score and sound design for PE-07.
 *
 * There is no audio file: the ambient bed, pre-ignition pulses, ignition impact,
 * sustained engine roar and launch rhythm are all synthesised through Web Audio.
 * Browsers require a user gesture before audio can start, so construction is
 * deliberately lazy and `unlock()` is called from a pointer/key event.
 */
const D = 73.416;
const F = 87.307;
const A = 110;
const C = 130.813;

function noiseBuffer(ctx, seconds, brown = false) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.018 * white) / 1.018;
      data[i] = last * 3.2;
    } else {
      data[i] = white;
    }
  }
  // Smooth the seam so a looping noise bed never ticks.
  const edge = Math.min(1600, Math.floor(length * 0.04));
  for (let i = 0; i < edge; i++) {
    const fade = i / edge;
    data[i] *= fade;
    data[length - 1 - i] *= fade;
  }
  return buffer;
}

function impulseBuffer(ctx, seconds = 3.4) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const decay = Math.pow(1 - i / length, 2.8);
      const white = Math.random() * 2 - 1;
      last = last * 0.92 + white * 0.08;
      data[i] = (white * 0.6 + last * 0.4) * decay;
    }
  }
  return buffer;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export class AudioDirector {
  constructor(volume = 0.62) {
    this.supported = !!(window.AudioContext || window.webkitAudioContext);
    this.volume = clamp(volume, 0, 1);
    this.enabled = true;
    this.ctx = null;
    this.ready = false;
    this.ambientStarted = false;
    this.ambientTimer = 0;
    this.ambientNodes = [];
    this.sequence = null;
    this.sequenceToken = 0;
  }

  async unlock() {
    if (!this.supported) return false;
    try {
      if (!this.ctx) this.build();
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      this.ready = this.ctx.state === 'running';
      if (this.ready && !this.ambientStarted) this.startAmbient();
      return this.ready;
    } catch (error) {
      console.warn('[PE-07 audio] unlock failed', error);
      return false;
    }
  }

  build() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioContextClass({ latencyHint: 'interactive' });
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -16;
    this.compressor.knee.value = 22;
    this.compressor.ratio.value = 3.2;
    this.compressor.attack.value = 0.006;
    this.compressor.release.value = 0.24;
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 512;
    this.levelData = new Float32Array(this.analyser.fftSize);
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = impulseBuffer(ctx);
    this.reverbReturn = ctx.createGain();
    this.reverbReturn.gain.value = 0.3;
    this.reverb.connect(this.reverbReturn);
    this.reverbReturn.connect(this.master);
    this.master.connect(this.compressor);
    this.compressor.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    this.ambientBus = ctx.createGain();
    this.ambientBus.gain.value = 0.0001;
    this.ambientBus.connect(this.master);
    const ambientWet = ctx.createGain();
    ambientWet.gain.value = 0.22;
    this.ambientBus.connect(ambientWet);
    ambientWet.connect(this.reverb);

    this.whiteNoise = noiseBuffer(ctx, 2.6, false);
    this.brownNoise = noiseBuffer(ctx, 4.2, true);

    const now = ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(0, now);
    this.master.gain.linearRampToValueAtTime(this.enabled ? this.volume : 0, now + 0.35);
  }

  setEnabled(enabled) {
    this.enabled = !!enabled;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.setTargetAtTime(enabled ? this.volume : 0, now, 0.12);
  }

  setVolume(value) {
    this.volume = clamp(value, 0, 1);
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.setTargetAtTime(this.enabled ? this.volume : 0, now, 0.08);
  }

  getLevel() {
    if (!this.analyser || !this.ready) return 0;
    this.analyser.getFloatTimeDomainData(this.levelData);
    let sum = 0;
    for (const value of this.levelData) sum += value * value;
    return Math.sqrt(sum / this.levelData.length);
  }

  track(list, node) {
    list.push(node);
    return node;
  }

  startAmbient() {
    if (!this.ctx || this.ambientStarted || !this.enabled) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const nodes = this.ambientNodes;
    const bus = this.ambientBus;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.exponentialRampToValueAtTime(0.68, now + 3.2);

    // A low, slowly breathing D-minor bed.
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 245;
    padFilter.Q.value = 0.7;
    const padGain = ctx.createGain();
    padGain.gain.value = 0.0001;
    padGain.gain.exponentialRampToValueAtTime(0.34, now + 3.6);
    padFilter.connect(padGain);
    padGain.connect(bus);
    this.track(nodes, padFilter);
    this.track(nodes, padGain);

    const droneVoices = [
      { frequency: D / 2, type: 'sine', gain: 0.07, detune: -3 },
      { frequency: D, type: 'triangle', gain: 0.1, detune: 3 },
      { frequency: A, type: 'sine', gain: 0.07, detune: -5 },
      { frequency: F * 2, type: 'triangle', gain: 0.035, detune: 4 },
      { frequency: D * 4, type: 'sine', gain: 0.012, detune: -2 },
    ];
    for (const voice of droneVoices) {
      const osc = ctx.createOscillator();
      osc.type = voice.type;
      osc.frequency.value = voice.frequency;
      osc.detune.value = voice.detune;
      const gain = ctx.createGain();
      gain.gain.value = voice.gain;
      osc.connect(gain);
      gain.connect(padFilter);
      osc.start(now);
      this.track(nodes, osc);
      this.track(nodes, gain);
    }

    const filterLfo = ctx.createOscillator();
    filterLfo.frequency.value = 0.043;
    const filterDepth = ctx.createGain();
    filterDepth.gain.value = 95;
    filterLfo.connect(filterDepth);
    filterDepth.connect(padFilter.frequency);
    filterLfo.start(now);
    this.track(nodes, filterLfo);
    this.track(nodes, filterDepth);

    // Quiet frozen-wind texture.
    const wind = ctx.createBufferSource();
    wind.buffer = this.brownNoise;
    wind.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 390;
    windFilter.Q.value = 0.55;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.016;
    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.061;
    const windDepth = ctx.createGain();
    windDepth.gain.value = 0.008;
    windLfo.connect(windDepth);
    windDepth.connect(windGain.gain);
    wind.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(bus);
    wind.start(now);
    windLfo.start(now);
    this.track(nodes, wind);
    this.track(nodes, windFilter);
    this.track(nodes, windGain);
    this.track(nodes, windLfo);
    this.track(nodes, windDepth);

    // A far-away upper harmonic gives the drone a sense of height.
    const shimmer = ctx.createOscillator();
    shimmer.type = 'sine';
    shimmer.frequency.value = 587.33;
    const shimmerGain = ctx.createGain();
    shimmerGain.gain.value = 0.008;
    const shimmerLfo = ctx.createOscillator();
    shimmerLfo.frequency.value = 0.037;
    const shimmerDepth = ctx.createGain();
    shimmerDepth.gain.value = 0.006;
    shimmerLfo.connect(shimmerDepth);
    shimmerDepth.connect(shimmerGain.gain);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(bus);
    shimmer.start(now);
    shimmerLfo.start(now);
    this.track(nodes, shimmer);
    this.track(nodes, shimmerGain);
    this.track(nodes, shimmerLfo);
    this.track(nodes, shimmerDepth);

    this.ambientStarted = true;
    const bellNotes = [D * 8, F * 8, A * 8, C * 8];
    const ring = () => {
      if (!this.ambientStarted) return;
      const delay = 8800 + Math.random() * 7200;
      this.ambientTimer = window.setTimeout(() => {
        if (this.ctx && this.ambientStarted) this.bell(bellNotes[Math.floor(Math.random() * bellNotes.length)], 0.012);
        ring();
      }, delay);
    };
    this.ambientTimer = window.setTimeout(() => {
      this.bell(F * 4, 0.015);
      ring();
    }, 4200);
  }

  bell(frequency, amount = 0.022) {
    if (!this.ctx || !this.ambientStarted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(amount, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 5.8);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = frequency;
    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.value = frequency * 2.01;
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.value = 0.26;
    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.ambientBus);
    osc.start(now);
    overtone.start(now);
    osc.stop(now + 6);
    overtone.stop(now + 6);
    window.setTimeout(() => {
      gain.disconnect();
      osc.disconnect();
      overtone.disconnect();
      overtoneGain.disconnect();
    }, 6500);
  }

  async startSequence(mode, options = {}) {
    if (!this.supported) return false;
    const ready = await this.unlock();
    if (!ready) return false;
    this.stopSequence(0.16);
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const token = ++this.sequenceToken;
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.exponentialRampToValueAtTime(1.02, now + 0.5);
    bus.connect(this.master);
    const wet = ctx.createGain();
    wet.gain.value = 0.28;
    bus.connect(wet);
    wet.connect(this.reverb);
    const sequence = {
      mode,
      token,
      bus,
      wet,
      nodes: [bus, wet],
      timers: [],
      interval: 0,
      startedAt: now,
      impactAt: options.immediate ? 0 : mode === 'launch' ? 2.2 : 2.7,
    };
    this.sequence = sequence;
    this.ambientBus.gain.setTargetAtTime(0.08, now, 0.8);

    if (options.immediate) {
      this.fireImpact(sequence);
    } else {
      this.buildPrelude(sequence);
      const impactDelay = sequence.impactAt * 1000 - 40;
      sequence.timers.push(window.setTimeout(() => {
        if (this.sequence === sequence) this.fireImpact(sequence);
      }, Math.max(0, impactDelay)));
    }
    return true;
  }

  buildPrelude(seq) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const duration = seq.impactAt;
    const nodes = seq.nodes;

    const rumble = ctx.createBufferSource();
    rumble.buffer = this.brownNoise;
    rumble.loop = true;
    const rumbleFilter = ctx.createBiquadFilter();
    rumbleFilter.type = 'lowpass';
    rumbleFilter.frequency.setValueAtTime(62, now);
    rumbleFilter.frequency.exponentialRampToValueAtTime(125, now + duration);
    rumbleFilter.Q.value = 1.1;
    const rumbleGain = ctx.createGain();
    rumbleGain.gain.setValueAtTime(0.0001, now);
    rumbleGain.gain.exponentialRampToValueAtTime(0.082, now + 0.55);
    rumble.connect(rumbleFilter);
    rumbleFilter.connect(rumbleGain);
    rumbleGain.connect(seq.bus);
    rumble.start(now);
    this.track(nodes, rumble);
    this.track(nodes, rumbleFilter);
    this.track(nodes, rumbleGain);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(32, now);
    sub.frequency.linearRampToValueAtTime(43, now + duration);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.exponentialRampToValueAtTime(0.042, now + duration * 0.8);
    sub.connect(subGain);
    subGain.connect(seq.bus);
    sub.start(now);
    sub.stop(now + duration + 0.2);
    this.track(nodes, sub);
    this.track(nodes, subGain);

    const riser = ctx.createOscillator();
    riser.type = 'sawtooth';
    riser.frequency.setValueAtTime(46, now);
    riser.frequency.exponentialRampToValueAtTime(92, now + duration);
    const riserFilter = ctx.createBiquadFilter();
    riserFilter.type = 'lowpass';
    riserFilter.frequency.setValueAtTime(130, now);
    riserFilter.frequency.exponentialRampToValueAtTime(980, now + duration);
    riserFilter.Q.value = 0.7;
    const riserGain = ctx.createGain();
    riserGain.gain.setValueAtTime(0.0001, now);
    riserGain.gain.exponentialRampToValueAtTime(0.032, now + duration);
    riser.connect(riserFilter);
    riserFilter.connect(riserGain);
    riserGain.connect(seq.bus);
    riser.start(now);
    riser.stop(now + duration + 0.1);
    this.track(nodes, riser);
    this.track(nodes, riserFilter);
    this.track(nodes, riserGain);

    // A low harmonic bed gives the countdown scale beneath the beeps.
    const preludePad = ctx.createBiquadFilter();
    preludePad.type = 'lowpass';
    preludePad.frequency.value = 320;
    preludePad.Q.value = 0.6;
    const preludePadGain = ctx.createGain();
    preludePadGain.gain.setValueAtTime(0.0001, now);
    preludePadGain.gain.exponentialRampToValueAtTime(0.24, now + duration * 0.88);
    preludePad.connect(preludePadGain);
    preludePadGain.connect(seq.bus);
    this.track(nodes, preludePad);
    this.track(nodes, preludePadGain);
    for (const [frequency, amount] of [[D, 0.03], [F, 0.02], [A, 0.018]]) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = frequency;
      osc.detune.value = (Math.random() - 0.5) * 5;
      const gain = ctx.createGain();
      gain.gain.value = amount;
      osc.connect(gain);
      gain.connect(preludePad);
      osc.start(now);
      this.track(nodes, osc);
      this.track(nodes, gain);
    }

    const hiss = ctx.createBufferSource();
    hiss.buffer = this.whiteNoise;
    hiss.loop = true;
    const hissFilter = ctx.createBiquadFilter();
    hissFilter.type = 'bandpass';
    hissFilter.frequency.setValueAtTime(900, now);
    hissFilter.frequency.exponentialRampToValueAtTime(3600, now + duration);
    hissFilter.Q.value = 0.9;
    const hissGain = ctx.createGain();
    hissGain.gain.setValueAtTime(0.0001, now);
    hissGain.gain.exponentialRampToValueAtTime(0.018, now + duration);
    hiss.connect(hissFilter);
    hissFilter.connect(hissGain);
    hissGain.connect(seq.bus);
    hiss.start(now);
    this.track(nodes, hiss);
    this.track(nodes, hissFilter);
    this.track(nodes, hissGain);

    const beepTimes = seq.mode === 'launch' ? [0.35, 1.05, 1.72, 2.02] : [0.55, 1.4, 2.22];
    const beepNotes = seq.mode === 'launch' ? [430, 526, 660, 880] : [392, 466, 698];
    beepTimes.forEach((offset, index) => {
      this.scheduleBeep(seq, now + offset, beepNotes[index], index === beepTimes.length - 1 ? 0.045 : 0.024);
    });

    this.mechanicalStart(seq, now);
  }

  scheduleBeep(seq, when, frequency, amount) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = frequency;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(amount, when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.14);
    osc.connect(gain);
    gain.connect(seq.bus);
    osc.start(when);
    osc.stop(when + 0.18);
    this.track(seq.nodes, osc);
    this.track(seq.nodes, gain);
  }

  mechanicalStart(seq, when) {
    const ctx = this.ctx;
    const noise = ctx.createBufferSource();
    noise.buffer = this.whiteNoise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1120;
    filter.Q.value = 1.4;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(0.022, when + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.22);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(seq.bus);
    noise.start(when);
    noise.stop(when + 0.24);
    this.track(seq.nodes, noise);
    this.track(seq.nodes, filter);
    this.track(seq.nodes, gain);
  }

  fireImpact(seq) {
    if (!this.ctx || this.sequence !== seq) return;
    const ctx = this.ctx;
    const now = ctx.currentTime + 0.015;
    const heavy = seq.mode === 'launch' ? 1.28 : 1;
    const nodes = seq.nodes;

    const boom = ctx.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(58, now);
    boom.frequency.exponentialRampToValueAtTime(24, now + 1.9);
    const boomGain = ctx.createGain();
    boomGain.gain.setValueAtTime(0.0001, now);
    boomGain.gain.exponentialRampToValueAtTime(0.42 * heavy, now + 0.028);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.75);
    boom.connect(boomGain);
    boomGain.connect(seq.bus);
    boom.start(now);
    boom.stop(now + 3);
    this.track(nodes, boom);
    this.track(nodes, boomGain);

    const burst = ctx.createBufferSource();
    burst.buffer = this.whiteNoise;
    const burstFilter = ctx.createBiquadFilter();
    burstFilter.type = 'lowpass';
    burstFilter.frequency.setValueAtTime(1700, now);
    burstFilter.frequency.exponentialRampToValueAtTime(95, now + 2.4);
    burstFilter.Q.value = 0.65;
    const burstGain = ctx.createGain();
    burstGain.gain.setValueAtTime(0.0001, now);
    burstGain.gain.exponentialRampToValueAtTime(0.25 * heavy, now + 0.018);
    burstGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
    burst.connect(burstFilter);
    burstFilter.connect(burstGain);
    burstGain.connect(seq.bus);
    burst.start(now);
    burst.stop(now + 3);
    this.track(nodes, burst);
    this.track(nodes, burstFilter);
    this.track(nodes, burstGain);

    // A dark D-minor pad blooms under the mechanical impact.
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(270, now);
    padFilter.frequency.linearRampToValueAtTime(680, now + 6.5);
    padFilter.Q.value = 0.8;
    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, now);
    padGain.gain.exponentialRampToValueAtTime(0.52, now + 2.8);
    padFilter.connect(padGain);
    padGain.connect(seq.bus);
    this.track(nodes, padFilter);
    this.track(nodes, padGain);

    const chord = seq.mode === 'launch'
      ? [D / 2, D, F, A, C, D * 2]
      : [D, F, A, C, D * 2];
    chord.forEach((frequency, index) => {
      const osc = ctx.createOscillator();
      osc.type = index % 3 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.value = frequency;
      osc.detune.value = (index - chord.length / 2) * 2.4;
      const gain = ctx.createGain();
      gain.gain.value = 0.021 / Math.sqrt(index + 1);
      osc.connect(gain);
      gain.connect(padFilter);
      osc.start(now);
      this.track(nodes, osc);
      this.track(nodes, gain);
    });

    const padLfo = ctx.createOscillator();
    padLfo.frequency.value = 0.063;
    const padDepth = ctx.createGain();
    padDepth.gain.value = 95;
    padLfo.connect(padDepth);
    padDepth.connect(padFilter.frequency);
    padLfo.start(now);
    this.track(nodes, padLfo);
    this.track(nodes, padDepth);

    for (const [frequency, amount] of [[D * 4, 0.024], [A * 4, 0.018], [F * 8, 0.009]]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(amount * heavy, now + 2.2);
      osc.connect(gain);
      gain.connect(seq.bus);
      osc.start(now);
      this.track(nodes, osc);
      this.track(nodes, gain);
    }

    const roar = ctx.createBufferSource();
    roar.buffer = this.brownNoise;
    roar.loop = true;
    const roarFilter = ctx.createBiquadFilter();
    roarFilter.type = 'lowpass';
    roarFilter.frequency.value = 260;
    const roarGain = ctx.createGain();
    roarGain.gain.setValueAtTime(0.0001, now);
    roarGain.gain.exponentialRampToValueAtTime(0.068 * heavy, now + 1.8);
    roar.connect(roarFilter);
    roarFilter.connect(roarGain);
    roarGain.connect(seq.bus);
    roar.start(now);
    this.track(nodes, roar);
    this.track(nodes, roarFilter);
    this.track(nodes, roarGain);

    this.schedulePulseLoop(seq);
    this.horn(seq, now + 0.15);
  }

  horn(seq, when) {
    const ctx = this.ctx;
    const frequencies = [D, A * 1.5, F * 2];
    frequencies.forEach((frequency, index) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = frequency;
      osc.detune.value = -8 + index * 8;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(240, when);
      filter.frequency.linearRampToValueAtTime(760, when + 1.4);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(0.013, when + 0.8);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 4.8);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(seq.bus);
      osc.start(when);
      osc.stop(when + 5);
      this.track(seq.nodes, osc);
      this.track(seq.nodes, filter);
      this.track(seq.nodes, gain);
    });
  }

  schedulePulseLoop(seq) {
    const interval = seq.mode === 'launch' ? 940 : 1360;
    let tick = 0;
    const pulse = () => {
      if (this.sequence !== seq) return;
      const now = this.ctx.currentTime + 0.02;
      const heavy = tick % 2 === 0 ? 1 : 0.62;
      const low = this.ctx.createOscillator();
      low.type = 'sine';
      low.frequency.setValueAtTime(52, now);
      low.frequency.exponentialRampToValueAtTime(30, now + 0.27);
      const lowGain = this.ctx.createGain();
      lowGain.gain.setValueAtTime(0.0001, now);
      lowGain.gain.exponentialRampToValueAtTime(0.075 * heavy, now + 0.012);
      lowGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      low.connect(lowGain);
      lowGain.connect(seq.bus);
      low.start(now);
      low.stop(now + 0.46);
      this.track(seq.nodes, low);
      this.track(seq.nodes, lowGain);
      if (tick % 4 === 2) {
        const clang = this.ctx.createOscillator();
        clang.type = 'triangle';
        clang.frequency.value = 620;
        const clangGain = this.ctx.createGain();
        clangGain.gain.setValueAtTime(0.0001, now + 0.03);
        clangGain.gain.exponentialRampToValueAtTime(0.012, now + 0.045);
        clangGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
        clang.connect(clangGain);
        clangGain.connect(seq.bus);
        clang.start(now + 0.03);
        clang.stop(now + 0.9);
        this.track(seq.nodes, clang);
        this.track(seq.nodes, clangGain);
      }
      tick++;
    };
    pulse();
    seq.interval = window.setInterval(pulse, interval);
  }

  stopSequence(fade = 1) {
    const seq = this.sequence;
    if (!seq || !this.ctx) return;
    this.sequence = null;
    for (const timer of seq.timers) window.clearTimeout(timer);
    window.clearInterval(seq.interval);
    const now = this.ctx.currentTime;
    const end = now + Math.max(0.08, fade);
    seq.bus.gain.cancelScheduledValues(now);
    seq.bus.gain.setValueAtTime(Math.max(0.0001, seq.bus.gain.value), now);
    seq.bus.gain.exponentialRampToValueAtTime(0.0001, end);
    window.setTimeout(() => {
      for (const node of seq.nodes) {
        try {
          node.stop?.(end);
        } catch {
          // Already stopped / never started sources are safe to ignore.
        }
        try {
          node.disconnect?.();
        } catch {
          // Disconnected nodes are safe to ignore.
        }
      }
    }, (fade + 0.3) * 1000);
    this.ambientBus?.gain.setTargetAtTime(0.68, now + 0.2, 0.9);
  }

  dispose() {
    this.stopSequence(0.1);
    window.clearTimeout(this.ambientTimer);
    this.ambientStarted = false;
    if (this.ctx) this.ctx.close();
    this.ctx = null;
    this.ready = false;
    this.ambientNodes.length = 0;
  }
}
