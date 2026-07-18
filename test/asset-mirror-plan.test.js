import test from 'node:test';
import assert from 'node:assert/strict';
import { planInitialAssets } from '../scripts/mirror-assets.mjs';
import { unitDataMap } from '../src/tactics/unitData.js';

test('planInitialAssets uses baseSprite overrides and dedupes atlases', () => {
  const plan = planInitialAssets(new Map([
    [ 'Alpha', { baseSprite:'SharedAtlas', imports:[ 'Sparkle' ] } ],
    [ 'Beta', { baseSprite:'SharedAtlas', imports:[ 'Sparkle', 'Lightning' ] } ],
    [ 'Gamma', {} ],
  ]));

  assert.deepEqual(plan.atlases.map(atlas => atlas.name), [
    'core', 'SharedAtlas', 'Sparkle', 'Lightning', 'Gamma',
  ]);
});

test('planInitialAssets resolves normal sounds and skips sprite sounds', () => {
  const plan = planInitialAssets(new Map([
    [ 'Alpha', {
      sounds: {
        charge: { src:'charge', rate:0.6 },
        embedded: 'sprite:core/sounds/sound8',
      },
    } ],
    [ 'Beta', {
      sounds: {
        charge: 'charge',
        buzz: { src:'buzz', rate:0.6 },
      },
    } ],
  ]));

  assert.deepEqual(plan.sounds, [
    { src:'charge', path:'charge.mp3' },
    { src:'buzz', path:'buzz.mp3' },
  ]);
});

test('planInitialAssets includes an atlas for every unit type in unitData', () => {
  const plan = planInitialAssets(unitDataMap);
  const atlasNames = new Set(plan.atlases.map(atlas => atlas.name));

  assert.ok(atlasNames.has('core'));
  for (const [ unitType, data ] of unitDataMap)
    assert.ok(atlasNames.has(data.baseSprite ?? unitType), `${unitType} missing atlas`);
});

test('verifyMirror reports a fully consistent mirror', async () => {
  const { verifyMirror } = await import('../scripts/mirror-assets.mjs');
  const manifest = [
    { type:'sprite', name:'core', bytes:10, status:'fetched' },
    { type:'sound', name:'sword', bytes:20, status:'skipped' },
  ];
  const disk = [
    { file:'sprites/core.json', bytes:10 },
    { file:'sounds/sword.mp3', bytes:20 },
    { file:'manifest.json', bytes:99 },
  ];
  const report = verifyMirror(manifest, disk);
  assert.equal(report.ok, true);
});

test('verifyMirror flags missing, mismatched, failed, and orphan files', async () => {
  const { verifyMirror } = await import('../scripts/mirror-assets.mjs');
  const manifest = [
    { type:'sprite', name:'core', bytes:10, status:'fetched' },
    { type:'sprite', name:'Knight', bytes:30, status:'fetched' },
    { type:'sound', name:'sword', bytes:20, status:'failed', error:'404 Not Found' },
  ];
  const disk = [
    { file:'sprites/core.json', bytes:11 },
    { file:'sprites/Rogue.json', bytes:5 },
  ];
  const report = verifyMirror(manifest, disk);
  assert.equal(report.ok, false);
  assert.deepEqual(report.missing.map(m => m.file), [ 'sprites/Knight.json' ]);
  assert.deepEqual(report.sizeMismatches.map(m => m.file), [ 'sprites/core.json' ]);
  assert.deepEqual(report.failedInManifest.map(m => m.file), [ 'sounds/sword.mp3' ]);
  assert.deepEqual(report.orphans.map(m => m.file), [ 'sprites/Rogue.json' ]);
});

test('verifyMirror treats zero-byte files as missing', async () => {
  const { verifyMirror } = await import('../scripts/mirror-assets.mjs');
  const report = verifyMirror(
    [ { type:'sprite', name:'core', bytes:10, status:'fetched' } ],
    [ { file:'sprites/core.json', bytes:0 } ],
  );
  assert.deepEqual(report.missing.map(m => m.file), [ 'sprites/core.json' ]);
});
