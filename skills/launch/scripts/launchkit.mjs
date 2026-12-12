#!/usr/bin/env node
// launchkit.mjs: the helper for the launch skill. Node 18+, no dependencies.
//
//   node launchkit.mjs check <url> [--links 20]      launch-readiness facts for a live site
//   node launchkit.mjs sites [--free] [--followed] [--no-account] [--json]
//                                                     launch sites with cost, account, link type, dates
//   node launchkit.mjs count "<text>"                 length in code points and UTF-16 units
//   node launchkit.mjs fit <max> "<text>"             shorten text to max UTF-16 units, at a sentence or word end
//
// It only reads. `check` fetches the maker's own site (the page, robots.txt, the share image,
// the favicon and up to --links links found on the page). `sites` makes two GET requests to
// yourhack.ai: the public launch-sites API and the comparison page it comes from. Nothing is
// posted anywhere, and no AI runs on any server: the thinking is done by the agent that runs this.

const ORIGIN = (process.env.YOURHACK_ORIGIN || 'https://yourhack.ai').replace(/\/+$/, '');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const PAGE_CAP = 1_500_000;

// ---- small helpers ---------------------------------------------------------------------------

async function fetchTimed(url, { method = 'GET', timeout = 10000, accept = 'text/html,application/xhtml+xml,*/*;q=0.8' } = {}) {
  const t0 = Date.now();
  // A normal browser's headers: some sites answer plain clients (curl, bots) with a different page.
  const res = await fetch(url, { method, redirect: 'follow', headers: { 'user-agent': UA, accept, 'accept-language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(timeout) });
  return { res, ms: Date.now() - t0 };
}

async function readCapped(res, cap = PAGE_CAP) {
  if (!res.body) return '';
  const reader = res.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
    if (size >= cap) { try { await reader.cancel(); } catch {} break; }
  }
  return new TextDecoder('utf-8').decode(Buffer.concat(chunks.map((c) => Buffer.from(c))));
}

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', hellip: '…', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', middot: '·', copy: '©', reg: '®', trade: '™', rarr: '→', larr: '←', bull: '•' };
function decode(s) {
  return String(s || '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      try { return String.fromCodePoint(n); } catch { return m; }
    }
    return NAMED[e.toLowerCase()] ?? m;
  });
}

function attrs(tag) {
  const out = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  const inner = tag.replace(/^<\s*[a-zA-Z0-9]+/, '').replace(/\/?>$/, '');
  let m;
  while ((m = re.exec(inner))) out[m[1].toLowerCase()] = decode(m[2] ?? m[3] ?? m[4] ?? '');
  return out;
}

// Quoted attribute values may hold ">" (an inline SVG favicon, a JSON data attribute), so a tag
// ends at the first ">" outside quotes.
const TAG_BODY = `(?:[^>"']|"[^"]*"|'[^']*')*`;
const tags = (html, name) => html.match(new RegExp(`<${name}\\b${TAG_BODY}>`, 'gi')) || [];
const clean = (s) => decode(String(s || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const len16 = (s) => String(s).length;
const lenCp = (s) => [...String(s)].length;
const abs = (href, base) => { try { return new URL(href, base).href; } catch { return null; } };
const quote = (s, max = 160) => { const t = String(s); return '"' + (t.length > max ? t.slice(0, max - 1) + '…' : t) + '"'; };

// Hosts that give free subdomains. BetaList names vercel.app, netlify.app and herokuapp.com as
// disqualifying, and SaaSHub rejects free subdomains (yourhack.ai/submit-your-tool, "How to get
// accepted"). The rest of this list is the same kind of host; a match is a strong hint, not a rule.
const FREE_HOSTS = [
  'vercel.app', 'netlify.app', 'herokuapp.com', 'github.io', 'gitlab.io', 'pages.dev', 'workers.dev',
  'onrender.com', 'fly.dev', 'railway.app', 'up.railway.app', 'replit.app', 'repl.co', 'glitch.me',
  'web.app', 'firebaseapp.com', 'surge.sh', 'netlify.com', 'azurewebsites.net', 'appspot.com',
  'wixsite.com', 'carrd.co', 'framer.website', 'framer.app', 'webflow.io', 'notion.site',
  'bubbleapps.io', 'blogspot.com', 'wordpress.com', 'squarespace.com', 'lovable.app', 'bolt.new',
  'streamlit.app', 'hf.space', 'itch.io', 'gumroad.com', 'super.site', 'softr.app', 'typedream.app',
];
function freeHost(host) {
  const h = host.toLowerCase().replace(/^www\./, '');
  return FREE_HOSTS.find((f) => h === f || h.endsWith('.' + f)) || '';
}

// ---- check ---------------------------------------------------------------------------------

const certError = (r) => /CERT|SSL|TLS/i.test((r && r.error) || '');
const CERT_HINT = 'A certificate error usually comes from antivirus or a proxy on this computer, not the site. Rerun with NODE_OPTIONS=--use-system-ca (Node 22+).';

const LOGIN_PATH = /\/(login|log-in|signin|sign-in|signup|sign-up|register|auth|account\/login)(\/|$|\?)/i;

async function linkStatus(url) {
  try {
    let { res } = await fetchTimed(url, { method: 'HEAD', timeout: 8000, accept: '*/*' });
    if ([403, 405, 501].includes(res.status) || res.status >= 500) {
      ({ res } = await fetchTimed(url, { timeout: 8000, accept: '*/*' }));
      try { await res.body?.cancel(); } catch {}
    }
    return { url, status: res.status, final: res.url, type: res.headers.get('content-type') || '' };
  } catch (e) {
    return { url, status: 0, error: e.name === 'TimeoutError' ? 'timeout' : (e.cause?.code || e.message) };
  }
}

async function pool(items, n, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k]); }
  }));
  return out;
}

