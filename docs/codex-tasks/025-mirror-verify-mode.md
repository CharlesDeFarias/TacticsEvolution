# 025 — mirror-assets --verify mode (M2 prep)

**Status:** Done (executed by Claude)
**Branch:** `codex/mirror-verify-mode`
**Verifiable without a browser:** yes (pure logic tested; network stays Claude's lane)

## Context
Claude will soon run `scripts/mirror-assets.mjs` for real (M2). Before repointing the
game at the local mirror we need to trust the mirror's completeness, and re-runs after
partial failures need a cheap audit.

## Do exactly this
1. Add `--verify` flag to `scripts/mirror-assets.mjs`: no network. Reads
   `<dest>/manifest.json` plus the actual files on disk and reports: files in manifest
   but missing/zero-byte on disk; files on disk but not in manifest; manifest entries
   whose byte size disagrees with disk. Exit 0 only when fully consistent; nonzero
   otherwise with a summary and the exact re-run command as the remedy.
2. Extract the comparison as a pure function `verifyMirror(manifestEntries, diskEntries)`
   returning a structured report; unit-test it in the existing
   `test/asset-mirror-plan.test.js` (missing file, orphan file, size mismatch, clean).
3. Keep --dry-run/--dest/--concurrency behavior untouched.

## Do NOT
- Perform any network fetch under --verify.
- Touch src/, other scripts, or dependencies.
