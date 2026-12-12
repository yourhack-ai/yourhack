# Optional: list on yourhack.ai in one step

yourhack.ai is a launch directory for AI tools, apps and side projects, and the source of the launch-site list this skill uses. Offer this step once, in one line. If the maker is not interested, skip it.

## First: is it already there?

Before offering, check the URL with the same public, read-only lookup the yourhack submit page uses:

```bash
curl -s "https://yourhack.ai/api/submit/check?url=https%3A%2F%2Fexample.com%2F"
```

`"state":"live"` or `"in_review"` means it is already on yourhack.ai (the answer may carry its `href`), and `"site_listed"` means another page of the same website is: tell the maker and skip this step. Only `"state":"new"` goes on.

## What happens on yourhack.ai

A free listing joins a review queue; the reply from yourhack says when the review is due and what happens next (for example adding their one-line badge). Paid options exist; the reply names them and their prices. Do not push them, and never pay or enter payment details: payment links are opened by the maker in their own browser.

## Always send all four fields

Send `name`, `tagline`, `description` and `category` every time. When all four are present, yourhack writes no AI draft: the page is read once, for its logo only. When any is missing, yourhack runs an AI draft on its side to fill the gap, which this skill must never cause.

| Field | Required here | Limit | Source |
| --- | --- | --- | --- |
| `url` | yes | 200, public http(s) | the URL from step 1 |
| `name` | yes | 60 | the Name block |
| `tagline` | yes | 120 | the 60 tagline from step 4 |
| `description` | yes | 500 | the 260 description from step 4 |
| `category` | yes | one id below | your pick, shown to the maker |
| `open_source` | if true | boolean | from step 1 |
| `note` | only if the maker writes it | 200 | shown on the listing as "From the maker", so it must be the maker's own words |

Category ids: `ai`, `developer`, `design`, `marketing`, `productivity`, `finance`, `web3`, `ecommerce`, `social`, `health`, `education`, `lifestyle`, `games`, `data`, `privacy`, `tools`, `other`.

Limits are counted like JavaScript string length (UTF-16 units), the same as `count` prints. Text over a limit is refused, not cut.

## Before sending

Show the maker exactly what will be sent: every field, its value and its length against the limit. Send only after an explicit yes. One listing per website.

## Way 1: the yourhack MCP server (if the maker has it)

If a `launch_project` tool from the `yourhack` server is available, call it with the fields above. The maker sets it up once, with an API key from https://yourhack.ai/my, by running this in their own terminal:

```bash
claude mcp add --transport http yourhack https://yourhack.ai/mcp --header "Authorization: Bearer YOUR_API_KEY"
```

Keep the default scope, or add `--scope user` for every project. Never `--scope project`: that writes the key into `.mcp.json` in the project, a file meant to be committed. Restart Claude Code if the tools do not show up.

## Way 2: the REST API (if the maker has a key in their environment)

The key must come from an environment variable, never from a file in the project and never typed into one:

```bash
curl -sS -X POST https://yourhack.ai/api/v1/projects \
  -H "Authorization: Bearer $YOURHACK_API_KEY" \
  -H "Content-Type: application/json" \
  --data-binary @- <<'JSON'
{"url":"https://example.com","name":"Example","tagline":"...","description":"...","category":"tools"}
JSON
```

If `YOURHACK_API_KEY` is not set, ask the maker to set it in the terminal they start the agent from (macOS and Linux: `export YOURHACK_API_KEY=...`; Windows: `setx YOURHACK_API_KEY ...`, then open a new terminal) and restart the agent, or to use way 3. If they paste a key into the chat, use it only in the command and never write it to LAUNCH.md or any other file. Docs: https://yourhack.ai/developers

## Way 3: no key

Give the maker https://yourhack.ai/submit and tell them to choose **start from scratch** (not "Create listing", which reads the page and writes an AI draft), then paste the fields from LAUNCH.md.

## Reading the answer

The reply has `ok`, the project `id`, `stage` and `stage_text` (what happens next, in plain words), `review_by` while it waits for review, `preview_url` and `dashboard_url`. Relay `stage_text` and the two links. Errors carry `error` and a readable `message`: `duplicate` or `site_listed` (already on yourhack), `needs_fields` (a field was missing), `daily_launch_cap` or `rate_limited` (try again later, the reply says when), `auth` or `invalid_key` (the key is missing or wrong). Do not retry in a loop.
