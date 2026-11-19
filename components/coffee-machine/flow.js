/**
 * Dedica EC685 液路/热路纯状态模型。
 * 不依赖 Three.js：同一份状态同时驱动几何动画、指示灯、读数面板，
 * 输入相同则输出相同（可回放、可测试）。
 *
 * 行为真值（来源见 README）：
 * - 官方说明书：三键（B1 单杯 / B3 双杯 / B5 蒸汽）+ 蒸汽/热水旋钮（A11）；
 *   加热中按键灯闪烁、就绪后常亮；萃取可随时按键中止；萃取结束 3 秒内长按可加量。
 * - Hackaday 实测：一个萃取循环 = 泵预浸泡段 + 停顿 + 主泵段；
 *   循环内水温先升到峰值后回落（加热按固定时长/温度关断，非全程加热）。
 * - 泵 15 bar 为标称最大压力；穿过粉层的工作压力按 8–10 bar 推断。
 * - 额外推断了温升速率、流量与奶温曲线，量级对齐官方“约 40 秒预热”“25–30 秒萃取”。
 */

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;

export const SPEC = {
  tankCapacity: 1100,      // ml（官方 1.1 L）
  power: 1300,             // W（官方）
  pumpMaxBar: 15,          // 官方标称
  brewWorkBar: 9,          // 穿粉工作压力（推断）
  preBar: 4,               // 预浸泡压力（推断）
  brewTempC: 90,           // 中档萃取水温（推断，官方有低/中/高三档）
  steamTempC: 135,         // 蒸汽档热块温度（推断）
  ambientC: 24,
  heatTau: 11,             // 加热时间常数 s（推断：约 40 s 达 90 °C）
  coolTau: 80,             // 自然冷却时间常数 s（推断）
  preInfuseT: 2.4,         // 预浸泡泵时长 s（Hackaday 曲线量级）
  pauseT: 2.0,             // 预浸泡后停顿 s
  single: { name: '单杯', targetMl: 30, mainT: 25 },
  double: { name: '双杯', targetMl: 60, mainT: 28 },
  steamRateGs: 3.2,        // 蒸汽流量 g/s（推断）
  milkTarget: 100,         // 打奶量 g
  descaleBrews: 8,         // 触发除垢提醒的萃取次数
};

const PHASES = ['idle', 'preinfuse', 'pause', 'main', 'finish'];

