/*
 * Per-unit teaching content: archetype label, placeholder lore (to be replaced
 * with authored lore), and real mechanics/tips/counters derived from unitData
 * stats and unit class behavior. Consumed by campaign briefings and the
 * in-game UnitInfo overlay. Keep this module import-free.
 */
const unitContent = new Map();
export default unitContent;

unitContent.set('Knight', {
  archetype: 'Frontline defender knight',
  lore: 'A stalwart soldier bred for the front rank. Where the line holds, a knight is holding it.',
  mechanics: 'Melee fighter with the best staying power in the roster: 50 HP, 25 armor, and an 80% chance to block attacks from the front. Moves up to 3 tiles and strikes adjacent enemies for 22 power. Blocking is directional — a knight only blocks what it is facing.',
  tips: [
    'End every turn facing the biggest threat — the 80% front block is your real health bar.',
    'Use knights as a wall to protect low-armor units standing behind them.',
    'A knight that gets flanked or attacked from behind blocks nothing — watch your facing after moving.',
  ],
  counters: [
    'Magic attacks (Pyromancer, Dark Magic Witch) ignore blocking entirely.',
    'Attacks from the side or rear bypass the block chance.',
  ],
});

unitContent.set('Scout', {
  archetype: 'Ranged skirmisher scout',
  lore: 'Eyes first, arrows second. Scouts strike from distances other soldiers cannot answer.',
  mechanics: 'The longest basic reach in the roster: attacks any enemy up to 6 tiles away in line of sight for 18 power. Fast (4 move) but fragile (40 HP, 8 armor, 60% front block). Cannot act on the first turn.',
  tips: [
    'Keep maximum distance — a scout that never gets attacked never needs armor.',
    'Line of sight matters: your own units block your shot lanes, so position on the flanks.',
    'Use the 4-tile move to kite melee units: shoot, then step out of their reach.',
  ],
  counters: [
    'Fast melee (Assassin, Knight) that closes the gap ends a scout quickly.',
    'Anything that reaches it — 40 HP evaporates under focused fire.',
  ],
});

unitContent.set('Cleric', {
  archetype: 'Team-wide support healer',
  lore: 'The quiet center of any warband that intends to come home. Every wound is a debt the cleric repays.',
  mechanics: 'Heals every wounded friendly unit anywhere on the board in a single cast, 12 HP each — the only sustain in the gray roster (units already at full health are not targeted). Extremely fragile: 24 HP, no armor, no block, and a long 5-turn recovery after acting. Moves 3.',
  tips: [
    'The heal hits every wounded ally at once — the more damaged your team, the more value per cast.',
    'Hide the cleric behind your wall; it wins long fights only while it lives.',
    'Mind the recovery: after healing, the cleric is helpless for several turns — time casts for when the enemy cannot punish.',
  ],
  counters: [
    'Assassins and scouts that reach the backline delete it instantly.',
    'Focused damage outpaces the heal — 24 HP is one good hit.',
  ],
});

unitContent.set('Pyromancer', {
  archetype: 'Area damage fire mage',
  lore: 'Fire does not negotiate. Neither does the one who carries it.',
  mechanics: 'Magic attack (ignores blocking) at range 0-3 for 15 power that burns the target tile AND adjacent tiles — including range 0: it can detonate around itself. 30 HP, no armor, 33% block. Cannot act on the first turn.',
  tips: [
    'Punish clumped enemies — every extra unit in the blast is free damage.',
    'Magic ignores block: pyromancers melt knights that scouts cannot scratch.',
    'The self-centered blast (range 0) hits everything around the pyromancer — a desperate but real option when surrounded.',
    'The splash burns your own units too — keep allies out of the blast radius before you cast.',
  ],
  counters: [
    'Spread your units so the splash never hits more than one.',
    'It is fragile — any unit that reaches it wins the trade.',
  ],
});

unitContent.set('Enchantress', {
  archetype: 'Crowd control paralyzer',
  lore: 'She does not raise a blade. She simply decides that yours will not move.',
  mechanics: 'Paralyzes ALL units within range 1-2 — including your own, so position her where the field catches only enemies. Paralyzed units cannot move or act while she maintains focus. Zero attack power: she wins by removing enemy turns, not by dealing damage. 35 HP, no armor, no block. The paralysis holds only while she concentrates; if she is damaged or acts again (moves, attacks, or turns), it breaks and every paralyzed enemy recovers.',
  tips: [
    'Paralyze the enemy\'s strongest unit and kill it while it cannot respond.',
    'Catching two or more units in the field is a massive tempo swing.',
    'Protect her focus: enemies will try to hit her specifically to break the paralysis.',
  ],
  counters: [
    'Any successful attack on her breaks her focus and frees everyone she paralyzed.',
    'She contributes no damage — outnumber the rest of her team.',
  ],
});

unitContent.set('Assassin', {
  archetype: 'Melee burst / duelist',
  lore: 'By the time you count your enemies, the assassin has already chosen which of you dies first.',
  mechanics: 'Multi-Strike hits ALL adjacent units at once for 18 power — friend and foe alike. Fast (4 move), sturdy for a killer (35 HP, 12 armor, 70% front block). Specialty: Deathblow — usable only when it is the sole Assassin on its team and has fallen below 5 HP: a last-stand self-destruct dealing 99 magic damage (ignores armor and blocking) to itself and every adjacent tile. Excels at diving past the frontline onto fragile backline targets with its 4-tile move.',
  tips: [
    'Dive the backline: clerics, pyromancers and witches die to one visit.',
    'Position between two enemies — Multi-Strike hits both for full damage. But never strike beside your own units: the blades do not discriminate.',
    'The 70% front block makes it a legitimate duelist, not just a glass cannon.',
    'A lone Assassin under 5 HP can trigger Deathblow — a 99-damage explosion on itself and adjacent tiles. Don\'t waste a near-dead one retreating if that blast can still win the trade.',
  ],
  counters: [
    'Magic damage ignores its block.',
    'Body-block the lanes to your backline so it cannot reach the squishies.',
    'Finish a lone Assassin below 5 HP at range or clear the tiles around it first — up close, Deathblow deals 99 unblockable damage to everything adjacent.',
  ],
});

unitContent.set('DarkMagicWitch', {
  archetype: 'Line-piercing dark mage',
  lore: 'Her spikes do not stop at the first body. Dark magic is patient; it goes through.',
  mechanics: 'Black Spikes: a magic attack (ignores blocking) that pierces in a straight LINE up to 4 tiles, damaging every unit along it for 24 power — yours included, so never fire through your own ranks. The highest mage damage in the roster. 28 HP, no armor, 20% block. Cannot act on the first turn.',
  tips: [
    'Line up your shot: two or three enemies in a row take full damage each.',
    'Magic through a knight wall — the wall itself becomes the target lane.',
    'Keep her at maximum range; everything that reaches her kills her.',
  ],
  counters: [
    'Never stand in a line against a witch.',
    'She is the softest target in the roster — any pressure forces her back.',
  ],
});
