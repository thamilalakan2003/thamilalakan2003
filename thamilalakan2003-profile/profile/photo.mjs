import sharp from 'sharp';
import { glyph } from './font5x7.mjs';

/** Returns 40x40 cells: null = background, otherwise brightness 0..1. */
export async function face(path, crop, tolerance, fallbackLetter) {
  let img;
  try {
    img = sharp(path).rotate().flatten({ background: '#ffffff' });
    if (crop) img = sharp(await img.toBuffer()).extract({ left: crop.x, top: crop.y, width: crop.size, height: crop.size });
    img = await img.resize(40, 40, { fit: 'cover', position: sharp.strategy.attention }).removeAlpha().toColourspace('srgb').raw().toBuffer();
  } catch (err) {
    if (!/missing|No such file/i.test(err.message)) throw err;
    console.warn(`No photo at ${path}: drawing your initial instead.`);
    const g = glyph(fallbackLetter);
    return Array.from({ length: 1600 }, (_, i) => {
      const x = Math.floor((i % 40 - 7) / 5), y = Math.floor((Math.floor(i / 40) - 3) / 5);
      return g[y]?.[x] === '1' ? 0.2 + ((i % 40) + Math.floor(i / 40)) / 130 : null;
    });
  }
  const px = i => [img[i * 3], img[i * 3 + 1], img[i * 3 + 2]];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  // Background colour = median of the top corners. Flood fill from the top and sides.
  const corners = [0, 1, 2, 37, 38, 39, 40, 79].map(px);
  const bg = [0, 1, 2].map(c => corners.map(p => p[c]).sort((a, b) => a - b)[4]);
  const empty = new Set();
  const queue = [];
  for (let i = 0; i < 40; i++) queue.push(i, i * 40, i * 40 + 39);
  while (queue.length) {
    const i = queue.pop();
    if (empty.has(i) || dist(px(i), bg) > tolerance) continue;
    empty.add(i);
    if (i % 40 > 0) queue.push(i - 1);
    if (i % 40 < 39) queue.push(i + 1);
    if (i >= 40) queue.push(i - 40);
    if (i < 1560) queue.push(i + 40);
  }
  const lum = Array.from({ length: 1600 }, (_, i) => { const [r, g, b] = px(i); return 0.2126 * r + 0.7152 * g + 0.0722 * b; });
  const fg = lum.filter((_, i) => !empty.has(i)).sort((a, b) => a - b);
  const lo = fg[Math.floor(fg.length * 0.03)] ?? 0, hi = fg[Math.floor(fg.length * 0.97)] ?? 255;
  return lum.map((v, i) => empty.has(i) ? null : Math.min(1, Math.max(0, (v - lo) / (hi - lo || 1))));
}

const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
/** 7 accent shades, from lowest to highest contrast against the card. */
export function shades(sq) {
  const s = sq.slice(1);
  return Array.from({ length: 7 }, (_, i) => {
    const p = i / 6 * 3, n = Math.min(2, Math.floor(p));
    return mix(s[n], s[n + 1], p - n);
  });
}
