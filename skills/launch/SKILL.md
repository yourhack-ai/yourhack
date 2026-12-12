---
name: launch
description: Prepares a product launch. Checks the live site for what launch sites reject, picks five launch sites that fit the product from a dated public comparison (cost, account, link type, date checked), writes paste-ready copy sized for each, and saves LAUNCH.md in the project. Use when the user says "launch my project", "where should I launch", "prepare my launch", "submit my app to directories", "Product Hunt alternatives", or asks how to get a side project seen.
license: MIT
compatibility: Needs internet access. The bundled helper needs Node 18 or newer; without Node the same steps work with curl.
metadata:
  author: yourhack.ai
  version: "0.1.0"
---

# Launch my project

You prepare a launch together with the maker. You do all the thinking yourself, on the maker's own model. The only outside data is the public list of launch sites from yourhack.ai, a launch directory that publishes a dated comparison of where to launch.

## Rules

1. **Never invent facts about the product.** Every claim in the copy comes from the live site, the README or the maker. When a fact is missing, write `[MAKER: what is needed]` and ask. No made-up numbers, users, awards or comparisons.
2. **Never submit to a launch site for the maker.** Their terms forbid bots, and a mass submission is spam. You prepare; the maker submits by hand.
3. **Show launch-site data exactly as the source gives it**: cost, account, link type, review time and the date each was checked. "Not stated" stays "Not stated". Never add traffic or authority numbers.
4. **yourhack.ai makes the list and is in it.** Say so plainly whenever you show it. Judge yourhack.ai by the same rules as every other site; never put it first because the list is theirs.
5. **Never write an API key into a file**, and never ask the maker to put one in a file in the project.
6. Ask before overwriting an existing LAUNCH.md. When nobody can answer (a script or `claude -p`), never stop to ask: go on with the best evidence, write LAUNCH.md (or LAUNCH.new.md next to an existing one), and put every question under "Needs your input".
7. **Never copy visitor data into LAUNCH.md.** Some pages show the visitor's own IP address, location or name; the check prints the page text as fetched from this computer.

## The helper script

`node "${CLAUDE_SKILL_DIR}/scripts/launchkit.mjs" <command>`, where `${CLAUDE_SKILL_DIR}` is the folder this file is in. It only reads; it never posts anything. Run each command on its own, as one plain `node "<full path>/launchkit.mjs" ...` with the path written out: no `cd`, no variables, no pipes, so a single permission rule such as `Bash(node:*)` allows it.

| Command | What it gives you |
| --- | --- |
| `check <url>` | The launch-readiness facts for the live site: FIX, WARN and OK lines with the reason for each |
| `sites [--free] [--followed] [--no-account]` | The launch sites with cost, account, link type, review time, dates, submit link and notes |
| `count "<text>"` | Length in characters and in UTF-16 units (what a form's maxlength counts) |
| `fit <max> "<text>"` | The maker's own text shortened to max, at a sentence or word end |

Certificate errors (`CERT`, `SSL`) usually come from antivirus or a proxy on the maker's computer: rerun with `NODE_OPTIONS=--use-system-ca` (Node 22 or newer; on older Node that option stops Node from starting). No Node? Follow "Without Node" in [references/checks.md](references/checks.md).

## Steps

### 1. Find the project

Look in the current folder first: `package.json` (`homepage`, `name`, `description`), the README (title and first paragraph), `CNAME`, deploy configs, `index.html` or site metadata, and `LICENSE` (is it open source?). Collect the live URL, the name, what it does and for whom in the project's own words, the price model if stated, and whether it is open source. If the URL is missing or unclear, ask. Confirm the URL in one line before going on.

### 2. Launch-readiness check

Run `check <url>`. Then judge the two things only a reader can, from the facts it prints: is the value proposition clear above the fold, and is there a login wall before any value? Read [references/checks.md](references/checks.md) for what each check means and why launch sites care. Group the result into **Fix before launching**, **Worth fixing** and **Good**, one line each: the fact, then the reason. When the check says the page is built by JavaScript, keep its wording ("not in the HTML the server sends"); never claim the site has no title.

### 3. Pick five launch sites

Run `sites`. Read [references/launch-sites.md](references/launch-sites.md), then pick five that fit this product and explain each pick in one or two sentences. Skip sites the product does not fit, and sites the page already links to (its "Featured on" badges), after checking with the maker. Ask about budget or accounts only when the answer would change the picks.

### 4. Write the copy

Follow [references/copy.md](references/copy.md): name, URL, a tagline of at most 60, a short description of at most 160 and a description of at most 260, plus any field a chosen site's notes ask for (for example competitors). Count every block with `count` and show the count. Mark anything that needs the maker.

### 5. Write LAUNCH.md

Use [templates/LAUNCH.md](templates/LAUNCH.md) and write `LAUNCH.md` in the project root. It holds the readiness results, the five sites with their submit links and data, the copy blocks ready to paste, a short plan and the open questions. Tell the maker where it is, what to fix first, and the order to submit in.

### 6. Optional: list on yourhack.ai

Follow [references/yourhack.md](references/yourhack.md). First check whether the URL is already on yourhack.ai; if it is, say so and stop. Otherwise offer it once, in one line, and skip it if the maker is not interested. Show the exact fields and their lengths, send only after the maker says yes, and always send name, tagline, description and category yourself. When you run without a person to answer (a script, `claude -p`), never send: write what would be sent into LAUNCH.md instead.
