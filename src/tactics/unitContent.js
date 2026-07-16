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
  lore: "Bhast comes from a realm so old the ground argues with you and gravity keeps moods, where just holding your own body in one piece is the first thing they teach a child. So he grew up dense, patient, and impossible to move, and he is not clever and does not pretend to be. He finds the scariest thing on the field, plants himself in front of it, and makes it come through him first. Turn your back on him and all that patience becomes a door swinging open behind you.",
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
  lore: "Wick is from a young, magic-poor realm, the kind of place where nobody can throw fire so they got very good at math instead. He cannot take a punch and knows it, so his whole life is about never being where the punch lands. Give him a clear line and a breath and he has already solved the wind, the angle, and how your day ends, from across the board. Corner him though, and the genius who read the whole battlefield forgets how to throw a single jab.",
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
  lore: "Sela walked out of a realm that had already cured death, because a place that can fix anything still somehow lets people rot, and she could not live with the somehow. She will not raise a hand to hurt, ever, and she still outlasts killers, mending every wounded ally in one breath and then standing there defenseless while it comes back. Keep her behind the wall and she wins fights nobody else could survive. Let a knife reach the backline and the whole thing ends in one quiet second.",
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
  lore: "Cauro never learned to let go of a little energy at a time, so he lets go of all of it, turning himself into a bonfire and sorting out the consequences later. Armor means nothing to him, whole clusters vanish in a breath, and he genuinely does not check who was standing close, himself included. The crew loves him the way you love a firework, from a respectful distance. He is wonderful in a mob and a real hazard in a hug.",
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
  lore: "Vess never bothered to learn how to hurt anyone, which people mistake for mercy right up until they cannot move. She simply decides you are done for the turn, and the decision holds, no damage, no drama, just the quiet humiliation of watching a fight happen without you. Lock down the one thing everyone fears and the board plays itself. Rattle her focus for a second, though, and every turn she stole comes flooding back at once.",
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
  lore: "Zai was born an untouchable, the kind of person a whole society agrees not to see, and she made herself the last thing any of them would ever touch. She has already chosen which of your people dies first and did not think to ask. She goes for the soft, valuable backline, opens two throats with one motion, and if you finally corner her down to nothing she takes the whole room with her on principle. Cold, exact, and much kinder at heart than the body count admits.",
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
  lore: "Morrin's magic does not stop at the first body. It goes through him, and the one behind him, and the tidy formation you were so pleased with. She is the softest thing on the field and the deadliest the instant anyone stands in a polite line, which people do far more than they should. She fights like someone with nothing left to protect, which is exactly the kind of person who can still be turned. Line up single-file against her and you are a kebab with opinions.",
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
  lore: "Nailed to the spot and clearly unhappy about it, Pip has one job and takes it far too seriously: make somebody else much harder to kill. It throws a perfect bubble around one ally, melee and magic and all, then stands there sweating while the protected one tanks the world. The instant Pip flinches, or the shielded one does anything braver than turning around, the trick pops. A coward who keeps heroes alive, which might be the bravest job on the field.",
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
  lore: "A lightning rod that grew opinions and never grew legs. It cannot take a single step, but it is stubbornly hard to kill and it reaches out with a bolt that laughs at armor from clear across the field. Set it down where the fight is about to happen and it becomes a problem someone has to solve. Its one flaw is patience: once it commits to a charge it is helpless, and you get the sense it hates that about itself.",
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
  lore: "In old enough realms the land itself starts to think, and the Mud Golem is what happens when a mudslide decides it has had enough of lying down. It waits, then it is suddenly somewhere else, then the ground for tiles around goes furious all at once, friend and foe alike. It is not cruel. It is weather with a grudge and no fine motor control. Put two of them near each other and they cancel out, which is both hilarious and, sometimes, load-bearing.",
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
  lore: "The Stone Golem believes, with the certainty of a mountain, that every problem is solved by adding more rock to it. Slow, patient, and nearly impossible to bother, it wraps the front line in stone until the enemy's math turns rude, and it will armor itself too, because sometimes the rock needs more rock. Stop moving after it casts, though. A walking wall is a lot less useful the moment it decides to walk.",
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
  lore: "A cold, patient lump of some old world's winter, the Frost Golem makes exactly one enemy reconsider the whole idea of having a turn. It deals no damage, which it considers beneath itself, and simply holds the scariest thing on the board perfectly still while everyone else handles the rest. It works best from behind the adults, staring, waiting. Break its focus and the thing it froze remembers, all at once, that it had plans.",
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
  lore: "The Dragon Tyrant has a commute, a temper, and no concept of friendly traffic. It blinks across the field and breathes a lane of fire that armor cannot argue with, and whoever is first in that lane eats it, jersey unread. It is not evil, exactly. It simply cannot picture a world arranged for anyone's convenience but its own. Keep your people out of the lane, because to the Tyrant a lane is a lane.",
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
