import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import stylus from 'stylus';

test('theme switch interpolates the registered palette only when motion is allowed', () => {
  const folder = fileURLToPath(new URL('../theme/source/css/', import.meta.url));
  const css = stylus('@import "_scale"\n@import "_colors"').include(folder).render();
  assert.match(css, /@property --grey-1\s*\{[^}]*syntax: ['"]<color>['"]/);
  assert.match(css, /@property --body-bg-shadow\s*\{/);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*:root\.theme-colors-ready\s*\{[^}]*transition-property: [^;]*--body-bg-shadow[^;]*;[^}]*transition-duration: 240ms/);
  const header = readFileSync(new URL('../theme/layout/_partials/header.pug', import.meta.url), 'utf8');
  assert.match(header, /button\(type="button"[^\n]*aria-pressed="false"\)/);
});

test('ridge uses inverse monochrome palettes and registers both colors for transitions', () => {
  const folder = fileURLToPath(new URL('../theme/source/css/', import.meta.url));
  const css = stylus('@import "_scale"\n@import "_colors"').include(folder).render();
  assert.match(css, /:root\s*\{[^}]*--ridge-paper: #fff;\s*--ridge-ink: #000;/);
  assert.match(css, /\[data-theme="dark"\]\s*\{[^}]*--ridge-paper: #000;\s*--ridge-ink: #fff;/);
  assert.match(css, /@property --ridge-paper\s*\{/);
  assert.match(css, /@property --ridge-ink\s*\{/);
  assert.match(css, /transition-property: [^;]*--ridge-paper, --ridge-ink;/);
});
