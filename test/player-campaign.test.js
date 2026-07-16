import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/plugins/index.js';
import PlayerCampaign from '../src/models/PlayerCampaign.js';
import serializer from '../src/utils/serializer.js';

const playerId = '123e4567-e89b-12d3-a456-426614174000';

test('PlayerCampaign.create initializes a dirty empty campaign for the player', () => {
  const playerCampaign = PlayerCampaign.create(playerId);

  assert.equal(playerCampaign.playerId, playerId);
  assert.equal(playerCampaign.listCleared.size, 0);
  assert.equal(playerCampaign.isClean, false);
});

test('recordClear tracks repeat clears and clear queries', () => {
  const playerCampaign = PlayerCampaign.create(playerId);

  assert.deepEqual(playerCampaign.recordClear('mission-1'), { firstClear:true });
  assert.deepEqual(playerCampaign.recordClear('mission-1'), { firstClear:false });
  assert.equal(playerCampaign.listCleared.get('mission-1'), 2);
  assert.equal(playerCampaign.clearedIds.has('mission-1'), true);
  assert.equal(playerCampaign.isCleared('mission-1'), true);
  assert.equal(playerCampaign.isCleared('mission-2'), false);
});

test('recordClear marks a clean PlayerCampaign dirty via change events', () => {
  const playerCampaign = PlayerCampaign.create(playerId);

  assert.equal(playerCampaign.clean(true), true);
  assert.equal(playerCampaign.isClean, true);

  playerCampaign.recordClear('mission-1');

  assert.equal(playerCampaign.isClean, false);
});

test('serializer round-trips PlayerCampaign with cleared counts and methods intact', () => {
  const playerCampaign = PlayerCampaign.create(playerId);
  playerCampaign.recordClear('mission-1');
  playerCampaign.recordClear('mission-1');

  const revived = serializer.parse(serializer.stringify(playerCampaign));

  assert.equal(revived instanceof PlayerCampaign, true);
  assert.equal(revived.playerId, playerId);
  assert.equal(revived.listCleared instanceof Map, true);
  assert.equal(revived.listCleared.get('mission-1'), 2);
  assert.equal(revived.isCleared('mission-1'), true);
  assert.deepEqual(revived.recordClear('mission-2'), { firstClear:true });
  assert.equal(revived.listCleared.get('mission-2'), 1);
});
