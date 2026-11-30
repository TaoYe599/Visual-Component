import { MODEL_META, MOVEMENT_LAYOUT } from './data.js';

const TAU = Math.PI * 2;

export function movementStateAt(time) {
  const t = Number.isFinite(time) ? time : 0;
  const gears = {};
  for (const gear of MODEL_META.gearTrain) {
    gears[gear.id] = t * (gear.rpm / 60) * TAU;
  }
  const beat = Math.sin(t * TAU * 4);
  return {
    gears,
    balanceAngle: beat * 4.53,
    hairspringAngle: beat * 0.32,
    hairspringScale: 1 + beat * 0.035,
    palletAngle: Math.sin(t * TAU * 8) * 0.13,
    escapeAngle: -Math.floor(t * 8) * (TAU / 30),
    rotorAngle: Math.sin(t * 0.55) * 1.25 + Math.sin(t * 0.19) * 0.42,
    reverserAngles: [t * 0.35, -t * 0.35],
    hands: {
      hour: -(10 / 12 + 10 / 720 + t / 43200) * TAU,
      minute: -(10 / 60 + t / 3600) * TAU,
      second: -((35 + t) / 60) * TAU,
    },
  };
}

export function validateMovementModel() {
  const checks = [];
  const add = (name, ok, detail) => checks.push({ name, ok, detail });
  const gears = MODEL_META.gearTrain;
  for (let i = 0; i < gears.length - 1; i++) {
    const driver = gears[i];
    const driven = gears[i + 1];
    const expected = -driver.rpm * driver.teeth / driven.pinion;
    add(`${driver.id}→${driven.id} 传动比`, Math.abs(expected - driven.rpm) < 1e-12, `${driver.teeth}/${driven.pinion} · expected ${expected} rpm`);
  }
  const pairs = [
    ['barrel', 'center-wheel'], ['center-wheel', 'third-wheel'], ['third-wheel', 'fourth-wheel'], ['fourth-wheel', 'escape-wheel'],
  ];
  const centerKey = (id) => id.replace('-wheel', '');
  for (const [aId, bId] of pairs) {
    const a = gears.find((gear) => gear.id === aId);
    const b = gears.find((gear) => gear.id === bId);
    const expected = (a.teeth + b.pinion) * MOVEMENT_LAYOUT.module / 2;
    const aKey = centerKey(aId);
    const bKey = centerKey(bId);
    const actual = Math.hypot(
      MOVEMENT_LAYOUT.centers[aKey][0] - MOVEMENT_LAYOUT.centers[bKey][0],
      MOVEMENT_LAYOUT.centers[aKey][1] - MOVEMENT_LAYOUT.centers[bKey][1],
    );
    add(`${aId}↔${bId} 中心距`, Math.abs(actual - expected) < 0.001, `actual ${actual.toFixed(5)} mm · expected ${expected.toFixed(5)} mm`);
  }
  const escape = gears.find((gear) => gear.id === 'escape-wheel');
  const beatsPerHour = Math.abs(escape.rpm) * 60 * escape.teeth * 2;
  add('擒纵频率', beatsPerHour === MODEL_META.frequency, `${beatsPerHour} VPH · ${beatsPerHour / 7200} Hz`);
  const balanceRadius = Math.hypot(...MOVEMENT_LAYOUT.centers.balance);
  add('摆轮包络', balanceRadius + 3.55 <= MODEL_META.movementDiameter / 2, `outer ${(balanceRadius + 3.55).toFixed(3)} mm · movement ${MODEL_META.movementDiameter / 2} mm`);
  return { ok: checks.every((check) => check.ok), checks };
}
