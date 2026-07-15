/*
 * Per-unit teaching content: archetype label, placeholder lore (to be replaced
 * with authored lore), and real mechanics/tips/counters derived from unitData
 * stats and unit class behavior. Consumed by campaign briefings and the
 * in-game UnitInfo overlay. Keep this module import-free.
 */
const unitContent = new Map();
export default unitContent;

unitContent.set('Knight', {
  archetype: 'The wall',
  lore: 'Big, dumb, and load-bearing. Every plan starts with "the knight stands here."',
  mechanics: 'Tankiest thing you own. 50 HP, 25 armor, blocks 80% of hits from the front. Walks 3 tiles, punches for 22. Show it your back and that 80% drops to a proud 0%.',
  tips: [
    'Always face the scariest thing on the board. That is the whole job.',
    'Park it in front of your squishy units like a bouncer.',
    'A flanked knight blocks nothing and dies embarrassed.',
  ],
  counters: [
    'Mages do not care about armor. Magic ignores block completely.',
    'Hit it from the side or back and the shield is just decoration.',
  ],
});

unitContent.set('Scout', {
  archetype: 'The sniper',
  lore: 'Sees you long before you see it, and has no interest in a fair fight.',
  mechanics: 'Shoots anything up to 6 tiles away for 18, as long as it can see it. Quick on foot (4 move) but made of paper (40 HP). Sits out the first turn, then never stops.',
  tips: [
    'Stay far. A scout that never gets hit never needs armor.',
    'Mind your sightlines. Your own units block your shots, so hug the flanks.',
    'Shoot, then walk out of reach. Melee should never catch you.',
  ],
  counters: [
    'Anything fast that closes the gap ends it quickly.',
    '40 HP folds the moment someone actually reaches it.',
  ],
});

unitContent.set('Cleric', {
  archetype: 'The medic',
  lore: 'Never throws a punch and somehow wins the longest fights anyway.',
  mechanics: 'Heals every wounded ally on the board at once, 12 each. The only healing you get. Also 24 HP, no armor, and a nap-length 5 turn cooldown after casting. Moves 3.',
  tips: [
    'The more banged-up allies, the bigger the heal. Time it for the pileup.',
    'Keep it behind the wall. It wins slow fights only while it breathes.',
    'After a heal it is useless for a few turns, so cast when nobody can punish it.',
  ],
  counters: [
    'Assassins and scouts that reach the backline delete it instantly.',
    '24 HP is one good hit. Do not let it get touched.',
  ],
});

unitContent.set('Pyromancer', {
  archetype: 'The arsonist',
  lore: 'Solves most problems with fire, occasionally including its own problems.',
  mechanics: 'Magic that ignores block, range 0 to 3, 15 damage to the target tile and everything next to it. Range 0 means it can go up in flames on purpose. 30 HP, barely armored.',
  tips: [
    'Wait for the enemy to bunch up, then delete the whole cluster.',
    'Magic laughs at armor. Burn the knights your scout cannot dent.',
    'The blast hits your own units too, so keep friends clear before you light it.',
  ],
  counters: [
    'Spread out and the splash only ever tags one.',
    'Fragile. Whoever reaches it wins the trade.',
  ],
});

unitContent.set('Enchantress', {
  archetype: 'The babysitter',
  lore: 'Does not need to hurt you. Just needs you to sit down and be quiet.',
  mechanics: 'Freezes every unit in range 1 to 2, yours included, for as long as she keeps focus. Deals zero damage. She wins by stealing turns, not lives. 35 HP, no armor, no block.',
  tips: [
    'Lock down their biggest threat and kill it while it stands there useless.',
    'Catch two enemies in the field at once and you just won the turn.',
    'Keep her safe. Hurt her or make her act and the freeze drops.',
  ],
  counters: [
    'A ranged hit from outside her bubble snaps the focus.',
    'She does no damage, so just outnumber everyone around her.',
  ],
});

unitContent.set('Assassin', {
  archetype: 'The problem',
  lore: 'Already picked which of your units dies first. You were not consulted.',
  mechanics: 'Hits every adjacent unit at once for 18, friend or foe. Fast (4 move) and weirdly tanky (35 HP, 12 armor, 70% block). Below 5 HP and alone, it can go nuclear: 99 unblockable damage to itself and everything touching it.',
  tips: [
    'Dive the backline. Clerics and mages die to a single visit.',
    'Stand between two enemies so one swing clips both.',
    'Never swing next to your own units. The blades do not read name tags.',
  ],
  counters: [
    'Magic ignores its block, so just burn it down.',
    'Wall off the lanes to your squishies so it cannot get in.',
  ],
});

unitContent.set('DarkMagicWitch', {
  archetype: 'The skewer',
  lore: 'Her spikes go through the first guy, and the second, and your careful formation.',
  mechanics: 'Fires a straight line of dark magic up to 4 tiles, ignoring block, 24 damage to every unit in the row. Highest mage damage you have. Also hits your own units in the line, so aim responsibly. 28 HP.',
  tips: [
    'Line up two or three enemies and cook them all at once.',
    'Punch through a knight wall. The wall is just the first target.',
    'Keep her far back. Everything that reaches her kills her.',
  ],
  counters: [
    'Never stand in a straight line against a witch.',
    'Softest thing on the field. Any pressure sends her running.',
  ],
});

