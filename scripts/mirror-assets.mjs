#!/usr/bin/env node

import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { unitDataMap } from '../src/tactics/unitData.js';

const DEFAULT_SPRITE_SOURCE = 'https://tactics.taorankings.com/sprites/';
const DEFAULT_SOUND_SOURCE = 'https://tactics.taorankings.com/sounds/';

const withTrailingSlash = value => value.endsWith('/') ? value : `${value}/`;

const soundSource = sound => {
  if (typeof sound === 'string')
    return sound;
  return sound?.src;
};

export function planInitialAssets(unitData) {
  const atlases = new Map();
  const sounds = new Map();

  const addAtlas = (name, source) => {
    if (!atlases.has(name))
      atlases.set(name, { name, sources:[] });
    atlases.get(name).sources.push(source);
  };

  const addSound = src => {
    if (!src || src.startsWith('sprite:') || sounds.has(src))
      return;
    sounds.set(src, { src, path:`${src}.mp3` });
  };

  addAtlas('core', { type:'core' });

  for (const [ unitType, data ] of unitData) {
    addAtlas(data.baseSprite ?? unitType, { type:'unit', unitType });

    for (const importName of data.imports ?? [])
      addAtlas(importName, { type:'import', unitType });

    for (const sound of Object.values(data.sounds ?? {}))
      addSound(soundSource(sound));
  }

  return {
    atlases: [ ...atlases.values() ],
    sounds: [ ...sounds.values() ],
  };
}

const parseArgs = argv => {
  const args = {
    dest: 'assets-mirror',
    dryRun: false,
    concurrency: 4,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      args.dryRun = true;
    } else if (arg === '--dest') {
      args.dest = argv[++i];
    } else if (arg.startsWith('--dest=')) {
      args.dest = arg.slice('--dest='.length);
    } else if (arg === '--concurrency') {
      args.concurrency = Number(argv[++i]);
    } else if (arg.startsWith('--concurrency=')) {
      args.concurrency = Number(arg.slice('--concurrency='.length));
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (!args.dest)
    throw new Error('--dest must not be empty');
  if (!Number.isInteger(args.concurrency) || args.concurrency < 1)
    throw new Error('--concurrency must be a positive integer');

  return args;
};

const fileExists = async filePath => {
  try {
    return await stat(filePath);
  } catch (error) {
    if (error.code === 'ENOENT')
      return null;
    throw error;
  }
};

const fetchFile = async (asset, filePath) => {
  const existing = await fileExists(filePath);
  if (existing)
    return {
      type: asset.type,
      name: asset.name,
      url: asset.url,
      bytes: existing.size,
      fetchedAt: null,
      status: 'skipped',
    };

  await mkdir(path.dirname(filePath), { recursive:true });

  const response = await fetch(asset.url);
  if (!response.ok)
    throw new Error(`${response.status} ${response.statusText}`);

  const bytes = new Uint8Array(await response.arrayBuffer());
  await writeFile(filePath, bytes);

  return {
    type: asset.type,
    name: asset.name,
    url: asset.url,
    bytes: bytes.byteLength,
    fetchedAt: new Date().toISOString(),
    status: 'fetched',
  };
};

const mirrorAtlas = async (name, spriteSource, spriteDir) => {
  const url = new URL(`${name}.json`, spriteSource).href;
  const filePath = path.join(spriteDir, `${name}.json`);
  const asset = { type:'sprite', name, url };

  try {
    const result = await fetchFile(asset, filePath);
    const spriteData = JSON.parse(await readFile(filePath, 'utf8'));
    const imports = Array.isArray(spriteData.imports) ? spriteData.imports : [];
    return { result, imports };
  } catch (error) {
    return {
      result: {
        type: 'sprite',
        name,
        url,
        bytes: 0,
        fetchedAt: null,
        status: 'failed',
        error: error.message,
      },
      imports: [],
    };
  }
};

const mirrorSound = async (sound, soundSourceURL, soundDir) => {
  const url = new URL(`${sound.src}.mp3`, soundSourceURL).href;
  const filePath = path.join(soundDir, sound.path);

  try {
    return await fetchFile({ type:'sound', name:sound.src, url }, filePath);
  } catch (error) {
    return {
      type: 'sound',
      name: sound.src,
      url,
      bytes: 0,
      fetchedAt: null,
      status: 'failed',
      error: error.message,
    };
  }
};

const runConcurrent = async (items, concurrency, worker) => {
  const results = new Array(items.length);
  let nextIndex = 0;

  const workers = Array.from({ length:Math.min(concurrency, items.length) }, async () => {
    while (nextIndex < items.length) {
      const index = nextIndex++;
      results[index] = await worker(items[index]);
    }
  });

  await Promise.all(workers);
  return results;
};

const mirrorAtlases = async (initialAtlases, spriteSource, spriteDir, concurrency) => {
  const queued = new Set(initialAtlases.map(atlas => atlas.name));
  const processed = new Set();
  const pending = [ ...queued ];
  const results = [];

  while (pending.length) {
    const batch = [];
    while (batch.length < concurrency && pending.length) {
      const name = pending.shift();
      if (processed.has(name))
        continue;
      processed.add(name);
      batch.push(name);
    }

    const batchResults = await Promise.all(
      batch.map(name => mirrorAtlas(name, spriteSource, spriteDir)),
    );

    for (const { result, imports } of batchResults) {
      results.push(result);
      for (const importName of imports)
        if (!queued.has(importName) && !processed.has(importName)) {
          queued.add(importName);
          pending.push(importName);
        }
    }
  }

  return results;
};

const summarize = entries => {
  const summary = { fetched:0, skipped:0, failed:0 };
  for (const entry of entries)
    summary[entry.status]++;
  return summary;
};

const mirrorAssets = async (plan, args) => {
  const dest = path.resolve(args.dest);
  const spriteSource = withTrailingSlash(process.env.SPRITE_SOURCE ?? DEFAULT_SPRITE_SOURCE);
  const soundSourceURL = withTrailingSlash(process.env.SOUND_SOURCE ?? DEFAULT_SOUND_SOURCE);
  const spriteDir = path.join(dest, 'sprites');
  const soundDir = path.join(dest, 'sounds');

  await mkdir(spriteDir, { recursive:true });
  await mkdir(soundDir, { recursive:true });

  const spriteEntries = await mirrorAtlases(plan.atlases, spriteSource, spriteDir, args.concurrency);
  const soundEntries = await runConcurrent(
    plan.sounds,
    args.concurrency,
    sound => mirrorSound(sound, soundSourceURL, soundDir),
  );
  const entries = [ ...spriteEntries, ...soundEntries ];
  const manifest = {
    generatedAt: new Date().toISOString(),
    spriteSource,
    soundSource: soundSourceURL,
    entries,
  };

  await writeFile(path.join(dest, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

  const summary = summarize(entries);
  console.log(`Fetched ${summary.fetched}, skipped ${summary.skipped}, failed ${summary.failed}`);

  if (summary.failed)
    process.exitCode = 1;
};

const main = async () => {
  const args = parseArgs(process.argv.slice(2));
  const plan = planInitialAssets(unitDataMap);

  if (args.dryRun) {
    console.log(JSON.stringify(plan, null, 2));
    console.log(`Initial plan: ${plan.atlases.length} atlases, ${plan.sounds.length} sounds`);
    return;
  }

  await mirrorAssets(plan, args);
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
