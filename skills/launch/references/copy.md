# Writing the launch copy

## Facts first

Build a short fact list before writing a word, each fact with its source (the page, the README, the maker):

- what it does, in the project's own words
- who it is for
- how to try it (free, trial, sign-in needed, self-host)
- what makes it different, only if the project says so itself
- open source or not, and the license
- competitors or "alternative to", only if the project names them or the maker does

Write only from that list. Leave out numbers that change often (users, stars, prices) unless the maker confirms them on the day. When something a site asks for is not in the list, write `[MAKER: ...]` instead of guessing.

## The standard blocks

The same limits as the yourhack.ai Launch Kit, which fit most launch-site forms:

| Block | Limit | Use |
| --- | --- | --- |
| Name | as the product calls itself | every site |
| URL | the exact URL to submit, with no tracking parameters | every site |
| Tagline | 60 | one line on what it does |
| Short description | 160 | the summary field, cards, search snippets |
| Description | 260 | the main description field |

Some sites allow more (the yourhack.ai listing takes a 120 tagline and a 500 description) and some less. When a site's notes give a different limit, write a version for that limit.

## Counting

Count in **UTF-16 units**, which is what an HTML form's `maxlength` counts. It equals the number of characters for plain text; an emoji counts as 2 or more. `count` prints both:

```bash
node "<skill folder>/scripts/launchkit.mjs" count "Your tagline here"
```

Show the count next to each block in LAUNCH.md, for example `(54 / 60)`. A block that still holds a `[MAKER: ...]` placeholder is not ready: label it "count again after filling in" instead of giving a count.

## Shortening the maker's own text

When the maker's README sentence is the best copy and only too long, shorten it instead of rewriting it:

```bash
node "<skill folder>/scripts/launchkit.mjs" fit 160 "The maker's own paragraph..."
```

The rules (from the yourhack Launch Kit): keep the whole text if it fits; else keep as many whole sentences as fit when they fill at least half the room; else cut at a word end and add one "…". Never end on a dangling word ("and", "with", "for", "the" and the like). Text with nowhere to break, like Chinese or Japanese, is cut at the limit, never in the middle of a character.

## Style

- Plain words. Say what it does and for whom. No hype ("revolutionary", "game-changing", "the ultimate"), no exclamation marks, no emoji unless the maker uses them.
- Lead with the job it does, not the technology.
- The tagline is not the name repeated.
- English for sites that require it.
- Same facts on every site, different length and angle: a developer site gets the workflow, an AI directory gets what the AI does, an alternatives site gets what it replaces.

## Per-site fields

Read each chosen site's "worth knowing" note and add the fields it asks for. Common ones:

- **Competitors / alternative to** (SaaSHub, AlternativeTo, OpenAlternative): names the project itself gives (a "vs" or "compare" page, the README), else `[MAKER: which products does this replace?]`.
- **Show HN**: a title that starts with `Show HN:` followed by what it is, and a first comment from the maker on why they built it and what they want feedback on. Write the comment as a draft for the maker to rewrite in their own voice, marked `[MAKER: rewrite in your words]`.
- **Pricing field**: the product's price model as the site states it.
- **Category and tags**: pick from what the product does; mark uncertain ones.
