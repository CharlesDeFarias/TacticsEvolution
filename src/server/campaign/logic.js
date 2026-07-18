/*
 * Pure campaign rules shared by the server (GameService handlers) and the
 * client (campaign-app pre-launch validation). No imports — keep it that way.
 * Errors carry a numeric `code` for the service to map onto ServerError.
 */
const err = (code, message) => Object.assign(new Error(message), { code });

const MODES = new Set([ 'scripted', 'semi', 'free' ]);
const AI_DIFFICULTIES = new Set([ 'easy', 'normal', 'hard' ]);

const isAssignment = assignment =>
  Array.isArray(assignment) && assignment.length === 2 && assignment.every(Number.isInteger);

const validateEnemy = mission => {
  const enemy = mission.enemy;
  if (!enemy || typeof enemy !== 'object' || Array.isArray(enemy))
    throw err(500, `Campaign: mission '${mission.id}' has invalid enemy`);
  if (typeof enemy.name !== 'string' || enemy.name.trim() === '')
    throw err(500, `Campaign: mission '${mission.id}' has invalid enemy name`);
  if (!Array.isArray(enemy.units) || enemy.units.length === 0)
    throw err(500, `Campaign: mission '${mission.id}' has invalid enemy units`);

  for (const unit of enemy.units)
    if (!unit || typeof unit.type !== 'string' || !isAssignment(unit.assignment))
      throw err(500, `Campaign: mission '${mission.id}' has invalid enemy unit`);

  if (enemy.ai !== undefined) {
    if (!enemy.ai || typeof enemy.ai !== 'object' || Array.isArray(enemy.ai) || !AI_DIFFICULTIES.has(enemy.ai.difficulty))
      throw err(500, `Campaign: mission '${mission.id}' has invalid enemy ai difficulty`);
  }
};

const validateRewardGrant = (mission, rewardType, grant) => {
  if (!grant || typeof grant.unit !== 'string' || !Number.isInteger(grant.count) || grant.count < 1)
    throw err(500, `Campaign: mission '${mission.id}' has invalid ${rewardType} rewards`);
};

const validateRewards = mission => {
  const rewards = mission.rewards;
  if (!rewards || typeof rewards !== 'object' || Array.isArray(rewards))
    throw err(500, `Campaign: mission '${mission.id}' has invalid rewards`);
  if (!Array.isArray(rewards.firstClear))
    throw err(500, `Campaign: mission '${mission.id}' has invalid firstClear rewards`);
  if (rewards.repeat !== undefined && !Array.isArray(rewards.repeat))
    throw err(500, `Campaign: mission '${mission.id}' has invalid repeat rewards`);

  for (const rewardType of [ 'firstClear', 'repeat' ])
    for (const grant of rewards[rewardType] ?? [])
      validateRewardGrant(mission, rewardType, grant);
};

export function indexCampaign(missions) {
  const byId = new Map();
  for (const mission of missions) {
    if (byId.has(mission.id))
      throw err(500, `Campaign: duplicate mission id '${mission.id}'`);
    if (!MODES.has(mission.loadout?.mode))
      throw err(500, `Campaign: mission '${mission.id}' has invalid loadout mode`);
    if ((mission.winCondition?.type ?? 'standard') !== 'standard')
      throw err(500, `Campaign: mission '${mission.id}' has unsupported win condition`);
    validateEnemy(mission);
    validateRewards(mission);
    byId.set(mission.id, mission);
  }
  for (const mission of byId.values())
    for (const reqId of mission.requires ?? [])
      if (!byId.has(reqId))
        throw err(500, `Campaign: mission '${mission.id}' requires unknown mission '${reqId}'`);

  const reachable = new Set();
  let changed = true;
  while (changed) {
    changed = false;
    for (const mission of byId.values()) {
      if (reachable.has(mission.id))
        continue;
      const requires = mission.requires ?? [];
      if (requires.length === 0 || requires.some(id => reachable.has(id))) {
        reachable.add(mission.id);
        changed = true;
      }
    }
  }
  for (const mission of byId.values())
    if (!reachable.has(mission.id))
      throw err(500, `Campaign: mission '${mission.id}' is unreachable`);

  return byId;
}

export function availableMissionIds(missionsById, clearedIds) {
  const available = new Set();
  for (const mission of missionsById.values()) {
    const requires = mission.requires ?? [];
    if (requires.length === 0 || requires.some(id => clearedIds.has(id)))
      available.add(mission.id);
  }
  return available;
}

const countByType = units => {
  const counts = new Map();
  for (const unit of units)
    counts.set(unit.type, (counts.get(unit.type) ?? 0) + 1);
  return counts;
};

export function validateLoadout(mission, units, ownedUnits) {
  const loadout = mission.loadout;
  if (!Array.isArray(units) || units.length === 0)
    throw err(400, 'Loadout must contain at least one unit');
  const counts = countByType(units);

  if (loadout.mode === 'scripted') {
    const scripted = countByType(loadout.units);
    if (counts.size !== scripted.size || [...scripted].some(([ t, n ]) => counts.get(t) !== n))
      throw err(400, 'Loadout must match the scripted mission loadout');
    return;
  }

  // semi + free: required units are provided by the mission; extras come from
  // the player's owned units and must fit within freeSlots.
  const required = countByType(loadout.required ?? []);
  const extras = new Map(counts);
  for (const [ type, count ] of required) {
    if ((counts.get(type) ?? 0) < count)
      throw err(400, `Loadout is missing required units: ${type}`);
    const extra = counts.get(type) - count;
    if (extra === 0) extras.delete(type);
    else extras.set(type, extra);
  }
  const extraCount = [...extras.values()].reduce((sum, n) => sum + n, 0);
  if (extraCount > loadout.freeSlots)
    throw err(400, `Loadout exceeds available free slots (${loadout.freeSlots})`);
  for (const [ type, count ] of extras)
    if (count > (ownedUnits.get(type) ?? 0))
      throw err(400, `You do not own enough ${type} units`);
}

export function rewardsFor(mission, isFirstClear) {
  return (isFirstClear ? mission.rewards.firstClear : mission.rewards.repeat) ?? [];
}
