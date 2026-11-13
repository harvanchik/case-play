import { availableActions, penaltyCanRepeat, penaltyAvailable, penaltyGroups, type Filters } from './referee-announcement';

export type PracticeFilters = Required<Pick<Filters, 'variant' | 'action' | 'fouls' | 'clock' | 'down'>> & { penalties: string[] };
export const practiceDefaults: PracticeFilters = { variant: 'Random', action: 'Any', fouls: 'Random', clock: 'Random', down: 'Any', penalties: ['*'] };
const groups = penaltyGroups();
const before = new Set(['false-start', 'illegal-snap', 'delay', 'encroachment', 'repeated-encroachment', 'disconcerting', 'substitution']);
const dead = new Set(['unsportsmanlike', 'illegal-equipment', 'official-contact', 'late-contact', 'fighting', 'equipment']);
const snap = new Set(['motion', 'shift', 'formation', 'participation', 'equipment', 'tamper']);
const single = new Set(['grounding', 'illegal-forward', 'illegal-backward', 'illegal-bat', 'illegal-kick', 'advancement', 'illegal-reception', 'unified-reception', 'tamper']);
const passing = new Set(['dpi', 'opi', 'roughing', 'grounding', 'illegal-forward', 'illegal-reception', 'unified-reception']);
const kicking = new Set(['psk-holding', 'kci', 'punt-procedure']);

export function practiceFiltersCompatible(filters: PracticeFilters): boolean {
 const rules = filters.variant === 'Random' ? ['Traditional', 'Co-Rec', 'Unified'] as const : [filters.variant];
 return rules.some(variant => {
  if (filters.down === 'Onside conversion' && variant === 'Unified' || filters.action === 'Punt' && ['Try', 'Onside conversion'].includes(String(filters.down))) return false;
  if (filters.action !== 'Any' && !availableActions(variant).includes(filters.action)) return false;
  const selectedGroups = groups.filter(g => !filters.penalties.includes('*') && filters.penalties.includes(g.id));
  if (!filters.penalties.includes('*') && selectedGroups.length !== filters.penalties.length || selectedGroups.some(g => !g.ids.some(id => penaltyAvailable(id, filters.variant)))) return false;
  const ids = selectedGroups.flatMap(g => g.ids.filter(id => penaltyAvailable(id, variant)));
  const multi = !['One', 'Random'].includes(filters.fouls);
  const action = filters.action;
  if (multi && ['Before snap', 'Simultaneous w/ Snap'].includes(action)) return false;
  if (!ids.length) return selectedGroups.length === 0;
  const possible = ids.filter(id => {
   if (action === 'Before snap') return before.has(id) || dead.has(id);
   if (action === 'Simultaneous w/ Snap') return snap.has(id);
   if (action === 'Any') return true;
   if (before.has(id)) return false;
   if (passing.has(id)) return action === 'Pass';
   if (kicking.has(id)) return action === 'Punt';
   if (['illegal-backward', 'illegal-bat', 'illegal-kick', 'advancement'].includes(id)) return action !== 'Punt';
   return true;
  });
  if (!possible.length) return false;
  // These reports cannot fill multiple slots on the same down.
  if (multi && possible.every(id => before.has(id) || snap.has(id) || single.has(id))) return false;
  if (multi && possible.every(id => !penaltyCanRepeat(id))) {
   const events = new Set(possible.map(id => ['dpi', 'opi'].includes(id) ? 'interference' : id));
   if (events.size < ({ Two: 2, Three: 3, Four: 4 }[filters.fouls as 'Two' | 'Three' | 'Four'])) return false;
  }
  return true;
 });
}

/** Keep the user's latest choice; reset the smallest set of conflicting controls. */
export function updatePracticeFilters<K extends keyof PracticeFilters>(current: PracticeFilters, changed: K, value: PracticeFilters[K]): PracticeFilters {
 const next = { ...current, [changed]: value };
 const others = (['penalties', 'action', 'down', 'fouls', 'clock', 'variant'] as const).filter(key => key !== changed);
 for (let count = 0; count <= others.length; count++) {
  for (let mask = 0; mask < 1 << others.length; mask++) {
   if (mask.toString(2).replace(/0/g, '').length !== count) continue;
   const candidate = { ...next };
   others.forEach((key, index) => { if (mask & 1 << index) Object.assign(candidate, { [key]: practiceDefaults[key] }); });
   if (practiceFiltersCompatible(candidate)) return candidate;
  }
 }
 return next;
}
