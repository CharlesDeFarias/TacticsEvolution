# 014 — Campaign map layout lint (data test)

**Status:** Done (needs review) - Added map bounds and overlap coverage for campaign mission nodes.
**Branch:** `codex/map-layout-lint`
**Verifiable without a browser:** yes

## Goal
The map screen positions mission nodes by hand-placed `map.x/y` pixel coordinates inside
a fixed container (`#campaign-map`, 360px tall, page max-width 640px; nodes are 56x56px —
confirm all three numbers by reading `src/campaign.scss` and `static/campaign.html`
rather than trusting this file). Nothing validates them: a bad edit can push a node
outside the container (unreachable = unplayable mission) or stack two nodes exactly on
top of each other. Add `test/campaign-map-layout.test.js`.

## Assertions (for every mission in campaign.json)
1. `map` exists with integer `x`/`y`.
2. In-bounds: `0 <= x <= containerWidth - nodeSize` and `0 <= y <= containerHeight -
   nodeSize` (use the values you confirmed from the scss/html, declared as named
   constants with a comment citing the source files).
3. No two nodes overlap: for every pair, `|x1-x2| >= nodeSize || |y1-y2| >= nodeSize`.
4. Run against current campaign.json — it must pass as-is. If it does NOT (a real
   overlap/out-of-bounds exists today), report the exact pair/coordinates in the task
   status as a finding and mark the specific assertion with a skip + comment rather than
   weakening the numbers.

## Do NOT
- Touch campaign.json, the scss, or the html — test file only.
