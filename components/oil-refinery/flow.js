/**
 * 全厂工艺状态模型（纯状态，不依赖 Three.js）。
 * 同一份状态驱动：流动脉冲、设备读数、火焰强度、2D 原理图、声景。
 *
 * run=false 冷态（所有流线 0）；startup() 触发开车序列——各流线按工艺顺序
 * 依次建立流量（原油→脱盐→蒸馏→下游装置），约 26 s 全厂满负荷。
 */

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const easeInOut = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

/** 开车顺序：streamId → 相对开车开始的建立时刻（秒） */
const START_AT = {
  crudeIn: 0.5, crudeFeed: 2.5, desaltOut: 5, aduFeed: 7.5,
  naphOvh: 9, residFeed: 9, keroDraw: 10, dieselRaw: 10.5,
  vacFeed: 12, vgoToFcc: 14, fccFeed: 14.5, regenAir: 12, flueGas: 14,
  rOil: 15, fccGaso: 16, cokerFeed: 13, cokerA: 14, cokerB: 14.5,
  naphReform: 17, reformA: 18, reformB: 19, reformC: 20,
  h2Net: 21, acidHydro: 18, acidFcc: 17, clausA: 19, clausB: 20,
  sulfurOut: 21, tailGas: 19, fccBlend: 18, dieselOut: 22,
  steamMain: 1, loadGaso: 24, loadDiesel: 24.5,
};

export function createPlantModel() {
  const st = {
    t: 0,
    run: false,
    startupT: -1,          // 开车序列启动时刻；-1 未触发
    themeNight: true,
    // 每流线当前流量 0..1（update 时写入）
    rates: {},
  };

  /** 单元实时读数基线：[温度°C, 压力MPa(g)]，随运行状态小幅波动 */
  const READOUTS = {
    c101: { temp: 130, press: 1.0, label: '电脱盐' },
    f101: { temp: 362, press: 0.35, label: '常压炉' },
    c201: { temp: 124, press: 0.16, label: '常压塔顶' },
    c202: { temp: 3.8, press: -0.096, label: '减压塔(残压 kPa)', kpa: true },
    r301: { temp: 515, press: 0.24, label: '提升管反应' },
    r302: { temp: 685, press: 0.26, label: '再生器' },
    c303: { temp: 128, press: 0.18, label: '分馏塔顶' },
    r401: { temp: 355, press: 7.2, label: '加氢反应' },
    r501: { temp: 492, press: 0.45, label: '重整一反' },
    f801: { temp: 1100, press: 0.12, label: 'Claus 燃烧' },
    v801: { temp: 135, press: 0, label: '液硫池' },
    t701: { temp: 38, press: 0, label: '汽油罐' },
  };

  function update(dt) {
    st.t += dt;
    const el = st.run ? st.t - st.startupT : -1;
    for (const [id, at] of Object.entries(START_AT)) {
      // 开车：每条流线在各自时刻 3 s 内斜坡建立流量；运行后带缓慢周期波动
      let rate = 0;
      if (el >= at) {
        const ramp = clamp((el - at) / 3, 0, 1);
        const wobble = 0.92 + 0.08 * Math.sin(st.t * 0.21 + at * 1.7);
        rate = easeInOut(ramp) * wobble;
      }
      st.rates[id] = rate;
    }
    const s = { t: st.t, run: st.run, startupProgress: st.run ? clamp(el / 26, 0, 1) : 0 };
    for (const [id, r] of Object.entries(st.rates)) s[id] = r;
    // 单元读数
    s.units = {};
    const on = (sid) => st.rates[sid] > 0.35;
    for (const [id, base] of Object.entries(READOUTS)) {
      const active = st.run && (
        (id === 'c101' && on('crudeFeed')) || (id === 'f101' && on('aduFeed')) ||
        (id === 'c201' && on('naphOvh')) || (id === 'c202' && on('vacFeed')) ||
        (id === 'r301' && on('fccFeed')) || (id === 'r302' && on('regenAir')) ||
        (id === 'c303' && on('rOil')) || (id === 'r401' && on('dieselRaw')) ||
        (id === 'r501' && on('reformA')) || (id === 'f801' && on('clausA')) ||
        (id === 'v801' && on('sulfurOut')) || (id === 't701' && on('loadGaso')));
      const wob = active ? Math.sin(st.t * 0.31 + base.temp) * (base.kpa ? 0.25 : base.temp * 0.006) : 0;
      s.units[id] = {
        active,
        label: base.label,
        temp: active ? base.temp + wob : base.kpa ? 101.3 : 24 + Math.sin(st.t * 0.1 + id.length) * 2,
        press: active ? base.press + Math.sin(st.t * 0.17) * base.press * 0.03 : 0,
        kpa: !!base.kpa,
      };
    }
    // 全局状态量
    s.flare = st.run ? clamp(0.35 + 0.3 * Math.sin(st.t * 0.13) + (st.rates.tailGas || 0) * 0.5, 0.15, 1) : 0.12;
    s.regenGlow = clamp((st.rates.regenAir || 0), 0, 1);
    s.furnace = clamp((st.rates.aduFeed || 0) * 0.9 + 0.1, 0, 1);
    s.crudeLevel = st.run ? 0.78 + 0.04 * Math.sin(st.t * 0.05) : 0.42;
    s.throughput = st.run ? (26 + Math.sin(st.t * 0.09) * 0.8) * clamp(st.startupProgress * 1.6, 0, 1) : 0; // ×10⁴ t/a 折算
    return s;
  }

  return {
    update,
    get state() { return this.update(0); },
    /** 开车：全厂从冷态逐步建立流程 */
    startup() {
      if (st.run) return false;
      st.run = true;
      st.startupT = st.t;
      return true;
    },
    /** 停车（演示复位） */
    shutdown() {
      st.run = false;
      for (const k of Object.keys(st.rates)) st.rates[k] = 0;
    },
    /** 演示快进：直接满负荷（巡览专用） */
    prime() {
      st.run = true;
      st.startupT = st.t - 30;
    },
    get running() { return st.run; },
  };
}
