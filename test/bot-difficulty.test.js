import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseChoiceIndex } from '../src/tactics/botDifficulty.js';

test('hard always plays the best choice', () => {
  for (let i = 0; i < 50; i++)
    assert.equal(chooseChoiceIndex('hard', 10), 0);
});

test('single choice is always index 0', () => {
  assert.equal(chooseChoiceIndex('easy', 1), 0);
});

test('normal: 70% best, else uniform over top 3', () => {
  assert.equal(chooseChoiceIndex('normal', 10, () => 0.5), 0);
  const idx = chooseChoiceIndex('normal', 10, () => 0.9);
  assert.equal(idx, 2);
});

test('easy: uniform over top half, clamped to [2,5]', () => {
  assert.equal(chooseChoiceIndex('easy', 10, () => 0.99), 4);
  assert.equal(chooseChoiceIndex('easy', 2, () => 0.99), 1);
  assert.equal(chooseChoiceIndex('easy', 20, () => 0.0), 0);
});

test('unknown difficulty defaults to hard', () => {
  assert.equal(chooseChoiceIndex(undefined, 10, () => 0.99), 0);
});

test('boundary cases: small pools and the 0.7 threshold', () => {
  assert.equal(chooseChoiceIndex('normal', 2, () => 0.9), 1);   // pool clamped to min(3,2)=2
  assert.equal(chooseChoiceIndex('normal', 10, () => 0.7), 2);  // 0.7 is NOT < 0.7 -> sampled: floor(0.7*3)
  assert.equal(chooseChoiceIndex('easy', 3, () => 0.99), 1);    // pool max(2,min(5,ceil(3/2)))=2
});
