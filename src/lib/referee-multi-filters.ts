import { availableActions, penaltyAvailable, penaltyGroups, type Filters } from './referee-announcement';
import { practiceFiltersCompatible, type PracticeFilters } from './referee-practice-filters';

export type MultiPracticeFilters = { variants: string[]; actions: string[]; foulCounts: string[]; clock: PracticeFilters['clock']; downs: string[]; periods: string[]; penalties: string[] };
export const multiPracticeDefaults: MultiPracticeFilters = { variants: ['*'], actions: ['*'], foulCounts: ['*'], clock: 'Random', downs: ['*'], periods: ['*'], penalties: ['*'] };
const allRules = ['Traditional', "Men's/Women's", 'Co-Rec', 'Unified'] as const;
const allActions = ['Pass', 'Run', 'Punt', 'Before snap', 'Simultaneous w/ Snap'] as const;
const allCounts = ['One', 'Two', 'Three', 'Four'] as const;
const catalog = penaltyGroups();
export const selectedRules = (values: string[]) => values.includes('*') ? allRules : allRules.filter(v => values.includes(v));
export function multiPenaltyAvailable(id: string, variants: string[]): boolean {
 return selectedRules(variants).some(v => catalog.find(g => g.id === id)?.ids.some(id => penaltyAvailable(id, v)));
}
/** Legal combinations only: generation may vary selected options without escaping them. */
export function practiceCombinations(state: MultiPracticeFilters): (PracticeFilters & { period: Filters['period'] })[] {
 if (!state.penalties.length) return [];
 const combinations: (PracticeFilters & { period: Filters['period'] })[] = [];
 // The select-all state includes every enabled count and play option.
 const counts = state.foulCounts.includes('*') ? allCounts : allCounts.filter(v => state.foulCounts.includes(v));
 const actions = state.actions.includes('*') ? allActions : allActions.filter(v => state.actions.includes(v));
 const rules = state.variants.includes('*') ? ['Traditional', 'Co-Rec', 'Unified'] as const : selectedRules(state.variants);
 const downs = state.downs.includes('*') ? ['1', '2', '3', '4', 'Try', 'Onside conversion'] : state.downs;
 const periods = state.periods.includes('*') ? ['1st', '2nd', '3rd', '4th', 'Overtime'] : state.periods;
 for (const variant of rules) for (const action of actions) for (const fouls of counts) for (const requestedDown of downs) for (const requestedPeriod of periods) {
  if (!['1', '2', '3', '4', 'Try', 'Onside conversion'].includes(requestedDown) || !['1st', '2nd', '3rd', '4th', 'Overtime'].includes(requestedPeriod)) continue;
  const down = (/^[1-4]$/.test(requestedDown) ? Number(requestedDown) : requestedDown) as PracticeFilters['down'];
  const period = requestedPeriod as NonNullable<Filters['period']>;
  if (period === 'Overtime' && (variant === 'Unified' || state.clock !== 'Random' || action === 'Punt' || ['Try', 'Onside conversion'].includes(String(down)))) continue;
  if (state.clock === '2-Minute Mechanics' && !['2nd', '4th'].includes(period)) continue;
  if (down === 'Onside conversion' && !['3rd', '4th'].includes(period)) continue;
  if (!availableActions(variant).includes(action)) continue;
  const penalties = state.penalties.includes('*') ? ['*'] : state.penalties.filter(id => catalog.find(g => g.id === id)?.ids.some(id => penaltyAvailable(id, variant)));
  if (!penalties.length) continue;
  const filters = { variant, action, fouls, clock: state.clock, down, period, penalties };
  if (practiceFiltersCompatible(filters)) combinations.push(filters);
 }
 return combinations;
}

export function updateMultiPracticeFilters<K extends keyof MultiPracticeFilters>(current: MultiPracticeFilters, changed: K, value: MultiPracticeFilters[K]): MultiPracticeFilters {
 const next = { ...current, [changed]: value };
 // Empty lists are an intentional clear-all state, not a request to reset other controls.
 if (['variants', 'actions', 'foulCounts', 'downs', 'periods', 'penalties'].some(key => !(next[key as 'variants']).length)) return next;
 const others = (['penalties', 'actions', 'downs', 'periods', 'foulCounts', 'clock', 'variants'] as const).filter(key => key !== changed);
 for (let count = 0; count <= others.length; count++) for (let mask = 0; mask < 1 << others.length; mask++) {
  if (mask.toString(2).replace(/0/g, '').length !== count) continue;
  const candidate = { ...next };
  others.forEach((key, i) => { if (mask & 1 << i) Object.assign(candidate, { [key]: multiPracticeDefaults[key] }); });
  const invalidPenalty = !candidate.penalties.includes('*') && candidate.penalties.some(id => !multiPenaltyAvailable(id, candidate.variants));
  const invalidAction = !candidate.actions.includes('*') && candidate.actions.some(action => !selectedRules(candidate.variants).some(v => availableActions(v).includes(action as typeof allActions[number])));
  const unifiedOnly = selectedRules(candidate.variants).every(v => v === 'Unified');
  const invalidDown = unifiedOnly && !candidate.downs.includes('*') && candidate.downs.includes('Onside conversion');
  const invalidPeriod = unifiedOnly && !candidate.periods.includes('*') && candidate.periods.includes('Overtime');
  if (!invalidDown && !invalidPeriod && !invalidPenalty && !invalidAction && practiceCombinations(candidate).length) return candidate;
 }
 return next;
}

export function generatorFilters(filters: PracticeFilters & { period?: Filters['period'] }): Filters {
 return { ...filters, penalties: filters.penalties.includes('*') ? [] : catalog.filter(g => filters.penalties.includes(g.id)).flatMap(g => g.ids.filter(id => penaltyAvailable(id, filters.variant))) };
}
