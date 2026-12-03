# Reapportionment / Priority Allocation

Updated 2026-12-03 10:34 AM ET. **Real concurrency cap: 4-6 active workstreams.** Eight numbered tasks exist; only 4-6 should be active workstreams at once. Mail triage (1, 2, 7) may run in parallel; calendar writes (4, 5, 6) are sequential on the shared calendar path.

## Priority lanes
| Lane | Priority | Tasks | Allocated slots | Gate |
|---|---|---|---:|---|
| Four-day mail + portals | P0 | 1, 2, 7 | 2 | Replies sent; no private bodies in git |
| Calendar / reminders / Zoom | P1 | 4, 5, 6 | 1 | No overlaps; T−5 reminder; T−60 Zoom rule |
| USPS Huntington category | P1 | 3 | 1 | Arrived only when physical piece is in hand; no images in git |
| Public tree hygiene | P2 | 8 | 0 | secret-scan and --check both green |

Total allocated slots: **4** of 4-6.

## Tasks by tier

### P0 — Mail, portals, and Zoom hygiene
- 1. Gmail triage last 4 days (in-progress, slots 1)
- 2. iCloud Mail triage last 4 days (in-progress, slots 1)
- 6. Zoom-link chaser T minus 60 (in-progress, slots 0)
- 7. Portal and LinkedIn responses (queued, slots 0)

### P1 — Calendar, reminders, and USPS
- 3. USPS Huntington Bank mail tracking (queued, slots 1)
- 4. Apple Calendar sync no overlaps (in-progress, slots 1)
- 5. Apple Reminders T minus 5 (queued, slots 0)

### P2 — Public-repo and SOP maintenance
- 8. Public repo and SOP maintenance (in-progress, slots 0)
- 9. run.exe and discernment-update hook (in-progress, slots 0)

_Part of the [Master Task List](MASTER-TASK-LIST.md)._
