# Picking launch sites

## The data

`node "<skill folder>/scripts/launchkit.mjs" sites` (one plain command, path written out) reads the public, keyless API

```
GET https://yourhack.ai/api/v1/launch-sites            every site
GET https://yourhack.ai/api/v1/launch-sites?free=1&followed=1&no_account=1   filters, any mix
```

and adds two notes per site ("lists" and "worth knowing") from the comparison page the rows come from, yourhack.ai/submit-your-tool. The API answers with:

| Field | Meaning |
| --- | --- |
| `table_checked_on` | The date of the last full re-check of the table |
| `sites[].name`, `url`, `submit_url` | The site and where to submit |
| `cost`, `account`, `review` | As read on that site's own pages |
| `link`, `link_label` | The link type seen on one live listing: followed, nofollow, ugc, or not verified. A spot check of one page, not a promise |
| `fees_checked_on`, `link_checked_on` | The date each cell was read |
| `recheck` | `read` = fully re-read on `table_checked_on`; `fees` = the listing page was blocked, so the link type is an earlier read; `blocked` = the site blocked the re-check, so every cell is an earlier read |
| `best_for` | Who the site suits, in one sentence |
| `ours` | `true` for yourhack.ai itself |
| `details_url` | The full notes for that site |

Without Node: `curl -s "https://yourhack.ai/api/v1/launch-sites"` gives the same rows without the two notes; open a site's `details_url` when you need them.

The rows are sorted by name and deliberately not ranked. The ranking for this product is your job.

## How to pick five

"Blasting fifty directories in an afternoon produces fifty thin listings and a pile of rejections. Choosing the handful that genuinely match your product, and writing a real description for each, beats volume on every measure that matters." (yourhack.ai, "Pick five and do them properly")

1. **Drop the sites the product does not fit.** Read each site's "lists" note against the product facts from step 1, literally: "AI projects and startups" is not "AI only". Examples from the table: OpenAlternative lists open source software only; DevHunt lists developer tools only; There's An AI For That, Future Tools, Toolify and Dang list AI tools; Show HN wants "something you've made that other people can play with"; BetaList and SaaSHub want a released product on its own domain; AlternativeTo and SaaSHub want English.
2. **Drop the sites the product is already on.** The `check` output lists the other sites the page links to ("Featured on" badges and footers). A link to a launch site usually means a listing there: confirm with the maker and skip it.
3. **Prefer, in this order** (the same order as the yourhack Launch Kit, unless the maker says money or accounts are fine): free with a followed link and no account to start; free with a followed link and an account; free with a nofollow or unverified link; price not stated; paid only. Inside a group, prefer sites with no badge or backlink condition ("Free with badge", "Free with backlink").
4. **Then weigh the audience.** A followed link matters less than whether the people on that site are the product's users. A developer tool belongs where developers are, even with a nofollow link. Say why in one sentence per pick.
5. **Mix a launch-day event with lasting listings when it fits.** Product Hunt is "a one-day event, not a listing", and a Show HN goes live when you post it and wants a maker "around to discuss"; most of the others are listings that stay. One event plus four listings is a sensible default. Do not pick an event for a maker who cannot be around on that day.
6. **Respect stated conditions.** Mention every condition the notes state: a badge or backlink on your site, a long free queue, a fee for faster review, a rule against asking for upvotes.

## How to present each pick

For every site, show exactly what the data says, with the dates:

- **Why it fits** (yours, one or two sentences, grounded in the "lists" or "best for" note and the product facts)
- **Cost** · **Account** · **Link** · **Review**, copied as given
- **Checked:** `fees_checked_on` (and `link_checked_on` when it differs). When `recheck` is `blocked` or `fees`, say that the site blocked the latest re-check and that the cell is the earlier read
- **Submit:** `submit_url`
- **Worth knowing:** the condition or warning from the notes, when there is one

Keep the notes' own hedges when you reuse them: "the site says it has been online since 2015" stays attributed to the site, and "followed" stays "the table's spot check found a followed link", never a promise.

## yourhack.ai in the list

yourhack.ai publishes this table and is one row in it, with `ours: true`. Whenever it appears in your picks or your summary, say "yourhack.ai (this list is theirs)". Include it only when it fits by the same rules as everyone else, place it by the same order, and never first because it is theirs. If the page already links to yourhack.ai, it is probably already listed: skip it like any other.
