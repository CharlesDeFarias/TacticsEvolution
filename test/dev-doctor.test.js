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

test('diagnose reports an unreachable campaign page', () => {
  assert.deepEqual(diagnose({
    daemonUp: true,
    containers: runningContainers,
    httpStatus: null,
  }), {
    verdict: 'Campaign server is not answering.',
    remedy: 'app crashed; check: docker logs tactics-app',
  });
});

test('diagnose reports an HTTP error from the campaign page', () => {
  assert.deepEqual(diagnose({
    daemonUp: true,
    containers: runningContainers,
    httpStatus: 500,
  }), {
    verdict: 'Campaign server is not answering (HTTP 500).',
    remedy: 'app crashed; check: docker logs tactics-app',
  });
});

test('diagnose reports app crash signatures in the log tail', () => {
  for (const logTail of [ 'Error: boom', 'No sets remain', 'process exit 1' ])
    assert.deepEqual(diagnose({
      daemonUp: true,
      containers: runningContainers,
      httpStatus: 200,
      logTail,
    }), {
      verdict: 'App log contains a crash signature.',
      remedy: 'check: docker logs tactics-app',
    });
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
