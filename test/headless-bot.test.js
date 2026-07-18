import test from 'node:test';
import assert from 'node:assert/strict';
import '#plugins/index.js';
import Team from '#models/Team.js';
import GameState from '#tactics/GameState.js';

// Headless bot harness (codex-task 023 spike outcome): GameState + Bot run fine under
// plain node. These tests lock in the fix for the silent bot-freeze bug
// (docs/known-bugs.md): Bot submitted targeted attacks for aAll units, which
// Unit.validateAttackAction forbids, and the rejection hung the game forever.

// Deterministic PRNG so bot choices (normal difficulty) are reproducible.
const mulberry32 = a => () => {
  a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};

const sleep = ms => new Promise(r => setTimeout(r, ms));

// The c1-m4 "Hold still" scenario that reproduced the freeze: aAll units (Assassin,
// Cleric) on the bot team vs a lone passive player unit.
const createFreezeScenario = () => {
  const state = GameState.create({
    type: 'campaign',
    randomFirstTurn: false,
    randomHitChance: true,
    strictUndo: false,
    autoSurrender: false,
    rated: false,
    numTeams: 2,
  });
  state.join(Team.create({ slot: 0, name: 'The champion', bot: 'normal', joinedAt: new Date(), set: { units: [
    { assignment: [5,2], type: 'Assassin' },
    { assignment: [4,2], type: 'Knight' },
    { assignment: [6,2], type: 'Knight' },
    { assignment: [5,0], type: 'Cleric' },
  ] } }));
  state.join(Team.create({ slot: 1, name: 'Player', bot: false, joinedAt: new Date(), set: { units: [
    { assignment: [8,1], type: 'Enchantress' },
  ] } }));
  return state;
};

test('aAll units reject targeted attacks but accept target-less attacks', () => {
  const state = createFreezeScenario();
  state.start();

  const assassin = state.teams[0].units.find(u => u.type === 'Assassin');
  const adjacent = state.board.getTileRange(assassin.assignment, 1, 1)[0];

  assert.equal(assassin.validateAction({ type: 'attack', unit: assassin, target: adjacent }), null,
    'aAll attack WITH target must be rejected (tile data forbidden)');
  assert.ok(assassin.validateAction({ type: 'attack', unit: assassin }),
    'aAll attack WITHOUT target must be accepted');
});

test('bot never hangs the game on the freeze scenario (seeded)', { timeout: 120000 }, async () => {
  // Seed 1 deterministically reproduced the hang at turn 22 before the fix.
  // A few extra seeds guard against the bug moving.
  const realRandom = Math.random;
  try {
    for (const seed of [ 1, 2, 3 ]) {
      Math.random = mulberry32(seed);
      const state = createFreezeScenario();
      state.start();

      let lastTurn = -1;
      let stuckMs = 0;
      while (!state.endedAt) {
        await sleep(50);
        if (state.currentTurnId !== lastTurn) {
          lastTurn = state.currentTurnId;
          stuckMs = 0;
        } else
          stuckMs += 50;

        // The player passes every turn (the repro recipe).
        if (state.currentTeamId === 1)
          state.submitAction({ type: 'endTurn' });

        assert.ok(stuckMs < 10000,
          `seed ${seed}: game hung at turn ${state.currentTurnId} (team ${state.currentTeamId})`);
        assert.ok(state.currentTurnId < 200, `seed ${seed}: game never ends`);
      }
    }
  } finally {
    Math.random = realRandom;
  }
});