export function createFlowModel(rng = Math.random) {
  const st = {
    power: false,
    mode: 'idle',            // idle | brew | steam | hotwater | descale
    phase: 'idle',           // idle | preinfuse | pause | main | finish
    phaseT: 0,
    brewKind: null,          // 'single' | 'double'
    tempC: SPEC.ambientC,
    heaterOn: false,
    pumpOn: false,
    dial: 0,                 // 0 关 / 0.5 热水 / 1 蒸汽
    pressure: 0,
    flowMls: 0,              // 咖啡出口流量 ml/s
    steamGs: 0,
    cupMl: 0,
    tankMl: 700,
    trayMl: 0,
    milkG: 0,
    milkFroth: 0,
    milkTempC: 6,
    brewCount: 0,
    descaleDue: false,
    readyBlink: 0,           // 加热指示灯闪烁相位
    steamHeating: false,
    steamReady: false,
    lastDripT: 0,
    t: 0,
  };

  const targetVolume = () => (st.brewKind === 'double' ? SPEC.double.targetMl : SPEC.single.targetMl);
  const mainDuration = () => (st.brewKind === 'double' ? SPEC.double.mainT : SPEC.single.mainT);

  function startBrew(kind) {
    if (!st.power || st.mode === 'steam' || st.mode === 'hotwater') return false;
    if (st.tankMl < targetVolume() + 20) return false;
    st.mode = 'brew';
    st.brewKind = kind;
    st.phase = 'preinfuse';
    st.phaseT = 0;
    return true;
  }

  function stopAll() {
    st.mode = 'idle';
    st.phase = 'idle';
    st.phaseT = 0;
    st.pumpOn = false;
    st.pressure = 0;
    st.flowMls = 0;
    st.steamGs = 0;
  }

  /** 每帧推进。dt 秒。返回状态自身（可读快照）。 */
  function update(dt) {
    st.t += dt;
    st.readyBlink = (st.readyBlink + dt) % 1.2;

    /* ---------------- 热路 ---------------- */
    let setpoint = SPEC.ambientC;
    if (st.power && st.mode !== 'steam') setpoint = SPEC.brewTempC;
    if (st.power && (st.steamHeating || st.steamReady)) setpoint = Math.max(setpoint, SPEC.steamTempC);
    const tau = st.power && setpoint > st.tempC ? (st.steamHeating ? 7 : SPEC.heatTau) : SPEC.coolTau;
    // 接近设定点时切断加热（对齐实测“升到峰值即关断”）
    const heaterEff = st.power && st.tempC < setpoint - 1.5;
    st.heaterOn = heaterEff;
    st.tempC += ((setpoint - st.tempC) / tau) * dt * (heaterEff ? 1 : 0.35);
    st.tempC = clamp(st.tempC, SPEC.ambientC, 160);

    // 蒸汽就绪判定
    if (st.power && st.steamHeating && st.tempC >= SPEC.steamTempC - 2) {
      st.steamHeating = false;
      st.steamReady = true;
    }

    /* ---------------- 模式推进 ---------------- */
    const tempOk = st.tempC >= SPEC.brewTempC - 2.5;
    if (st.mode === 'brew') {
      st.phaseT += dt;
      if (st.phase === 'preinfuse') {
        st.pumpOn = true;
        st.pressure = lerp(st.pressure, SPEC.preBar, 1 - Math.exp(-dt / 0.5));
        st.flowMls = tempOk ? 1.8 : 1.2;
        if (st.phaseT >= SPEC.preInfuseT) {
          st.phase = 'pause';
          st.phaseT = 0;
          st.pumpOn = false;
        }
      } else if (st.phase === 'pause') {
        st.pressure = lerp(st.pressure, 0.4, 1 - Math.exp(-dt / 0.4));
        st.flowMls = 0;
        if (st.phaseT >= SPEC.pauseT) {
          st.phase = 'main';
          st.phaseT = 0;
          st.pumpOn = true;
        }
      } else if (st.phase === 'main') {
        st.pressure = lerp(st.pressure, SPEC.brewWorkBar, 1 - Math.exp(-dt / 1.2));
        st.flowMls = tempOk ? targetVolume() / mainDuration() : 1.4;
        if (st.cupMl >= targetVolume()) {
          st.phase = 'finish';
          st.phaseT = 0;
          st.pumpOn = false;
          st.brewCount += 1;
          if (st.brewCount >= SPEC.descaleBrews) st.descaleDue = true;
        }
      } else if (st.phase === 'finish') {
        st.pressure = lerp(st.pressure, 0, 1 - Math.exp(-dt / 0.8));
        st.flowMls = 0;
        // 结束后防滴阀滴漏
        if (st.phaseT < 2.2 && st.trayMl < 40) st.trayMl += dt * 0.7;
        if (st.phaseT > 3) stopAll();
      }
      // 水量守恒：水箱 → 杯
      const used = st.flowMls * dt;
      if (used > 0 && st.tankMl > 0) {
        const real = Math.min(used, st.tankMl);
        st.tankMl -= real;
        st.cupMl += real * 0.94; // 粉层吸附 + 管路残留
        if (st.tankMl <= 0) stopAll();
      }
    } else if (st.mode === 'steam') {
      // 旋钮开度决定蒸汽流量
      const open = clamp((st.dial - 0.35) / 0.65, 0, 1);
      st.steamGs = st.steamReady && st.dial > 0.35 ? SPEC.steamRateGs * open : 0;
      st.pumpOn = false;
      st.pressure = st.steamReady && st.dial > 0.35 ? 1.2 : 0;
      if (st.steamGs > 0) {
        st.tankMl = Math.max(0, st.tankMl - st.steamGs * dt * 0.9);
        // 拉花缸：牛奶升温 + 奶泡增长
        if (st.milkG < SPEC.milkTarget * 1.3) {
          st.milkG = Math.min(SPEC.milkTarget * 1.3, st.milkG + st.steamGs * dt * 0.25);
          st.milkTempC += dt * 2.1;
          st.milkFroth = clamp(st.milkFroth + dt * 0.05 * (open > 0.7 ? 1.4 : 1), 0, 1);
        }
      }
      if (st.tankMl <= 0) stopAll();
    } else if (st.mode === 'hotwater') {
      const open = clamp((st.dial - 0.15) / 0.4, 0, 1);
      st.pumpOn = open > 0.05 && st.tankMl > 5;
      st.pressure = st.pumpOn ? SPEC.preBar : 0;
      st.steamGs = 0;
      st.flowMls = st.pumpOn && tempOk ? 6 * open : 0;
      const used = st.flowMls * dt;
      if (used > 0 && st.tankMl > 0) {
        st.tankMl -= used;
        st.milkG = Math.min(SPEC.milkTarget * 1.3, st.milkG + used); // 演示中热水进拉花缸
        st.milkTempC += dt * 3;
      }
      if (st.dial <= 0.15 || st.tankMl <= 0) stopAll();
    } else {
      st.pumpOn = false;
      st.pressure = lerp(st.pressure, 0, 1 - Math.exp(-dt / 0.6));
      st.flowMls = 0;
      st.steamGs = 0;
    }

    // 待机保温波动（实测循环间温度回落）
    if (st.mode === 'idle' && st.power && !st.steamHeating && !st.steamReady) {
      st.tempC += Math.sin(st.t * 0.5) * 0.002;
    }

    return snapshot();
  }

  function snapshot() {
    return {
      t: st.t,
      power: st.power,
      mode: st.mode,
      phase: st.phase,
      phaseT: st.phaseT,
      brewing: st.mode === 'brew' && (st.phase === 'preinfuse' || st.phase === 'main'),
      preinfusing: st.mode === 'brew' && st.phase === 'preinfuse',
      brewKind: st.brewKind,
      tempC: st.tempC,
      heaterOn: st.heaterOn,
      heating: st.power && st.tempC < (st.steamReady ? SPEC.steamTempC : SPEC.brewTempC) - 2.5,
      steamHeating: st.steamHeating,
      steamReady: st.steamReady,
      pumpOn: st.pumpOn,
      pressure: st.pressure,
      dial: st.dial,
      flowMls: st.flowMls,
      steamGs: st.steamGs,
      cupMl: st.cupMl,
      cupTarget: st.mode === 'brew' ? targetVolume() : 0,
      tankMl: st.tankMl,
      tankPct: st.tankMl / SPEC.tankCapacity,
      trayMl: st.trayMl,
      milkG: st.milkG,
      milkFroth: st.milkFroth,
      milkTempC: st.milkTempC,
      brewCount: st.brewCount,
      descaleDue: st.descaleDue,
      readyBlink: st.readyBlink,
      brewProgress: st.mode === 'brew' && st.phase === 'main' ? clamp(st.cupMl / targetVolume(), 0, 1) : 0,
    };
  }

  /* ---------------- 事件接口 ---------------- */
  return {
    SPEC,
    PHASES,
    update,
    get state() { return snapshot(); },
    pressPower() {
      st.power = !st.power;
      if (!st.power) {
        st.steamHeating = false;
        st.steamReady = false;
        stopAll();
      }
      return st.power;
    },
    pressBrew(kind) {
      if (st.mode === 'brew') { stopAll(); return 'stopped'; }
      return startBrew(kind) ? 'started' : 'rejected';
    },
    pressSteam() {
      if (!st.power) return 'rejected';
      if (st.mode === 'steam') { stopAll(); return 'stopped'; }
      if (st.mode === 'brew') return 'rejected';
      st.mode = 'steam';
      st.phase = 'idle';
      if (!st.steamReady && st.tempC < SPEC.steamTempC - 2) st.steamHeating = true;
      else st.steamReady = true;
      return 'started';
    },
    pressHotwater() {
      if (!st.power) return 'rejected';
      if (st.mode === 'hotwater') { stopAll(); return 'stopped'; }
      if (st.mode === 'brew') return 'rejected';
      st.mode = 'hotwater';
      st.dial = Math.max(st.dial, 0.5);
      return 'started';
    },
    setDial(v) {
      st.dial = clamp(v, 0, 1);
      if (st.mode === 'hotwater' && st.dial <= 0.15) stopAll();
    },
    refuel() { st.tankMl = SPEC.tankCapacity; },
    emptyTray() { st.trayMl = 0; },
    clearDescale() { st.descaleDue = false; st.brewCount = 0; },
    /** 演示快进：开机状态下直接把热块带到萃取温度（导览序列专用，不做物理声明）。 */
    prime() {
      if (!st.power) return false;
      st.tempC = Math.max(st.tempC, SPEC.brewTempC - 0.6);
      return true;
    },
    /** 演示快进：直接进入蒸汽就绪。 */
    primeSteam() {
      if (!st.power) return false;
      st.steamHeating = false;
      st.steamReady = true;
      st.tempC = Math.max(st.tempC, SPEC.steamTempC - 1);
      return true;
    },
    reset() {
      st.power = false;
      st.mode = 'idle';
      st.phase = 'idle';
      st.tempC = SPEC.ambientC;
      st.pumpOn = false;
      st.dial = 0;
      st.pressure = 0;
      st.flowMls = 0;
      st.steamGs = 0;
      st.cupMl = 0;
      st.tankMl = 700;
      st.trayMl = 0;
      st.milkG = 0;
      st.milkFroth = 0;
      st.milkTempC = 6;
      st.brewCount = 0;
      st.descaleDue = false;
      st.steamHeating = false;
      st.steamReady = false;
    },
  };
}