unitContent.set('BarrierWard', {
  archetype: 'The bubble',
  lore: 'A nervous little ward with one job: make somebody else harder to murder.',
  mechanics: 'Cannot move. Focuses a barrier on one unit up to 6 tiles away, including itself. The barrier stops melee, magic, ground hits, and healing, but not status effects. If the ward acts, or the protected unit does anything except turn, the bubble drops.',
  tips: [
    'Put the bubble on the unit everyone wants dead, then let that unit face tank like rent is due.',
    'Turning is safe. Moving or attacking with the protected unit pops the trick.',
    'Barriering itself is legal when the ward is about to become the problem.',
  ],
  counters: [
    'Hit the ward. While it is focusing, its perfect block is off the clock.',
    'Use effects like paralyze or poison. Barriers do not stop status nonsense.',
    'Bait the protected unit into moving or attacking, then punish the exposed part.',
  ],
});

unitContent.set('LightningWard', {
  archetype: 'The zap tower',
  lore: 'A lightning rod with opinions and no legs.',
  mechanics: 'Cannot move. Fires 30 magic damage up to 3 tiles away. It is annoyingly sturdy: 56 HP, 18 armor, and 100% block from every side against melee. If it is channeling, it cannot fire.',
  tips: [
    'Use it like a turret. Put threats inside range before the fight gets cute.',
    'Magic ignores normal blocking, so lightning is for things hiding behind shields.',
    'Its recovery is 4 after firing, so do not spend the shot on nonsense.',
  ],
  counters: [
    'Outrange it or make it waste the shot. It has no legs and a long cooldown.',
    'Use magic. Perfect melee block does not stop spells.',
    'Catch it while channeling and it has no attack tiles.',
  ],
});

unitContent.set('MudGolem', {
  archetype: 'The sinkhole',
  lore: 'A walking mudslide that heard about roads and declined the premise.',
  mechanics: '60 HP, no armor, no block. Waits out its first turn, then teleports up to 5 tiles and punches adjacent targets for 20. If your team has only one Mud Golem, Quake hits every unit 1 to 3 tiles away for 15, 10, or 5 ground damage by distance.',
  tips: [
    'Quake when it tags a crowd, not when it politely taps one guy.',
    'It hits your own units too. Count friends before you make the floor angry.',
    'Teleport behind the line, then force the enemy to waste real attention on mud.',
  ],
  counters: [
    'Spread out. Quake gets sad when nobody stands together.',
    'Zero armor and zero block means focus fire works fine once it commits.',
    'A second friendly Mud Golem shuts off Quake, which is hilarious and also important.',
  ],
});

unitContent.set('StoneGolem', {
  archetype: 'The bricklayer',
  lore: 'Believes every problem can be solved by adding more rock to the problem.',
  mechanics: '60 HP, 30 armor, no block, moves 2. Shell is a focus effect at range 0 to 1 that gives +30 armor to every non-shrub unit on the target tile and adjacent tiles. If Stone acts or gets interrupted, the armor drops.',
  tips: [
    'Shell a packed front line and watch the math become rude.',
    'It can shell itself. Sometimes the rock needs more rock.',
    'Keep Stone still after casting. Moving is just cancelling with extra steps.',
  ],
  counters: [
    'Hit the Stone Golem to break focus. Hitting the armored target is the long way around.',
    'Do not stand enemies next to its target unless you enjoy donating armor.',
    'It is slow and has no block, so make it defend the wrong place.',
  ],
});

unitContent.set('FrostGolem', {
  archetype: 'The freezer',
  lore: 'A cold, patient lump that makes one enemy reconsider having a turn.',
  mechanics: '60 HP, no armor, no block. Moves 2 and paralyzes one unit from 1 to 4 tiles away for as long as it keeps focus. The frozen unit cannot act. Frost does no damage, because apparently that would be rude.',
  tips: [
    'Freeze the scariest enemy, then handle everyone else while it decorates the board.',
    'Range 4 lets it work from behind the adults.',
    'Protect the golem. If Frost loses focus, the target gets its life choices back.',
  ],
  counters: [
    'Hit Frost to break focus and thaw the target.',
    'It has no armor and no block, so pressure gets very convincing.',
    'Paralyze does not kill anything. Make the rest of the team pay rent.',
  ],
});

unitContent.set('DragonTyrant', {
  archetype: 'The fire lane',
  lore: 'A dragon with a commute, a temper, and no concept of friendly traffic.',
  mechanics: '68 HP, 16 armor, 40 block. Waits out its first turn, then teleports up to 4 tiles. Fires 28 magic in a straight line up to 3 tiles, but line of sight means the first unit in the lane takes it. Friend, enemy, volunteer, same paperwork.',
  tips: [
    'Teleport until the first body in the lane is the one you actually want roasted.',
    'Magic ignores block, so shield walls are more of a suggestion.',
    'Keep allies out of the lane. The dragon is not reading jerseys.',
  ],
  counters: [
    'Screen it with a tanky unit. The first body in line eats the fire.',
    'Its range is only 3, so force awkward teleports before it gets paid.',
    'It waits on turn one. Use that quiet moment before the barbecue starts.',
  ],
});
