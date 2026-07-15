import test from 'node:test';
import assert from 'node:assert/strict';
import { OPEN_SLOTS, buildAutoLoadout, buildRandomSquad } from '../src/tactics/campaignClientLogic.js';

const tileKey = unit => unit.assignment.join(',');

test('buildAutoLoadout seeds required units and fills free slots from owned units', () => {
  const mission = {
    loadout: {
      mode: 'semi',
      required: [ { type:'Scout', assignment:[5,2] } ],
      freeSlots: 3,
    },
  };
  const owned = new Map([ ['Knight', 2], ['Cleric', 2] ]);

  const units = buildAutoLoadout(mission, owned);
  const tiles = units.map(tileKey);

  assert.deepEqual(units[0], { type:'Scout', assignment:[5,2] });
  assert.deepEqual(units.slice(1), [
    { type:'Knight', assignment:[4,2] },
    { type:'Knight', assignment:[6,2] },
    { type:'Cleric', assignment:[3,2] },
  ]);
  assert.equal(units.length, 4);
  assert.equal(new Set(tiles).size, units.length);
  assert.equal(units.slice(1).filter(unit => tileKey(unit) === '5,2').length, 0);
});

test('buildAutoLoadout never exceeds freeSlots', () => {
  const mission = { loadout:{ mode:'semi', required:[], freeSlots:2 } };
  const owned = new Map([ ['Knight', 3], ['Cleric', 3] ]);

  assert.deepEqual(buildAutoLoadout(mission, owned), [
    { type:'Knight', assignment:OPEN_SLOTS[0] },
    { type:'Knight', assignment:OPEN_SLOTS[1] },
  ]);
});

test('buildRandomSquad draws deterministic owned units on distinct open slots', () => {
  const owned = new Map([ ['Knight', 2], ['Cleric', 1], ['Pyromancer', 1] ]);

  assert.deepEqual(buildRandomSquad(3, owned, () => 0), [
    { type:'Knight', assignment:OPEN_SLOTS[0] },
    { type:'Knight', assignment:OPEN_SLOTS[1] },
    { type:'Cleric', assignment:OPEN_SLOTS[2] },
  ]);
});

test('buildRandomSquad caps requested count at owned pool size', () => {
  const owned = new Map([ ['Knight', 1], ['Cleric', 1] ]);
  const units = buildRandomSquad(5, owned, () => 0);

  assert.deepEqual(units, [
    { type:'Knight', assignment:OPEN_SLOTS[0] },
    { type:'Cleric', assignment:OPEN_SLOTS[1] },
  ]);
  assert.equal(new Set(units.map(tileKey)).size, units.length);
});
