import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  indexCampaign, availableMissionIds, validateLoadout, rewardsFor,
} from '../src/server/campaign/logic.js';
import { buildAutoLoadout } from '../src/tactics/campaignClientLogic.js';

const GRAY_ARCHETYPES = [
  'Knight', 'Scout', 'Cleric', 'Pyromancer', 'Enchantress', 'Assassin', 'DarkMagicWitch',
];

const readCampaign = async () => {
  const data = JSON.parse(await readFile(new URL('../src/data/files/game/campaign.json', import.meta.url)));
  return indexCampaign(data);
};

const grantRewards = (owned, rewards) => {
  for (const reward of rewards)
    owned.set(reward.unit, (owned.get(reward.unit) ?? 0) + reward.count);
};

const playableSquadFor = (mission, owned) => {
  if (mission.loadout.mode === 'scripted')
    return mission.loadout.units.map(unit => ({ ...unit }));

  return buildAutoLoadout(mission, owned);
};

test('campaign missions are reachable and playable as they unlock', async () => {
  const missionsById = await readCampaign();
  const owned = new Map();
  const cleared = new Set();

  let madeProgress = true;
  while (madeProgress) {
    madeProgress = false;
    const available = [...availableMissionIds(missionsById, cleared)]
      .filter(missionId => !cleared.has(missionId));

    for (const missionId of available) {
      const mission = missionsById.get(missionId);
      const squad = playableSquadFor(mission, owned);

      assert.ok(squad.length > 0, `${missionId} must have a playable squad when reached`);
      assert.doesNotThrow(
        () => validateLoadout(mission, squad, owned),
        `${missionId} must validate with the owned roster when reached`,
      );
    }

    for (const missionId of available) {
      const mission = missionsById.get(missionId);
      grantRewards(owned, rewardsFor(mission, true));
      cleared.add(missionId);
      madeProgress = true;
    }
  }

  assert.deepEqual([...cleared].sort(), [...missionsById.keys()].sort(), 'every campaign mission must be reachable');
  for (const unitType of GRAY_ARCHETYPES)
    assert.ok((owned.get(unitType) ?? 0) >= 1, `campaign must end with at least one ${unitType}`);
});
