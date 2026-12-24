import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import subsetFont from 'subset-font';
import * as si from 'simple-icons';

const require = createRequire(import.meta.url);
const fonts = await Promise.all([400, 700].map(w =>
  readFile(require.resolve(`@fontsource/jetbrains-mono/files/jetbrains-mono-latin-${w}-normal.woff2`))));

export const THEMES = {
  light: { card: '#FBF3EC', border: '#EAD3CC', text: '#1E0B0C', dim: '#7A5E5A', sq: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'] },
  dark: { card: '#140A0B', border: '#2E1A1C', text: '#FBF3EC', dim: '#A98F8B', sq: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'] },
};

export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const hash = s => createHash('sha1').update(s).digest('hex').slice(0, 7);
export const rng = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;

export function wrap(s, max, lines = 2) {
  const out = [''];
  for (const w of String(s).split(/\s+/)) {
    const cur = out.at(-1);
    if (cur && (cur + ' ' + w).length > max) out.push(w);
    else out[out.length - 1] = cur ? `${cur} ${w}` : w;
  }
  if (out.length > lines) { out.length = lines; out[lines - 1] = out[lines - 1].slice(0, max - 1) + '…'; }
  return out.map(l => l.length > max ? l.slice(0, max - 1) + '…' : l);
}

/** One SVG card. Base styles are always the finished state; keyframes only take things away. */
export function card(w, h, theme, { period = 12, label, sample } = {}) {
  const t = THEMES[theme];
  const body = [], rules = new Map(), chars = [new Set(), new Set()];
  const pct = s => +(Math.min(100, Math.max(0, s / period * 100))).toFixed(2);

  const states = {
    pop: 'opacity:0;transform:scale(0)',
    fade: 'opacity:0',
    drop: 'opacity:0;transform:translateY(-60px)',
    flip: 'opacity:0;transform:scaleX(0)',
    draw: 'stroke-dashoffset:1',
  };
  /** Class that hides until `at` seconds, shows, then clears near the end of the loop. */
  function anim(type, at, dur = 0.4) {
    at = Math.round(at * 10) / 10;
    const name = `${type}${Math.round(at * 10)}d${Math.round(dur * 10)}`;
    if (!rules.has(name)) {
      const out = period - 1.3 + Math.min(at, 6) * 0.12;
      const shown = type === 'draw' ? 'stroke-dashoffset:0' : 'opacity:1;transform:none';
      rules.set(name, `@keyframes ${name}{0%,${pct(at)}%{${states[type]}}${pct(at + dur)}%,${pct(out)}%{${shown}}${pct(out + 0.4)}%,100%{${states[type]}}}.${name}{animation:${name} ${period}s ease-out infinite;transform-box:fill-box;transform-origin:center}`);
    }
    return name;
  }
  const attrs = o => Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => ` ${k}="${v}"`).join('');

  const api = {
    t, w, h, period, anim, pct,
    raw: s => body.push(s),
    css: (name, rule) => rules.set(name, rule),
    rect(x, y, s, fill, cls, extra = {}) {
      body.push(`<rect${attrs({ x, y, width: extra.width ?? s, height: extra.height ?? s, rx: extra.rx ?? +(s * 0.2).toFixed(1), fill, class: cls })}/>`);
    },
    text(x, y, str, { size = 16, fill = t.text, bold = false, anchor, cls } = {}) {
      for (const c of String(str)) chars[+bold].add(c);
      body.push(`<text${attrs({ x, y, 'font-size': size, fill, 'font-weight': bold ? 700 : 400, 'text-anchor': anchor, class: cls })}>${esc(str)}</text>`);
    },
    icon(key, x, y, size, fill, cls) {
      const found = si['si' + key];
      const lines = {
        linkedin: 'M3 3h18v18H3z M7 10v7 M7 7v.1 M11 17v-7 M11 13c0-4 6-4 6 0v4',
        mail: 'M3 5h18v14H3z M3 6l9 7 9-7',
        code: 'M8 6l-6 6 6 6 M16 6l6 6-6 6 M14 4l-4 16',
      };
      const inner = found
        ? `<path d="${found.path}" fill="${fill}"/>`
        : `<path d="${lines[key] ?? lines.code}" fill="none" stroke="${fill}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
      body.push(`<g${attrs({ class: cls })}><g transform="translate(${x} ${y}) scale(${size / 24})">${inner}</g></g>`);
    },
    async svg() {
      if (sample) api.text(w - 16, h - 12, 'Sample data', { size: 12, fill: t.dim, anchor: 'end' });
      let faces = '';
      for (const i of [0, 1]) if (chars[i].size) {
        const font = await subsetFont(fonts[i], [...chars[i]].join(''), { targetFormat: 'woff2' });
        faces += `@font-face{font-family:M;font-weight:${i ? 700 : 400};src:url(data:font/woff2;base64,${font.toString('base64')}) format('woff2')}`;
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
<style>${faces}text{font-family:M,ui-monospace,monospace;white-space:pre}${[...rules.values()].join('')}@media (prefers-reduced-motion:reduce){*{animation:none!important}.sweep{display:none}}</style>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="14" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>
${body.join('\n')}
</svg>\n`;
    },
  };
  return api;
}
