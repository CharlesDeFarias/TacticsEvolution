# 024 — dev-doctor refinement: kill the false positive + --json

**Status:** Done (executed by Claude)
**Branch:** `codex/dev-doctor-refinement`
**Verifiable without a browser:** yes

## Context
First live run of `npm run doctor` (2026-07-17) returned "App log contains a crash
signature" while the server was healthy and HTTP was 200. Cause: the crash-signature
check fires on benign "Error" strings in the log tail (e.g. the server logging a
client-reported error). A diagnosis tool that cries wolf gets ignored.

## Do exactly this (TDD in test/dev-doctor.test.js)
1. Precedence fix in `diagnose()`: when the HTTP probe succeeds (2xx), log-tail crash
   signatures must NOT produce the crash verdict. Demote to an all-green verdict with a
   one-line note ("log tail mentions errors; server is healthy, likely client error
   reports"). Crash verdict requires HTTP failure (or missing container) PLUS the
   signature.
2. Tighten signatures: match process-fatal patterns (e.g. `No sets remain`, unhandled
   exception traces, nodemon/app exit lines) rather than the bare word Error. Read
   actual crash output patterns from `start.sh`/server boot code to pick real ones.
3. Add `--json` flag: print the full probe results + verdict + remedy as one JSON
   object (for future tooling), default human output unchanged.
4. Tests: HTTP-200-plus-error-tail yields healthy-with-note; HTTP-dead-plus-signature
   yields crash verdict; --json path covered via the pure function.

## Do NOT
- Touch anything outside scripts/dev-doctor.mjs + its test + (if needed for the flag)
  nothing else. No dependencies.
