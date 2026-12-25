import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
  effects,
  motionPhysics,
  spatial,
  springConfig,
  spatialTokens,
} from '../packages/react-native/src/motion.ts';
import { followSetting } from '../packages/react-native/src/motion-preference.ts';
import { progressFraction } from '../packages/react-native/src/progress.ts';

describe('springConfig', () => {
  it('turns a damping ratio into the matching damping coefficient', () => {
    // c = 2ζ√(km): ratio 1 at stiffness 400 with unit mass is 2·1·20.
    assert.equal(springConfig({ dampingRatio: 1, stiffness: 400 }).damping, 40);
  });

  it('scales damping with mass so bounciness survives a heavier target', () => {
    const light = springConfig({ dampingRatio: 0.5, stiffness: 100 }, 1);
    const heavy = springConfig({ dampingRatio: 0.5, stiffness: 100 }, 4);
    assert.equal(heavy.damping / light.damping, 2);
  });
});

describe('motion tokens', () => {
  it('leaves spatial springs under-damped so movement overshoots', () => {
    for (const token of Object.values(spatialTokens)) {
      assert.ok(token.dampingRatio < 1, `${token.dampingRatio} should overshoot`);
    }
  });

  it('keeps effects springs critically damped so colour never flickers', () => {
    for (const config of Object.values(effects)) {
      assert.equal(config.damping, 2 * Math.sqrt(config.stiffness));
    }
  });

  it('orders spatial springs fast to slow by stiffness', () => {
    assert.ok(spatial.fast.stiffness > spatial.default.stiffness);
    assert.ok(spatial.default.stiffness > spatial.slow.stiffness);
  });
});

describe('motion schemes', () => {
  it('gives expressive motion the springs exported on their own', () => {
    assert.equal(motionPhysics('expressive').spatial, spatial);
    assert.equal(motionPhysics('expressive').pressMotion, true);
  });

  it('never overshoots with calm motion, and pulls as hard', () => {
    const calm = motionPhysics('calm');
    for (const speed of ['fast', 'default', 'slow'] as const) {
      const config = calm.spatial[speed];
      assert.equal(config.stiffness, spatial[speed].stiffness);
      assert.equal(config.damping, 2 * Math.sqrt(config.stiffness));
    }
    assert.equal(calm.pressMotion, false);
  });

  it('answers with the same object, so springs can sit in dependency lists', () => {
    assert.equal(motionPhysics('calm'), motionPhysics('calm'));
  });

  it('is what every component moves by, never the fixed springs', () => {
    const components = new URL('../packages/react-native/src/components/', import.meta.url);
    // Sheets clamp the overshoot themselves: they never bounce, in either scheme.
    const clamped = ['sheet-lifecycle.ts'];
    for (const file of readdirSync(components)) {
      if (clamped.includes(file)) continue;
      const source = readFileSync(new URL(file, components), 'utf8');
      assert.doesNotMatch(source, /import \{[^}]*\bspatial\b[^}]*\}[^;]*motion\.ts'/, file);
    }
  });
});

describe('followSetting', () => {
  function system(initial: boolean) {
    let answer: (value: boolean) => void = () => {};
    let change: (value: boolean) => void = () => {};
    const asked = new Promise<boolean>((resolve) => (answer = resolve));
    const setting = followSetting({
      initial,
      ask: () => asked,
      listen: (changed) => (change = changed),
    });
    return {
      setting,
      answer: async (value: boolean) => {
        answer(value);
        await asked;
      },
      change: (value: boolean) => change(value),
    };
  }

  it('starts from what was known and follows a change', () => {
    const { setting, change } = system(false);
    let told = 0;
    const stop = setting.subscribe(() => told++);
    assert.equal(setting.get(), false);
    change(true);
    assert.equal(setting.get(), true);
    change(true);
    assert.equal(told, 1);
    stop();
    change(false);
    assert.equal(told, 1);
    assert.equal(setting.get(), false);
  });

  it('keeps a change that came before the first answer', async () => {
    const { setting, answer, change } = system(false);
    setting.subscribe(() => {});
    change(true);
    await answer(false);
    assert.equal(setting.get(), true);
  });

  it('takes the first answer when nothing changed', async () => {
    const { setting, answer } = system(false);
    setting.subscribe(() => {});
    await answer(true);
    assert.equal(setting.get(), true);
  });
});

describe('progressFraction', () => {
  it('clamps, and reads 0 of 0 as nothing done', () => {
    assert.equal(progressFraction(0.4), 0.4);
    assert.equal(progressFraction(-1), 0);
    assert.equal(progressFraction(3 / 0), 1);
    assert.equal(progressFraction(0 / 0), 0);
  });
});
