import assert from 'node:assert/strict';
import test from 'node:test';
import {
  TIP_CORNER,
  TIP_POINT,
  tipLayout,
} from '../packages/react-native/src/components/tool-tip-layout.ts';

test('a tip is centred over what it is about, where there is room', () => {
  assert.deepEqual(tipLayout(0.5, 100, 400), { offset: 150, point: 200 });
});

test('near an end the bubble stays in the row and its point goes on aiming', () => {
  assert.deepEqual(tipLayout(0.125, 200, 400), { offset: 0, point: 50 });
  assert.deepEqual(tipLayout(0.875, 200, 400), { offset: 200, point: 350 });
});

test('the point never leaves the straight edge of its bubble', () => {
  for (const bubble of [20, 60, 200, 400])
    for (let at = -0.5; at <= 1.5; at += 0.05) {
      const { offset, point } = tipLayout(at, bubble, 400);
      const clear = Math.min(TIP_CORNER + TIP_POINT / 2, bubble / 2);
      assert.ok(offset >= 0 && offset + bubble <= 400);
      assert.ok(point >= offset + clear - 1e-9 && point <= offset + bubble - clear + 1e-9);
    }
});
