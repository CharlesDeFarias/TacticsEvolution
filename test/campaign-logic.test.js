import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  indexCampaign, availableMissionIds, validateLoadout, rewardsFor,
} from '../src/server/campaign/logic.js';

const missions = [
  { id:'m1', type:'main', requires:[], map:{x:0,y:0}, winCondition:{type:'standard'},
    loadout:{ mode:'scripted', units:[ { type:'Knight', assignment:[4,2] }, { type:'Knight', assignment:[5,2] } ] },
    enemy:{ name:'E1', ai:{difficulty:'easy'}, units:[ { type:'Knight', assignment:[5,2] } ] },
    rewards:{ firstClear:[ { unit:'Knight', count:2 } ], repeat:[] } },
  { id:'m2', type:'main', requires:['m1'], map:{x:1,y:0}, winCondition:{type:'standard'},
    loadout:{ mode:'semi', required:[ { type:'Scout', assignment:[9,2] } ], freeSlots:2 },
    enemy:{ name:'E2', ai:{difficulty:'normal'}, units:[ { type:'Knight', assignment:[5,2] } ] },
    rewards:{ firstClear:[ { unit:'Scout', count:1 } ], repeat:[] } },
  { id:'s1', type:'side', requires:['m1'], map:{x:1,y:1}, winCondition:{type:'standard'},
    loadout:{ mode:'free', freeSlots:3 },
    enemy:{ name:'E3', ai:{difficulty:'easy'}, units:[ { type:'Knight', assignment:[5,2] } ] },
    rewards:{ firstClear:[], repeat:[ { unit:'Knight', count:1 } ] } },
];

test('indexCampaign returns a Map keyed by id', () => {
  const map = indexCampaign(missions);
  assert.equal(map.size, 3);
  assert.equal(map.get('m2').enemy.name, 'E2');
});

test('indexCampaign rejects duplicate ids', () => {
  assert.throws(() => indexCampaign([ missions[0], missions[0] ]), /duplicate/i);
});

test('indexCampaign rejects unknown requires', () => {
  assert.throws(() => indexCampaign([ { ...missions[0], requires:['nope'] } ]), /unknown/i);
});

test('indexCampaign rejects self-requiring missions as unreachable', () => {
  assert.throws(() => indexCampaign([ { ...missions[0], id:'itself', requires:['itself'] } ]), /unreachable/i);
});

test('indexCampaign rejects mutual require cycles as unreachable', () => {
  assert.throws(() => indexCampaign([
    { ...missions[0], id:'a', requires:['b'] },
    { ...missions[1], id:'b', requires:['a'] },
  ]), /unreachable/i);
});

test('indexCampaign rejects transitive unreachable missions', () => {
  assert.throws(() => indexCampaign([
    missions[0],
    { ...missions[1], id:'a', requires:['b'] },
    { ...missions[2], id:'b', requires:['a'] },
    { ...missions[2], id:'c', requires:['a', 'b'] },
  ]), /unreachable/i);
});

test('indexCampaign accepts valid chains with any-of branches', () => {
  assert.doesNotThrow(() => indexCampaign([
    missions[0],
    missions[1],
    { ...missions[2], id:'branch', requires:['m1', 'm2'] },
    { ...missions[2], id:'leaf', requires:['branch'] },
  ]));
});

test('indexCampaign rejects non-standard win conditions', () => {
  assert.throws(() => indexCampaign([ { ...missions[0], winCondition:{type:'survive'} } ]), /win/i);
});

test('indexCampaign rejects missing or unnamed enemies', () => {
  assert.throws(() => indexCampaign([ { ...missions[0], enemy:undefined } ]), /enemy/i);
  assert.throws(() => indexCampaign([
    { ...missions[0], enemy:{ ...missions[0].enemy, name:'' } },
  ]), /enemy/i);
});

test('indexCampaign rejects missing or empty enemy units', () => {
  assert.throws(() => indexCampaign([
    { ...missions[0], enemy:{ name:'E1', ai:{difficulty:'easy'} } },
  ]), /enemy/i);
  assert.throws(() => indexCampaign([
    { ...missions[0], enemy:{ ...missions[0].enemy, units:[] } },
  ]), /enemy/i);
});

test('indexCampaign rejects malformed enemy unit entries', () => {
  assert.throws(() => indexCampaign([
    { ...missions[0], enemy:{ ...missions[0].enemy, units:[ { assignment:[5,2] } ] } },
  ]), /enemy/i);
  assert.throws(() => indexCampaign([
    { ...missions[0], enemy:{ ...missions[0].enemy, units:[ { type:'Knight' } ] } },
  ]), /enemy/i);
  assert.throws(() => indexCampaign([
    { ...missions[0], enemy:{ ...missions[0].enemy, units:[ { type:'Knight', assignment:'bad' } ] } },
  ]), /enemy/i);
});

