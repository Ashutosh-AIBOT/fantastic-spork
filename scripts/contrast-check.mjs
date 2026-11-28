// contrast-check.mjs: fails the build if any text/background pair in tokens.css is below WCAG AA.
// Usage: node contrast-check.mjs path/to/tokens.css      (no dependencies, Node 18+)
import { readFileSync } from 'node:fs';

const css = readFileSync(process.argv[2] ?? 'tokens.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

// Collect declarations per block name.
const blocks = {};
for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const sel = m[1].trim();
  const vars = {};
  for (const d of m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) vars[d[1]] = d[2].trim();
  blocks[sel] = { ...(blocks[sel] ?? {}), ...vars };
}
const primitives = blocks[':root'] ?? {};
const lightBase = { ...primitives, ...(blocks[':root,\n[data-theme="light"]'] ?? blocks[':root,[data-theme="light"]'] ?? {}) };
const darkBase = { ...primitives, ...(blocks['[data-theme="dark"]'] ?? {}) };
const themes = {
  light: lightBase,
  dark: darkBase,
  'light:slack': { ...lightBase, ...(blocks['[data-theme-app="slack"]'] ?? {}) },
  'dark:slack': { ...darkBase, ...(blocks['[data-theme="dark"][data-theme-app="slack"], [data-theme-chrome="dark"][data-theme-app="slack"]'] ?? {}) },
  'light:teams': { ...lightBase, ...(blocks['[data-theme-app="teams"]'] ?? {}) },
  'dark:teams': { ...darkBase, ...(blocks['[data-theme="dark"][data-theme-app="teams"], [data-theme-chrome="dark"][data-theme-app="teams"]'] ?? {}) },
  'light:whatsapp': { ...lightBase, ...(blocks['[data-theme-app="whatsapp"]'] ?? {}) },
  'dark:whatsapp': { ...darkBase, ...(blocks['[data-theme="dark"][data-theme-app="whatsapp"], [data-theme-chrome="dark"][data-theme-app="whatsapp"]'] ?? {}) },
};

const hex = (h) => { const x = h.replace('#', ''); const f = x.length === 3 ? [...x].map((c) => c + c).join('') : x; return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)); };
const named = { black: [0, 0, 0], white: [255, 255, 255] };

function resolve(value, vars, depth = 0) {
  if (depth > 10) throw new Error('loop: ' + value);
  const v = value.trim();
  const ref = v.match(/^var\((--[\w-]+)\)$/);
  if (ref) return resolve(vars[ref[1]] ?? (() => { throw new Error('missing ' + ref[1]); })(), vars, depth + 1);
  if (v.startsWith('#')) return { rgb: hex(v), a: 1 };
  if (named[v]) return { rgb: named[v], a: 1 };
  if (v === 'transparent') return { rgb: [0, 0, 0], a: 0 };
  const mix = v.match(/^color-mix\(in srgb,\s*(.+?)\s+(\d+)%,\s*(.+)\)$/);
  if (mix) {
    const a = resolve(mix[1], vars, depth + 1), b = resolve(mix[3], vars, depth + 1), p = Number(mix[2]) / 100;
    if (b.a === 0) return { rgb: a.rgb, a: p * a.a };
    return { rgb: a.rgb.map((c, i) => c * p + b.rgb[i] * (1 - p)), a: 1 };
  }
  throw new Error('cannot resolve: ' + v);
}
const over = (fg, bg) => fg.a >= 1 ? fg.rgb : fg.rgb.map((c, i) => c * fg.a + bg[i] * (1 - fg.a));
const lum = (rgb) => { const [r, g, b] = rgb.map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// [foreground, background, minimum ratio]
const surfaces = ['--bg', '--surface-1', '--sidebar', '--win', '--topbar-bg', '--menu-bg', '--topbar-tooltip', '--circle', '--field'];
const pairs = [];
for (const s of surfaces) for (const f of ['--text', '--text-secondary', '--text-muted', '--accent-text', '--success', '--warning', '--info', '--danger']) pairs.push([f, s, 4.5]);
for (const f of ['--text', '--text-secondary', '--text-muted']) pairs.push([f, '--surface-2', 4.5], [f, '--menu-row-hover', 4.5], [f, '--topbar-item-hover', 4.5], [f, '--topbar-item-active', 4.5]);
for (const s of ['--bg', '--surface-1', '--sidebar', '--field', '--menu-bg', '--topbar-bg']) pairs.push(['--border-strong', s, 3]);
pairs.push(
  ['--accent-label', '--accent', 4.5],
  ['--accent-label', '--accent-hover', 4.5],
  ['--accent-label', '--accent-pressed', 4.5],
  ['--danger-label', '--danger', 4.5],
  ['--accent-text', '--accent-soft', 4.5],
  ['--text', '--accent-soft', 4.5],
  ['--menu-selected-marker', '--menu-bg', 4.5],
  ['--menu-selected-marker', '--menu-row-selected', 4.5],
  ['--text', '--menu-row-selected', 4.5]
);

let failed = 0;
for (const [name, vars] of Object.entries(themes)) {
  for (const [f, b, min] of pairs) {
    const bgc = resolve(vars[b], vars), base = resolve(vars['--surface-1'], vars).rgb;
    const bg = over(bgc, base);
    const fg = over(resolve(vars[f], vars), bg);
    const r = ratio(fg, bg);
    if (r < min) { failed++; console.error(`FAIL ${name}: ${f} on ${b} = ${r.toFixed(2)} (needs ${min})`); }
  }
}
if (failed) { console.error(`${failed} contrast failure(s)`); process.exit(1); }
console.log('All contrast pairs pass in light and dark.');
