import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { indexCampaign } from '../src/server/campaign/logic.js';
import { unitDataMap } from '../src/tactics/unitData.js';
import unitContent from '../src/tactics/unitContent.js';

const TUTORIAL_ROSTER = new Map([
  ['Knight',3],['Scout',1],['Cleric',1],['Pyromancer',1],
  ['Enchantress',1],['Assassin',1],['DarkMagicWitch',1],
]);
const VALID_INTROS = new Set([...TUTORIAL_ROSTER.keys()]);

test('campaign.json indexes and unlocks one of each gray archetype', async () => {
  const data = JSON.parse(await readFile(new URL('../src/data/files/game/campaign.json', import.meta.url)));
  const byId = indexCampaign(data);
  assert.ok(byId.size >= 7);

  const granted = new Map();
  for (const mission of byId.values()) {
    for (const grant of mission.rewards.firstClear)
      granted.set(grant.unit, (granted.get(grant.unit) ?? 0) + grant.count);
    if (mission.intro)
      assert.ok(VALID_INTROS.has(mission.intro), `invalid intro '${mission.intro}' in ${mission.id}`);
  }
  for (const [ unit, count ] of TUTORIAL_ROSTER)
    assert.ok((granted.get(unit) ?? 0) >= count, `campaign must grant ${count}x ${unit}`);
});

test('every main mission after m1 introduces a character', async () => {
  const data = JSON.parse(await readFile(new URL('../src/data/files/game/campaign.json', import.meta.url)));
  for (const m of data)
    if (m.type === 'main')
      assert.ok(m.intro, `${m.id} lacks an intro field`);
});

test('campaign unit references exist in unitData and intro content', async () => {
  const data = JSON.parse(await readFile(new URL('../src/data/files/game/campaign.json', import.meta.url)));
  const assertKnownUnit = (mission, field, unitType) =>
    assert.ok(unitDataMap.has(unitType), `${mission.id} ${field} references unknown unit '${unitType}'`);

  for (const mission of data) {
    for (const [ index, unit ] of mission.enemy.units.entries())
      assertKnownUnit(mission, `enemy.units[${index}].type`, unit.type);

    for (const rewardType of [ 'firstClear', 'repeat' ])
      for (const [ index, grant ] of (mission.rewards[rewardType] ?? []).entries())
        assertKnownUnit(mission, `rewards.${rewardType}[${index}].unit`, grant.unit);

    for (const [ index, unit ] of (mission.loadout.units ?? []).entries())
      assertKnownUnit(mission, `loadout.units[${index}].type`, unit.type);

    for (const [ index, unit ] of (mission.loadout.required ?? []).entries())
      assertKnownUnit(mission, `loadout.required[${index}].type`, unit.type);

    if (mission.intro) {
      assertKnownUnit(mission, 'intro', mission.intro);
      assert.ok(unitContent.has(mission.intro), `${mission.id} intro '${mission.intro}' lacks unitContent`);
    }
  }
});
