import { rng } from './lib.mjs';

/** Obviously-labelled placeholder numbers, used only when nothing has been fetched. Fixed dates keep output stable. */
export function sample() {
  const r = rng(7);
  const days = Array.from({ length: 371 }, (_, i) => {
    const level = i > 340 && i < 353 ? 2 : r() < 0.55 ? 0 : 1 + Math.floor(r() * 4);
    return { date: new Date(Date.UTC(2025, 11, 21) + i * 864e5).toISOString().slice(0, 10), count: level * 2, level };
  });
  return { commits: 240, pullRequests: 12, issues: 5, stars: 3, repos: 5, followers: 2,
    total: days.reduce((s, d) => s + d.count, 0), days,
    languages: { JavaScript: 52, PHP: 25, CSS: 13, HTML: 9, Python: 1 } };
}
