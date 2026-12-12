# Launch my project

A free, open skill for Claude Code. Say "launch my project" in your project folder and it:

1. checks your live site for the things launch sites reject and visitors bounce on,
2. picks five launch sites that fit your product, from a public comparison where every fact has the date it was checked,
3. writes the copy for each one, sized and counted, and saves the whole plan in `LAUNCH.md`.

It never submits anything for you. You submit by hand, five sites done properly instead of fifty done badly.

Powered by [yourhack.ai](https://yourhack.ai).

## Install

In Claude Code:

```
/plugin marketplace add yourhack-ai/launch-skill
/plugin install launch@yourhack
```

Then open your project and say "launch my project" (or run `/launch:launch`).

Without the plugin system, copy the skill into your personal skills folder and run `/launch`:

```bash
git clone https://github.com/yourhack-ai/launch-skill
mkdir -p ~/.claude/skills && cp -r launch-skill/skills/launch ~/.claude/skills/launch
```

Other agents: `skills/launch` is a plain `SKILL.md` folder. If your agent supports skills in this format, put the folder where it looks for them. If not, ask it to read `skills/launch/SKILL.md` and follow it.

## What you get

A `LAUNCH.md` in your project. An excerpt from [the full example](./examples/LAUNCH.example.md), made on HackMyIP, a free IP checker that we (the yourhack.ai team) also make:

```markdown
## 1. Launch readiness

**Worth fixing**

- No contact address on the homepage. A privacy page and terms are linked,
  but reviewers and careful visitors also look for who runs the product.

## 2. Where to launch

| # | Site | Cost | Account | Link | Review | Checked |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Launching Next | Free, optional $99 | Not required | Followed | Daily, publication not guaranteed | 2026-12-10 |
| 2 | Startup Buffer | Free, with paid promotion | Not needed to start | Followed | Not stated | 2026-12-10 |
| 3 | PeerPush | Free tier, plus paid | Not needed to start | Followed | Not stated | 2026-12-10 |

### 2. Startup Buffer

- **Why it fits:** a long-running directory for startups of any kind, free and
  with no account to start.
- **Worth knowing:** only the paid packages promise a dofollow link.

## 3. Copy, ready to paste

**Tagline** (50 / 60)

    See your public IP, ISP and VPN status. No signup.
```

Plus the readiness results (fix first, worth fixing, good), the reason behind each pick, copy blocks for every field the chosen sites ask for, a short plan, and a list of what only you can answer.

## What runs where

- **The thinking runs on your agent**, on your own subscription: reading your project, judging the site, choosing sites, writing copy.
- **The readiness check runs on your machine.** A small helper (`skills/launch/scripts/launchkit.mjs`, Node 18+, no dependencies) reads your own site: the page, robots.txt, the share image, the favicon and the links on the page. Without Node, the skill uses curl.
- **The launch-site data comes from one public, keyless request:** `GET https://yourhack.ai/api/v1/launch-sites`, plus the comparison page those rows come from. Sorted by name, not ranked. Each row carries the date it was read on that site's own pages.
- **Nothing is posted anywhere** unless you choose the optional last step and say yes.

## The facts stay facts

- The copy uses only what your site, your README or you say. Anything missing is marked `[MAKER: ...]` for you to fill in.
- Launch-site cells are shown as the source gives them, with their dates. "Not stated" stays "Not stated".
- The list comes from yourhack.ai, and yourhack.ai is one row in it. The skill says so whenever it shows that row and judges it by the same rules as every other site.

## Optional: list on yourhack.ai

At the end the skill offers, once, to list your project on yourhack.ai, a launch directory for AI tools, apps and side projects. With the [yourhack MCP server](https://yourhack.ai/developers) or an API key it does it in one step after you confirm the exact fields. Without one, it gives you the submit link. It always sends the name, tagline, description and category it wrote with you, and it never writes your key to a file.

## Files

```
skills/launch/
  SKILL.md                 the workflow
  references/checks.md     each readiness check and why it matters
  references/launch-sites.md   how the five sites are picked
  references/copy.md       limits, counting, writing rules
  references/yourhack.md   the optional last step
  templates/LAUNCH.md      the output layout
  scripts/launchkit.mjs    check, sites, count, fit
examples/LAUNCH.example.md   a full example
.claude-plugin/          plugin and marketplace manifests
```

Also in this repo: [LAUNCHES.md](./LAUNCHES.md), the launch list from yourhack.ai, synced every 6 hours, with the free API and its clients.

## License

MIT. See [LICENSE](./LICENSE).
