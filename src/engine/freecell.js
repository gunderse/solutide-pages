import { SUITS } from './constants.js?v=0.49.0';
export const FREECELL_COLS = 8;
export const FREECELL_RESERVE_SLOTS = 4;
export function getFreeCellSupermoveLimit(state, targetColIndex = null, hasRelicFn = null) {
if (!state || state.gameMode !== 'freecell') return 1;
const cells = Array.isArray(state.freeCells) ? state.freeCells : [];
let emptyCells = 0;
for (let i = 0; i < FREECELL_RESERVE_SLOTS; i++) {
if (!cells[i]) emptyCells += 1;
}
if (hasRelicFn && hasRelicFn(state, 'empty_throne')) {
emptyCells += 2;
}
let emptyCols = 0;
for (let col = 0; col < FREECELL_COLS; col++) {
if (col === targetColIndex) continue;
if ((state.tableau?.[col]?.length || 0) === 0) {
emptyCols += 1;
}
}
return (1 + emptyCells) * Math.pow(2, emptyCols);
}
export function canFreeCellSupermove(movingCards, targetColIndex, state, hasRelicFn) {
if (!movingCards || movingCards.length === 0) return false;
if (movingCards.length === 1) return true;
const limit = getFreeCellSupermoveLimit(state, targetColIndex, hasRelicFn);
return movingCards.length <= limit;
}
export function canAutoCompleteFreeCell(state, canMoveToFoundationFn, getFreeCellsFn) {
if (!state || state.phase !== 'playing' || state.gameMode !== 'freecell') return false;
const freeCells = getFreeCellsFn(state);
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
for (let col = 0; col < FREECELL_COLS; col++) {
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
export function findNextFreeCellAutoCompleteMove(state, canMoveToFoundationFn, getFreeCellsFn) {
let bestSource = null;
let bestRank = 99;
let bestTarget = null;
const freeCells = getFreeCellsFn(state);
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
for (let col = 0; col < FREECELL_COLS; col++) {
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
if (bestSource) {
return { kind: 'move', source: bestSource, target: bestTarget };
}
return null;
}
export function findFreeCellBestHint(state, helpers) {
const {
getFreeCells,
canMoveToFoundation,
canStackOnTableau,
canMoveToFreeCell,
isValidDraggableRun,
hasRelic,
} = helpers;
if (!state || state.phase !== 'playing' || state.gameMode !== 'freecell') return null;
const candidates = [];
const pushMove = (priority, source, target, cardId, reason) => {
candidates.push({ kind: 'move', priority, source, target, cardId, reason });
};
const freeCells = getFreeCells(state);
const emptyFreeCount = freeCells.filter((c) => !c).length;
for (let i = 0; i < freeCells.length; i++) {
const fc = freeCells[i];
if (!fc) continue;
const src = { zone: 'freeCell', index: i, cardIndex: 0 };
const fIdx = SUITS.indexOf(fc.suit);
if (canMoveToFoundation(fc, fIdx, state)) {
pushMove(150 - fc.rank * 2, src, { zone: 'foundation', index: fIdx }, fc.id, 'Ascend Reserve card to Foundation');
}
for (let col = 0; col < FREECELL_COLS; col++) {
if (!canStackOnTableau(fc, col, state)) continue;
const isEmpty = state.tableau[col].length === 0;
const prio = isEmpty ? 64 : 96;
pushMove(prio, src, { zone: 'tableau', index: col }, fc.id, isEmpty ? 'Move Reserve card to empty column' : 'Free Reserve cell onto Tableau');
}
}
for (let col = 0; col < FREECELL_COLS; col++) {
const pile = state.tableau[col] || [];
if (!pile.length) continue;
const top = pile[pile.length - 1];
const fIdx = SUITS.indexOf(top.suit);
if (canMoveToFoundation(top, fIdx, state)) {
let prio = 148 - top.rank * 2;
if (pile.length === 1) prio += 12;
pushMove(
prio,
{ zone: 'tableau', index: col, cardIndex: pile.length - 1 },
{ zone: 'foundation', index: fIdx },
top.id,
'Ascend card to Foundation'
);
}
for (let idx = 0; idx < pile.length; idx++) {
const slice = pile.slice(idx);
if (!isValidDraggableRun(slice, state, col)) continue;
const lead = slice[0];
const isBaseOfCol = idx === 0;
const exposesFoundation =
idx > 0 &&
canMoveToFoundation(pile[idx - 1], SUITS.indexOf(pile[idx - 1].suit), state);
for (let targetCol = 0; targetCol < FREECELL_COLS; targetCol++) {
if (targetCol === col) continue;
if (!canFreeCellSupermove(slice, targetCol, state, hasRelic)) continue;
if (!canStackOnTableau(lead, targetCol, state)) continue;
const targetEmpty = state.tableau[targetCol].length === 0;
if (isBaseOfCol && targetEmpty) continue;
const parentId = targetEmpty
? 'empty'
: state.tableau[targetCol][state.tableau[targetCol].length - 1].id;
const freshLink = !lead.scoredParents.includes(parentId);
let prio = 0;
let reason = 'Build descending sequence';
if (exposesFoundation) {
prio = 122;
reason = 'Expose card for Foundation';
} else if (isBaseOfCol && !targetEmpty) {
prio = 108;
reason = 'Clear an open Tableau column';
} else if (freshLink && !targetEmpty) {
prio = 86;
reason = 'Link descending stack';
} else if (freshLink && targetEmpty && slice.length > 1) {
prio = 68;
reason = 'Move ordered run to open column';
}
if (prio > 0) {
pushMove(
prio,
{ zone: 'tableau', index: col, cardIndex: idx },
{ zone: 'tableau', index: targetCol },
lead.id,
reason
);
}
}
}
if (pile.length > 1 && emptyFreeCount > 0 && canMoveToFreeCell([top], state)) {
const openIdx = freeCells.findIndex((c) => c === null);
const below = pile[pile.length - 2];
if (openIdx >= 0) {
if (canMoveToFoundation(below, SUITS.indexOf(below.suit), state)) {
pushMove(
114,
{ zone: 'tableau', index: col, cardIndex: pile.length - 1 },
{ zone: 'freeCell', index: openIdx },
top.id,
'Hold blocker in Reserve Cell to expose Foundation'
);
} else if (
emptyFreeCount >= 2 &&
pile.length >= 3 &&
canMoveToFoundation(pile[pile.length - 3], SUITS.indexOf(pile[pile.length - 3].suit), state)
) {
pushMove(
74,
{ zone: 'tableau', index: col, cardIndex: pile.length - 1 },
{ zone: 'freeCell', index: openIdx },
top.id,
'Hold card in Reserve Cell to uncover Foundation card'
);
} else {
let exposesTableauLink = false;
for (let targetCol = 0; targetCol < FREECELL_COLS; targetCol++) {
if (targetCol === col) continue;
const targetPile = state.tableau[targetCol] || [];
if (!targetPile.length) continue;
if (!canStackOnTableau(below, targetCol, state)) continue;
const parentId = targetPile[targetPile.length - 1].id;
if (!below.scoredParents.includes(parentId)) {
exposesTableauLink = true;
break;
}
}
if (exposesTableauLink && emptyFreeCount >= 2) {
pushMove(
56,
{ zone: 'tableau', index: col, cardIndex: pile.length - 1 },
{ zone: 'freeCell', index: openIdx },
top.id,
'Hold card in Reserve Cell to free sequence below'
);
}
}
}
}
}
candidates.sort((a, b) => b.priority - a.priority);
return candidates[0] || null;
}
export function hasFreeCellProductiveAction(state, helpers) {
if (!state || state.phase !== 'playing') return true;
if (findFreeCellBestHint(state, helpers)) return true;
const { getFreeCells, canMoveToFreeCell } = helpers;
const openCell = getFreeCells(state).some((c) => c === null);
if (openCell) {
for (let col = 0; col < FREECELL_COLS; col++) {
const pile = state.tableau?.[col] || [];
if (pile.length > 1 && canMoveToFreeCell([pile[pile.length - 1]], state)) {
return true;
}
}
}
return false;
}
