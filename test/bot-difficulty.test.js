import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseChoiceIndex } from '../src/tactics/botDifficulty.js';

function randSequence(...values) {
  let i = 0;
  return () => values[i++];
}

test('hard always plays the best choice', () => {
  for (const rand of [ () => 0, () => 0.5, () => 0.99, () => assert.fail('hard should not sample rand') ])
    assert.equal(chooseChoiceIndex('hard', 10, rand), 0);
});

test('single choice is always index 0 for every difficulty', () => {
  for (const difficulty of [ 'easy', 'normal', 'hard', 'unknown', undefined ])
    assert.equal(chooseChoiceIndex(difficulty, 1, () => assert.fail('single choice should not sample rand')), 0);
});

test('normal plays the best choice below the 0.7 threshold', () => {
  assert.equal(chooseChoiceIndex('normal', 10, () => 0), 0);
  assert.equal(chooseChoiceIndex('normal', 10, () => 0.5), 0);
  assert.equal(chooseChoiceIndex('normal', 10, () => 0.699999), 0);
});

test('normal samples from the alternate pool at and above the 0.7 threshold', () => {
  for (const { choiceCount, poolSize, topIndex } of [
    { choiceCount: 1, poolSize: 1, topIndex: 0 },
    { choiceCount: 2, poolSize: 2, topIndex: 1 },
    { choiceCount: 3, poolSize: 3, topIndex: 2 },
    { choiceCount: 10, poolSize: 3, topIndex: 2 },
  ]) {
    assert.equal(poolSize, Math.min(3, choiceCount));

    const idx = chooseChoiceIndex('normal', choiceCount, () => 0.99);
    assert.equal(idx, topIndex);
    assert.ok(idx >= 0);
    assert.ok(idx < poolSize);
  }

  assert.equal(chooseChoiceIndex('normal', 10, () => 0.7), 2);
  assert.equal(chooseChoiceIndex('normal', 10, randSequence(0.99, 0)), 0);
  assert.equal(chooseChoiceIndex('normal', 10, randSequence(0.99, 0.999999)), 2);
});

test('easy samples from the top-half pool with min and max clamps', () => {
  for (const { choiceCount, poolSize } of [
    { choiceCount: 2, poolSize: 2 },
    { choiceCount: 3, poolSize: 2 },
    { choiceCount: 4, poolSize: 2 },
    { choiceCount: 5, poolSize: 3 },
    { choiceCount: 10, poolSize: 5 },
    { choiceCount: 20, poolSize: 5 },
  ]) {
    assert.equal(poolSize, Math.min(choiceCount, Math.max(2, Math.min(5, Math.ceil(choiceCount / 2)))));
    assert.equal(chooseChoiceIndex('easy', choiceCount, () => 0), 0);
    assert.equal(chooseChoiceIndex('easy', choiceCount, () => 0.5), Math.floor(0.5 * poolSize));

    const topIndex = chooseChoiceIndex('easy', choiceCount, () => 0.999999);
    assert.equal(topIndex, poolSize - 1);
    assert.ok(topIndex >= 0);
    assert.ok(topIndex < poolSize);
  }
});

test('unknown difficulty defaults to hard', () => {
  assert.equal(chooseChoiceIndex(undefined, 10, () => 0.99), 0);
});
