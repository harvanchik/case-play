export const variants = ['Traditional', 'Co-Rec', 'Unified'] as const;
export type Variant = typeof variants[number];
export type Team = 'A' | 'B';
export type Action = 'Pass' | 'Run' | 'Punt' | 'Try' | 'Onside conversion' | 'Before snap' | 'Simultaneous w/ Snap';
export const actions: readonly Action[] = ['Pass', 'Run', 'Punt', 'Try', 'Onside conversion', 'Before snap', 'Simultaneous w/ Snap'];
export type ClockFilter = 'Random' | 'Run Clock' | '2-Minute Mechanics';
export type Filters = { period?: '1st' | '2nd' | '3rd' | '4th' | 'Overtime'; clock?: ClockFilter; variant?: Variant | 'Random' | "Men's/Women's"; penalties?: readonly string[]; down?: 'Any' | 1 | 2 | 3 | 4 | 'Try' | 'Onside conversion'; attemptPlay?: 'Pass' | 'Run' | 'Before snap' | 'Simultaneous w/ Snap'; action?: Action | 'Any'; fouls?: 'Random' | 'One' | 'Two' | 'Three' | 'Four' };
export type Stage = 'Scrimmage' | 'Try' | 'Onside conversion' | 'Overtime';
export type Game = { variant: Variant; division?: "Men's" | "Women's"; length: number; period: string; clock: string; seconds: number; stage: Stage; down: number; start: number; target: number; tryPoints: number; coStatus: 'Open' | 'Closed' | null };
export type Result = { id: string; label: string; end: number; owner: Team; score: Team | null; safety: Team | null; changed: boolean; complete: boolean; passCrossesLine: boolean; catchSpot: number; kickEnd: number; newSeries: boolean; outOfBounds: boolean; events: string[]; timeIntent?: 'Conserve' | 'Consume'; handoff?: boolean; unifiedPair?: string; coPair?: 'man-man' | 'woman-involved'; passerGender?: 'Man' | 'Woman'; receiverGender?: 'Man' | 'Woman'; intrinsic?: string };
export type Phase = 'Before snap' | 'During down' | 'At the snap' | 'Before pass' | 'Pass in flight' | 'Running play' | 'Return' | 'During punt' | 'After play';
export type CallingOfficial = 'Referee' | 'Line Judge' | 'Field Judge' | 'Back Judge';
export type Foul = { linkedTo?: string; id: string; name: string; team: Team; number: number; callingOfficial: CallingOfficial; phase: Phase; spot: number; yards: number; base: number; baseLabel: string; effectiveYards: number; timing: 'Dead ball' | 'Live ball'; signals: number[]; rule: string; lossOfDown: boolean; automaticFirst: boolean; disqualified: boolean; status: 'Accepted' | 'Declined' | 'Offset' | 'Cancelled'; possessionAtFoul: Team; special?: 'roughing' | 'tamper' | 'psk' | 'kci' | 'kick-option' };
export type Enforcement = { label: string; next: string; spot: number; owner: Team; down: number; target: number; score: Team | null; safety: Team | null; restart: string; coStatus: string | null };
export type GeneratedPlay = { key: string; game: Game; action: Action; result: Result; fouls: Foul[]; enforcement: Enforcement };
/** Coordinates increase from A's goal to B's goal: 80 yards for Traditional/Co-Rec and 40 for Unified. */
export function spot(position: number, team = 'A', opponent = 'B', length = 80) { return position <= length / 2 ? `${team}’s ${position}` : `${opponent}’s ${length - position}`; }
export const zone = (position: number, length = 80) => Math.min(length, (Math.floor(position / 20) + 1) * 20);
export function penalize(position: number, yards: number, againstA: boolean, length = 80) { return position + (againstA ? -Math.min(yards, position / 2) : Math.min(yards, (length - position) / 2)); }
export function seriesLabel(owner: Team, position: number, down: number, target: number, length = 80) { return `${owner} · ${['', '1st', '2nd', '3rd', '4th'][down]} & ${(owner === 'A' ? target === length : target === 0) ? 'goal' : Math.abs(target - position)} · ${spot(position, 'A', 'B', length)}`; }
export const opponent = (team: Team): Team => team === 'A' ? 'B' : 'A';
export const targetFor = (owner: Team, position: number, length: number) => owner === 'A' ? zone(position, length) : length - zone(length - position, length);
export const historyLimit = 1000;
