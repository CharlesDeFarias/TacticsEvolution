import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import '../src/plugins/index.js';
import '../src/tactics/GameType.js';
import serializer from '../src/utils/serializer.js';

const clone = value => JSON.parse(JSON.stringify(value));

const loadGameTypeEntries = async () =>
  JSON.parse(await readFile(new URL('../src/data/files/game/game_types.json', import.meta.url)));

test('game type default sets pass boot validation with zero grants', async () => {
  const gameTypeEntries = await loadGameTypeEntries();

  for (const [ id, config ] of gameTypeEntries) {
    const gameType = serializer.normalize({
      $type: 'GameType',
      $data: { id, config:clone(config) },
    });

    assert.ok(gameType.config.sets.length > 0, `${id} must keep at least one boot-valid set`);

    for (const [ setIndex, set ] of config.sets.entries()) {
      assert.doesNotThrow(
        () => gameType.validateSet(clone(set), new Map()),
        `${id} set ${setIndex} must validate with zero grants`,
      );
    }
  }
});

test('campaign game type keeps only Knight included at boot', async () => {
  const gameTypeEntries = await loadGameTypeEntries();
  const campaign = gameTypeEntries.find(([ id ]) => id === 'campaign');
  assert.ok(campaign, 'campaign game type must exist');

  const unitTypes = new Map(campaign[1].limits.units.types);
  for (const [ unitType, limit ] of unitTypes)
    assert.equal(limit.included ?? limit.max ?? 0, unitType === 'Knight' ? 1 : 0);
});

test('campaignScrimmage mirrors campaign roster with a boot-valid practice set', async () => {
  const gameTypeEntries = await loadGameTypeEntries();
  const campaign = gameTypeEntries.find(([ id ]) => id === 'campaign');
  const scrimmage = gameTypeEntries.find(([ id ]) => id === 'campaignScrimmage');
  assert.ok(campaign, 'campaign game type must exist');
  assert.ok(scrimmage, 'campaignScrimmage game type must exist');

  const [ id, config ] = scrimmage;
  assert.equal(config.archived, true);
  assert.equal(config.limits.points, 20);
  const gameType = serializer.normalize({
    $type: 'GameType',
    $data: { id, config:clone(config) },
  });
  assert.doesNotThrow(() => gameType.validateSet(clone(config.sets[0]), new Map()));

  const campaignTypes = campaign[1].limits.units.types.map(([ unitType ]) => unitType);
  const scrimmageTypes = new Map(config.limits.units.types);
  assert.deepEqual([ ...scrimmageTypes.keys() ], campaignTypes);
  for (const [ unitType, limit ] of scrimmageTypes)
    assert.equal(limit.included ?? 0, unitType === 'Knight' ? 1 : 0);
});
