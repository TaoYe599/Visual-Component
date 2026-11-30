import test from 'node:test';
import assert from 'node:assert/strict';
import { MODEL_META, PART_DEFS } from './data.js';
import { movementStateAt, validateMovementModel } from './movement.js';

const TAU = Math.PI * 2;

test('part registry is complete and deterministic', () => {
  const ids = PART_DEFS.map((part) => part.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.length, 80);
  assert.equal(PART_DEFS.filter((part) => part.fastener).length, 25);
  for (const part of PART_DEFS) {
    assert.equal(part.pos.length, 3);
    assert.equal(part.explode.length, 3);
    assert.ok([...part.pos, ...part.explode].every(Number.isFinite));
    assert.ok(part.tier >= 0 && part.tier <= 4);
  }
});

test('gear ratios, center distances and escapement frequency are consistent', () => {
  const result = validateMovementModel();
  assert.equal(result.ok, true, JSON.stringify(result.checks, null, 2));
  assert.equal(result.checks.length, 10);
});

test('movement state is pure and repeatable', () => {
  const a = movementStateAt(12.345);
  const b = movementStateAt(12.345);
  assert.deepEqual(a, b);
  assert.ok(Object.values(a.gears).every(Number.isFinite));
  assert.ok(Object.values(a.hands).every(Number.isFinite));
});

test('balance and pallet follow the 4 Hz / 8 Hz beat model', () => {
  const start = movementStateAt(0);
  const quarter = movementStateAt(0.25);
  const halfBeat = movementStateAt(0.0625);
  assert.ok(Math.abs(start.balanceAngle) < 1e-12);
  assert.ok(Math.abs(quarter.balanceAngle) < 1e-12);
  assert.ok(Math.abs(halfBeat.palletAngle) < 1e-12);
  assert.notEqual(start.palletAngle, movementStateAt(0.125).palletAngle);
});

test('seconds hand completes one revolution per minute', () => {
  const start = movementStateAt(35).hands.second;
  const end = movementStateAt(95).hands.second;
  assert.ok(Math.abs(Math.abs(end - start) - TAU) < 1e-12);
});

test('escape wheel advances by half a tooth per beat', () => {
  const step = TAU / 30;
  assert.ok(Math.abs(movementStateAt(1).escapeAngle - movementStateAt(0).escapeAngle + 8 * step) < 1e-12);
  assert.equal(MODEL_META.frequency, 28800);
});
