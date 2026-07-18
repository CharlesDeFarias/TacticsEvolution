# 022 — dev-doctor: one-command diagnosis of the "empty campaign page" failure chain

**Status:** Done (needs review) - Added dev-doctor diagnosis logic, tests, and npm script.
**Branch:** `codex/dev-doctor`
**Verifiable without a browser:** yes (the diagnosis logic is a pure tested function;
actually executing docker/http probes is Charles/Claude's lane)

## Context
The most session-killing recurring failure: campaign page renders only the title +
buttons that do nothing. Root cause every single time so far: Docker daemon dead (or
stack not started) + the PWA serving a cached shell. People keep burning time
re-diagnosing it. We want `node scripts/dev-doctor.mjs` to answer "why is the game
broken right now" in one command.

## Deliverables
1. `scripts/dev-doctor.mjs` — Node 22, no dependencies. It runs these probes in order,
   each with a timeout, collecting results:
   a. `docker info` (child_process) — daemon reachable?
   b. `docker ps --format ...` — are `tactics-app` and `tactics-dynamodb` running?
   c. HTTP GET `http://localhost:2000/campaign.html` (global fetch, 5s timeout) —
      does the server answer?
   d. `docker logs tactics-app --tail 40` — does the tail contain `compiled successfully`
      (bundle fresh) or a crash signature (`Error`, `No sets remain`, exit)?
   Then it prints ONE verdict + the exact remedy, e.g.:
   - daemon down → "Docker Desktop is not running. Start it; containers auto-start
     (restart policy). Re-run doctor."
   - daemon up, containers missing → "run: docker compose up -d"
   - containers up, HTTP dead → "app crashed; check: docker logs tactics-app"
   - HTTP up but no fresh compile after a code change → "run: docker compose restart app,
     wait for 'compiled successfully', then hard-reload (Ctrl+Shift+R)"
   - all green → "server healthy; if the page still looks empty it is browser cache:
     hard-reload."
2. Structure it so the DECISION LOGIC is a pure exported function
   `diagnose({ daemonUp, containers, httpStatus, logTail })` returning
   `{ verdict, remedy }` — and add `test/dev-doctor.test.js` covering every branch above
   plus combinations (daemon up + only one container, HTTP 500, empty log tail).
   The probe-runner just feeds real results into `diagnose`.
3. Add an npm script `"doctor": "node scripts/dev-doctor.mjs"`.

You CANNOT run docker/http probes in your sandbox — do not try; `npm.cmd test` on the
pure function is your whole verification. Charles/Claude runs the real thing.

## Do NOT
- Add dependencies, touch src/, or auto-execute any remedy (print-only tool).
