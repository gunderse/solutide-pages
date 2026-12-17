export const PYRAMID_NODE_COUNT = 28;
export const PYRAMID_ROWS = 7;
export const PYRAMID_NODES = (() => {
const nodes = [];
let idx = 0;
for (let row = 0; row < PYRAMID_ROWS; row++) {
for (let col = 0; col <= row; col++) {
const coveredBy = row < PYRAMID_ROWS - 1 ? [idx + row + 1, idx + row + 2] : [];
nodes.push({
index: idx,
row,
col,
isApex: idx === 0,
coveredBy,
covers: [],
});
idx += 1;
}
}
for (const n of nodes) {
for (const childIdx of n.coveredBy) {
nodes[childIdx].covers.push(n.index);
}
}
return nodes;
})();
export const PYRAMID_ROW_INDICES = (() => {
const rows = [];
for (let r = 0; r < PYRAMID_ROWS; r++) {
rows.push(PYRAMID_NODES.filter((n) => n.row === r).map((n) => n.index));
}
return rows;
})();
export function isPyramidCardExposed(pyramid, index) {
if (!Array.isArray(pyramid) || index < 0 || index >= PYRAMID_NODE_COUNT) return false;
if (!pyramid[index]) return false;
const node = PYRAMID_NODES[index];
for (const childIdx of node.coveredBy) {
if (pyramid[childIdx]) return false;
}
return true;
}
export function getRemainingPyramidCount(pyramid) {
if (!Array.isArray(pyramid)) return 0;
let count = 0;
for (let i = 0; i < pyramid.length; i++) {
if (pyramid[i]) count += 1;
}
return count;
}
export function isPyramidRowEmpty(pyramid, rowIndex) {
const indices = PYRAMID_ROW_INDICES[rowIndex] || [];
return indices.every((i) => !pyramid?.[i]);
}
export function getPyramidSoloRule(card, state) {
if (!card || !card.faceUp) return null;
if (card.rank === 13) {
return { kind: 'king', label: '♛ KING 13', color: '#ffd264' };
}
if (card.enchantment === 'keystone') {
return { kind: 'keystone', label: '⚓ SOLO CLEAR', color: '#c48cff' };
}
const relics = state?.relics || [];
if (card.rank === 12 && relics.includes('empty_throne')) {
return { kind: 'empty_throne', label: '♛ SOLO QUEEN', color: '#f2be5c' };
}
return null;
}
export function getPyramidPairRule(cardA, cardB, state) {
if (!cardA || !cardB || !cardA.faceUp || !cardB.faceUp) return null;
if (cardA.id === cardB.id) return null;
if (cardA.enchantment === 'wild' || cardB.enchantment === 'wild') {
return { kind: 'wild', label: '◐ WILD PAIR', color: '#f48bb4' };
}
const sum = cardA.rank + cardB.rank;
if (sum === 13) {
return { kind: 'standard', label: '13', color: '#ffd264' };
}
const relics = state?.relics || [];
if (sum === 12 || sum === 14) {
if (relics.includes('bridge_of_two')) {
return { kind: 'bridge_of_two', label: `⌒ SUM ${sum}`, color: '#4fd2f5' };
}
if (cardA.enchantment === 'pendulum' || cardB.enchantment === 'pendulum') {
return { kind: 'pendulum', label: `⇅ SUM ${sum}`, color: '#4be09b' };
}
if (
relics.includes('ouroboros_signet') &&
(cardA.rank === 1 || cardB.rank === 1 || cardA.rank === 13 || cardB.rank === 13)
) {
return { kind: 'ouroboros', label: `∞ SUM ${sum}`, color: '#f5c84c' };
}
}
return null;
}
export function getAllExposedPyramidSources(state, getFreeCellsFn) {
const out = [];
const pyr = state?.pyramid || [];
for (let i = 0; i < PYRAMID_NODE_COUNT; i++) {
if (isPyramidCardExposed(pyr, i)) {
out.push({
source: { zone: 'pyramid', index: i },
card: pyr[i],
row: PYRAMID_NODES[i].row,
});
}
}
if (state?.waste?.length > 0) {
out.push({
source: { zone: 'waste', index: 0, cardIndex: state.waste.length - 1 },
card: state.waste[state.waste.length - 1],
row: 7,
});
}
const fcs = getFreeCellsFn ? getFreeCellsFn(state) : [];
for (let i = 0; i < fcs.length; i++) {
if (fcs[i]) {
out.push({
source: { zone: 'freeCell', index: i },
card: fcs[i],
row: 7,
});
}
}
return out;
}
export function findAllPyramidLegalMoves(state, getFreeCellsFn) {
if (!state || state.phase !== 'playing' || state.gameMode !== 'pyramid') return [];
const exposed = getAllExposedPyramidSources(state, getFreeCellsFn);
const pyr = state.pyramid || [];
const moves = [];
const countParentsUnlocked = (indices) => {
const removedSet = new Set(indices);
const unlocked = new Set();
for (const idx of indices) {
const node = PYRAMID_NODES[idx];
if (!node) continue;
for (const pIdx of node.covers) {
if (!pyr[pIdx] || removedSet.has(pIdx)) continue;
const pNode = PYRAMID_NODES[pIdx];
if (pNode.coveredBy.every((c) => !pyr[c] || removedSet.has(c))) {
unlocked.add(pIdx);
}
}
}
return unlocked.size;
};
for (const item of exposed) {
const solo = getPyramidSoloRule(item.card, state);
if (!solo) continue;
const isPyramid = item.source.zone === 'pyramid';
const unlocks = isPyramid ? countParentsUnlocked([item.source.index]) : 0;
const isApex = isPyramid && item.source.index === 0;
let priority = isPyramid ? 118 : 96;
if (isApex) priority += 60;
priority += unlocks * 22;
if (isPyramid) priority += (6 - item.row) * 3;
if (solo.kind === 'keystone') priority -= 8;
moves.push({
kind: 'move',
priority,
source: item.source,
target: { zone: 'discard', index: 0 },
cardId: item.card.id,
ruleKind: solo.kind,
ruleLabel: solo.label,
isSolo: true,
uncoversCount: unlocks,
reason: isApex
? 'Clear the Apex Crown!'
: solo.kind === 'king'
? isPyramid
? 'Dismiss King solo from Pyramid'
: 'Dismiss King solo from Waste'
: `Clear solo via ${solo.label}`,
});
}
for (let i = 0; i < exposed.length; i++) {
for (let j = i + 1; j < exposed.length; j++) {
const a = exposed[i];
const b = exposed[j];
const rule = getPyramidPairRule(a.card, b.card, state);
if (!rule) continue;
const pyrIndices = [];
if (a.source.zone === 'pyramid') pyrIndices.push(a.source.index);
if (b.source.zone === 'pyramid') pyrIndices.push(b.source.index);
const unlocks = pyrIndices.length ? countParentsUnlocked(pyrIndices) : 0;
const isBothPyr = pyrIndices.length === 2;
const isWildSpend = rule.kind === 'wild';
let priority = isBothPyr ? 124 : pyrIndices.length === 1 ? 106 : 72;
priority += unlocks * 24;
if (pyrIndices.includes(0)) priority += 60;
if (isBothPyr) priority += (12 - a.row - b.row) * 2;
if (isWildSpend) priority -= 16;
const src = a.source.zone === 'pyramid' ? a : b;
const dst = src === a ? b : a;
moves.push({
kind: 'move',
priority,
source: src.source,
target: dst.source,
cardId: src.card.id,
partnerCardId: dst.card.id,
ruleKind: rule.kind,
ruleLabel: rule.label,
isSolo: false,
uncoversCount: unlocks,
reason: isBothPyr
? `Pair two Pyramid cards (${rule.label})`
: `Pair Pyramid with ${dst.source.zone === 'waste' ? 'Waste' : 'PARK'} (${rule.label})`,
});
}
}
moves.sort((x, y) => y.priority - x.priority);
return moves;
}
export function findPyramidBestHint(state, getFreeCellsFn) {
const moves = findAllPyramidLegalMoves(state, getFreeCellsFn);
if (moves.length > 0) {
return moves[0];
}
if (state.stock.length > 0) {
return { kind: 'stock', reason: 'Draw next card from Stock' };
}
if (state.waste.length > 0 && state.candles > 0) {
return { kind: 'stock', reason: 'Redraw Stock (1 Candle)' };
}
return null;
}
export function hasPyramidProductiveAction(state, getFreeCellsFn, canMoveToFreeCellFn) {
if (!state || state.phase !== 'playing') return true;
if (state.stock.length > 0) return true;
if (state.waste.length > 0 && state.candles > 0) return true;
if (findAllPyramidLegalMoves(state, getFreeCellsFn).length > 0) return true;
if (canMoveToFreeCellFn) {
const pyr = state.pyramid || [];
for (let i = 0; i < PYRAMID_NODE_COUNT; i++) {
if (isPyramidCardExposed(pyr, i) && canMoveToFreeCellFn([pyr[i]], state)) {
return true;
}
}
}
return false;
}
export function findPyramidAutoCompleteStep(state, getFreeCellsFn) {
if (!state || state.phase !== 'playing' || state.gameMode !== 'pyramid') return null;
const remaining = getRemainingPyramidCount(state.pyramid);
if (remaining === 0 || remaining > 10) return null;
const simPyr = state.pyramid.slice();
const simWaste = state.waste.slice();
const simFree = (getFreeCellsFn ? getFreeCellsFn(state) : []).slice();
let visited = 0;
const MAX_NODES = 450;
function dfs(rem) {
if (rem === 0) return [];
if (visited >= MAX_NODES) return null;
visited += 1;
for (let i = PYRAMID_NODE_COUNT - 1; i >= 0; i--) {
const c = simPyr[i];
if (!c || !isPyramidCardExposed(simPyr, i)) continue;
if (getPyramidSoloRule(c, state)) {
simPyr[i] = null;
const rest = dfs(rem - 1);
simPyr[i] = c;
if (rest) return [{ source: { zone: 'pyramid', index: i }, target: { zone: 'discard', index: 0 } }, ...rest];
}
}
const expIdx = [];
for (let i = PYRAMID_NODE_COUNT - 1; i >= 0; i--) {
if (simPyr[i] && isPyramidCardExposed(simPyr, i)) expIdx.push(i);
}
for (let a = 0; a < expIdx.length; a++) {
for (let b = a + 1; b < expIdx.length; b++) {
const ia = expIdx[a];
const ib = expIdx[b];
if (getPyramidPairRule(simPyr[ia], simPyr[ib], state)) {
const ca = simPyr[ia];
const cb = simPyr[ib];
simPyr[ia] = null;
simPyr[ib] = null;
const rest = dfs(rem - 2);
simPyr[ia] = ca;
simPyr[ib] = cb;
if (rest) {
return [{ source: { zone: 'pyramid', index: ia }, target: { zone: 'pyramid', index: ib } }, ...rest];
}
}
}
}
if (simWaste.length > 0) {
const topW = simWaste[simWaste.length - 1];
for (const ia of expIdx) {
if (getPyramidPairRule(simPyr[ia], topW, state)) {
const ca = simPyr[ia];
simPyr[ia] = null;
simWaste.pop();
const rest = dfs(rem - 1);
simWaste.push(topW);
simPyr[ia] = ca;
if (rest) {
return [{ source: { zone: 'pyramid', index: ia }, target: { zone: 'waste', index: 0 } }, ...rest];
}
}
}
}
for (let f = 0; f < simFree.length; f++) {
const fc = simFree[f];
if (!fc) continue;
for (const ia of expIdx) {
if (getPyramidPairRule(simPyr[ia], fc, state)) {
const ca = simPyr[ia];
simPyr[ia] = null;
simFree[f] = null;
const rest = dfs(rem - 1);
simFree[f] = fc;
simPyr[ia] = ca;
if (rest) {
return [{ source: { zone: 'pyramid', index: ia }, target: { zone: 'freeCell', index: f } }, ...rest];
}
}
}
}
return null;
}
const path = dfs(remaining);
return path && path.length > 0 ? path[0] : null;
}
