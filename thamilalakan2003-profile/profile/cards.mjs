import { card, wrap, hash, rng } from './lib.mjs';
import { glyph } from './font5x7.mjs';
import { shades } from './photo.mjs';

const heading = (c, s) => c.text(28, 42, s, { size: 20, bold: true });
const day = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const plural = n => `${n} day${n === 1 ? '' : 's'}`;

export function header({ cfg, cells, theme }) {
  const c = card(1280, 420, theme, { period: 13, label: `${cfg.name}. ${cfg.role}. ${cfg.location}` });
  const sh = shades(c.t.sq), dark = theme === 'dark';
  cells.forEach((v, i) => {
    const x = i % 40, y = Math.floor(i / 40);
    // Light mode: darker pixel = stronger shade. Dark mode: brighter pixel = stronger shade.
    const fill = v === null ? c.t.sq[0] : sh[Math.round((dark ? v : 1 - v) * 6)];
    c.rect(30 + x * 9, 30 + y * 9, 8, fill, v === null ? undefined : c.anim('pop', 0.1 + (x + y) * 0.028));
  });
  const name = [...cfg.name.slice(0, 8)];
  const cols = Math.max(name.length * 6 + 1, 37);
  const cell = Math.min(20, Math.floor(830 / cols)), x0 = 420, y0 = 60;
  const on = new Set(), offset = 1;
  name.forEach((ch, n) => glyph(ch).forEach((row, y) => [...row].forEach((b, x) => b === '1' && on.add(`${offset + n * 6 + x},${y + 1}`))));
  const r = rng(11);
  for (let x = 0; x < cols; x++) for (let y = 0; y < 9; y++) {
    const px = x0 + x * cell, py = y0 + y * cell, s = cell - 3;
    const noise = c.t.sq[[0, 0, 0, 1, 1, 2][Math.floor(r() * 6)]];
    if (on.has(`${x},${y}`)) {
      // Under the lit square sits the random graph square, visible until the name arrives.
      c.rect(px, py, s, noise);
      c.rect(px, py, s, c.t.sq[dark ? 4 : 3], c.anim('pop', 1.2 + x * 0.05 + y * 0.01));
    } else {
      c.rect(px, py, s, c.t.sq[0]);
      c.rect(px, py, s, noise, `n${x % 6}`);
    }
  }
  // The random graph fades back once the name has been written, and returns for the next loop.
  for (let i = 0; i < 6; i++) c.css(`n${i}`, `.n${i}{opacity:.0;animation:n${i} 13s linear infinite}@keyframes n${i}{0%,${c.pct(1.2 + i * 0.3)}%{opacity:1}${c.pct(3 + i * 0.3)}%,93%{opacity:0}98%,100%{opacity:1}}`);
  c.raw(`<defs><linearGradient id="g"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><clipPath id="name">${[...on].map(k => { const [x, y] = k.split(','); return `<rect x="${x0 + x * cell}" y="${y0 + y * cell}" width="${cell - 3}" height="${cell - 3}" rx="3"/>`; }).join('')}</clipPath></defs><g clip-path="url(#name)"><rect class="sweep" x="${x0 - 140}" y="${y0}" width="120" height="${cell * 9}" fill="url(#g)"/></g>`);
  c.css('sweep', `.sweep{animation:sweep 13s linear infinite}@keyframes sweep{0%,${c.pct(4)}%{transform:translateX(0)}${c.pct(6)}%,100%{transform:translateX(${cols * cell + 160}px)}}`);
  const top = y0 + cell * 9 + 46;
  wrap(cfg.role, 62).forEach((l, i) => c.text(x0, top + i * 32, l, { size: 21, bold: true, cls: c.anim('fade', 3 + i * 0.2) }));
  c.rect(x0, top + 66, 12, c.t.sq[3], c.anim('pop', 3.5));
  c.text(x0 + 22, top + 77, cfg.location, { size: 18, fill: c.t.dim, cls: c.anim('fade', 3.5) });
  return c.svg();
}

export function about({ cfg, theme }) {
  const h = 90 + cfg.about.length * 54;
  const c = card(1280, h, theme, { label: 'About: ' + cfg.about.map(a => `${a.message} (${a.date})`).join('; ') });
  heading(c, '$ git log --graph');
  const y = i => 90 + i * 54;
  c.raw(`<path d="M46 ${y(0)}V${y(cfg.about.length - 1)}" stroke="${c.t.sq[2]}" stroke-width="4" fill="none" pathLength="1" stroke-dasharray="1" class="${c.anim('draw', 0.5, cfg.about.length * 0.7)}"/>`);
  cfg.about.forEach((a, i) => {
    const at = 0.4 + i * 0.7;
    c.rect(37, y(i) - 9, 18, c.t.sq[i ? 2 : 3], c.anim('pop', at));
    const cls = c.anim('fade', at + 0.1);
    c.text(80, y(i) + 6, hash(a.message), { size: 17, fill: c.t.sq[3], cls });
    let x = 180;
    if (!i) { c.text(x, y(i) + 6, '(HEAD -> main)', { size: 17, bold: true, cls }); x += 160; }
    c.text(x, y(i) + 6, wrap(a.message, 76, 1)[0], { size: 18, cls });
    c.text(1248, y(i) + 6, a.date, { size: 16, fill: c.t.dim, anchor: 'end', cls });
  });
  return c.svg();
}

