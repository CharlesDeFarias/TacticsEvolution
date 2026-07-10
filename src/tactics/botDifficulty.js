/*
 * Maps a difficulty level to which rung of the bot's sorted choice ladder
 * gets played. Index 0 is the bot's best-scored choice.
 */
export const BOT_DIFFICULTIES = new Set([ 'easy', 'normal', 'hard' ]);

export function chooseChoiceIndex(difficulty, choiceCount, rand = Math.random) {
  if (choiceCount <= 1 || difficulty === 'hard' || !BOT_DIFFICULTIES.has(difficulty))
    return 0;
  if (difficulty === 'normal')
    return rand() < 0.7 ? 0 : Math.floor(rand() * Math.min(3, choiceCount));
  // easy: uniform over the top half, at least 2 and at most 5 candidates
  const pool = Math.min(choiceCount, Math.max(2, Math.min(5, Math.ceil(choiceCount / 2))));
  return Math.floor(rand() * pool);
}
