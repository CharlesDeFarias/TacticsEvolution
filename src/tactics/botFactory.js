import Bot from '#tactics/Bot.js';
import BotChaos from '#tactics/BotChaos.js';
import { BOT_DIFFICULTIES } from '#tactics/botDifficulty.js';

export default function (subclass, state, team) {
  if (subclass === 'Chaos')
    return new BotChaos(state, team);

  const bot = new Bot(state, team);
  // team.bot may be `true` (default = hard) or a difficulty string.
  bot.difficulty = BOT_DIFFICULTIES.has(subclass) ? subclass : 'hard';
  return bot;
}