async function check(rawUrl, maxLinks) {
  let start = String(rawUrl || '').trim();
  if (!start) throw new Error('Give the URL to check: node launchkit.mjs check https://example.com');
  if (!/^https?:\/\//i.test(start)) start = 'https://' + start;

  let page;
  try {
    page = await fetchTimed(start, { timeout: 15000 });
  } catch (e) {
    const code = e.name === 'TimeoutError' ? 'timeout after 15 s' : e.cause?.code || e.message;
    console.log(`FAIL  The site did not answer: ${start} (${code}).`);
    if (/CERT|SSL|TLS/i.test(String(code))) console.log('A certificate error can come from antivirus or a proxy on this computer. Rerun with NODE_OPTIONS=--use-system-ca (Node 22+), or open the site in a browser to compare.');
    else console.log('Nothing else can be checked until the page loads. Launch sites reject links that do not open.');
    process.exitCode = 2;
    return;
  }
  const { res, ms } = page;
  const finalUrl = res.url || start;
  const html = await readCapped(res);
  const fu = new URL(finalUrl);
  const rows = [];
  const add = (state, id, text, why = '') => rows.push({ state, id, text, why });

  // Head facts.
  const head = (html.match(/<head\b[\s\S]*?<\/head>/i) || [html])[0];
  const metas = tags(head, 'meta').map(attrs);
  const meta = (key) => {
    const m = metas.find((a) => (a.name || a.property || '').toLowerCase() === key);
    return m ? (m.content || '').trim() : '';
  };
  const links = tags(head, 'link').map(attrs);
  const title = clean((head.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
  const description = meta('description');
  const ogTitle = meta('og:title');
  const ogDesc = meta('og:description');
  const ogImage = meta('og:image') || meta('og:image:url') || meta('og:image:secure_url');
  const twCard = meta('twitter:card');
  const viewport = meta('viewport');
  const robotsMeta = [meta('robots'), meta('googlebot')].join(' ');
  const xRobots = res.headers.get('x-robots-tag') || '';
  const canonical = (links.find((l) => /(^|\s)canonical(\s|$)/i.test(l.rel || '')) || {}).href || '';
  const iconLinks = links.filter((l) => l.href && /(^|\s)(icon|apple-touch-icon)(\s|$)/i.test(l.rel || ''));
  const lang = (attrs((html.match(new RegExp(`<html\\b${TAG_BODY}>`, 'i')) || ['<html>'])[0]).lang || '').trim();
  const jsonLd = /<script[^>]+type\s*=\s*["']?application\/ld\+json/i.test(html);

  // Body text without scripts, styles, svg or comments: what a reviewer's tools and crawlers see
  // before JavaScript runs.
  const body = (html.match(/<body\b[\s\S]*$/i) || [html])[0]
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|svg|template|noscript)\b[\s\S]*?<\/\1>/gi, ' ');
  const h1s = (body.match(/<h1\b[\s\S]*?<\/h1>/gi) || []).map(clean).filter(Boolean);
  const text = clean(body);
  const words = text ? text.split(/\s+/).length : 0;
  const passwordField = /<input\b[^>]*type\s*=\s*["']?password/i.test(body);
  // A page whose content is built in the browser: little text in the HTML the server sends, plus
  // scripts. Its tags may still appear after JavaScript runs, so a missing tag is reported as
  // "not in the server HTML", which is exactly what link previews and launch-site cards read.
  const jsBuilt = words < 150 && (/<script\b[^>]*\bsrc\s*=/i.test(html) || /<div\b[^>]*\bid\s*=\s*["']?(root|app|__next|__nuxt|svelte)\b/i.test(html));
  const SERVER = jsBuilt ? ' in the HTML the server sends' : '';
  const JS_WHY = 'This page is built by JavaScript. Link previews, launch-site cards and many crawlers read only the HTML the server sends, so a tag added later by JavaScript is invisible to them. Put it in that HTML (static tags in index.html, prerendering or server-side rendering).';

  // 1. The page answers, over HTTPS.
  if (res.status >= 400) add('fix', 'status', `The page answers HTTP ${res.status}`, 'Launch sites and visitors need a page that opens.');
  add(fu.protocol === 'https:' ? 'ok' : 'fix', 'https', fu.protocol === 'https:' ? 'Served over HTTPS' : 'Not on HTTPS', fu.protocol === 'https:' ? '' : 'Browsers mark plain http sites as not secure. Turn on HTTPS.');

  // 2. Own domain.
  const fh = freeHost(fu.hostname);
  add(fh ? 'fix' : 'ok', 'domain', fh ? `Free subdomain (${fu.hostname}, on ${fh})` : `Own domain (${fu.hostname.replace(/^www\./, '')})`,
    fh ? 'The most common hard rejection: BetaList names vercel.app, netlify.app and herokuapp.com as disqualifying, and SaaSHub rejects free subdomains. A cheap domain removes two rejections before you write a word.' : '');

  // 3. Title and description (launchCheck.js thresholds).
  const tl = len16(title);
  add(!tl ? 'fix' : tl < 10 || tl > 65 ? 'warn' : 'ok', 'title', tl ? `Title, ${tl} characters: ${quote(title, 90)}` : `No <title>${SERVER}`,
    !tl ? (jsBuilt ? 'Previews and launch-site cards show the bare URL instead.' : 'Add a <title> that says what the product is.') : tl > 65 ? 'Google cuts titles around 60 characters.' : tl < 10 ? 'Very short. Say what the product does.' : '');
  const dl = len16(description);
  add(!dl ? 'fix' : dl < 50 || dl > 165 ? 'warn' : 'ok', 'description', dl ? `Meta description, ${dl} characters: ${quote(description, 170)}` : `No meta description${SERVER}`,
    !dl ? (jsBuilt ? 'Search results and link previews have no summary to show.' : 'Add <meta name="description" content="..."> with one or two sentences on what it does.') : dl > 165 ? 'Google cuts it around 155 to 160 characters.' : dl < 50 ? 'Short. One or two sentences on the benefit.' : '');

  // 4. Share card.
  let ogImageNote = '';
  if (ogImage) {
    const u = abs(ogImage, finalUrl);
    const r = u ? await linkStatus(u) : { status: 0, error: 'not a valid URL' };
    const isImg = /^image\//i.test(r.type || '');
    ogImageNote = `${u || ogImage} (${r.status || r.error}${r.type ? ', ' + r.type.split(';')[0] : ''})`;
    if (r.status === 200 && isImg) add('ok', 'ogImage', `Share image loads: ${ogImageNote}`);
    else if (certError(r)) add('warn', 'ogImage', `Share image set, could not verify it: ${ogImageNote}`, CERT_HINT);
    else if (r.status === 200) add('warn', 'ogImage', `Share image set, but it did not answer as an image: ${ogImageNote}`, 'Check the URL opens an image file.');
    else add('fix', 'ogImage', `Share image set, but it does not load: ${ogImageNote}`, 'Links shared on X, LinkedIn and Slack will show no picture.');
  } else {
    add('fix', 'ogImage', `No share image (og:image)${SERVER}`, 'Links shared on X, LinkedIn, Slack and in launch-site cards will show no picture.');
  }
  const missingOg = [ogTitle ? '' : 'og:title', ogDesc ? '' : 'og:description'].filter(Boolean).join(' and ');
  add(missingOg ? 'warn' : 'ok', 'og', missingOg ? `No ${missingOg}${SERVER}` : 'Open Graph title and description set', missingOg ? 'Shared links fall back to whatever the platform guesses.' : '');
  add(twCard ? 'ok' : 'warn', 'twitter', twCard ? `Twitter card: ${twCard}` : `No twitter:card${SERVER}`, twCard ? '' : 'Add summary_large_image for a big preview on X.');

  // 5. Favicon: an icon file that loads as an image (not the HTML page a single-page app returns
  // for every path), or an inline data: icon, which browsers show but sites that fetch a file miss.
  const inlineIcon = iconLinks.some((l) => /^data:/i.test(l.href));
  const fileIcon = iconLinks.find((l) => !/^data:/i.test(l.href));
  const iconUrl = abs(fileIcon ? fileIcon.href : '/favicon.ico', finalUrl);
  const icon = iconUrl ? await linkStatus(iconUrl) : { status: 0, error: 'not a valid URL' };
  const iconLoads = icon.status === 200 && !/text\/html/i.test(icon.type || '');
  const iconWhat = `${iconUrl}: ${icon.status || icon.error}${icon.type ? ', ' + icon.type.split(';')[0] : ''}`;
  if (certError(icon) && !inlineIcon) add('warn', 'favicon', `Favicon could not be verified (${iconWhat})`, CERT_HINT);
  else if (iconLoads) add('ok', 'favicon', `Favicon loads (${iconUrl})${inlineIcon ? ', plus an inline icon' : ''}`);
  else if (inlineIcon) add('ok', 'favicon', `Inline favicon (a data: URI in the HTML); the icon file ${fileIcon ? 'linked' : '/favicon.ico'} does not load as an image (${iconWhat})`,
    'Browsers show the inline icon. Some launch sites and link previews fetch an icon file instead, so a /favicon.ico or apple-touch-icon file is worth adding.');
  else add('warn', 'favicon', `No working favicon${SERVER} (${iconWhat})`, 'Launch sites show your icon next to the name, and tabs and bookmarks use it.' + (/text\/html/i.test(icon.type || '') ? ' The icon URL answers with an HTML page, not an image.' : ''));

  // 6. Mobile.
  add(viewport ? 'ok' : 'fix', 'viewport', viewport ? 'Mobile viewport set' : 'No mobile viewport', viewport ? '' : 'Add <meta name="viewport" content="width=device-width, initial-scale=1">. Much launch traffic is on phones.');

  // 7. Indexable.
  const noidx = /noindex/i.test(robotsMeta + ' ' + xRobots);
  add(noidx ? 'fix' : 'ok', 'indexable', noidx ? `Set to noindex (${(robotsMeta.trim() || 'X-Robots-Tag: ' + xRobots).trim()})` : 'Indexable (no noindex)', noidx ? 'Search engines are told to ignore this page. Remove noindex before launch.' : '');
  let robotsTxt = 'not found';
  try {
    const { res: rr } = await fetchTimed(abs('/robots.txt', finalUrl), { timeout: 8000, accept: 'text/plain,*/*' });
    if (rr.ok && /text\/plain/i.test(rr.headers.get('content-type') || '')) {
      const txt = await readCapped(rr, 200_000);
      let star = false;
      let blocksAll = false;
      for (const line of txt.split(/\r?\n/)) {
        const l = line.replace(/#.*/, '').trim();
        const m = /^(user-agent|disallow)\s*:\s*(.*)$/i.exec(l);
        if (!m) continue;
        if (/^user-agent$/i.test(m[1])) star = m[2].trim() === '*';
        else if (star && m[2].trim() === '/') blocksAll = true;
      }
      robotsTxt = blocksAll ? 'found, and it blocks every crawler (User-agent: * / Disallow: /)' : 'found, does not block the whole site';
      if (blocksAll) add('fix', 'robots', 'robots.txt blocks every crawler', 'Search engines and the link previews of some sites cannot read the site. Remove "Disallow: /" for User-agent: *.');
    } else robotsTxt = rr.ok ? `not found (the URL answers with ${(rr.headers.get('content-type') || 'something else').split(';')[0]}, not a robots.txt file)` : `not found (HTTP ${rr.status})`;
  } catch { robotsTxt = 'could not be read'; }

  // 8. One H1, canonical, lang, structured data, speed (launchCheck.js rules).
  // A JavaScript-built page may show its H1 to people after loading: a warning, not a fix.
  add(h1s.length === 1 ? 'ok' : h1s.length === 0 ? (jsBuilt ? 'warn' : 'fix') : 'warn', 'h1', h1s.length === 1 ? `One H1: ${quote(h1s[0], 100)}` : h1s.length === 0 ? `No H1 heading${SERVER || ' in the HTML'}` : `${h1s.length} H1 headings`,
    h1s.length === 1 ? '' : h1s.length === 0 ? (jsBuilt ? 'Visitors may see one after the page loads; crawlers that do not run JavaScript do not.' : 'Add one H1 that says what the product does.') : 'Use exactly one H1 per page.');
  add(canonical ? 'ok' : 'warn', 'canonical', canonical ? 'Canonical tag set' : `No canonical tag${SERVER}`, canonical ? '' : 'Add <link rel="canonical" href="..."> so shared and tracked URLs count as one page.');
  add(lang ? 'ok' : 'warn', 'lang', lang ? `Language set (${lang})` : 'No lang on <html>', lang ? '' : 'Add lang="en" (or yours) to the html tag.');
  add(jsonLd ? 'ok' : 'warn', 'jsonLd', jsonLd ? 'Structured data found' : `No structured data${SERVER}`, jsonLd ? '' : 'JSON-LD (Organization, SoftwareApplication) helps search engines and AI assistants understand the product.');
  add(ms < 800 ? 'ok' : ms < 2000 ? 'warn' : 'fix', 'speed', `Server answered in ${ms} ms`, ms < 800 ? '' : 'A slow first response hurts first impressions on launch day. One reading; run the check again before acting on it.');

  // 9. Text without JavaScript.
  add(words >= 150 ? 'ok' : 'warn', 'text', jsBuilt ? `Built by JavaScript: the server sends ${words} words of text` : `${words} words readable without JavaScript`,
    words >= 150 ? '' : 'Link previews, many crawlers and some reviewers\' tools do not run JavaScript, so they see an almost empty page. Prerendering or server-side rendering fixes it.');

  // 10. Links on the page.
  const anchors = tags(body, 'a').map(attrs);
  const seen = new Set();
  const found = [];
  for (const a of anchors) {
    if (!a.href || /^(mailto:|tel:|javascript:|#|data:)/i.test(a.href)) continue;
    const u = abs(a.href, finalUrl);
    if (!u || !/^https?:/i.test(u)) continue;
    const key = u.replace(/#.*$/, '');
    if (seen.has(key)) continue;
    seen.add(key);
    found.push(key);
  }
  const same = found.filter((u) => new URL(u).hostname === fu.hostname);
  const other = found.filter((u) => new URL(u).hostname !== fu.hostname);
  const toCheck = same.slice(0, maxLinks).concat(other.slice(0, Math.max(0, maxLinks - Math.min(same.length, maxLinks))));
  const results = await pool(toCheck, 4, linkStatus);
  // Broken = the server said so (404, 410, 5xx other than a 503 challenge) or the host does not
  // exist / refuses connections. Anything else (401/403/429, a 503, timeouts, TLS errors) can be
  // bot protection or this machine's network (antivirus or a proxy that inspects HTTPS), so it is
  // "check by hand", never "broken".
  const isBroken = (r) => r.status === 404 || r.status === 410 || (r.status >= 500 && r.status !== 503) || ['ENOTFOUND', 'ECONNREFUSED'].includes(r.error);
  const broken = results.filter(isBroken);
  const unsure = results.filter((r) => !isBroken(r) && (r.status === 0 || [401, 403, 429, 503].includes(r.status)));
  const tlsTrouble = unsure.some((r) => /CERT|SSL|TLS/i.test(r.error || ''));
  if (!found.length) add('warn', 'links', `No links${SERVER || ' in the HTML'}`, 'Navigation may be built by JavaScript. Click through the main links by hand.');
  else add(broken.length ? 'fix' : 'ok', 'links', `${toCheck.length} of ${found.length} links checked, ${broken.length} broken`, broken.length ? 'A broken link on launch day looks abandoned. Fix or remove them (listed below).' : '');

  // 11. Trust pages.
  const trust = {};
  for (const a of anchors) {
    const label = (clean(a['aria-label'] || '') + ' ' + (a.href || '')).toLowerCase();
    for (const [k, re] of [['privacy', /privacy/], ['terms', /terms|tos\b|legal/], ['contact', /contact|mailto:|support|help/], ['about', /about/], ['pricing', /pricing|plans/]]) {
      if (!trust[k] && re.test(label)) trust[k] = a.href;
    }
  }
  // Link text, too (the href alone misses "Contact" -> /c).
  const anchorTexts = (body.match(new RegExp(`<a\\b${TAG_BODY}>[\\s\\S]*?<\\/a>`, 'gi')) || []).map((x) => ({ text: clean(x).toLowerCase(), href: attrs((x.match(new RegExp(`<a\\b${TAG_BODY}>`, 'i')) || ['<a>'])[0]).href || '' }));
  for (const { text: t, href } of anchorTexts) {
    for (const [k, re] of [['privacy', /privacy/], ['terms', /terms|legal/], ['contact', /contact|support|email us/], ['about', /^about/], ['pricing', /pricing|plans/]]) {
      if (!trust[k] && re.test(t)) trust[k] = href;
    }
  }
  const hasContact = !!trust.contact || /mailto:/i.test(body);
  add(trust.privacy && hasContact ? 'ok' : 'warn', 'trust', `Privacy page: ${trust.privacy ? 'yes' : 'not found'} · Contact: ${hasContact ? 'yes' : 'not found'}${trust.privacy && hasContact ? '' : SERVER}`,
    trust.privacy && hasContact ? '' : 'Reviewers and careful visitors look for who runs the product and what happens to their data. A privacy page and a contact address are cheap trust.' + (jsBuilt ? ' The links may appear after JavaScript runs: ask the maker before calling them missing.' : ''));

  // ---- print ----
  const mark = { ok: 'OK  ', warn: 'WARN', fix: 'FIX ' };
  console.log(`Launch readiness: ${start}`);
  console.log(`Final URL: ${finalUrl} (HTTP ${res.status}, ${ms} ms, ${(res.headers.get('content-type') || '?').split(';')[0]}), read on ${new Date().toISOString().slice(0, 10)}`);
  console.log('');
  if (jsBuilt) console.log(`NOTE  ${JS_WHY} Lines that say "in the HTML the server sends" may look fine in a browser.\n`);
  for (const st of ['fix', 'warn', 'ok']) {
    for (const r of rows.filter((x) => x.state === st)) console.log(`${mark[st]}  ${r.id.padEnd(11)} ${r.text}${r.why ? '\n                  ' + r.why : ''}`);
  }
  console.log('');
  console.log('FOR YOUR JUDGEMENT (the agent decides these from the facts below):');
  if (jsBuilt) {
    console.log(`- Value proposition above the fold: cannot be judged from the server HTML (${words} words). Use the title and meta description as the stated pitch, and ask the maker what a visitor sees first.`);
  } else {
    const h1At = body.search(/<h1\b/i);
    const fromH1 = h1At >= 0 ? clean(body.slice(h1At)).split(/\s+/).slice(0, 60).join(' ') : '';
    console.log(`- Value proposition above the fold. ${fromH1 ? 'The H1 and the words after it:' : 'No H1; the first words of the page:'}`);
    console.log(`  ${quote(fromH1 || text.split(/\s+/).slice(0, 60).join(' '), 520)}`);
    if (fromH1) console.log(`  First words of the page (menus included): ${quote(text.split(/\s+/).slice(0, 30).join(' '), 260)}`);
  }
  console.log('  The page may show visitor data (an IP address, a location, a name). Never copy that into LAUNCH.md.');
  const signals = [];
  if (LOGIN_PATH.test(fu.pathname + fu.search) && fu.href !== new URL(start).href) signals.push(`the URL redirected to a sign-in path (${fu.pathname})`);
  else if (LOGIN_PATH.test(fu.pathname)) signals.push(`the URL is a sign-in path (${fu.pathname})`);
  if (passwordField) signals.push('a password field is on the page');
  const gate = [...new Set((text.match(/\b(?:sign|log)\s?(?:in|up) (?:to|for|with) [a-z]+|create (?:an|a free|your) account to [a-z]+|login required|account required/gi) || []).map((x) => x.toLowerCase()))];
  if (gate.length) signals.push(`the page says: ${gate.slice(0, 4).map((g) => '"' + g + '"').join(', ')}`);
  if (passwordField && words < 120) signals.push(`only ${words} words besides the form`);
  console.log(`- Login wall before value: ${signals.length ? 'possible: ' + signals.join('; ') : 'no sign-in wall seen in the HTML'}`);
  console.log(`- Trust links found: ${Object.entries(trust).map(([k, v]) => `${k} -> ${v}`).join(' · ') || 'none'}`);
  console.log(`- robots.txt: ${robotsTxt}${xRobots ? ` · X-Robots-Tag: ${xRobots}` : ''}`);
  console.log(`- Meta: og:title ${ogTitle ? quote(ogTitle, 90) : 'none'} · og:description ${ogDesc ? quote(ogDesc, 160) : 'none'}`);
  if (broken.length) {
    console.log('- Broken links:');
    for (const b of broken) console.log(`    ${b.status || b.error}  ${b.url}`);
  }
  if (unsure.length) {
    console.log('- Links that refused or timed out (often bot protection, check by hand):');
    for (const b of unsure) console.log(`    ${b.status || b.error}  ${b.url}`);
    if (tlsTrouble) console.log('  Certificate errors usually come from antivirus or a proxy on this computer, not from the site. Rerun with NODE_OPTIONS=--use-system-ca (Node 22+) to use the system certificates.');
  }
  if (found.length > toCheck.length) console.log(`- ${found.length - toCheck.length} more links were not checked (raise --links to check more).`);
  // "Featured on" badges and footer links show where the product is already listed.
  const hosts = [...new Set(other.map((u) => new URL(u).hostname.replace(/^www\./, '')))];
  if (hosts.length) console.log(`- Other sites this page links to (compare with the launch-site list: the product may already be listed there): ${hosts.slice(0, 300).join(', ')}${hosts.length > 300 ? ` and ${hosts.length - 300} more` : ''}`);
}

// ---- sites ---------------------------------------------------------------------------------

// The "What it lists" and "Worth knowing" notes of each site, read from the comparison page the
// API rows come from (the API does not carry them). Returns {} if the page cannot be read.
async function siteNotes() {
  try {
    const { res } = await fetchTimed(`${ORIGIN}/submit-your-tool`, { timeout: 20000 });
    if (!res.ok) return {};
    const html = await readCapped(res, 3_000_000);
    const out = {};
    for (const m of html.matchAll(/<section class="wts-card" id="([a-z0-9-]+)">([\s\S]*?)<\/section>/g)) {
      const notes = {};
      for (const r of m[2].matchAll(/<dt>([\s\S]*?)<\/dt><dd>([\s\S]*?)<\/dd>/g)) notes[clean(r[1])] = clean(r[2]);
      out[m[1]] = { fits: notes['What it lists'] || '', watch: notes['Worth knowing'] || '' };
    }
    return out;
  } catch {
    return {};
  }
}

async function sites(flags) {
  const q = new URLSearchParams();
  if (flags.free) q.set('free', '1');
  if (flags.followed) q.set('followed', '1');
  if (flags.noAccount) q.set('no_account', '1');
  const url = `${ORIGIN}/api/v1/launch-sites${q.toString() ? '?' + q : ''}`;
  const { res } = await fetchTimed(url, { accept: 'application/json', timeout: 20000 });
  if (!res.ok) throw new Error(`${url} answered HTTP ${res.status}`);
  const data = await res.json();
  if (!data || !data.ok || !Array.isArray(data.sites)) throw new Error(`${url} did not return the expected list`);
  const notes = await siteNotes();
  for (const s of data.sites) Object.assign(s, notes[s.id] || { fits: '', watch: '' });
  if (flags.json) {
    console.log(JSON.stringify(data, null, 2));
    return;
  }
  console.log(`${data.count} launch sites from ${data.source_url} (table checked on ${data.table_checked_on}; sorted by name, not ranked)`);
  console.log(`API: ${url}`);
  console.log(`Note from the source: ${data.note}`);
  if (!Object.keys(notes).length) console.log('(The "lists" and "worth knowing" notes could not be read this time; open each details link instead.)');
  for (const s of data.sites) {
    const when = s.fees_checked_on === s.link_checked_on ? `checked ${s.fees_checked_on}` : `fees checked ${s.fees_checked_on}, link checked ${s.link_checked_on}`;
    const stale = s.recheck === 'blocked' ? ` (the site blocked the ${data.table_checked_on} re-check; these cells are the earlier read)` : s.recheck === 'fees' ? ' (listing page blocked on the last pass, so the link type is the earlier read)' : '';
    console.log('');
    console.log(`[${s.id}] ${s.name}${s.ours ? '  <- OURS: yourhack.ai runs this table and this site' : ''}`);
    console.log(`  cost: ${s.cost} | account: ${s.account} | link: ${s.link_label} | review: ${s.review}`);
    console.log(`  ${when}${stale}`);
    console.log(`  submit: ${s.submit_url}`);
    console.log(`  details: ${s.details_url}`);
    if (s.best_for) console.log(`  best for: ${s.best_for}`);
    if (s.fits) console.log(`  lists: ${s.fits}`);
    if (s.watch) console.log(`  worth knowing: ${s.watch}`);
  }
}

// ---- count and fit (yourhack Launch Kit rules, src/launchKit.js) ----------------------------

// Words that should not end a shortened line ("Convert PDFs and" -> "Convert PDFs").
const DANGLING = /\s+(?:and|or|but|with|for|to|the|a|an|of|in|on|by|at|from|into|your|our|its|that|which|&|\+|-|–|—)$/i;

function headUnits(text, n) {
  const c = text.charCodeAt(n - 1);
  return text.slice(0, c >= 0xd800 && c <= 0xdbff ? n - 1 : n);
}

// Shortens text to at most max UTF-16 units: whole text if it fits; else as many whole sentences
// as fit when they fill at least half the room; else a cut at a word end with one "…". Text
// without spaces to break at is cut at the limit, never inside a surrogate pair.
export function fitText(raw, max, { sentences: bySentence = true } = {}) {
  const text = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
  if (len16(text) <= max) return text;
  if (bySentence) {
    const sentences = text.split(/(?<=[.!?…]["'”’)\]]*)\s+(?=["“'‘(]?[A-Z0-9])/);
    let out = '';
    for (const s of sentences) {
      const next = out ? out + ' ' + s : s;
      if (len16(next) > max) break;
      out = next;
    }
    if (out && len16(out) >= max / 2) return out;
  }
  const room = max - 1;
  const hard = headUnits(text, room);
  let headStr = hard;
  if (!/\s/.test(text.charAt(hard.length) || ' ')) {
    const trimmed = headStr.replace(/\s+\S*$/, '');
    headStr = trimmed && trimmed !== headStr && len16(trimmed) >= room / 2 ? trimmed : headStr;
  }
  let prev;
  do {
    prev = headStr;
    headStr = headStr.replace(/[\s,;:\-–—/(\[{&+]+$/, '').replace(DANGLING, '');
  } while (headStr !== prev && headStr);
  if (!headStr) headStr = hard;
  return /[.!?]$/.test(headStr) ? headStr : headStr + '…';
}

async function stdinText() {
  if (process.stdin.isTTY) return '';
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  return Buffer.concat(chunks).toString('utf8').replace(/\r?\n$/, '');
}

// ---- main ----------------------------------------------------------------------------------

const [cmd, ...rest] = process.argv.slice(2);
const flag = (name) => rest.includes(name);
const opt = (name, dflt) => { const i = rest.indexOf(name); return i >= 0 && rest[i + 1] ? rest[i + 1] : dflt; };
const positional = rest.filter((a, i) => !a.startsWith('--') && !(i > 0 && rest[i - 1] === '--links'));

try {
  if (cmd === 'check') {
    await check(positional[0], Math.max(0, Math.min(60, Number(opt('--links', 20)) || 0)));
  } else if (cmd === 'sites') {
    await sites({ free: flag('--free'), followed: flag('--followed'), noAccount: flag('--no-account'), json: flag('--json') });
  } else if (cmd === 'count') {
    const t = positional.length ? positional.join(' ') : await stdinText();
    console.log(`${lenCp(t)} characters (code points) · ${len16(t)} UTF-16 units (what a form's maxlength counts)`);
  } else if (cmd === 'fit') {
    const max = Number(positional[0]);
    if (!Number.isInteger(max) || max < 2) throw new Error('Usage: node launchkit.mjs fit <max> "<text>"');
    const t = positional.length > 1 ? positional.slice(1).join(' ') : await stdinText();
    const out = fitText(t, max);
    console.log(out);
    console.error(`(${len16(out)} / ${max} UTF-16 units, ${lenCp(out)} code points)`);
  } else {
    console.log('Usage:\n  node launchkit.mjs check <url> [--links 20]\n  node launchkit.mjs sites [--free] [--followed] [--no-account] [--json]\n  node launchkit.mjs count "<text>"\n  node launchkit.mjs fit <max> "<text>"');
    process.exitCode = cmd ? 1 : 0;
  }
} catch (e) {
  console.error('launchkit: ' + (e && e.message ? e.message : e));
  process.exitCode = 1;
}
