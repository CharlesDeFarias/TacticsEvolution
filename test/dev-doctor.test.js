import test from 'node:test';
import assert from 'node:assert/strict';
import { diagnose } from '../scripts/dev-doctor.mjs';

const runningContainers = [ 'tactics-app', 'tactics-dynamodb' ];

test('diagnose reports docker daemon down', () => {
  assert.deepEqual(diagnose({ daemonUp:false }), {
    verdict: 'Docker Desktop is not running.',
    remedy: 'Start it; containers auto-start (restart policy). Re-run doctor.',
  });
});

test('diagnose reports both containers missing', () => {
  assert.deepEqual(diagnose({ daemonUp:true, containers:[] }), {
    verdict: 'Missing containers: tactics-app, tactics-dynamodb.',
    remedy: 'run: docker compose up -d',
  });
});

test('diagnose reports one missing container', () => {
  assert.deepEqual(diagnose({ daemonUp:true, containers:[ 'tactics-app' ] }), {
    verdict: 'Missing containers: tactics-dynamodb.',
    remedy: 'run: docker compose up -d',
  });
});

test('diagnose reports an unreachable campaign page without blaming a crash', () => {
  assert.deepEqual(diagnose({
    daemonUp: true,
    containers: runningContainers,
    httpStatus: null,
    logTail: 'Building assets and watching for file changes...',
  }), {
    verdict: 'Campaign server is not answering.',
    remedy: 'check: docker logs tactics-app (it may still be compiling; re-run doctor in a minute)',
  });
});

test('diagnose blames a crash only when HTTP is dead AND the log shows one', () => {
  for (const logTail of [ 'Error: boom\n  at src/server.js:1', 'boot: No sets remain for Campaign', 'UnhandledPromiseRejection: oops' ]) {
    assert.deepEqual(diagnose({
      daemonUp: true,
      containers: runningContainers,
      httpStatus: null,
      logTail,
    }), {
      verdict: 'Campaign server is not answering and the log shows a crash.',
      remedy: 'app crashed; check: docker logs tactics-app',
    });
    assert.deepEqual(diagnose({
      daemonUp: true,
      containers: runningContainers,
      httpStatus: 500,
      logTail,
    }), {
      verdict: 'Campaign server is not answering (HTTP 500) and the log shows a crash.',
      remedy: 'app crashed; check: docker logs tactics-app',
    });
  }
});

test('healthy HTTP is never overridden by log-tail noise (2026-07-17 false positive)', () => {
  // Benign lines that used to trip the old bare-word "Error" signature.
  const benign = 'client error report: TypeError: handler is not a function (reported)\ncompiled successfully';
  assert.deepEqual(diagnose({
    daemonUp: true,
    containers: runningContainers,
    httpStatus: 200,
    logTail: benign,
  }), {
    verdict: 'Server healthy.',
    remedy: 'if the page still looks empty it is browser cache: hard-reload.',
  });

  // A REAL stack at line start with healthy HTTP demotes to a note, never a crash verdict.
  const withRealError = 'Error: boom\n  at x\ncompiled successfully';
  const result = diagnose({
    daemonUp: true,
    containers: runningContainers,
    httpStatus: 200,
    logTail: withRealError,
  });
  assert.match(result.verdict, /^Server healthy\./);
  assert.match(result.verdict, /log tail mentions errors/);
});

test('diagnose reports missing compile freshness from an empty log tail', () => {
  assert.deepEqual(diagnose({
    daemonUp: true,
    containers: runningContainers,
    httpStatus: 200,
    logTail: '',
  }), {
    verdict: 'Server answers, but the bundle freshness signal is missing.',
    remedy: "run: docker compose restart app, wait for 'compiled successfully', then hard-reload (Ctrl+Shift+R)",
  });
});

test('diagnose reports healthy server when all probes are green', () => {
  assert.deepEqual(diagnose({
    daemonUp: true,
    containers: { 'tactics-app':true, 'tactics-dynamodb':true },
    httpStatus: 200,
    logTail: 'compiled successfully',
  }), {
    verdict: 'Server healthy.',
    remedy: 'if the page still looks empty it is browser cache: hard-reload.',
  });
});
