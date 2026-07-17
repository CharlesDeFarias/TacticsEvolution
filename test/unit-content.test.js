import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import unitContent from '../src/tactics/unitContent.js';

const GRAY_ARCHETYPES = [
  'Knight', 'Scout', 'Cleric', 'Pyromancer', 'Enchantress', 'Assassin', 'DarkMagicWitch',
  'BarrierWard', 'LightningWard',
];

const GOLD_UNITS = [
  'MudGolem', 'StoneGolem', 'FrostGolem', 'DragonTyrant',
];

const REMAINING_ROSTER_UNITS = [
  'PoisonWisp', 'Furgon', 'GolemAmbusher', 'Berserker', 'BeastRider',
  'DragonspeakerMage', 'StormDragon',
];

const CHAOS_UNITS = [
  'ChaosSeed', 'ChaosDragon',
];

const assertCompleteContent = unitTypes => {
  for (const type of unitTypes) {
    const content = unitContent.get(type);
    assert.ok(content, `missing content for ${type}`);
    // archetype is a short punchy label; lore/mechanics carry the real text.
    const minLength = { archetype: 4, lore: 20, mechanics: 20 };
    for (const field of [ 'archetype', 'lore', 'mechanics', 'tips', 'counters' ]) {
      assert.ok(content[field], `${type}.${field} missing`);
      if (Array.isArray(content[field]))
        assert.ok(content[field].length >= 2, `${type}.${field} needs >=2 entries`);
      else
        assert.ok(content[field].length >= minLength[field], `${type}.${field} too short`);
    }
  }
};

test('every gray archetype has complete content', () => {
  assertCompleteContent(GRAY_ARCHETYPES);
});

test('every gold teaching unit has complete content', () => {
  assertCompleteContent(GOLD_UNITS);
});

test('every remaining roster unit has complete content', () => {
  assertCompleteContent(REMAINING_ROSTER_UNITS);
});

test('every chaos unit has complete content', () => {
  assertCompleteContent(CHAOS_UNITS);
});

test('remaining roster units have authored lore', () => {
  for (const type of REMAINING_ROSTER_UNITS)
    assert.ok(unitContent.get(type).lore.length > 200, `${type}.lore still looks like placeholder text`);
});

test('every campaign unit type has content', async () => {
  const missions = JSON.parse(await readFile(new URL('../src/data/files/game/campaign.json', import.meta.url)));
  const types = new Set();
  for (const m of missions) {
    if (m.intro) types.add(m.intro);
    for (const u of m.enemy.units) types.add(u.type);
    for (const u of (m.loadout.units ?? [])) types.add(u.type);
    for (const u of (m.loadout.required ?? [])) types.add(u.type);
  }
  for (const type of types)
    assert.ok(unitContent.get(type), `campaign uses ${type} but unitContent lacks it`);
});
