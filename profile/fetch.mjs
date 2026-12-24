import { readFile, writeFile, mkdir } from 'node:fs/promises';

const cfg = JSON.parse(await readFile(new URL('config.json', import.meta.url)));
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('No GITHUB_TOKEN set, skipping fetch.');
  process.exit(0);
}

async function gql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${token}`, 'user-agent': 'profile-cards' },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json();
  if (!res.ok || body.errors) throw new Error(JSON.stringify(body.errors ?? body));
  return body.data;
}

const { user } = await gql(`query($login:String!){ user(login:$login){
  followers { totalCount } pullRequests { totalCount } issues { totalCount }
  contributionsCollection { totalCommitContributions
    contributionCalendar { totalContributions weeks { contributionDays { date contributionCount contributionLevel } } } }
}}`, { login: cfg.username });

const repos = [];
let cursor = null, total = 0;
do {
  const { user: u } = await gql(`query($login:String!,$cursor:String){ user(login:$login){
    repositories(first:100, after:$cursor, ownerAffiliations:OWNER, privacy:PUBLIC, isFork:false){
      totalCount pageInfo { hasNextPage endCursor }
      nodes { stargazerCount languages(first:20){ edges { size node { name } } } } } }}`,
    { login: cfg.username, cursor });
  const r = u.repositories;
  total = r.totalCount;
  repos.push(...r.nodes);
  cursor = r.pageInfo.hasNextPage ? r.pageInfo.endCursor : null;
} while (cursor);

const languages = {};
for (const r of repos) for (const e of r.languages.edges) languages[e.node.name] = (languages[e.node.name] ?? 0) + e.size;

const cal = user.contributionsCollection.contributionCalendar;
const levels = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'];
const data = {
  commits: user.contributionsCollection.totalCommitContributions,
  pullRequests: user.pullRequests.totalCount,
  issues: user.issues.totalCount,
  stars: repos.reduce((s, r) => s + r.stargazerCount, 0),
  repos: total,
  followers: user.followers.totalCount,
  total: cal.totalContributions,
  days: cal.weeks.flatMap(w => w.contributionDays.map(d => ({ date: d.date, count: d.contributionCount, level: levels.indexOf(d.contributionLevel) }))),
  languages,
};
await mkdir(new URL('data/', import.meta.url), { recursive: true });
await writeFile(new URL('data/github.json', import.meta.url), JSON.stringify(data, null, 1));
console.log(`Saved data for ${cfg.username}: ${data.total} contributions, ${data.repos} repos.`);
