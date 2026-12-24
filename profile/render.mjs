import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as cards from './cards.mjs';
import { face } from './photo.mjs';
import { sample as sampleData } from './sample.mjs';
import { esc } from './lib.mjs';

const root = new URL('../', import.meta.url);
const read = p => readFile(new URL(p, root), 'utf8').then(JSON.parse);
const cfg = await read('profile/config.json');
let data, sample = false;
try { data = await read('profile/data/github.json'); }
catch (e) { if (e.code !== 'ENOENT') throw e; data = sampleData(); sample = true; }

const cells = await face(fileURLToPath(new URL(cfg.photo, root)), cfg.photoCrop, cfg.backgroundTolerance, cfg.name[0]);
const projects = cfg.projects.slice(0, 4);
const links = cfg.links.filter(l => l.url);

await rm(new URL('profile/cards/', root), { recursive: true, force: true });
await mkdir(new URL('profile/cards/', root), { recursive: true });
for (const theme of ['light', 'dark']) {
  const base = { cfg, data, sample, cells, theme };
  const all = {
    header: cards.header(base), about: cards.about(base), stack: cards.stack(base),
    stats: cards.stats(base), languages: cards.languages(base), streak: cards.streak(base),
    projects: cards.projectsHeading(base), footer: cards.footer(base),
    ...Object.fromEntries(projects.map((p, i) => [`project-${i + 1}`, cards.project({ p, theme })])),
    ...Object.fromEntries(links.map(l => [`link-${l.name.toLowerCase()}`, cards.link({ l, theme })])),
  };
  for (const [name, svg] of Object.entries(all)) await writeFile(new URL(`profile/cards/${name}-${theme}.svg`, root), await svg);
}

const pic = (name, width, alt) => `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><img src="profile/cards/${name}-light.svg" width="${width}" alt="${esc(alt)}"></picture>`;
const linked = (url, html) => `<a href="${esc(/^[^:]+@/.test(url) ? 'mailto:' + url : url)}">${html}</a>`;
const row = items => `<p align="center">\n${items.join('\n')}\n</p>`;
const note = sample ? ' (sample data)' : '';
const { longest, current } = cards.streaks(data.days);
const readme = [
  row([pic('header', '100%', `${cfg.name}: ${cfg.role}, ${cfg.location}`)]),
  row([pic('about', '100%', 'About: ' + cfg.about.map(a => a.message).join('; '))]),
  row([pic('stack', '100%', 'Stack: ' + cfg.stack.map(s => s.name).join(', '))]),
  row([pic('stats', '49%', `GitHub stats${note}: ${data.commits} commits in the past year, ${data.pullRequests} pull requests, ${data.issues} issues, ${data.stars} stars, ${data.repos} repos`),
    pic('languages', '49%', `Most used languages${note}: ${Object.entries(data.languages).sort((a, b) => b[1] - a[1]).slice(0, 4).map(l => l[0]).join(', ')}`)]),
  row([pic('streak', '100%', `${data.total} contributions${note}, current streak ${current.length} days, longest ${longest.length} days`)]),
  row([pic('projects', '100%', 'Projects')]),
  ...[0, 2].map(i => row(projects.slice(i, i + 2).map((p, j) => linked(p.url, pic(`project-${i + j + 1}`, '49%', `${p.name}: ${p.description}`))))),
  row(links.map(l => linked(l.url, pic(`link-${l.name.toLowerCase()}`, '23%', l.name)))),
  row([pic('footer', '100%', 'git push origin main: Everything up-to-date')]),
].join('\n\n');
await writeFile(new URL('README.md', root), readme + '\n');
console.log(`Rendered cards and README.md${note}.`);
