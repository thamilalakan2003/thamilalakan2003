// Checks every SVG parses, builds preview.html, and serves it. Use --no-serve to skip the server.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const files = (await readdir(new URL('profile/cards/', root))).filter(f => f.endsWith('.svg'));
const uri = {};
for (const f of files) {
  const buf = await readFile(new URL(`profile/cards/${f}`, root));
  await sharp(buf).stats(); // throws on invalid SVG
  uri[`profile/cards/${f}`] = `data:image/svg+xml;base64,${buf.toString('base64')}`;
}
console.log(`${files.length} SVG files are valid.`);

const readme = await readFile(new URL('README.md', root), 'utf8');
const column = theme => readme
  .replace(/<source[^>]*>/g, '')
  .replace(/src="([^"]+)-light\.svg"/g, (_, p) => `src="${uri[`${p}-${theme}.svg`]}"`);
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Profile preview</title>
<style>body{margin:0;font-family:system-ui}section{padding:32px 16px}.r{max-width:846px;margin:auto}img{max-width:100%}p{margin:0 0 16px}a{text-decoration:none}
.light{background:#fff;color:#1f2328}.dark{background:#0d1117;color:#e6edf3}</style>
${['light', 'dark'].map(t => `<section class="${t}"><div class="r"><h2>${t} mode</h2>${column(t)}</div></section>`).join('')}`;
await writeFile(new URL('profile/preview.html', root), html);

if (!process.argv.includes('--no-serve')) createServer((_, res) => res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(html))
  .listen(4173, '127.0.0.1', () => console.log('Preview: http://localhost:4173'));