test('indexCampaign rejects invalid enemy ai difficulty', () => {
  assert.throws(() => indexCampaign([
    { ...missions[0], enemy:{ ...missions[0].enemy, ai:{difficulty:'wild'} } },
  ]), /difficulty/i);
});

test('indexCampaign accepts the real campaign enemy blocks', async () => {
  const campaignMissions = JSON.parse(await readFile(new URL('../src/data/files/game/campaign.json', import.meta.url)));
  assert.doesNotThrow(() => indexCampaign(campaignMissions));
});

test('indexCampaign rejects missing rewards data', () => {
  assert.throws(() => indexCampaign([ { ...missions[0], rewards:undefined } ]), /rewards/i);
});

test('indexCampaign rejects missing or non-array firstClear rewards', () => {
  assert.throws(() => indexCampaign([ { ...missions[0], rewards:{} } ]), /rewards/i);
  assert.throws(() => indexCampaign([
    { ...missions[0], rewards:{ firstClear:{ unit:'Knight', count:1 } } },
  ]), /rewards/i);
});

test('indexCampaign rejects malformed reward grants', () => {
  assert.throws(() => indexCampaign([
    { ...missions[0], rewards:{ firstClear:[ { count:1 } ] } },
  ]), /rewards/i);
  assert.throws(() => indexCampaign([
    { ...missions[0], rewards:{ firstClear:[ { unit:'Knight', count:0 } ] } },
  ]), /rewards/i);
  assert.throws(() => indexCampaign([
    { ...missions[0], rewards:{ firstClear:[], repeat:{ unit:'Knight', count:1 } } },
  ]), /rewards/i);
  assert.throws(() => indexCampaign([
    { ...missions[0], rewards:{ firstClear:[], repeat:[ { unit:'Knight', count:1.5 } ] } },
  ]), /rewards/i);
});

test('indexCampaign allows repeat rewards to be omitted', () => {
  assert.doesNotThrow(() => indexCampaign([
    { ...missions[0], rewards:{ firstClear:[ { unit:'Knight', count:1 } ] } },
  ]));
});

test('availability: no prereqs = available; any-of requires', () => {
  const map = indexCampaign(missions);
  assert.deepEqual([...availableMissionIds(map, new Set())], ['m1']);
  assert.deepEqual([...availableMissionIds(map, new Set(['m1']))].sort(), ['m1','m2','s1']);
});

test('cleared missions stay available (replay)', () => {
  const map = indexCampaign(missions);
  assert.ok(availableMissionIds(map, new Set(['m1'])).has('m1'));
});

test('scripted loadout: exact unit-type multiset required', () => {
  const m = missions[0];
  validateLoadout(m, [ { type:'Knight' }, { type:'Knight' } ], new Map());
  assert.throws(() => validateLoadout(m, [ { type:'Knight' } ], new Map()), /scripted/i);
  assert.throws(() => validateLoadout(m, [ { type:'Knight' }, { type:'Scout' } ], new Map()), /scripted/i);
});

test('semi loadout: required present, extras within freeSlots and owned counts', () => {
  const m = missions[1];
  const owned = new Map([ ['Knight', 2] ]);
  validateLoadout(m, [ { type:'Scout' }, { type:'Knight' }, { type:'Knight' } ], owned);
  assert.throws(() => validateLoadout(m, [ { type:'Knight' } ], owned), /required/i);
  assert.throws(() => validateLoadout(m, [ { type:'Scout' }, { type:'Knight' }, { type:'Knight' }, { type:'Knight' } ], new Map([ ['Knight', 3] ])), /slots/i);
  assert.throws(() => validateLoadout(m, [ { type:'Scout' }, { type:'Knight' }, { type:'Knight' } ], new Map([ ['Knight', 1] ])), /own/i);
});

test('free loadout: count within freeSlots, all units owned', () => {
  const m = missions[2];
  validateLoadout(m, [ { type:'Knight' } ], new Map([ ['Knight', 1] ]));
  assert.throws(() => validateLoadout(m, [ { type:'Knight' }, { type:'Knight' } ], new Map([ ['Knight', 1] ])), /own/i);
  assert.throws(() => validateLoadout(m, [], new Map()), /at least one/i);
});

test('rewardsFor: firstClear vs repeat', () => {
  assert.deepEqual(rewardsFor(missions[0], true), [ { unit:'Knight', count:2 } ]);
  assert.deepEqual(rewardsFor(missions[0], false), []);
  assert.deepEqual(rewardsFor(missions[2], false), [ { unit:'Knight', count:1 } ]);
});
