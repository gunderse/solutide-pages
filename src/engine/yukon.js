import { SUITS } from './constants.js?v=0.49.0';
export const YUKON_COLS = 7;
export const YUKON_DEAL_FACE_DOWN = [0, 1, 2, 3, 4, 5, 6];
export const YUKON_DEAL_FACE_UP = [1, 5, 5, 5, 5, 5, 5];
export function isYukonDraggableGroup(cards) {
if (!Array.isArray(cards) || cards.length === 0) return false;
return cards.every((c) => Boolean(c && c.faceUp));
}
export function canAutoCompleteYukon(state, canMoveToFoundationFn, getFreeCellsFn) {
if (!state || state.phase !== 'playing' || state.gameMode !== 'yukon') return false;
for (let col = 0; col < YUKON_COLS; col++) {
const pile = state.tableau?.[col] || [];
for (let i = 0; i < pile.length; i++) {
if (!pile[i].faceUp) return false;
}
}
const freeCells = getFreeCellsFn ? getFreeCellsFn(state) : [];
const remainingCount =
freeCells.filter(Boolean).length +
(state.tableau || []).reduce((sum, c) => sum + c.length, 0);
if (remainingCount <= 0) return false;
const simFound = state.foundations.map((f) => f.length);
const simTab = (state.tableau || []).map((col) => col.map((c) => ({ suit: c.suit, rank: c.rank })));
const simFree = freeCells.map((c) => (c ? { suit: c.suit, rank: c.rank } : null));
const isSilentCourt = state.encounter?.bossDecree?.id === 'cursed_court';
const canAscend = (card) => {
const fIdx = SUITS.indexOf(card.suit);
if (fIdx < 0) return false;
if (isSilentCourt && card.rank >= 11) {
const acesPlaced = simFound.filter((len) => len > 0).length;
if (acesPlaced < 2) return false;
}
return card.rank === simFound[fIdx] + 1;
};
let movedTotal = 0;
let guard = 0;
while (movedTotal < remainingCount && guard < 100) {
guard += 1;
let pick = null;
for (let i = 0; i < simFree.length; i++) {
const fc = simFree[i];
if (fc && canAscend(fc) && (!pick || fc.rank < pick.rank)) {
pick = { zone: 'freeCell', idx: i, rank: fc.rank, fIdx: SUITS.indexOf(fc.suit) };
}
}
for (let col = 0; col < YUKON_COLS; col++) {
const pile = simTab[col];
if (!pile || !pile.length) continue;
const top = pile[pile.length - 1];
if (canAscend(top) && (!pick || top.rank < pick.rank)) {
pick = { zone: 'tableau', idx: col, rank: top.rank, fIdx: SUITS.indexOf(top.suit) };
}
}
if (!pick) return false;
if (pick.zone === 'freeCell') simFree[pick.idx] = null;
else simTab[pick.idx].pop();
simFound[pick.fIdx] += 1;
movedTotal += 1;
}
return movedTotal === remainingCount;
}
export function findNextYukonAutoCompleteMove(state, canMoveToFoundationFn, getFreeCellsFn) {
let bestSource = null;
let bestRank = 99;
let bestTarget = null;
const freeCells = getFreeCellsFn ? getFreeCellsFn(state) : [];
for (let i = 0; i < freeCells.length; i++) {
const fc = freeCells[i];
if (!fc) continue;
const fIdx = SUITS.indexOf(fc.suit);
if (canMoveToFoundationFn(fc, fIdx, state) && fc.rank < bestRank) {
bestRank = fc.rank;
bestSource = { zone: 'freeCell', index: i };
bestTarget = { zone: 'foundation', index: fIdx };
}
}
for (let col = 0; col < YUKON_COLS; col++) {
const pile = state.tableau?.[col] || [];
if (!pile.length) continue;
const top = pile[pile.length - 1];
const fIdx = SUITS.indexOf(top.suit);
if (canMoveToFoundationFn(top, fIdx, state) && top.rank < bestRank) {
bestRank = top.rank;
bestSource = { zone: 'tableau', index: col, cardIndex: pile.length - 1 };
bestTarget = { zone: 'foundation', index: fIdx };
}
}
if (!bestSource || !bestTarget) return null;
return { source: bestSource, target: bestTarget };
}
export function findBestYukonHintMove(state, helpers) {
const { getFreeCells, canMoveToFoundation, canStackOnTableau, hasRelic } = helpers;
if (!state || state.gameMode !== 'yukon') return null;
let best = null;
const consider = (priority, candidate) => {
if (!best || priority > best.priority) {
best = { priority, ...candidate };
}
};
const freeCells = getFreeCells(state);
for (let i = 0; i < freeCells.length; i++) {
const fc = freeCells[i];
if (!fc) continue;
const fIdx = SUITS.indexOf(fc.suit);
if (canMoveToFoundation(fc, fIdx, state)) {
consider(210 - fc.rank * 4, {
kind: 'move',
source: { zone: 'freeCell', index: i },
target: { zone: 'foundation', index: fIdx },
cardId: fc.id,
reason: 'Ascend parked card to Foundation',
});
}
for (let toCol = 0; toCol < YUKON_COLS; toCol++) {
if (canStackOnTableau(fc, toCol, state)) {
consider(88, {
kind: 'move',
source: { zone: 'freeCell', index: i },
target: { zone: 'tableau', index: toCol },
cardId: fc.id,
reason: 'Return parked card to Yukon column',
});
}
}
}
for (let col = 0; col < YUKON_COLS; col++) {
const pile = state.tableau?.[col] || [];
if (!pile.length) continue;
const top = pile[pile.length - 1];
const fIdx = SUITS.indexOf(top.suit);
if (canMoveToFoundation(top, fIdx, state)) {
const revealsHidden = pile.length > 1 && !pile[pile.length - 2].faceUp;
const clearsCol = pile.length === 1;
const prio = 200 - top.rank * 3 + (revealsHidden ? 45 : 0) + (clearsCol ? 25 : 0) + (top.rank <= 2 ? 30 : 0);
consider(prio, {
kind: 'move',
source: { zone: 'tableau', index: col, cardIndex: pile.length - 1 },
target: { zone: 'foundation', index: fIdx },
cardId: top.id,
reason: revealsHidden ? 'Ascend to Foundation & reveal hidden card' : 'Ascend to Foundation',
});
}
}
for (let fromCol = 0; fromCol < YUKON_COLS; fromCol++) {
const srcPile = state.tableau?.[fromCol] || [];
if (!srcPile.length) continue;
for (let idx = 0; idx < srcPile.length; idx++) {
const lead = srcPile[idx];
if (!lead.faceUp) continue;
const groupLen = srcPile.length - idx;
const under = idx > 0 ? srcPile[idx - 1] : null;
const revealsHidden = Boolean(under && !under.faceUp);
const exposesFoundation = Boolean(
under && under.faceUp && canMoveToFoundation(under, SUITS.indexOf(under.suit), state)
);
const clearsCol = idx === 0;
for (let toCol = 0; toCol < YUKON_COLS; toCol++) {
if (toCol === fromCol) continue;
const dstPile = state.tableau?.[toCol] || [];
if (clearsCol && dstPile.length === 0) continue;
if (!canStackOnTableau(lead, toCol, state)) continue;
const targetEmpty = dstPile.length === 0;
const parentId = targetEmpty ? 'empty' : dstPile[dstPile.length - 1].id;
const freshLink = !lead.scoredParents?.includes(parentId);
let prio = 55;
let reason = groupLen > 1 ? `Group-lift ${groupLen} cards` : 'Link card on tableau';
if (revealsHidden) {
prio = 175 + Math.min(20, groupLen * 3);
reason =
groupLen > 1
? `Unbound Lift (${groupLen} cards) to uncover hidden card`
: 'Uncover hidden card';
} else if (exposesFoundation) {
prio = 165;
reason = `Lift ${groupLen > 1 ? `${groupLen} cards` : 'blocker'} to free Foundation card`;
} else if (clearsCol && !targetEmpty) {
prio = 135;
reason = 'Clear column open for Kings';
} else if (targetEmpty && lead.rank === 13 && (revealsHidden || hasRelic(state, 'kings_decree'))) {
prio = 148;
reason = 'Move King group into empty column';
} else if (freshLink) {
prio = 78 + (groupLen > 1 ? 10 : 0);
} else {
continue;
}
if (!targetEmpty) {
const dstTop = dstPile[dstPile.length - 1];
if (canMoveToFoundation(dstTop, SUITS.indexOf(dstTop.suit), state)) {
prio -= 45;
}
}
consider(prio, {
kind: 'move',
source: { zone: 'tableau', index: fromCol, cardIndex: idx },
target: { zone: 'tableau', index: toCol },
cardId: lead.id,
reason,
});
}
}
}
if (best) return best;
if ((state.candles || 0) > 0) {
return {
kind: 'stock',
priority: 15,
reason: 'Invoke Candelabra Vault Sanctuary (+1 Rewind, +0.35× Mult & reveal 1 hidden card)',
};
}
return null;
}
export function hasAnyYukonProductiveAction(state, helpers) {
if (!state || state.gameMode !== 'yukon') return false;
if ((state.candles || 0) > 0) return true;
if (findBestYukonHintMove(state, helpers)) return true;
const { getFreeCells, canMoveToFoundation, canStackOnTableau, canMoveToFreeCell } = helpers;
const freeCells = getFreeCells(state);
if (freeCells.some((c) => !c)) {
for (let col = 0; col < YUKON_COLS; col++) {
const pile = state.tableau?.[col] || [];
if (pile.length > 0 && canMoveToFreeCell([pile[pile.length - 1]], state)) return true;
}
}
for (let col = 0; col < YUKON_COLS; col++) {
const pile = state.tableau?.[col] || [];
if (!pile.length) continue;
const top = pile[pile.length - 1];
if (canMoveToFoundation(top, SUITS.indexOf(top.suit), state)) return true;
for (let idx = 0; idx < pile.length; idx++) {
if (!pile[idx].faceUp) continue;
for (let tc = 0; tc < YUKON_COLS; tc++) {
if (tc === col) continue;
if (idx === 0 && (state.tableau?.[tc]?.length || 0) === 0) continue;
if (canStackOnTableau(pile[idx], tc, state)) return true;
}
}
}
return false;
}
