// Syncs this repo with the live yourhack.ai site (run by .github/workflows/sync.yml every 6 hours).
//
// Reads only public endpoints: /api/directory (launches), /api/tools, /api/categories, /openapi.json.
// Writes LAUNCHES.md, TOOLS.md, launches.json, catalog.json and openapi.json.
// README.md is the launch skill's README, written by hand: this script never writes it.
//
// Safety: if the site is down, a feed is malformed or empty, or a count drops by more than 25% since
// the last sync, it writes NOTHING and exits 1 (the Action run shows as failed). If nothing changed,
// it writes nothing and exits 0, so the repo only gets a commit when the site really changed.
//
// Local test against another host: API_BASE=https://yourhack-staging.example node scripts/sync.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://yourhack.ai';
const API = (process.env.API_BASE || SITE).replace(/\/+$/, '');
const MAX_DROP = 0.25;
const NEWEST = 20;

// Launch categories, in the site's own order (src/directory/listings.js DIRECTORY_GROUPS).
const GROUPS = [
  ['ai', 'AI'], ['developer', 'Developer Tools'], ['design', 'Design & Creative'], ['marketing', 'Marketing & Sales'],
  ['productivity', 'Productivity'], ['finance', 'Finance'], ['web3', 'Web3 & Crypto'], ['ecommerce', 'Ecommerce'],
  ['social', 'Social & Community'], ['health', 'Health & Fitness'], ['education', 'Education'],
  ['lifestyle', 'Lifestyle & Travel'], ['games', 'Games & Entertainment'], ['data', 'Data & Analytics'],
  ['privacy', 'Privacy & Security'], ['tools', 'Tools'], ['other', 'Other'],
];
const GROUP_NAME = Object.fromEntries(GROUPS);

function fail(msg) {
  console.error('SYNC STOPPED, nothing written: ' + msg);
  process.exit(1);
}

async function getJson(path) {
  let last;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(API + path, { headers: { accept: 'application/json', 'user-agent': 'yourhack-repo-sync' }, signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error(`${path} answered ${res.status}`);
      return await res.json();
    } catch (e) {
      last = e;
      if (attempt === 1) await new Promise((r) => setTimeout(r, 5000));
    }
  }
  fail(`${path}: ${last && last.message}`);
}

