# Discerner archive (write-forward)

Append-only JSON. No secrets, private mail bodies, phones, or employer identities.

| Folder | What lands here |
|---|---|
| `events/` | Normalized input events (`gbotar0.discerner.event/v1`) |
| `classifications/` | `(a)` / `(b)` / `(c)` records (`gbotar0.discerner.classification/v1`) |
| `holds/` | `(c) hold-skip` and proposal-only filings |

Created by `scripts/discern-update.js`. Do not overwrite an existing file; mint a new `YYYYMMDD-<eventId>.json`.
