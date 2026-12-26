import { SUIT_META } from './constants.js?v=0.99.6';
export const SPIDER_COLS = 7;
export function getSpiderCardColor(card) {
if (!card) return null;
if (card.enchantment === 'wild') return 'wild';
return SUIT_META[card.suit]?.color || 'black';
}
export function isSpiderSameColorPair(upper, lower, state, colIndex = -1, hasRelicFn = null) {
if (!upper || !lower) return false;
if (upper.enchantment === 'wild' || lower.enchantment === 'wild') return true;
if (hasRelicFn && hasRelicFn(state, 'jesters_troupe')) return true;
if (colIndex >= 0 && state) {
if (Array.isArray(state.permanentAnyColorCols) && state.permanentAnyColorCols.includes(colIndex)) return true;
if (Array.isArray(state.roundAnyColorCols) && state.roundAnyColorCols.includes(colIndex)) return true;
if (colIndex === 0 && (state.chamberLevels?.wardstone_alcove || 0) >= 2) return true;
if (hasRelicFn && hasRelicFn(state, 'jesters_ribbon') && colIndex % 2 === 0) return true;
if (colIndex === 0 && hasRelicFn && hasRelicFn(state, 'fools_bells')) return true;
}
return getSpiderCardColor(upper) === getSpiderCardColor(lower);
}
export function getSpiderStepRule(upper, lower, state, colIndex = -1, hasRelicFn = null) {
if (!upper || !lower || !upper.faceUp || !lower.faceUp) return null;
if (lower.enchantment === 'keystone') {
return 'keystone';
}
const sameColor = isSpiderSameColorPair(upper, lower, state, colIndex, hasRelicFn);
const diff = upper.rank - lower.rank;
if (diff === 1) {
return sameColor ? 'same_color' : 'mixed_color';
}
if (upper.enchantment === 'pendulum' || lower.enchantment === 'pendulum') {
if (Math.abs(diff) === 1 || (upper.rank === 1 && lower.rank === 13) || (upper.rank === 13 && lower.rank === 1)) {
return 'pendulum';
}
}
if (hasRelicFn && hasRelicFn(state, 'ouroboros_signet')) {
if ((upper.rank === 1 && lower.rank === 13) || (upper.rank === 13 && lower.rank === 1)) {
return 'ouroboros';
}
}
if (hasRelicFn && hasRelicFn(state, 'bridge_of_two') && diff === 2) {
return 'bridge';
}
return null;
}
export function isSpiderDraggableStack(colCards, startIndex, state, colIndex, hasRelicFn = null) {
if (!Array.isArray(colCards) || startIndex < 0 || startIndex >= colCards.length) return false;
if (!colCards[startIndex]?.faceUp) return false;
if (startIndex === colCards.length - 1) return true;
for (let i = startIndex; i < colCards.length - 1; i++) {
const upper = colCards[i];
const lower = colCards[i + 1];
if (!upper.faceUp || !lower.faceUp) return false;
const rule = getSpiderStepRule(upper, lower, state, colIndex, hasRelicFn);
if (!rule) return false;
if (rule === 'mixed_color') return false;
}
return true;
}
export function findCompletedSpiderRun(colCards, state, colIndex, hasRelicFn = null) {
if (!Array.isArray(colCards) || colCards.length < 13) return null;
const start = colCards.length - 13;
const slice = colCards.slice(start);
if (slice[0].rank !== 13 || slice[12].rank !== 1) return null;
let runColor = null;
for (let i = 0; i < 13; i++) {
const card = slice[i];
if (!card.faceUp) return null;
if (card.rank !== 13 - i) return null;
if (card.enchantment !== 'wild' && !runColor) {
runColor = getSpiderCardColor(card);
}
if (i > 0) {
if (!isSpiderSameColorPair(slice[i - 1], card, state, colIndex, hasRelicFn)) {
return null;
}
}
}
return {
startIndex: start,
color: runColor || 'red',
cards: slice,
};
}
export function getSpiderStockWavesLeft(stockLength = 0) {
if (!stockLength || stockLength <= 0) return 0;
return Math.ceil(stockLength / SPIDER_COLS);
}
export function getSpiderTailRunStart(colCards, state, colIndex, hasRelicFn = null) {
if (!Array.isArray(colCards) || colCards.length === 0) return -1;
let idx = colCards.length - 1;
if (!colCards[idx].faceUp) return -1;
while (idx > 0) {
const prev = colCards[idx - 1];
const curr = colCards[idx];
if (!prev.faceUp) break;
const rule = getSpiderStepRule(prev, curr, state, colIndex, hasRelicFn);
if (!rule || rule === 'mixed_color') break;
idx -= 1;
}
return idx;
}
export function canAutoCompleteSpider(state, hasRelicFn = null, getFreeCellsFn = null) {
if (!state || state.phase !== 'playing' || state.gameMode !== 'spider') return false;
if ((state.stock?.length || 0) > 0) return false;
const freeCells = getFreeCellsFn ? getFreeCellsFn(state) : [];
if (freeCells.some(Boolean)) return false;
let remainingCards = 0;
for (let col = 0; col < SPIDER_COLS; col++) {
const pile = state.tableau?.[col] || [];
if (!pile.length) continue;
remainingCards += pile.length;
for (let i = 0; i < pile.length; i++) {
if (!pile[i].faceUp) return false;
if (i > 0) {
const rule = getSpiderStepRule(pile[i - 1], pile[i], state, col, hasRelicFn);
if (!rule || rule === 'mixed_color') return false;
}
}
}
if (remainingCards <= 0) return false;
return Boolean(findNextSpiderAutoCompleteMove(state, hasRelicFn));
}
export function findNextSpiderAutoCompleteMove(state, hasRelicFn = null) {
if (!state || state.gameMode !== 'spider') return null;
let best = null;
for (let fromCol = 0; fromCol < SPIDER_COLS; fromCol++) {
const srcPile = state.tableau?.[fromCol] || [];
if (!srcPile.length) continue;
const lead = srcPile[0];
if (!isSpiderDraggableStack(srcPile, 0, state, fromCol, hasRelicFn)) continue;
for (let toCol = 0; toCol < SPIDER_COLS; toCol++) {
if (toCol === fromCol) continue;
const dstPile = state.tableau?.[toCol] || [];
if (!dstPile.length) continue;
const dstTop = dstPile[dstPile.length - 1];
const rule = getSpiderStepRule(dstTop, lead, state, toCol, hasRelicFn);
if (rule === 'same_color' || (rule && rule !== 'mixed_color' && dstTop.rank === lead.rank + 1)) {
const resultingLen = dstPile.length + srcPile.length;
const prio = resultingLen === 13 ? 1000 : 100 + resultingLen * 5;
if (!best || prio > best.prio) {
best = {
prio,
source: { zone: 'tableau', col: fromCol, cardIndex: 0 },
target: { zone: 'tableau', col: toCol },
};
}
}
}
}
return best ? { source: best.source, target: best.target } : null;
}
export function findBestSpiderHintMove(state, hasRelicFn = null, getFreeCellsFn = null) {
if (!state || state.gameMode !== 'spider') return null;
let best = null;
const consider = (prio, candidate) => {
if (!best || prio > best.prio) {
best = { prio, ...candidate };
}
};
const freeCells = getFreeCellsFn ? getFreeCellsFn(state) : [];
for (let slot = 0; slot < freeCells.length; slot++) {
const fc = freeCells[slot];
if (!fc) continue;
for (let toCol = 0; toCol < SPIDER_COLS; toCol++) {
const dstPile = state.tableau?.[toCol] || [];
if (!dstPile.length) {
consider(35, {
source: { zone: 'freeCell', slot },
target: { zone: 'tableau', col: toCol },
label: 'Return parked card to open column',
});
continue;
}
const dstTop = dstPile[dstPile.length - 1];
const rule = getSpiderStepRule(dstTop, fc, state, toCol, hasRelicFn);
if (rule === 'same_color') {
consider(125, {
source: { zone: 'freeCell', slot },
target: { zone: 'tableau', col: toCol },
label: 'Link parked card into same-color silk run',
});
} else if (rule) {
consider(42, {
source: { zone: 'freeCell', slot },
target: { zone: 'tableau', col: toCol },
label: 'Play parked card onto column',
});
}
}
}
const emptyFreeSlot = freeCells.findIndex((c) => !c);
for (let fromCol = 0; fromCol < SPIDER_COLS; fromCol++) {
const srcPile = state.tableau?.[fromCol] || [];
if (!srcPile.length) continue;
const tailStart = getSpiderTailRunStart(srcPile, state, fromCol, hasRelicFn);
if (tailStart < 0) continue;
const lead = srcPile[tailStart];
const movingLen = srcPile.length - tailStart;
const underneath = tailStart > 0 ? srcPile[tailStart - 1] : null;
const revealsHidden = Boolean(underneath && !underneath.faceUp);
const clearsColumn = tailStart === 0;
const alreadySameColorBelow = Boolean(
underneath &&
underneath.faceUp &&
getSpiderStepRule(underneath, lead, state, fromCol, hasRelicFn) === 'same_color'
);
if (emptyFreeSlot >= 0 && srcPile.length >= 2) {
const topCard = srcPile[srcPile.length - 1];
const belowTop = srcPile[srcPile.length - 2];
if (belowTop && !belowTop.faceUp) {
consider(128, {
source: { zone: 'tableau', col: fromCol, cardIndex: srcPile.length - 1 },
target: { zone: 'freeCell', index: emptyFreeSlot },
label: 'Park blocking card in Loom Tray to reveal hidden card',
});
}
}
const fromIsAnyColor = isSpiderSameColorPair(
{ suit: 'hearts', rank: 10 },
{ suit: 'spades', rank: 9 },
state,
fromCol,
hasRelicFn
);
for (let toCol = 0; toCol < SPIDER_COLS; toCol++) {
if (toCol === fromCol) continue;
const dstPile = state.tableau?.[toCol] || [];
if (dstPile.length === 0) {
if (clearsColumn) continue;
if (revealsHidden) {
consider(140 + movingLen * 4, {
source: { zone: 'tableau', col: fromCol, cardIndex: tailStart },
target: { zone: 'tableau', col: toCol },
label: 'Move run to open column to reveal hidden card',
});
} else if (!alreadySameColorBelow) {
consider(85 + movingLen * 4 + (lead.rank === 13 ? 18 : 0), {
source: { zone: 'tableau', col: fromCol, cardIndex: tailStart },
target: { zone: 'tableau', col: toCol },
label: 'Untangle mixed stack into open column',
});
}
continue;
}
const dstTop = dstPile[dstPile.length - 1];
const rule = getSpiderStepRule(dstTop, lead, state, toCol, hasRelicFn);
if (!rule) continue;
const isSameColor = rule === 'same_color';
if ((rule === 'bridge' || rule === 'ouroboros') && !revealsHidden) continue;
const toIsAnyColor = isSpiderSameColorPair(
{ suit: 'hearts', rank: 10 },
{ suit: 'spades', rank: 9 },
state,
toCol,
hasRelicFn
);
if (alreadySameColorBelow && !revealsHidden && !clearsColumn && !(toIsAnyColor && !fromIsAnyColor)) {
continue;
}
const dstTailStart = getSpiderTailRunStart(dstPile, state, toCol, hasRelicFn);
const dstRunLen = dstTailStart >= 0 ? dstPile.length - dstTailStart : 1;
const combinedRunLen = isSameColor ? dstRunLen + movingLen : movingLen;
const completesVault =
isSameColor &&
combinedRunLen >= 13 &&
dstPile[dstTailStart]?.rank === 13 &&
srcPile[srcPile.length - 1]?.rank === 1;
const anyColBonus = toIsAnyColor && !fromIsAnyColor ? 20 : 0;
if (completesVault) {
consider(500, {
source: { zone: 'tableau', col: fromCol, cardIndex: tailStart },
target: { zone: 'tableau', col: toCol },
label: 'Complete 13-card K→A Silk Vault!',
});
} else if (isSameColor && revealsHidden) {
consider(220 + combinedRunLen * 6 + anyColBonus, {
source: { zone: 'tableau', col: fromCol, cardIndex: tailStart },
target: { zone: 'tableau', col: toCol },
label: 'Unite same-color run & reveal hidden card',
});
} else if (isSameColor && clearsColumn) {
consider(195 + combinedRunLen * 6 + anyColBonus, {
source: { zone: 'tableau', col: fromCol, cardIndex: tailStart },
target: { zone: 'tableau', col: toCol },
label: 'Unite same-color run & clear column',
});
} else if (isSameColor) {
const leavesMixed = Boolean(underneath && underneath.faceUp && !alreadySameColorBelow);
if (leavesMixed || (toIsAnyColor && !fromIsAnyColor && dstRunLen >= movingLen)) {
consider(155 + combinedRunLen * 5 + anyColBonus, {
source: { zone: 'tableau', col: fromCol, cardIndex: tailStart },
target: { zone: 'tableau', col: toCol },
label: 'Unite matching color silk run',
});
}
} else if (revealsHidden) {
consider(110 + movingLen * 3, {
source: { zone: 'tableau', col: fromCol, cardIndex: tailStart },
target: { zone: 'tableau', col: toCol },
label: 'Move stack to uncover hidden card',
});
}
}
if (movingLen >= 2) {
for (let splitIdx = tailStart + 1; splitIdx < srcPile.length; splitIdx++) {
const subLead = srcPile[splitIdx];
const subLen = srcPile.length - splitIdx;
for (let toCol = 0; toCol < SPIDER_COLS; toCol++) {
if (toCol === fromCol) continue;
const dstPile = state.tableau?.[toCol] || [];
if (!dstPile.length) continue;
const dstTop = dstPile[dstPile.length - 1];
const rule = getSpiderStepRule(dstTop, subLead, state, toCol, hasRelicFn);
if (rule !== 'same_color') continue;
const dstTailStart = getSpiderTailRunStart(dstPile, state, toCol, hasRelicFn);
const dstRunLen = dstTailStart >= 0 ? dstPile.length - dstTailStart : 1;
const combined = dstRunLen + subLen;
if (combined >= 13 && dstPile[dstTailStart]?.rank === 13 && srcPile[srcPile.length - 1]?.rank === 1) {
consider(495, {
source: { zone: 'tableau', col: fromCol, cardIndex: splitIdx },
target: { zone: 'tableau', col: toCol },
label: 'Split run to complete 13-card K→A Silk Vault!',
});
} else if (combined > movingLen + 1 && dstRunLen > splitIdx - tailStart) {
consider(132 + combined * 4, {
source: { zone: 'tableau', col: fromCol, cardIndex: splitIdx },
target: { zone: 'tableau', col: toCol },
label: 'Consolidate longer same-color silk run',
});
}
}
}
}
}
if (best) {
return {
action: 'move',
source: best.source,
target: best.target,
label: best.label,
priority: best.prio,
};
}
if ((state.stock?.length || 0) > 0) {
return { action: 'draw', label: 'Deal next Spider Stock wave' };
}
if ((state.candles || 0) > 0) {
return { action: 'draw', label: 'Invoke Candelabra Loom Sanctuary' };
}
return null;
}
export function hasAnySpiderProductiveAction(state, hasRelicFn = null, getFreeCellsFn = null) {
if (!state || state.gameMode !== 'spider') return false;
if ((state.stock?.length || 0) > 0) return true;
if ((state.candles || 0) > 0) return true;
if (findBestSpiderHintMove(state, hasRelicFn, getFreeCellsFn)) return true;
const freeCells = getFreeCellsFn ? getFreeCellsFn(state) : [];
if (freeCells.some((c) => !c)) {
for (let col = 0; col < SPIDER_COLS; col++) {
if ((state.tableau?.[col]?.length || 0) > 0) return true;
}
}
for (let fromCol = 0; fromCol < SPIDER_COLS; fromCol++) {
const srcPile = state.tableau?.[fromCol] || [];
if (!srcPile.length) continue;
const top = srcPile[srcPile.length - 1];
for (let toCol = 0; toCol < SPIDER_COLS; toCol++) {
if (toCol === fromCol) continue;
const dstPile = state.tableau?.[toCol] || [];
if (dstPile.length === 0 && srcPile.length > 1) return true;
if (dstPile.length > 0 && getSpiderStepRule(dstPile[dstPile.length - 1], top, state, toCol, hasRelicFn)) {
return true;
}
}
}
return false;
}
