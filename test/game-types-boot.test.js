import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import '../src/plugins/index.js';
import '../src/tactics/GameType.js';
import serializer from '../src/utils/serializer.js';

const clone = value => JSON.parse(JSON.stringify(value));

test('game type default sets pass boot validation with zero grants', async () => {
  const gameTypeEntries = JSON.parse(await readFile(new URL('../src/data/files/game/game_types.json', import.meta.url)));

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
  const gameTypeEntries = JSON.parse(await readFile(new URL('../src/data/files/game/game_types.json', import.meta.url)));
  const campaign = gameTypeEntries.find(([ id ]) => id === 'campaign');
  assert.ok(campaign, 'campaign game type must exist');

  const unitTypes = new Map(campaign[1].limits.units.types);
  for (const [ unitType, limit ] of unitTypes)
    assert.equal(limit.included ?? limit.max ?? 0, unitType === 'Knight' ? 1 : 0);
});
