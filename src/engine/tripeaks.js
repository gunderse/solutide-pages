export const TRIPEAKS_NODE_COUNT = 28;
export const TRIPEAKS_PEAK_INDICES = [0, 1, 2];
const RAW_NODES = [
{ index: 0, row: 0, peakGroup: 0, u: 3, coveredBy: [3, 4] },
{ index: 1, row: 0, peakGroup: 1, u: 9, coveredBy: [5, 6] },
{ index: 2, row: 0, peakGroup: 2, u: 15, coveredBy: [7, 8] },
{ index: 3, row: 1, peakGroup: 0, u: 2, coveredBy: [9, 10] },
{ index: 4, row: 1, peakGroup: 0, u: 4, coveredBy: [10, 11] },
{ index: 5, row: 1, peakGroup: 1, u: 8, coveredBy: [12, 13] },
{ index: 6, row: 1, peakGroup: 1, u: 10, coveredBy: [13, 14] },
{ index: 7, row: 1, peakGroup: 2, u: 14, coveredBy: [15, 16] },
{ index: 8, row: 1, peakGroup: 2, u: 16, coveredBy: [16, 17] },
{ index: 9, row: 2, peakGroup: 0, u: 1, coveredBy: [18, 19] },
{ index: 10, row: 2, peakGroup: 0, u: 3, coveredBy: [19, 20] },
{ index: 11, row: 2, peakGroup: 0, u: 5, coveredBy: [20, 21] },
{ index: 12, row: 2, peakGroup: 1, u: 7, coveredBy: [21, 22] },
{ index: 13, row: 2, peakGroup: 1, u: 9, coveredBy: [22, 23] },
{ index: 14, row: 2, peakGroup: 1, u: 11, coveredBy: [23, 24] },
{ index: 15, row: 2, peakGroup: 2, u: 13, coveredBy: [24, 25] },
{ index: 16, row: 2, peakGroup: 2, u: 15, coveredBy: [25, 26] },
{ index: 17, row: 2, peakGroup: 2, u: 17, coveredBy: [26, 27] },
{ index: 18, row: 3, peakGroup: 0, u: 0, coveredBy: [] },
{ index: 19, row: 3, peakGroup: 0, u: 2, coveredBy: [] },
{ index: 20, row: 3, peakGroup: 0, u: 4, coveredBy: [] },
{ index: 21, row: 3, peakGroup: 1, u: 6, coveredBy: [] },
{ index: 22, row: 3, peakGroup: 1, u: 8, coveredBy: [] },
{ index: 23, row: 3, peakGroup: 1, u: 10, coveredBy: [] },
{ index: 24, row: 3, peakGroup: 1, u: 12, coveredBy: [] },
{ index: 25, row: 3, peakGroup: 2, u: 14, coveredBy: [] },
{ index: 26, row: 3, peakGroup: 2, u: 16, coveredBy: [] },
{ index: 27, row: 3, peakGroup: 2, u: 18, coveredBy: [] },
];
export const TRIPEAKS_NODES = RAW_NODES.map((node) => ({
...node,
isCrown: node.row === 0,
covers: RAW_NODES.filter((parent) => parent.coveredBy.includes(node.index)).map((p) => p.index),
}));
export function isPeakCardExposed(peaks, index) {
if (!Array.isArray(peaks) || index < 0 || index >= TRIPEAKS_NODE_COUNT) return false;
const card = peaks[index];
if (!card) return false;
const node = TRIPEAKS_NODES[index];
for (const childIdx of node.coveredBy) {
if (peaks[childIdx]) return false;
}
return true;
}
export function getNewlyExposedParents(peaks, removedIndex) {
const node = TRIPEAKS_NODES[removedIndex];
if (!node || !Array.isArray(peaks)) return [];
const uncovered = [];
for (const parentIdx of node.covers) {
const parentCard = peaks[parentIdx];
if (parentCard && isPeakCardExposed(peaks, parentIdx)) {
uncovered.push(parentIdx);
}
}
return uncovered;
}
export function countFaceDownParentsUncovered(peaks, index) {
const node = TRIPEAKS_NODES[index];
if (!node || !Array.isArray(peaks)) return 0;
let count = 0;
for (const parentIdx of node.covers) {
const parentCard = peaks[parentIdx];
if (!parentCard || parentCard.faceUp) continue;
const parentNode = TRIPEAKS_NODES[parentIdx];
const allOthersGone = parentNode.coveredBy.every((cIdx) => cIdx === index || !peaks[cIdx]);
if (allOthersGone) count += 1;
}
return count;
}
export function getTriPeaksMatchRule(card, wasteTop, state) {
if (!card || !card.faceUp) return null;
if (!wasteTop) {
return { kind: 'standard', label: null, color: '#ffd264' };
}
if (card.enchantment === 'wild' || wasteTop.enchantment === 'wild') {
return { kind: 'wild', label: '◐ WILD', color: '#f48bb4' };
}
if (card.enchantment === 'keystone') {
return { kind: 'keystone', label: '⚓ KEYSTONE', color: '#c48cff' };
}
const diff = Math.abs(card.rank - wasteTop.rank);
if (diff === 1) {
return { kind: 'standard', label: null, color: '#ffd264' };
}
if (diff === 12) {
return { kind: 'wrap', label: '∞ K↔A', color: '#f5c84c' };
}
const isTwoStep = diff === 2 || diff === 11;
const relics = state?.relics || [];
if (isTwoStep && relics.includes('bridge_of_two')) {
return { kind: 'bridge_of_two', label: '⌒ SKIP 1', color: '#4fd2f5' };
}
if (isTwoStep && (card.enchantment === 'pendulum' || wasteTop.enchantment === 'pendulum')) {
return { kind: 'pendulum', label: '⇅ PENDULUM ±2', color: '#4be09b' };
}
if (diff === 0 && relics.includes('ouroboros_signet')) {
return { kind: 'ouroboros', label: '∞ ECHO', color: '#f5c84c' };
}
return null;
}
export function getRemainingPeakCount(peaks) {
if (!Array.isArray(peaks)) return 0;
let count = 0;
for (let i = 0; i < peaks.length; i++) {
if (peaks[i]) count += 1;
}
return count;
}
export function getExposedPlayablePeakIndices(state) {
if (!state || state.gameMode !== 'tripeaks') return [];
const peaks = state.peaks || [];
const wasteTop = state.waste?.length ? state.waste[state.waste.length - 1] : null;
const result = [];
for (let i = 0; i < TRIPEAKS_NODE_COUNT; i++) {
if (!isPeakCardExposed(peaks, i)) continue;
const rule = getTriPeaksMatchRule(peaks[i], wasteTop, state);
if (rule) result.push({ index: i, card: peaks[i], rule });
}
return result;
}
function estimateFollowUpChain(peaks, removedPeakIndex, playedCard, state, depth = 2) {
if (depth <= 0) return 0;
let best = 0;
for (let i = 0; i < TRIPEAKS_NODE_COUNT; i++) {
if (i === removedPeakIndex) continue;
const c = peaks[i];
if (!c) continue;
const node = TRIPEAKS_NODES[i];
const exposedAfter = node.coveredBy.every((child) => child === removedPeakIndex || !peaks[child]);
if (!exposedAfter) continue;
if (!c.faceUp) continue;
if (getTriPeaksMatchRule(c, playedCard, state)) {
const nextPeaks = peaks.slice();
if (removedPeakIndex >= 0) nextPeaks[removedPeakIndex] = null;
const sub = 1 + estimateFollowUpChain(nextPeaks, i, c, state, depth - 1);
if (sub > best) best = sub;
}
}
return best;
}
export function findTriPeaksBestHint(state, getFreeCellsFn) {
if (!state || state.phase !== 'playing' || state.gameMode !== 'tripeaks') return null;
const peaks = state.peaks || [];
const wasteTop = state.waste?.length ? state.waste[state.waste.length - 1] : null;
const candidates = [];
for (let i = 0; i < TRIPEAKS_NODE_COUNT; i++) {
if (!isPeakCardExposed(peaks, i)) continue;
const card = peaks[i];
const rule = getTriPeaksMatchRule(card, wasteTop, state);
if (!rule) continue;
const uncoversCount = countFaceDownParentsUncovered(peaks, i);
const clearsCrown = TRIPEAKS_PEAK_INDICES.includes(i);
const followUp = estimateFollowUpChain(peaks, i, card, state, 2);
const isWildSpend = rule.kind === 'wild' || rule.kind === 'keystone';
let priority = 105;
if (clearsCrown) priority += 48;
priority += uncoversCount * 24;
priority += followUp * 18;
priority += (3 - TRIPEAKS_NODES[i].row) * 4;
if (isWildSpend && wasteTop?.enchantment !== 'wild') {
priority -= 18;
}
let reason = 'Chain onto Waste';
if (clearsCrown) {
reason = 'Claim Summit Crown (+180 Pts & +2g)';
} else if (uncoversCount > 0) {
reason = uncoversCount > 1 ? `Uncover ${uncoversCount} buried Peak cards` : 'Uncover buried Peak card';
} else if (followUp > 0) {
reason = `Build ${followUp + 1}-card Peak streak`;
} else if (rule.label) {
reason = `Chain via ${rule.label}`;
}
candidates.push({
kind: 'move',
priority,
source: { zone: 'peak', index: i },
target: { zone: 'waste', index: 0 },
cardId: card.id,
reason,
ruleKind: rule.kind,
ruleLabel: rule.label,
uncoversCount,
clearsCrown,
});
}
const freeCells = getFreeCellsFn ? getFreeCellsFn(state) : [];
for (let i = 0; i < freeCells.length; i++) {
const fc = freeCells[i];
if (!fc) continue;
const rule = getTriPeaksMatchRule(fc, wasteTop, state);
if (!rule) continue;
const followUp = estimateFollowUpChain(peaks, -1, fc, state, 2);
const priority = 96 + followUp * 18;
candidates.push({
kind: 'move',
priority,
source: { zone: 'freeCell', index: i },
target: { zone: 'waste', index: 0 },
cardId: fc.id,
reason: followUp > 0 ? 'Unleash PARK card to extend chain' : 'Play PARK card onto Waste',
ruleKind: rule.kind,
ruleLabel: rule.label,
uncoversCount: 0,
clearsCrown: false,
});
}
candidates.sort((a, b) => b.priority - a.priority);
if (candidates.length > 0) {
return candidates[0];
}
if (state.stock.length > 0) {
return { kind: 'stock', reason: 'Draw next card from Stock' };
}
if (state.waste.length > 1 && state.candles > 0) {
return { kind: 'stock', reason: 'Redraw Stock (1 Candle)' };
}
return null;
}
export function hasTriPeaksProductiveAction(state, getFreeCellsFn, canMoveToFreeCellFn) {
if (!state || state.phase !== 'playing') return true;
if (state.stock.length > 0) return true;
if (state.waste.length > 1 && state.candles > 0) return true;
const peaks = state.peaks || [];
const wasteTop = state.waste?.length ? state.waste[state.waste.length - 1] : null;
for (let i = 0; i < TRIPEAKS_NODE_COUNT; i++) {
if (!isPeakCardExposed(peaks, i)) continue;
if (getTriPeaksMatchRule(peaks[i], wasteTop, state)) return true;
if (
canMoveToFreeCellFn &&
countFaceDownParentsUncovered(peaks, i) > 0 &&
canMoveToFreeCellFn([peaks[i]], state)
) {
return true;
}
}
const freeCells = getFreeCellsFn ? getFreeCellsFn(state) : [];
for (const fc of freeCells) {
if (fc && getTriPeaksMatchRule(fc, wasteTop, state)) return true;
}
return false;
}
export function findTriPeaksAutoCompletePath(state) {
if (!state || state.phase !== 'playing' || state.gameMode !== 'tripeaks') return null;
const peaks = state.peaks || [];
let remaining = 0;
for (let i = 0; i < TRIPEAKS_NODE_COUNT; i++) {
const c = peaks[i];
if (!c) continue;
if (!c.faceUp) return null;
remaining += 1;
}
if (remaining === 0 || remaining > 12) return null;
const wasteTop = state.waste?.length ? state.waste[state.waste.length - 1] : null;
let nodesVisited = 0;
const MAX_SEARCH_NODES = 600;
const simPeaks = peaks.slice();
const path = [];
function dfs(currentWaste, rem) {
if (rem === 0) return true;
if (nodesVisited >= MAX_SEARCH_NODES) return false;
nodesVisited += 1;
for (let i = TRIPEAKS_NODE_COUNT - 1; i >= 0; i--) {
const c = simPeaks[i];
if (!c) continue;
if (!isPeakCardExposed(simPeaks, i)) continue;
if (!getTriPeaksMatchRule(c, currentWaste, state)) continue;
simPeaks[i] = null;
path.push(i);
if (dfs(c, rem - 1)) return true;
path.pop();
simPeaks[i] = c;
}
return false;
}
if (dfs(wasteTop, remaining)) {
return path;
}
return null;
}
