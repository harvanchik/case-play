import { penaltyCanRepeat } from '../../src/lib/referee-announcement';
import { announcementFouls, availableActions, generatePlay, announcementSections, announcementSignals, signalLabels } from '../../src/lib/referee-announcement';
import { spot, type GeneratedPlay, type Filters } from '../../src/lib/referee-announcement-model';
import { signalArtwork } from '../../src/lib/referee-signal-artwork';
export type AuditFinding = { play: number; code: string; detail: string };
export function auditPlay(p: GeneratedPlay, index: number): AuditFinding[] {
 const found: AuditFinding[] = []; const check = (ok: unknown, code: string, detail: string) => { if (!ok) found.push({ play: index, code, detail }); };
 const { game: g, result: r, fouls: fs, enforcement: e } = p;
 const sections = announcementSections(p); const down = sections.find(s => s.label === 'Down')?.text ?? '';
 const live = fs.filter(f => f.timing === 'Live ball'); const accepted = fs.filter(f => f.status === 'Accepted'); const offset = live.some(f => f.status === 'Offset');
 for (const id of new Set(fs.map(f => f.id))) check(penaltyCanRepeat(id) || fs.filter(f => f.id === id).length === 1, 'duplicate-single-event', id);
 const attempt = ['Try', 'Onside conversion'].includes(g.stage);
 const ordered = announcementFouls(fs);
 const phaseRank = { 'Before snap': 0, 'At the snap': 1, 'Before pass': 2, 'Pass in flight': 3, 'During punt': 3, 'Running play': 4, 'During down': 4, 'Return': 5, 'After play': 6 };
 for (let i = 1; i < ordered.length; i++) {
  const prev = ordered[i - 1]; const next = ordered[i];
  const group = (f: typeof prev) => f.timing === 'Dead ball' ? 2 : f.team === 'A' ? 0 : 1;
  const correct = prev.status === 'Declined'
   ? next.status !== 'Declined' || phaseRank[prev.phase] <= phaseRank[next.phase]
   : next.status !== 'Declined' && (group(prev) < group(next) || group(prev) === group(next) && phaseRank[prev.phase] <= phaseRank[next.phase]);
  check(correct, 'announcement-order', prev.id + ' before ' + next.id);
 }
 if (g.variant !== 'Unified' && g.stage === 'Scrimmage' && r.changed && live.some(f => f.team === 'A') && live.some(f => f.team === 'B')) {
  const dirty = live.some(f => f.team === 'B' && f.phase !== 'Return' && f.special !== 'psk');
  if (dirty) check(live.every(f => f.status === 'Offset'), 'dirty-hands', 'Final-possession team fouled before the turnover but retained possession');
  if (e.label.startsWith('Clean hands')) {
   check(live.filter(f => f.team === 'A').every(f => f.status === 'Declined'), 'clean-hands-declines', 'Opponent live fouls must all be declined');
   check(live.filter(f => f.status === 'Accepted').length === 1 && live.some(f => f.team === 'B' && f.status === 'Accepted'), 'clean-hands-enforcement', 'Choose one final-possession-team live penalty');
  }
 }

 check([g.start, r.end, r.catchSpot, r.kickEnd, e.spot, e.target].every(n => Number.isFinite(n) && n >= 0 && n <= g.length), 'field-bounds', 'A coordinate leaves the field');
 check(e.down >= 1 && e.down <= 4, 'down-bounds', `Next down ${e.down}`);
 if (!e.score && !e.safety) check(e.owner === 'A' ? e.target > e.spot : e.target < e.spot, 'line-to-gain', `Next spot ${e.spot}, target ${e.target}`);
 if (r.complete && !r.changed) check(r.catchSpot <= r.end, 'catch-geometry', `Catch ${r.catchSpot} beyond dead ball ${r.end}`);
 if (r.id === 'punt-blocked') check(r.catchSpot === r.kickEnd && r.catchSpot === r.end && r.catchSpot < g.start, 'blocked-punt', 'Blocked kick has a phantom downfield catch');
 for (const event of r.events) if (/^(Deflagged at|Out at) /.test(event)) check(event.endsWith(spot(r.end, 'A', 'B', g.length)), 'event-coordinate', event);
 if (r.intrinsic) check(fs.some(f => f.id === r.intrinsic), 'missing-foul', `Missing required ${r.intrinsic}`);
 check(!(fs.some(f => f.id === 'motion') && fs.some(f => f.id === 'shift')), 'incompatible-fouls', 'Motion and shift on one down');
 check(!(fs.some(f => f.id === 'opi') && fs.some(f => f.id === 'dpi')), 'incompatible-fouls', 'Both teams have pass interference');
 if (p.action === 'Before snap') check(r.id === 'no-snap' && fs.every(f => f.phase === 'Before snap') && (e.down === g.down || e.down === 1 && e.spot >= g.target), 'no-snap', 'Play proceeds despite a snap-stopping foul');
 for (const f of fs) {
  check(f.spot >= 0 && f.spot <= g.length && f.base >= 0 && f.base <= g.length, 'foul-coordinate', `${f.id}: spot/base outside field`);
  check(f.effectiveYards >= 0 && f.effectiveYards <= f.yards, 'yardage-bounds', `${f.id}: ${f.effectiveYards}/${f.yards}`);
  if (f.status !== 'Accepted') check(f.effectiveYards === 0, 'inactive-yardage', `${f.id} ${f.status} changes yardage`);
  if (f.status === 'Accepted') {
   const distance = f.team === 'A' ? f.base : g.length - f.base;
   check(Math.abs(f.effectiveYards - Math.min(f.yards, distance / 2)) < 1e-8, 'half-distance', `${f.id}: base ${f.base}, actual ${f.effectiveYards}`);
  }
  if (f.phase === 'Return') {
   check(r.changed && g.stage === 'Scrimmage' && g.variant !== 'Unified', 'return-eligibility', 'No live return is possible');
   const carrier = ['flag-guard', 'help', 'hurdle', 'strip', 'tackle', 'diving'].includes(f.id) || f.id === 'holding' && f.team !== 'B';
   const end = r.id === 'interception' && r.catchSpot === g.length && r.label.toLowerCase().includes('touchback') ? g.length : r.end;
   if (carrier) check(f.spot >= Math.min(end, r.catchSpot) && f.spot <= Math.max(end, r.catchSpot), 'return-geometry', f.id + ': carrier-related foul outside the run');
   // Blocking, general contact and removal from a non-carrier need not occur at the runner's yard line.
  }
  if (['opi', 'dpi'].includes(f.id)) check(r.passCrossesLine && f.spot > g.start, 'pass-interference', 'No forward pass across the line');
  if (f.id === 'roughing') check(f.spot <= g.start, 'passer-location', 'Roughing beyond the legal passing line');
  if (f.id === 'kci') check(f.spot === r.kickEnd && f.spot < g.length, 'kick-catch-location', 'Interference away from the live kick reception');
  if (f.id === 'roughing') check(r.complete || r.passCrossesLine || ['incomplete', 'spike'].includes(r.id), 'roughing-without-pass', r.id);
  if (f.id === 'psk-holding') check(p.action === 'Punt' && r.owner === 'B' && r.kickEnd > g.start && f.spot > g.start + 1, 'psk-eligibility', r.id);
  if (f.id === 'equipment') check(f.timing === (['Before snap', 'After play', 'During down'].includes(f.phase) ? 'Dead ball' : 'Live ball'), 'equipment-timing', f.phase);
  if (f.timing === 'Dead ball') check(f.status !== 'Declined' && f.status !== 'Offset', 'dead-disposition', `${f.id}: ${f.status}`);
  if (g.variant === 'Unified') {
   check(!(f.id === 'tamper' && f.team === 'B'), 'unified-belt', 'Defender not required to wear belt');
   if (f.timing === 'Dead ball' || f.phase === 'At the snap') check(!f.lossOfDown && !f.automaticFirst, 'unified-down', `${f.id} ${f.phase} adds a down consequence`);
  }
 }
 if (g.variant === 'Unified') {
  check(!['Punt', 'Onside conversion'].includes(p.action), 'unified-action', p.action);
  if (r.changed) check(r.end === (r.catchSpot === g.length ? g.length - 5 : r.catchSpot), 'unified-return', 'Interception advanced after ball dead');
  if (p.action === 'Run') check(g.target - g.start > 5, 'unified-no-run', 'Run in no-run zone');
 }
 if (g.variant === 'Co-Rec') {
  if (g.coStatus === 'Closed' && r.complete && r.coPair === 'man-man') check(r.intrinsic === 'illegal-reception', 'co-rec-reception', 'Man-to-man catch on closed down without mandatory foul');
  // Rule 7-7-3E: a nullified possession change opens the down if the last A run gained positive yards.
  if (r.id === 'airborne-fumble' && r.changed && e.owner === 'A' && r.catchSpot > g.start) check(e.coStatus === 'Open', 'co-rec-nullified-change', 'Positive A run before a nullified possession change must open the down');
 }
 if (e.score && ['Scrimmage', 'Overtime'].includes(g.stage)) {
  check(sections[0]?.label === 'Result' && /Touchdown/.test(sections[0].text), 'touchdown-result', 'Touchdown omitted from Result');
  check(down === `Try for ${g.tryPoints}.`, 'touchdown-next', down);
  check(announcementSignals(p)[0] === 5, 'touchdown-signal', 'Touchdown signal must accompany opening result');
 }
 if (sections[0]?.label === 'Result' && /Touchback/.test(sections[0].text)) check(announcementSignals(p)[0] === 7, 'touchback-signal', 'Touchback result missing S7');
 if (sections[0]?.label === 'Result' && /Safety/.test(sections[0].text)) check(announcementSignals(p)[0] === 6, 'safety-signal', 'Safety result missing S6');
 if (g.stage === 'Try' && e.score) check(announcementSignals(p)[0] === 5, 'try-result-signal', 'Successful Try signal follows instead of preceding foul reports');
 if (!attempt && !e.score && !e.safety && /First Down/.test(down)) check(announcementSignals(p).includes(8), 'first-down-signal', 'First-down segment missing S8');
 if (e.safety) for (const f of accepted.filter(f => f.timing === 'Live ball' && f.base === (f.team === 'A' ? 0 : g.length))) {
  const row = sections.find(s => s.label.startsWith('Foul') && s.text.startsWith(f.name));
  check(!row || !/Half the Distance/.test(row.text), 'safety-yardage', `${f.id}: cannot mark off half distance from goal line; enforcement is safety`);
 }
 if (attempt && !offset && (e.score || e.owner === 'B')) check(sections[0]?.label === 'Result' && /First Down/.test(down), 'attempt-result', 'Completed attempt not followed by next possession');
 if (attempt && ['2nd', '4th'].includes(g.period) && g.seconds <= 120) {
  check(e.restart.startsWith('Snap') && !r.timeIntent, 'untimed-attempt-clock', 'Untimed attempt must not conserve or restart the game clock on ready');
  check(/Next Scrimmage Snap/.test(sections.find(s => s.label === 'Clock')?.text ?? ''), 'untimed-attempt-announcement', 'Clarify that the game clock waits until the next scrimmage snap');
 }
 if (g.stage !== 'Overtime' && ['2nd', '4th'].includes(g.period) && g.seconds <= 120) check(sections.some(s => s.label === 'Clock'), 'two-minute-clock', `Clock omitted at ${g.clock}`);
 for (const signal of announcementSignals(p)) {
  check(Boolean(signalLabels[signal]), 'signal-label', `No label for S${signal}`);
  try { signalArtwork(signal); } catch { check(false, 'signal-artwork', `Missing S${signal}`); }
 }
 return found;
}
export function auditBatch(seed: number, count = 500) {
 let state = seed; const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
 const plays: GeneratedPlay[] = []; const findings: AuditFinding[] = [];
 for (let i = 0; i < count; i++) {
  const variant = (['Traditional', 'Co-Rec', 'Unified'] as const)[i % 3];
  const choices = availableActions(variant); const action = choices[Math.floor(i / 3) % choices.length];
  const clock = (['Random', 'Run Clock', '2-Minute Mechanics'] as const)[Math.floor(i / 18) % 3];
  const filters: Filters = { variant, action, clock, fouls: ['Before snap', 'Simultaneous w/ Snap'].includes(action) ? 'One' : (['One', 'Two', 'Three', 'Four'] as const)[i % 4] };
  const p = generatePlay(filters, new Set(), random);
  if (!p) { findings.push({ play: i + 1, code: 'generation-failed', detail: JSON.stringify(filters) }); continue; }
  plays.push(p); findings.push(...auditPlay(p, i + 1));
 }
 return { seed, count, plays, findings };
}
