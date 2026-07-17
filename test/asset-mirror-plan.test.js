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
