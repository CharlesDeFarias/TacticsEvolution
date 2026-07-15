// The open board tiles a generated squad is placed on, in fill order.
export const OPEN_SLOTS = [ [5,2],[4,2],[6,2],[3,2],[7,2],[2,2],[8,2],[1,2],[9,2],[0,2],[10,2] ];

export function buildAutoLoadout(mission, ownedUnits) {
  const units = (mission.loadout.required ?? []).map(u => ({ ...u }));
  const taken = new Set(units.map(u => u.assignment.join(',')));
  const openSlots = OPEN_SLOTS.filter(a => !taken.has(a.join(',')));

  let free = mission.loadout.freeSlots ?? 0;
  for (const [ type, count ] of ownedUnits) {
    for (let i = 0; i < count; i++) {
      if (free === 0 || openSlots.length === 0) break;
      units.push({ assignment:openSlots.shift(), type });
      free--;
    }
  }

  return units;
}

export function buildRandomSquad(count, ownedUnits, rand = Math.random) {
  const pool = [];
  for (const [ type, owned ] of ownedUnits)
    for (let i = 0; i < owned; i++) pool.push(type);

  const picks = [];
  while (picks.length < count && pool.length) {
    const i = Math.floor(rand() * pool.length);
    picks.push(pool.splice(i, 1)[0]);
  }

  return picks.map((type, i) => ({ type, assignment:OPEN_SLOTS[i] }));
}
