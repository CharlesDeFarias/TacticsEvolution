import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Source: src/campaign.scss (#campaign.page max-width, #campaign-map height, .node size)
// and static/campaign.html (#campaign-map lives inside #campaign.page).
const MAP_WIDTH = 640;
const MAP_HEIGHT = 360;
const NODE_SIZE = 56;

test('campaign mission map nodes are positioned inside the map', async () => {
  const missions = JSON.parse(await readFile(new URL('../src/data/files/game/campaign.json', import.meta.url)));

  for (const mission of missions) {
    assert.ok(mission.map && Number.isInteger(mission.map.x) && Number.isInteger(mission.map.y), `${mission.id} must have integer map x/y`);
    assert.ok(mission.map.x >= 0, `${mission.id} map.x must be at least 0`);
    assert.ok(mission.map.y >= 0, `${mission.id} map.y must be at least 0`);
    assert.ok(mission.map.x <= MAP_WIDTH - NODE_SIZE, `${mission.id} map.x ${mission.map.x} is outside the map`);
    assert.ok(mission.map.y <= MAP_HEIGHT - NODE_SIZE, `${mission.id} map.y ${mission.map.y} is outside the map`);
  }
});

test('campaign mission map nodes do not overlap', async () => {
  const missions = JSON.parse(await readFile(new URL('../src/data/files/game/campaign.json', import.meta.url)));

  for (let i = 0; i < missions.length; i++)
    for (let j = i + 1; j < missions.length; j++) {
      const a = missions[i];
      const b = missions[j];
      const separated = Math.abs(a.map.x - b.map.x) >= NODE_SIZE || Math.abs(a.map.y - b.map.y) >= NODE_SIZE;

      assert.ok(separated, `${a.id} (${a.map.x},${a.map.y}) overlaps ${b.id} (${b.map.x},${b.map.y})`);
    }
});
