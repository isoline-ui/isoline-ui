import assert from 'node:assert/strict';
import test from 'node:test';
import { pushDismisses } from '../packages/react-native/src/components/snackbar-push.ts';

const still = { translationX: 0, translationY: 0, velocityX: 0, velocityY: 0 };

test('a snackbar leaves on a push down or to either side', () => {
  assert.equal(pushDismisses({ ...still, translationY: 41 }), true);
  assert.equal(pushDismisses({ ...still, translationX: 41 }), true);
  assert.equal(pushDismisses({ ...still, translationX: -41 }), true);
  assert.equal(pushDismisses({ ...still, translationX: -15, velocityX: -700 }), true);
});

test('a snackbar stays for a small slow push, and for any push up', () => {
  assert.equal(pushDismisses({ ...still, translationX: 20, velocityX: 100 }), false);
  assert.equal(pushDismisses({ ...still, translationY: -200, velocityY: -2000 }), false);
});
