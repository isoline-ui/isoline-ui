import assert from 'node:assert/strict';
import test from 'node:test';
import {
  themes,
  extendTheme,
  resolveThemeColors,
  ROLE_VARIABLES,
  rippleColors,
  floatingShadow,
} from '../packages/react-native/src/theme.ts';

test('every brand in both appearances supplies all native colour roles', () => {
  for (const brand of Object.values(themes))
    for (const theme of Object.values(brand)) {
      const colors = resolveThemeColors(theme);
      assert.equal(Object.keys(colors).length, Object.keys(ROLE_VARIABLES).length);
      for (const color of Object.values(colors)) {
        assert.match(color, /^hsl\([\d.\s%+-]+\)$/);
      }
    }
});

test('brand accents stay distinct while the role contract stays identical', () => {
  for (const scheme of ['light', 'dark'] as const) {
    const colors = Object.values(themes).map((brand) => resolveThemeColors(brand[scheme]));
    assert.equal(new Set(colors.map((color) => color.primary)).size, 3);
    for (const color of colors) assert.deepEqual(Object.keys(color), Object.keys(colors[0]!));
  }
});

test('customisation does not mutate a preset or discard its other roles', () => {
  const original = themes.violet.light;
  const primary = original.tokens['--primary'];
  const custom = extendTheme(original, {
    tokens: { '--primary': '210 90% 50%' },
    typography: { title: { fontFamily: 'Custom' } },
  });
  assert.equal(original.tokens['--primary'], primary);
  assert.equal(resolveThemeColors(custom).primary, 'hsl(210 90% 50%)');
  assert.equal(resolveThemeColors(custom).surface, resolveThemeColors(original).surface);
  assert.equal(custom.typography?.title?.fontFamily, 'Custom');
});

test('a broken theme fails clearly instead of silently losing native colours', () => {
  assert.throws(
    () => resolveThemeColors({ name: 'broken', scheme: 'light', tokens: {} }),
    /missing theme token --primary/,
  );
});

test('ripple contrast changes with appearance', () => {
  assert.equal(rippleColors('light').onNeutral, rippleColors('dark').onTonal);
  assert.notEqual(rippleColors('light').onNeutral, rippleColors('dark').onNeutral);
});

test('overriding a typography metric retains the brand font', () => {
  const custom = extendTheme(themes.cyan.light, { typography: { title: { fontSize: 36 } } });
  assert.equal(custom.typography?.title?.fontFamily, 'SpaceGrotesk_700Bold');
  assert.equal(custom.typography?.title?.fontSize, 36);
});

test('public presets use palette names and provide both appearance contracts', () => {
  assert.deepEqual(Object.keys(themes).sort(), ['cyan', 'teal', 'violet']);
  for (const name of ['violet', 'teal', 'cyan'] as const) {
    for (const scheme of ['light', 'dark'] as const) {
      assert.equal(themes[name][scheme].name, name);
      assert.equal(themes[name][scheme].scheme, scheme);
      assert.ok(themes[name][scheme].tokens['--card']);
      assert.ok(themes[name][scheme].tokens['--success']);
    }
  }
});

test('sheet interaction can be overridden without changing the reusable preset', () => {
  const theme = extendTheme(themes.cyan.light, { sheetGesture: 'handle' });
  assert.equal(themes.cyan.light.sheetGesture, 'panel');
  assert.equal(theme.sheetGesture, 'handle');
  assert.equal(extendTheme(themes.cyan.light, {}).sheetGesture, 'panel');
});

test('the written Close on sheets can be turned off for a theme', () => {
  const theme = extendTheme(themes.violet.light, { sheetCloseButton: false });
  assert.equal(themes.violet.light.sheetCloseButton, undefined);
  assert.equal(theme.sheetCloseButton, false);
  assert.equal(extendTheme(theme, {}).sheetCloseButton, false);
});

test('a floating shadow follows the scheme, the theme and what Android can draw', () => {
  const { light, dark } = themes.violet;
  assert.notDeepEqual(
    floatingShadow(light, 'ios', '26.0'),
    floatingShadow(dark, 'ios', '26.0'),
  );
  assert.ok('boxShadow' in floatingShadow(light, 'android', 28));
  assert.ok('elevation' in floatingShadow(light, 'android', 27));
  const tinted = extendTheme(light, { floatingShadow: '0 4px 8px red' });
  assert.deepEqual(floatingShadow(tinted, 'web', 0), { boxShadow: '0 4px 8px red' });
});

/** Relative luminance of `H S% L%`. */
function luminance(hsl: string): number {
  const [h = 0, s = 0, l = 0] = hsl.split(' ').map(parseFloat);
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const [r = 0, g = 0, b = 0] = [0, 8, 4].map((n) => {
    const k = (n + h / 30) % 12;
    const c = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(theme: (typeof themes)['violet']['light'], one: string, other: string) {
  const [a, b] = [one, other].map((name) => luminance(theme.tokens[name]!)) as [number, number];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

test("a snackbar's action and a destructive row stand out and read well in every preset", () => {
  for (const brand of Object.values(themes))
    for (const theme of Object.values(brand)) {
      const name = `${theme.name} ${theme.scheme}`;
      assert.ok(contrast(theme, '--primary-container', '--on-primary-container') >= 4.5, name);
      assert.ok(contrast(theme, '--primary-container', '--inverse-surface') >= 3, name);
      assert.ok(contrast(theme, '--surface-container-lowest', '--destructive') >= 4.5, name);
    }
});