export function stack({ cfg, theme }) {
  const items = cfg.stack.slice(0, 16), rows = Math.ceil(items.length / 8), s = 140;
  const c = card(1280, 70 + rows * (s + 16) + 8, theme, { label: 'Stack: ' + items.map(i => i.name).join(', ') });
  heading(c, 'Stack');
  items.forEach((it, i) => {
    const x = 24 + (i % 8) * (s + 16), y = 66 + Math.floor(i / 8) * (s + 16);
    const cls = c.anim('flip', 0.3 + i * 0.16);
    c.raw(`<g class="${cls}">`);
    c.rect(x, y, s, c.t.sq[0], undefined, { rx: 16 });
    c.icon(it.icon, x + 44, y + 28, 52, c.t.sq[3]);
    c.text(x + s / 2, y + 116, it.name, { size: 16, anchor: 'middle' });
    c.raw('</g>');
  });
  return c.svg();
}

export function stats({ data, sample, theme }) {
  const items = [['Commits*', data.commits], ['PRs', data.pullRequests], ['Issues', data.issues], ['Stars', data.stars], ['Repos', data.repos]];
  const c = card(630, 380, theme, { sample, label: items.map(([n, v]) => `${n}: ${v}`).join(', ') + ' (commits: past year)' });
  heading(c, 'Stats');
  items.forEach(([name, v], i) => {
    const x = 42 + i * 116;
    const n = v > 0 ? Math.min(12, 1 + Math.round(Math.log10(v) * 3.5)) : 0;
    for (let b = 0; b < n; b++) c.rect(x, 308 - b * 19, 80, c.t.sq[1 + Math.min(3, Math.floor(b / 3))], c.anim('drop', 0.3 + i * 0.35 + b * 0.1), { height: 16, rx: 4 });
    if (!n) c.rect(x, 320, 80, c.t.sq[0], undefined, { height: 4, rx: 2 });
    c.text(x + 40, 308 - Math.max(n - 1, 0) * 19 - 12, v, { size: 22, bold: true, anchor: 'middle', cls: c.anim('fade', 0.8 + i * 0.35 + n * 0.1) });
    c.text(x + 40, 348, name, { size: 15, fill: c.t.dim, anchor: 'middle' });
  });
  c.text(16, 368, '* past year', { size: 11, fill: c.t.dim });
  return c.svg();
}

export function languages({ data, sample, theme }) {
  const all = Object.entries(data.languages).sort((a, b) => b[1] - a[1]);
  const sum = all.reduce((s, [, v]) => s + v, 0);
  const top = all.slice(0, 4);
  if (all.length > 4) top.push(['Other', all.slice(4).reduce((s, [, v]) => s + v, 0)]);
  const parts = top.map(([name, v]) => ({ name, exact: v / sum * 100, n: Math.floor(v / sum * 100) }));
  if (sum) [...parts].sort((a, b) => (b.exact % 1) - (a.exact % 1)).slice(0, 100 - parts.reduce((s, p) => s + p.n, 0)).forEach(p => p.n++);
  const c = card(630, 380, theme, { sample, label: sum ? 'Languages: ' + parts.map(p => `${p.name} ${p.n}%`).join(', ') : 'No language data yet' });
  heading(c, 'Languages');
  const colours = [c.t.sq[4], c.t.sq[3], c.t.sq[2], c.t.sq[1], c.t.dim];
  const squares = parts.flatMap((p, i) => Array(p.n).fill(colours[i]));
  for (let i = 0; i < 100; i++) {
    const x = 28 + (i % 10) * 29, y = 66 + Math.floor(i / 10) * 29;
    c.rect(x, y, 25, c.t.sq[0]);
    if (squares[i]) c.rect(x, y, 25, squares[i], c.anim('pop', 0.3 + i * 0.035));
  }
  parts.forEach((p, i) => {
    const y = 90 + i * 40, cls = c.anim('fade', 0.5 + i * 0.5);
    c.rect(350, y - 14, 16, colours[i], cls);
    c.text(378, y, wrap(p.name, 14, 1)[0], { size: 17, cls });
    c.text(596, y, p.n ? `${p.n}%` : '<1%', { size: 17, fill: c.t.dim, anchor: 'end', cls });
  });
  if (!sum) c.text(350, 90, 'No data yet', { fill: c.t.dim });
  return c.svg();
}

export function streaks(days) {
  const runs = [];
  let run = [];
  for (const d of days) {
    if (d.count) run.push(d);
    else { if (run.length) runs.push(run); run = []; }
  }
  if (run.length) runs.push(run);
  const longest = runs.reduce((a, b) => b.length > a.length ? b : a, []);
  // A still-empty today does not break the current streak.
  const past = days.at(-1)?.count ? days : days.slice(0, -1);
  let i = past.length;
  while (i > 0 && past[i - 1].count) i--;
  return { longest, current: past.slice(i) };
}

