import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import unitContent from '../src/tactics/unitContent.js';

const FORBIDDEN_DASHES = [
  { name:'em-dash', char:'\u2014' },
  { name:'en-dash', char:'\u2013' },
];

const assertNoForbiddenDash = (value, label) => {
  for (const dash of FORBIDDEN_DASHES)
    assert.equal(value.includes(dash.char), false, `${label} contains ${dash.name}`);
};

test('unit teaching copy has no em-dashes or en-dashes', () => {
  for (const [ unitType, content ] of unitContent) {
    for (const field of [ 'archetype', 'lore', 'mechanics' ])
      assertNoForbiddenDash(content[field], `${unitType}.${field}`);

    for (const field of [ 'tips', 'counters' ])
      content[field].forEach((value, index) =>
        assertNoForbiddenDash(value, `${unitType}.${field}[${index}]`),
      );
  }
});

test('campaign mission copy has no em-dashes or en-dashes', async () => {
  const missions = JSON.parse(await readFile(new URL('../src/data/files/game/campaign.json', import.meta.url)));

  for (const mission of missions) {
    assertNoForbiddenDash(mission.title, `${mission.id}.title`);
    if (mission.intro)
      assertNoForbiddenDash(mission.intro, `${mission.id}.intro`);
    assertNoForbiddenDash(mission.enemy.name, `${mission.id}.enemy.name`);
  }
});

test('campaign game type copy has no em-dashes or en-dashes', async () => {
  const gameTypeEntries = JSON.parse(await readFile(new URL('../src/data/files/game/game_types.json', import.meta.url)));
  const campaignGameTypes = gameTypeEntries
    .filter(([ id ]) => id === 'campaign' || id === 'campaignScrimmage');

  for (const [ id, config ] of campaignGameTypes) {
    assertNoForbiddenDash(config.name, `${id}.name`);
    assertNoForbiddenDash(config.description, `${id}.description`);
  }
});
