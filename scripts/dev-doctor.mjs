#!/usr/bin/env node

import { execFile } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const CAMPAIGN_URL = 'http://localhost:2000/campaign.html';
const COMMAND_TIMEOUT_MS = 5000;
const REQUIRED_CONTAINERS = [ 'tactics-app', 'tactics-dynamodb' ];

const toContainerSet = containers => {
  if (containers instanceof Set)
    return containers;
  if (Array.isArray(containers))
    return new Set(containers);

  return new Set(
    Object.entries(containers ?? {})
      .filter(([, running]) => running)
      .map(([ name ]) => name),
  );
};

const hasFreshCompile = logTail => /compiled successfully/i.test(logTail ?? '');
const hasCrashSignature = logTail => /\b(Error|No sets remain|exit(?:ed)?)\b/i.test(logTail ?? '');

export function diagnose({ daemonUp, containers = [], httpStatus = null, logTail = '' } = {}) {
  if (!daemonUp)
    return {
      verdict: 'Docker Desktop is not running.',
      remedy: 'Start it; containers auto-start (restart policy). Re-run doctor.',
    };

  const runningContainers = toContainerSet(containers);
  const missingContainers = REQUIRED_CONTAINERS.filter(name => !runningContainers.has(name));
  if (missingContainers.length)
    return {
      verdict: `Missing containers: ${missingContainers.join(', ')}.`,
      remedy: 'run: docker compose up -d',
    };

  if (httpStatus !== 200)
    return {
      verdict: httpStatus ? `Campaign server is not answering (HTTP ${httpStatus}).` : 'Campaign server is not answering.',
      remedy: 'app crashed; check: docker logs tactics-app',
    };

  if (hasCrashSignature(logTail))
    return {
      verdict: 'App log contains a crash signature.',
      remedy: 'check: docker logs tactics-app',
    };

  if (!hasFreshCompile(logTail))
    return {
      verdict: 'Server answers, but the bundle freshness signal is missing.',
      remedy: "run: docker compose restart app, wait for 'compiled successfully', then hard-reload (Ctrl+Shift+R)",
    };

  return {
    verdict: 'Server healthy.',
    remedy: 'if the page still looks empty it is browser cache: hard-reload.',
  };
}

const runCommand = async (command, args) => {
  try {
    const { stdout, stderr } = await execFileAsync(command, args, {
      timeout: COMMAND_TIMEOUT_MS,
      windowsHide: true,
    });
    return { ok:true, stdout, stderr };
  } catch (error) {
    return {
      ok: false,
      stdout: error.stdout ?? '',
      stderr: error.stderr ?? '',
      error: error.message,
    };
  }
};

const parseContainerNames = stdout => {
  const containers = {};
  for (const name of stdout.split(/\r?\n/).map(line => line.trim()).filter(Boolean))
    containers[name] = true;
  return containers;
};

const probeHttpStatus = async () => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), COMMAND_TIMEOUT_MS);

  try {
    const response = await fetch(CAMPAIGN_URL, { signal:controller.signal });
    return response.status;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
};

const collectDiagnostics = async () => {
  const dockerInfo = await runCommand('docker', [ 'info' ]);
  const diagnostics = {
    daemonUp: dockerInfo.ok,
    containers: {},
    httpStatus: null,
    logTail: '',
  };

  if (!diagnostics.daemonUp)
    return diagnostics;

  const dockerPs = await runCommand('docker', [ 'ps', '--format', '{{.Names}}' ]);
  diagnostics.containers = dockerPs.ok ? parseContainerNames(dockerPs.stdout) : {};

  if (diagnostics.containers['tactics-app'])
    diagnostics.httpStatus = await probeHttpStatus();

  if (diagnostics.containers['tactics-app']) {
    const logs = await runCommand('docker', [ 'logs', 'tactics-app', '--tail', '40' ]);
    diagnostics.logTail = [ logs.stdout, logs.stderr ].filter(Boolean).join('\n');
  }

  return diagnostics;
};

const main = async () => {
  const diagnosis = diagnose(await collectDiagnostics());
  console.log(`Verdict: ${diagnosis.verdict}`);
  console.log(`Remedy: ${diagnosis.remedy}`);
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
