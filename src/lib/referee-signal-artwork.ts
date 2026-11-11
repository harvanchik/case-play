/** Display-only viewports into the user-supplied sheets. Captions remain outside each SVG viewport. */
export type SignalArtwork = { sheet: number; width: number; height: number; viewBox: string; x: number; y: number; panelWidth: number; panelHeight: number };
const sheets: Record<number, [number, number]> = { 1: [849, 765], 2: [743, 448], 3: [743, 689] };
const panels: Record<number, [number, number, number, number, number]> = {
 1: [1, 14, 17, 144, 192], 2: [1, 182, 17, 144, 192], 3: [1, 350, 17, 311, 192], 5: [1, 685, 17, 144, 173],
 6: [1, 15, 271, 144, 192], 7: [1, 184, 271, 144, 168], 8: [1, 351, 271, 144, 192], 9: [1, 519, 271, 144, 192], 10: [1, 688, 271, 140, 128],
 11: [1, 15, 524, 144, 166], 12: [1, 183, 524, 144, 192], 13: [1, 351, 524, 144, 192], 14: [1, 519, 524, 144, 192], 15: [1, 687, 525, 141, 191],
 16: [2, 14, 16, 126, 168], 17: [2, 162, 16, 125, 168], 18: [2, 309, 16, 125, 168], 19: [2, 455, 17, 125, 110], 20: [2, 602, 17, 125, 122],
 21: [2, 14, 233, 126, 168], 22: [2, 161, 233, 125, 168], 23: [2, 307, 233, 125, 168], 24: [2, 454, 233, 125, 168],
 27: [3, 16, 15, 271, 168], 28: [3, 308, 15, 125, 168], 29: [3, 457, 15, 124, 168], 31: [3, 603, 15, 125, 149],
 33: [3, 16, 237, 126, 134], 34: [3, 164, 237, 123, 168], 35: [3, 310, 237, 124, 168], 36: [3, 456, 237, 125, 168], 38: [3, 603, 237, 125, 168],
 40: [3, 17, 465, 124, 167], 41: [3, 163, 465, 125, 167], 42: [3, 310, 465, 125, 167], 44: [3, 457, 465, 125, 167], 47: [3, 603, 466, 126, 167]
};
export function signalArtwork(number: number): SignalArtwork {
 const [sheet, x, y, width, height] = panels[number];
 return { sheet, width: sheets[sheet][0], height: sheets[sheet][1], viewBox: `${x} ${y} ${width} ${height}`, x, y, panelWidth: width, panelHeight: height };
}
