import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { indexCampaign } from '../src/server/campaign/logic.js';

const CLASSIC_SET = new Map([
  ['Knight',3],['Scout',1],['Cleric',1],['Pyromancer',2],
  ['Assassin',1],['Enchantress',1],['DarkMagicWitch',1],
]);

test('campaign.json parses, indexes, and unlocks the full classic set', async () => {
  const data = JSON.parse(await readFile(new URL('../src/data/files/game/campaign.json', import.meta.url)));
  const byId = indexCampaign(data);
  assert.ok(byId.size >= 8);

  const granted = new Map();
  for (const mission of byId.values())
    for (const grant of mission.rewards.firstClear)
      granted.set(grant.unit, (granted.get(grant.unit) ?? 0) + grant.count);
  for (const [ unit, count ] of CLASSIC_SET)
    assert.ok((granted.get(unit) ?? 0) >= count, `campaign must grant ${count}x ${unit}`);
});