export function streak({ data, sample, theme }) {
  const { longest, current } = streaks(data.days);
  const range = r => r.length ? `${day(r[0].date)} to ${day(r.at(-1).date)}` : 'none yet';
  const c = card(1280, 250, theme, { period: 14, sample, label: `${data.total} contributions in the past year. Current streak ${current.length} days, longest ${longest.length} days.` });
  heading(c, 'Streak');
  const first = new Date((data.days[0]?.date ?? '2026-01-01') + 'T00:00:00Z').getUTCDay();
  const step = 17, lit = new Map(longest.map((d, i) => [d.date, i]));
  data.days.forEach((d, i) => {
    const n = i + first, x = 28 + Math.floor(n / 7) * step, y = 68 + (n % 7) * step;
    const week = Math.floor(n / 7);
    c.rect(x, y, 14, c.t.sq[0]);
    if (d.level) c.rect(x, y, 14, c.t.sq[d.level], c.anim('pop', 0.2 + week * 0.04));
    if (lit.has(d.date)) c.rect(x, y, 14, c.t.text, c.anim('pop', 3 + lit.get(d.date) * Math.min(0.3, 5 / longest.length), 0.3));
  });
  [['Total contributions', data.total, 'past year'], ['Current streak', plural(current.length), range(current)], ['Longest streak', plural(longest.length), range(longest)]].forEach(([k, v, sub], i) => {
    const y = 52 + i * 62, cls = c.anim('fade', 1 + i * 0.5);
    c.text(970, y, k, { size: 14, fill: c.t.dim, cls });
    c.text(970, y + 24, v, { size: 24, bold: true, cls });
    c.text(970, y + 42, sub, { size: 12, fill: c.t.dim, cls });
  });
  c.text(28, 216, 'Highlighted days: longest streak', { size: 13, fill: c.t.dim });
  c.rect(290, 205, 13, c.t.text);
  return c.svg();
}

export function projectsHeading({ theme }) {
  const c = card(1280, 76, theme, { label: 'Projects' });
  c.text(28, 47, 'Projects', { size: 24, bold: true });
  for (let i = 0; i < 12; i++) c.rect(1020 + i * 20, 30, 15, c.t.sq[1 + (i % 4)], c.anim('pop', 0.2 + i * 0.15));
  return c.svg();
}

export function project({ p, theme }) {
  const c = card(630, 250, theme, { label: `${p.name}: ${p.description}` });
  for (let i = 0; i < 5; i++) c.rect(520 + i * 17, 28, 13, c.t.sq[i], c.anim('pop', 0.2 + i * 0.15));
  c.text(28, 46, wrap(p.name, 30, 1)[0], { size: 24, bold: true, cls: c.anim('fade', 0.3) });
  wrap(p.description, 53, 3).forEach((l, i) => c.text(28, 92 + i * 27, l, { size: 17, fill: c.t.dim, cls: c.anim('fade', 0.6 + i * 0.25) }));
  c.rect(28, 196, 16, c.t.sq[3], c.anim('pop', 1.5));
  c.text(52, 210, p.language, { size: 16, cls: c.anim('fade', 1.5) });
  let x = 602;
  [...p.tags].reverse().forEach((tag, i) => {
    const w = tag.length * 8.4 + 22;
    x -= w;
    const cls = c.anim('pop', 1.8 + i * 0.2);
    c.rect(x, 191, 0, c.t.sq[0], cls, { width: w, height: 28, rx: 6 });
    c.text(x + w / 2, 210, tag, { size: 14, anchor: 'middle', cls });
    x -= 8;
  });
  return c.svg();
}

export function link({ l, theme }) {
  const c = card(300, 90, theme, { label: l.name });
  const x = (300 - (32 + 14 + l.name.length * 12)) / 2;
  c.icon(l.icon, x, 29, 32, c.t.sq[3], c.anim('pop', 0.3));
  c.text(x + 46, 53, l.name, { size: 20, bold: true, cls: c.anim('fade', 0.6) });
  for (let i = 0; i < 14; i++) c.rect(53 + i * 14, 72, 10, c.t.sq[1 + (i % 3)], c.anim('pop', 0.8 + i * 0.08));
  return c.svg();
}

export function footer({ theme }) {
  const c = card(1280, 150, theme, { period: 11, label: 'git push origin main: Everything up-to-date' });
  c.text(40, 46, '$ git push origin main', { size: 20, bold: true, cls: c.anim('fade', 0.2) });
  for (let i = 0; i < 48; i++) {
    c.rect(40 + i * 25, 66, 21, c.t.sq[0]);
    c.rect(40 + i * 25, 66, 21, c.t.sq[3], c.anim('pop', 0.8 + i * 0.07));
  }
  c.text(40, 122, 'Everything up-to-date', { size: 18, fill: c.t.dim, cls: c.anim('fade', 4.4) });
  return c.svg();
}