// One line of maker-written text, safe inside Markdown (no tables, links or HTML can break out).
function md(s, max = 160) {
  let t = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (t.length > max) t = t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
  return t.replace(/[\\`*_[\]<>|#]/g, (m) => '\\' + m);
}

function safeUrl(u, mustHost) {
  try {
    const x = new URL(String(u));
    if (x.protocol !== 'https:' && x.protocol !== 'http:') return null;
    if (mustHost && x.hostname !== mustHost) return null;
    return x.href;
  } catch {
    return null;
  }
}

function host(u) {
  try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; }
}

function readPrev(file) {
  try { return JSON.parse(readFileSync(join(ROOT, file), 'utf8')); } catch { return null; }
}

function checkDrop(label, now, prev) {
  if (prev && prev >= 10 && now < prev * (1 - MAX_DROP)) fail(`${label} dropped from ${prev} to ${now} (more than ${MAX_DROP * 100}%)`);
}

const [dir, tools, cats, openapi] = await Promise.all([
  getJson('/api/directory'), getJson('/api/tools'), getJson('/api/categories'), getJson('/openapi.json'),
]);

// ---- validate ----
if (!dir || !Array.isArray(dir.listings) || dir.count !== dir.listings.length) fail('/api/directory is malformed');
if (!tools || !Array.isArray(tools.tools) || tools.count !== tools.tools.length) fail('/api/tools is malformed');
if (!cats || !Array.isArray(cats.categories) || !cats.categories.length) fail('/api/categories is malformed');
if (!openapi || !openapi.openapi || !openapi.paths) fail('/openapi.json is malformed');

const siteHost = new URL(SITE).hostname;
const launches = [];
let skipped = 0;
for (const l of dir.listings) {
  if (l.source !== 'maker') continue;
  // Listing pages always live on yourhack.ai, also when testing against staging.
  const page = l.id ? `${SITE}/directory/${encodeURIComponent(l.id)}` : null;
  const site = safeUrl(l.externalUrl);
  if (!page || !site || !l.name) { skipped++; continue; }
  launches.push({
    id: String(l.id),
    name: String(l.name),
    url: page,
    externalUrl: site,
    tagline: String(l.tagline || ''),
    category: GROUP_NAME[l.category] ? l.category : 'other',
    listedAt: typeof l.listedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(l.listedAt) ? l.listedAt : null,
    featured: l.featured === true,
  });
}
if (!launches.length) fail('no live launches in /api/directory');
if (tools.count < 100) fail(`only ${tools.count} tools in /api/tools`);
checkDrop('launches', launches.length, (readPrev('launches.json') || {}).count);
checkDrop('tools', tools.count, (readPrev('catalog.json') || {}).count);
const toolRows = tools.tools.filter((t) => t && t.id && t.name && safeUrl(t.url, siteHost));

// ---- build ----
const STAMP = '@@SYNCED@@';
const featured = launches.filter((l) => l.featured);
const hasDates = launches.some((l) => l.listedAt);
const catCount = cats.categories.filter((c) => c.toolCount > 0);
const item = (l) => `- [${md(l.name, 80)}](${l.url})${l.tagline ? ': ' + md(l.tagline) : ''} · [${md(host(l.externalUrl), 60)}](${l.externalUrl})`;

const out = [];
out.push('# Launches on yourhack.ai');
out.push('');
out.push(`**[yourhack.ai](${SITE}) is a free launch directory: indie makers and AI builders list what they shipped, and people find it.** ` +
  `It also has **${tools.count} free browser tools** that run on the page with no sign-up.`);
out.push('');
out.push('The main thing in this repo is the [launch skill](./README.md) for Claude Code. This page is the launch list, kept in sync with the site.');
out.push('');
// No count of launches anywhere in this file.
// Keep the " · " after the stamp: stampRe below needs it to ignore a timestamp-only change.
out.push(`This repo is synced from the live site every 6 hours by [a GitHub Action](./.github/workflows/sync.yml). Last change synced: ${STAMP} · ${tools.count} tools.`);
out.push('');
out.push(`- 🚀 **List your launch:** ${SITE}/submit`);
// 41 = rows in the comparison table on /submit-your-tool (re-read 2026-12-11). Update it when that table changes.
out.push(`- 🧭 **Where to launch your side project:** [a free comparison of 41 launch sites](${SITE}/submit-your-tool)`);
out.push(`- 🆕 **All launches on the site:** ${SITE}/launches`);
out.push(`- 🤖 **For AI assistants:** ${SITE}/llms.txt`);
out.push(`- 🔌 **Free API:** [jump to the API](#api) · OpenAPI at ${SITE}/openapi.json`);
out.push(`- 🛠️ **Launch from your AI agent:** [MCP server + launch API](#launch-from-your-ai-agent) for Claude Code and Cursor`);
out.push('');
out.push('## ⭐ Featured this week');
out.push('');
if (featured.length) {
  out.push('Featured listings are paid Featured weeks on yourhack.ai (paid placement).');
  out.push('');
  for (const l of featured) out.push(item(l));
} else {
  out.push(`No Featured week is running right now. [Feature a launch](${SITE}/featured) to pin it here, on the yourhack.ai homepage and at the top of Launches for 7 days.`);
}
out.push('');
out.push('## 🆕 Newest launches');
out.push('');
out.push(hasDates ? '| Launch | What it is | Category | Listed |' : '| Launch | What it is | Category |');
out.push(hasDates ? '| ------ | ---------- | -------- | ------ |' : '| ------ | ---------- | -------- |');
for (const l of launches.slice(0, NEWEST)) {
  const cells = [`[${md(l.name, 60)}](${l.url})`, md(l.tagline, 110), md(GROUP_NAME[l.category])];
  if (hasDates) cells.push(l.listedAt || '');
  out.push('| ' + cells.join(' | ') + ' |');
}
out.push('');
out.push('## All launches by category');
out.push('');
out.push('Newest first in each category. The first link opens the listing on yourhack.ai, the second the maker\'s own site.');
for (const [id, name] of GROUPS) {
  const rows = launches.filter((l) => l.category === id);
  if (!rows.length) continue;
  out.push('');
  out.push(`### ${name}`);
  out.push('');
  for (const l of rows) out.push(item(l));
}
out.push('');
out.push(`## ${tools.count} free browser tools`);
out.push('');
out.push('Every tool runs in your browser: no sign-up, nothing to install. The full list with descriptions is in [TOOLS.md](./TOOLS.md).');
out.push('');
out.push('| Category | Tools |');
out.push('| -------- | ----- |');
for (const c of catCount) out.push(`| [${md(c.name, 60)}](${safeUrl(c.url, siteHost) || SITE}) | ${c.toolCount} |`);
out.push('');
// Launch API + MCP server. Facts: /developers on the site.
out.push('## Launch from your AI agent');
out.push('');
out.push('Claude Code, Cursor or any MCP client can launch your project on yourhack.ai, check it, list other launch sites and get the Fast Track payment link. **The agent never pays:** it only gets a Stripe Checkout link that you open and pay in your own browser.');
out.push('');
out.push(`1. Sign in on ${SITE}/my and press **Create API key**. The key is shown once; yourhack keeps a hash of it and its first 12 characters, never the whole key.`);
out.push('2. Add the MCP server. Claude Code (add `--scope user` to have it in every project):');
out.push('');
out.push('```bash');
out.push(`claude mcp add --transport http yourhack ${SITE}/mcp --header "Authorization: Bearer YOUR_API_KEY"`);
out.push('```');
out.push('');
out.push('Cursor: put this in `~/.cursor/mcp.json` (every project) or `.cursor/mcp.json` (one project), with YOURHACK_API_KEY set in your environment:');
out.push('');
out.push('```json');
out.push(JSON.stringify({ mcpServers: { yourhack: { url: SITE + '/mcp', headers: { Authorization: 'Bearer ${env:YOURHACK_API_KEY}' } } } }, null, 2));
out.push('```');
out.push('');
out.push('| Tool | What it does | Key |');
out.push('| ---- | ------------ | --- |');
out.push('| `launch_project` | Lists a project by its URL, the same as the website form: AI drafts the listing from the page, it joins the free review queue, and the reply has the review due date and the Fast Track link | yes |');
out.push('| `project_status` | In review (with the due date), passed review (with the badge line to add), live (with the link) or not listed | yes |');
out.push('| `where_to_launch` | Other launch sites from the comparison table on /submit-your-tool: cost, account, link type, review time, the date each was read | no |');
out.push('| `fast_track` | A Stripe Checkout link for Fast Track ($9) or the Launch bundle ($25) | yes |');
out.push('');
out.push(`The same functions are a REST API under \`/api/v1\` (Bearer key): spec at ${SITE}/openapi-launch.json, docs at ${SITE}/developers. Limit: 3 new launches per account per UTC day (all of its keys together).`);
out.push('');
out.push('## API');
out.push('');
out.push('Free, no auth, CORS-open. Metadata only.');
out.push('');
out.push('| Method | Endpoint | Returns |');
out.push('| ------ | -------- | ------- |');
out.push('| `GET` | `/api/directory` | Every live launch (`source: "maker"`) plus our curated picks: `{ count, listings: [{ id, name, url, externalUrl, tagline, category, featured, listedAt, source }] }` |');
out.push('| `GET` | `/api/tools` | Every tool: `{ count, tools: [{ id, name, category, url, description, keywords }] }` |');
out.push('| `GET` | `/api/tools/{id}` | One tool, or `404` |');
out.push('| `GET` | `/api/categories` | Tool categories with counts |');
out.push('| `GET` | `/openapi.json` | OpenAPI 3.1 spec (a copy is in [openapi.json](./openapi.json)) |');
out.push('');
out.push('```bash');
out.push('# Every live launch');
out.push(`curl -s ${SITE}/api/directory`);
out.push('');
out.push('# One tool');
out.push(`curl -s ${SITE}/api/tools/json-formatter`);
out.push('```');
out.push('');
out.push('Zero-dependency clients: [JavaScript](./clients/javascript) (Node 18+ or browser) and [Python](./clients/python) (standard library only).');
out.push('');
out.push('Snapshots in this repo, refreshed by the same sync: [launches.json](./launches.json) (live launches) and [catalog.json](./catalog.json) (tools).');
out.push('');
out.push('## License');
out.push('');
out.push('Code in this repo (the launch skill, the clients and the sync script) is MIT. Launch names, taglines and links belong to their makers.');
out.push('');
const launchesMd = out.join('\n');

const t = [];
t.push(`# ${tools.count} free browser tools on yourhack.ai`);
t.push('');
t.push(`Synced from ${SITE}/api/tools. Every tool runs in your browser, no sign-up. Back to the [launch list](./LAUNCHES.md).`);
const byCat = new Map();
for (const r of toolRows) { if (!byCat.has(r.category)) byCat.set(r.category, []); byCat.get(r.category).push(r); }
for (const c of cats.categories) {
  const rows = byCat.get(c.id) || [];
  if (!rows.length) continue;
  t.push('');
  t.push(`## ${md(c.name, 60)} (${rows.length})`);
  t.push('');
  for (const r of rows) t.push(`- [${md(r.name, 80)}](${r.url})${r.description ? ': ' + md(r.description, 140) : ''}`);
}
t.push('');
const toolsMd = t.join('\n');

// README.md is not in this list on purpose (see the top of this file).
const files = {
  'LAUNCHES.md': launchesMd,
  'TOOLS.md': toolsMd,
  'launches.json': JSON.stringify({ source: `${SITE}/api/directory`, count: launches.length, launches }, null, 2) + '\n',
  'catalog.json': JSON.stringify({ source: `${SITE}/api/tools`, count: tools.count, tools: tools.tools }, null, 2) + '\n',
  'openapi.json': JSON.stringify(openapi, null, 2) + '\n',
};

// Only write when something other than the timestamp changed.
const stampRe = /Last change synced: [^·]+·/;
const norm = (s) => String(s).replace(stampRe, 'Last change synced: X ·');
const changed = Object.entries(files).filter(([f, body]) => {
  const p = join(ROOT, f);
  return !existsSync(p) || norm(readFileSync(p, 'utf8')) !== norm(body.replace(STAMP, 'X'));
});
if (!changed.length) {
  console.log(`No change: ${launches.length} launches (${featured.length} featured), ${tools.count} tools.`);
  process.exit(0);
}
const now = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
for (const [f, body] of Object.entries(files)) writeFileSync(join(ROOT, f), body.replace(STAMP, now));
console.log(`Synced: ${launches.length} launches (${featured.length} featured, ${skipped} skipped), ${tools.count} tools. Changed: ${changed.map(([f]) => f).join(', ')}`);
