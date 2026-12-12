# Launch plan: HackMyIP

> Example. Made by following the skill on HackMyIP (hackmyip.com), a free IP checker made by the same team as yourhack.ai and listed there. Nothing was submitted anywhere. Every fact about HackMyIP comes from hackmyip.com as read on 2026-12-12; every launch-site cell comes from the API as given.

Prepared 2026-12-12 with the launch skill. Site read on 2026-12-12: https://hackmyip.com/. Launch-site data: yourhack.ai/api/v1/launch-sites, table checked on 2026-12-10.

Nothing here has been submitted anywhere. You submit by hand, one site at a time.

## 1. Launch readiness

**Fix before launching**

- Nothing. The page opens over HTTPS on its own domain, is indexable, has a share image that loads, a mobile viewport, one H1, and 0 broken links among the 20 checked.

**Worth fixing**

- No contact address on the homepage. A privacy page and terms are linked, but reviewers and careful visitors also look for who runs the product: add a contact link or email to the footer.
- 63 of the 83 links on the page were not checked. Click through the main tools once before launch day.

**Good**

- Title (63), meta description (151), Open Graph, Twitter card (summary_large_image), favicon, canonical, lang, structured data, 1472 words readable without JavaScript, server answer in 561 ms.
- Value proposition above the fold: the H1 "What Is My IP Address?" is answered right under it, with the visitor's own IP, city and ISP. A stranger gets the point in one look.
- No login wall: everything works without an account.

## 2. Where to launch

| # | Site | Cost | Account | Link | Review | Checked |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Launching Next | Free, optional $99 | Not required | Followed | Daily, publication not guaranteed | 2026-12-10 |
| 2 | Startup Buffer | Free, with paid promotion | Not needed to start | Followed | Not stated | 2026-12-10 |
| 3 | PeerPush | Free tier, plus paid | Not needed to start | Followed | Not stated | 2026-12-10 |
| 4 | SaaSHub | Free, with paid promotion | Not needed to start | nofollow | Not stated | 2026-12-10 |
| 5 | Uneed | Free tier, plus paid | Required to finish | Followed | At least 50 days out (free) | 2026-12-10 |

### 1. Launching Next

- **Why it fits:** it lists new startups and side projects, needs no account, and the table's spot check found a followed link.
- **Submit:** https://www.launchingnext.com/submit/
- **Worth knowing:** free means considered, not guaranteed: they email you only if they publish.

### 2. Startup Buffer

- **Why it fits:** a long-running directory for startups of any kind, free and with no account to start.
- **Submit:** https://startupbuffer.com/site/submit
- **Worth knowing:** only the paid packages promise a dofollow link. Check your own listing's markup if the link matters to you.

### 3. PeerPush

- **Why it fits:** it lists indie products, needs no account to start, and the table's spot check found a followed link.
- **Submit:** https://peerpush.com/pricing
- **Worth knowing:** the free plan is explicitly deprioritised. Use peerpush.com, not .net.

### 4. SaaSHub

- **Why it fits:** it is built on comparison and alternatives pages, which suits a free tool once you name what it replaces. Released, own domain, in English: none of their published rejection reasons apply.
- **Submit:** https://www.saashub.com/services/submit
- **Worth knowing:** SaaSHub says a submission is "slowed down and put to the bottom of the queue" when competitors are not listed, and verifying with an email on your own domain raises your priority.

### 5. Uneed

- **Why it fits:** it lists tech products generally, and its free tier carries a followed link, with the upvote conditions below.
- **Submit:** https://www.uneed.best/submit-a-tool
- **Worth knowing:** the free path waits at least 50 days, and staying published (10 upvotes) and the followed link (20 upvotes) depend on votes. Submit early.

Sites skipped and why:

- yourhack.ai (this list is theirs): HackMyIP is already in its directory.
- Future Tools, There's An AI For That, Toolify and Dang.ai list AI tools; HackMyIP is not one.
- DevHunt lists developer tools only. The DNS, port and traceroute tools are for developers, but the main page is an IP checker for everyone.
- Show HN asks for no "quickly-generated one-offs" and for a maker who is around to discuss; post there only if that fits.
- AlternativeTo would fit, but its cells are the 2026-10-10 read (blocked on the re-check) and its free queue has "no date".

## 3. Copy, ready to paste

### Basics (every site)

**Name** (8)

```text
HackMyIP
```

**URL**

```text
https://hackmyip.com/
```

**Tagline** (50 / 60)

```text
See your public IP, ISP and VPN status. No signup.
```

**Short description** (140 / 160)

```text
Free IP checker: see your public IPv4 and IPv6, approximate location, ISP and VPN or proxy status, with no signup. Look up any other IP too.
```

**Description** (248 / 260)

```text
HackMyIP is a free IP checker. It shows your public IPv4 and IPv6, approximate location, ISP and VPN or proxy status, with no signup. It also has network and privacy tools: IP, DNS and ASN lookup, WebRTC and email leak tests, a speed test and more.
```

### SaaSHub: competitors

**Competitors** [MAKER: which products does HackMyIP replace? The site does not name any.]

### Pricing field (any site that asks)

```text
Free, no signup.
```

## 4. Plan

1. Add a contact link or email to the footer.
2. Submit to Uneed first: its free queue is the longest.
3. Then Launching Next, Startup Buffer and PeerPush: no account needed to start.
4. Then SaaSHub, once the competitors field is filled, from an @hackmyip.com email.
5. Note each submission below and open each listing once it is live.

| Site | Submitted on | Live on | Listing link |
| --- | --- | --- | --- |
| Uneed | | | |
| Launching Next | | | |
| Startup Buffer | | | |
| PeerPush | | | |
| SaaSHub | | | |

## 5. Needs your input

- [MAKER: the competitors to list on SaaSHub.]
- [MAKER: a contact address for the footer.]
- [MAKER: the page also lists English, Simplified and Traditional Chinese. Say which languages to mention, if a form asks.]

## Optional: list on yourhack.ai (dry run, not sent)

Before offering this step, the skill checks whether the URL is already on yourhack.ai. For a new URL it would send this to `POST https://yourhack.ai/api/v1/projects` (or the MCP tool `launch_project`) after a yes from the maker. All four text fields are sent, so yourhack runs no AI draft.

| Field | Value | Length / limit |
| --- | --- | --- |
| url | https://hackmyip.com/ | 21 / 200 |
| name | HackMyIP | 8 / 60 |
| tagline | See your public IP, ISP and VPN status. No signup. | 50 / 120 |
| description | the 248 description above | 248 / 500 |
| category | privacy | one of the 17 ids |

Result in this case: not offered. The check answered that hackmyip.com is already live in the yourhack.ai directory, so there is nothing to send.
