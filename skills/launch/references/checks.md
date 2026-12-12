# Launch-readiness checks

What each check means, the rule behind it and why a launch site or a visitor cares. The thresholds match the free launch check on yourhack.ai (yourhack.ai/launch-readiness-checker). The quoted advice is from "How to get accepted" on yourhack.ai/submit-your-tool, where each point is traced to a launch site's own published rules.

Report each result as the fact plus one reason. No score is needed.

## Fix before launching

These get a submission rejected or make a visitor leave.

| Check | Rule | Why |
| --- | --- | --- |
| Page opens | HTTP 200 on the URL you will submit | Launch sites and visitors need a page that opens. |
| HTTPS | The final URL is https | Browsers mark plain http sites as not secure. |
| Own domain | Not a free subdomain (vercel.app, netlify.app, herokuapp.com, github.io, pages.dev and similar) | "This is the single most common hard rejection on the list. SaaSHub says products that are not released yet 'will be rejected immediately' and rejects free subdomains outright. BetaList says your startup must have its own domain and names vercel.app, netlify.app and herokuapp.com as disqualifying. A $10 domain removes two rejections before you write a word." |
| Released | A working product, not only a waitlist | SaaSHub rejects landing pages that are just an email form for a waiting list, and says unreleased products "will be rejected immediately". |
| Indexable | No `noindex` in a robots meta tag or an `X-Robots-Tag` header, and robots.txt does not block the whole site | Search engines are told to ignore the page. Remove it before launch. |
| Share image | `og:image` is set and loads as an image | Links shared on X, LinkedIn, Slack and in launch-site cards show no picture without it. |
| Mobile viewport | `<meta name="viewport" content="width=device-width, initial-scale=1">` | Without it, phones show a shrunken desktop page. |
| H1 | At least one H1 that says what the product does (more than one is only a warning) | The H1 is the first thing a reviewer reads. |
| Broken links | No 404, 410 or 5xx among the links checked | A broken link on launch day looks abandoned. |
| Value proposition above the fold | Your judgement, from the H1 and the first words of the page | "Reviewers are giving you seconds, not minutes. BetaList states it prioritises submissions with a clear value proposition... Write the sentence that says what the thing does and who it is for, and put it where a reviewer lands." |
| No login wall before value | Your judgement, from the sign-in signals the check prints | "If a reviewer has to create an account to see anything work, many will close the tab and mark it unclear rather than fight through your onboarding. Make at least one real thing usable, or visible in a working demo, without signing in." |

## Worth fixing

| Check | Rule | Why |
| --- | --- | --- |
| Title | 10 to 65 characters | Google cuts titles around 60 characters; under 10 says too little. |
| Meta description | 50 to 165 characters | Google cuts it around 155 to 160 characters. Launch sites and link previews often reuse it. |
| Open Graph title and description | Both set | Shared links otherwise show whatever the platform guesses. |
| Twitter card | `twitter:card` set, ideally `summary_large_image` | A big preview on X instead of a small one. |
| Favicon | An icon link or /favicon.ico that loads | Launch sites show your icon next to the name. |
| Canonical | `<link rel="canonical">` set | Shared and tracked URLs count as one page. |
| Language | `lang` on `<html>` | Helps search engines and screen readers. |
| Structured data | JSON-LD present | Helps search engines and AI assistants understand the product. |
| Response time | Under 800 ms is good, 800 to 2000 ms is a warning, over 2000 ms is a fix | A slow first response hurts first impressions on launch day. |
| Text without JavaScript | At least 150 words in the HTML | Below that, link previews, crawlers and some reviewers' tools see an almost empty page. |
| Privacy page and contact | Both linked from the page | Reviewers and careful visitors look for who runs the product and what happens to their data. |
| English | The product works in English | "AlternativeTo requires apps to support English and SaaSHub rejects products that are not in English." Only matters for the sites that ask for it. |

## Also tell the maker (from the same advice)

- **Real screenshots.** "Mockups on gradient backgrounds tell a reviewer nothing about whether the product exists. A plain screenshot of the actual interface doing the actual job is more persuasive."
- **Name your competitors.** "SaaSHub says outright that a submission will be 'slowed down and put to the bottom of the queue' if competitors are not listed." Ask the maker which products theirs replaces if the site does not say.
- **Submit from an email on the product's own domain.** "SaaSHub says verifying gives your submission higher priority and requires an address on the product domain."

## Pages built by JavaScript

When the server sends little text and the page is built in the browser, the check prints a NOTE and says "in the HTML the server sends" on each missing item. Report it exactly that way: "the HTML the server sends has no og:image", never "the site has no og:image" or "the site has no title". The tags may well appear in a browser. They still matter, because link previews (X, LinkedIn, Slack), launch-site cards and many crawlers read only the server HTML. The fix is to put the title, description and Open Graph tags in that HTML: static tags in `index.html`, prerendering, or server-side rendering. Do not judge the value proposition from such a page: use the title and meta description as the stated pitch and ask the maker what a visitor sees first.

## How to judge the two manual checks

**Value proposition above the fold.** Read the H1 and the first words the check prints (they are what a reviewer sees before scrolling, roughly). Pass when a stranger can say what it does and for whom from those alone. Fail when it is only a slogan, only the product name, or only a sign-up form. Quote the words you judged.

**Login wall.** Pass when something real is usable or visible without an account: the tool itself, a demo, a video, screenshots, docs. Warn when trying it needs a sign-in but the page shows enough to understand it. Fail when the URL lands on a sign-in page or a form with almost no text.

## Without Node

Do the same checks with curl and read the output yourself. Always send a browser user agent: some sites answer plain curl with a different page (a short text answer instead of the website).

```bash
UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
curl -sSL -A "$UA" -H "Accept-Language: en-US,en;q=0.9" -o page.html -w "%{http_code} %{url_effective} %{time_starttransfer}s\n" https://example.com/
curl -sSI -A "$UA" https://example.com/ | grep -i x-robots-tag
curl -sSL -A "$UA" https://example.com/robots.txt | head -40
```

From `page.html`, read only the `<head>` tags you need (title, meta description, og:*, twitter:card, viewport, robots, canonical, icon, html lang), count the `<h1>` tags, and check a handful of links and the og:image URL with `curl -sSIL -o /dev/null -w "%{http_code}\n" <url>`. Save `page.html` in a temporary folder, not in the project, and delete it when you are done.
