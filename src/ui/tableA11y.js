import { SUITS, ENCHANTMENTS } from '../engine/constants.js?v=0.99.6';
import { getFreeCells } from '../engine/gameEngine.js?v=0.99.6';
import { isPeakCardExposed } from '../engine/tripeaks.js?v=0.99.6';
import { isPyramidCardExposed } from '../engine/pyramid.js?v=0.99.6';
const SPOKEN_RANKS = {
1: 'Ace',
2: 'Two',
3: 'Three',
4: 'Four',
5: 'Five',
6: 'Six',
7: 'Seven',
8: 'Eight',
9: 'Nine',
10: 'Ten',
11: 'Jack',
12: 'Queen',
13: 'King',
};
const SPOKEN_SUITS = {
spades: 'spades',
hearts: 'hearts',
clubs: 'clubs',
diamonds: 'diamonds',
};
export function formatCardSpokenName(card, { includeEnchantment = false } = {}) {
if (!card) return 'card';
const rank = SPOKEN_RANKS[card.rank] || String(card.rank);
const suit = SPOKEN_SUITS[card.suit] || card.suit || '';
const base = `${rank} of ${suit}`.trim();
if (includeEnchantment && card.enchantment && ENCHANTMENTS[card.enchantment]?.name) {
return `${base}, ${ENCHANTMENTS[card.enchantment].name}`;
}
return base;
}
export function buildMoveAnnouncement(prevState, nextState, events = [], moveMeta = null) {
if (!nextState?.encounter) return '';
const score = Number(nextState.score || 0).toLocaleString();
const target = Number(nextState.encounter.targetScore || 0).toLocaleString();
const wardSuffix = `Ward Strength ${score} of ${target}.`;
if (events.some((e) => e.type === 'UNDO_PERFORMED')) {
return `Move rewound. ${wardSuffix}`;
}
if (events.some((e) => e.type === 'STOCK_RECYCLED')) {
const c = Number(nextState.candles || 0);
return `Stock redrawn. ${c} candle${c === 1 ? '' : 's'} remaining. ${wardSuffix}`;
}
if (events.some((e) => e.type === 'STOCK_DRAWN')) {
const topWaste = nextState.waste?.[nextState.waste.length - 1];
if (topWaste) {
return `Drew ${formatCardSpokenName(topWaste)} from stock. ${wardSuffix}`;
}
return `Drew from stock. ${wardSuffix}`;
}
const findCardById = (st, id) => {
if (!st || !id) return null;
for (const col of st.tableau || []) {
const f = col.find((c) => c.id === id);
if (f) return f;
}
for (const fPile of st.foundations || []) {
const f = fPile.find((c) => c.id === id);
if (f) return f;
}
for (const c of st.waste || []) if (c.id === id) return c;
for (const c of getFreeCells(st)) if (c && c.id === id) return c;
for (const c of st.peaks || []) if (c && c.id === id) return c;
for (const c of st.pyramid || []) if (c && c.id === id) return c;
return null;
};
const ascendEv = events.find((e) => e.type === 'FOUNDATION_ASCEND');
if (ascendEv) {
const card = findCardById(nextState, ascendEv.cardId) || findCardById(prevState, ascendEv.cardId);
const suitName = SPOKEN_SUITS[SUITS[ascendEv.foundationIndex]] || 'foundation';
return `${formatCardSpokenName(card)} to ${suitName} foundation. ${wardSuffix}`;
}
const peakEv = events.find((e) => e.type === 'PEAK_CLEARED');
if (peakEv) {
const card = findCardById(prevState, peakEv.cardId) || findCardById(nextState, peakEv.cardId);
return `${formatCardSpokenName(card)} cleared from the ridges. ${wardSuffix}`;
}
const pyrEv = events.find((e) => e.type === 'PYRAMID_CLEARED');
if (pyrEv) {
const card = findCardById(prevState, pyrEv.cardId) || findCardById(nextState, pyrEv.cardId);
return `${formatCardSpokenName(card)} cleared from the pyramid. ${wardSuffix}`;
}
const movedEv = events.find((e) => e.type === 'CARD_MOVED');
if (movedEv || moveMeta?.source) {
const src = moveMeta?.source;
const dst = moveMeta?.target;
let movedCard = movedEv?.cardId ? findCardById(nextState, movedEv.cardId) : null;
if (!movedCard && src && prevState) {
if (src.zone === 'tableau') movedCard = prevState.tableau?.[src.index]?.[src.cardIndex];
else if (src.zone === 'waste') movedCard = prevState.waste?.[prevState.waste.length - 1];
else if (src.zone === 'freeCell') movedCard = getFreeCells(prevState)[src.index || 0];
}
const cardLabel = formatCardSpokenName(movedCard);
if (dst?.zone === 'tableau') {
const prevDestCol = prevState?.tableau?.[dst.index] || [];
const landingCard = prevDestCol.length ? prevDestCol[prevDestCol.length - 1] : null;
if (landingCard) {
return `${cardLabel} to ${formatCardSpokenName(landingCard)}. ${wardSuffix}`;
}
return `${cardLabel} to empty column ${dst.index + 1}. ${wardSuffix}`;
}
if (dst?.zone === 'freeCell') {
return `${cardLabel} to reserve slot ${(dst.index || 0) + 1}. ${wardSuffix}`;
}
if (dst?.zone === 'foundation') {
const suitName = SPOKEN_SUITS[SUITS[dst.index]] || 'foundation';
return `${cardLabel} to ${suitName} foundation. ${wardSuffix}`;
}
return `${cardLabel} moved. ${wardSuffix}`;
}
return '';
}
export function computePortraitCardMetrics(w, h, topSlots = 7) {
const isCompact = w < 680;
const isPortraitPhone = isCompact && h >= w * 1.02;
if (!isPortraitPhone) {
return null;
}
const sidePad = w <= 420 ? 3 : 6;
const colGap = w <= 420 ? 2.5 : 4;
const topBarReserve = Math.max(62, Math.min(74, h * 0.084));
const bottomReserve = 108;
const usableW = Math.max(220, w - sidePad * 2);
let cardW = (usableW - colGap * (topSlots - 1)) / topSlots;
let cardH = cardW * 1.48;
const availH = Math.max(240, h - topBarReserve - bottomReserve);
const maxCardH = availH * 0.295;
if (cardH > maxCardH) {
cardH = maxCardH;
cardW = cardH / 1.48;
}
const totalBoardW = cardW * topSlots + colGap * (topSlots - 1);
const startX = Math.max(sidePad, (w - totalBoardW) * 0.5);
return {
isPortraitPhone: true,
portraitCandleStrip: true,
sidePad,
leftPad: startX,
colGap,
topBarReserve,
bottomReserve,
cardW,
cardH,
startX,
topRowY: topBarReserve,
tableauY: topBarReserve + cardH + Math.max(14, Math.min(26, availH * 0.036)),
};
}
export function computeLandscapePhoneMetrics(w, h, topSlots = 7) {
const isShortLandscape = h <= 500 && w > h;
if (!isShortLandscape) {
return null;
}
const leftHudGutter = Math.min(72, Math.max(66, Math.round(w * 0.085)));
const rightHudGutter = Math.min(60, Math.max(50, Math.round(w * 0.066)));
const candleRail = 26;
const leftPad = leftHudGutter + candleRail + 8;
const sidePad = rightHudGutter + 6;
const topBarReserve = 6;
const bottomReserve = 5;
const usableW = Math.min(920, Math.max(290, w - leftPad - sidePad));
const colGap = Math.max(5, Math.min(10, usableW * 0.014));
let cardW = (usableW - colGap * (topSlots - 1)) / topSlots;
let cardH = cardW * 1.41;
const availH = Math.max(170, h - topBarReserve - bottomReserve);
const maxCardH = availH * 0.295;
if (cardH > maxCardH) {
cardH = maxCardH;
cardW = cardH / 1.41;
}
const totalBoardW = cardW * topSlots + colGap * (topSlots - 1);
const startX = leftPad + Math.max(0, (w - leftPad - sidePad - totalBoardW) * 0.5);
return {
isLandscapePhone: true,
portraitCandleStrip: false,
leftHudGutter,
rightHudGutter,
sidePad,
leftPad,
colGap,
topBarReserve,
bottomReserve,
cardW,
cardH,
startX,
topRowY: topBarReserve,
tableauY: topBarReserve + cardH + Math.max(6, Math.min(10, availH * 0.025)),
};
}
export function buildA11yTableButtons(state, layout, getColCardY = null) {
if (!state || !layout || state.phase !== 'playing') return [];
const items = [];
const { cardW, cardH } = layout;
const mode = state.gameMode || 'klondike';
if (layout.stock && mode !== 'freecell' && mode !== 'yukon') {
const stockLen = state.stock?.length || 0;
const candles = state.candles || 0;
const label =
stockLen > 0
? `Stock pile, ${stockLen} card${stockLen === 1 ? '' : 's'}, ${candles} candle${candles === 1 ? '' : 's'} left. Press Enter to draw.`
: candles > 0
? `Empty stock pile, ${candles} candle${candles === 1 ? '' : 's'} left. Press Enter to redraw.`
: 'Empty stock pile, no candles remaining.';
items.push({
id: 'a11y-stock',
label,
x: layout.stock.x,
y: layout.stock.y,
w: cardW,
h: cardH,
row: 0,
col: 0,
zone: 'stock',
index: 0,
cardIndex: 0,
selectable: false,
action: 'stock',
});
}
if (layout.waste && mode !== 'freecell' && mode !== 'spider' && mode !== 'yukon') {
const topWaste = state.waste?.length ? state.waste[state.waste.length - 1] : null;
items.push({
id: 'a11y-waste',
label: topWaste
? `${formatCardSpokenName(topWaste, { includeEnchantment: true })}, waste pile, top card`
: 'Waste pile, empty',
x: layout.waste.x,
y: layout.waste.y,
w: cardW,
h: cardH,
row: 0,
col: 1,
zone: 'waste',
index: 0,
cardIndex: Math.max(0, (state.waste?.length || 1) - 1),
cardId: topWaste?.id || null,
selectable: Boolean(topWaste && mode !== 'tripeaks'),
action: 'card',
});
}
const freeCells = getFreeCells(state);
const fcSockets = layout.freeCells || [];
for (let i = 0; i < freeCells.length && i < fcSockets.length; i++) {
const fc = freeCells[i];
const sock = fcSockets[i];
items.push({
id: `a11y-fc-${i}`,
label: fc
? `${formatCardSpokenName(fc, { includeEnchantment: true })}, reserve slot ${i + 1}`
: `Reserve slot ${i + 1}, empty`,
x: sock.x,
y: sock.y,
w: cardW,
h: cardH,
row: 0,
col: 2 + i,
zone: 'freeCell',
index: i,
cardIndex: 0,
cardId: fc?.id || null,
selectable: Boolean(fc),
action: 'card',
});
}
if (Array.isArray(layout.foundations) && layout.foundations.length > 0) {
for (let f = 0; f < layout.foundations.length; f++) {
const sock = layout.foundations[f];
const pile = state.foundations?.[f] || [];
const top = pile.length ? pile[pile.length - 1] : null;
const suitName = SPOKEN_SUITS[SUITS[f]] || `foundation ${f + 1}`;
items.push({
id: `a11y-found-${f}`,
label: top
? `${formatCardSpokenName(top)}, ${suitName} foundation`
: `${suitName} foundation, empty`,
x: sock.x,
y: sock.y,
w: cardW,
h: cardH,
row: 0,
col: 4 + f,
zone: 'foundation',
index: f,
cardIndex: Math.max(0, pile.length - 1),
cardId: top?.id || null,
selectable: Boolean(top && mode !== 'spider'),
action: 'card',
});
}
}
if (mode === 'tripeaks' && Array.isArray(layout.peaks)) {
for (let i = 0; i < layout.peaks.length; i++) {
const c = state.peaks?.[i];
if (!c || !c.faceUp || !isPeakCardExposed(state.peaks, i)) continue;
const pos = layout.peaks[i];
items.push({
id: `a11y-peak-${i}`,
label: `${formatCardSpokenName(c, { includeEnchantment: true })}, ridge card ${i + 1}`,
x: pos.x,
y: pos.y,
w: cardW,
h: cardH,
row: 1 + pos.row,
col: i,
zone: 'peak',
index: i,
cardIndex: 0,
cardId: c.id,
selectable: true,
action: 'card',
});
}
return items;
}
if (mode === 'pyramid' && Array.isArray(layout.pyramid)) {
for (let i = 0; i < layout.pyramid.length; i++) {
const c = state.pyramid?.[i];
if (!c || !isPyramidCardExposed(state.pyramid, i)) continue;
const pos = layout.pyramid[i];
items.push({
id: `a11y-pyr-${i}`,
label: `${formatCardSpokenName(c, { includeEnchantment: true })}, pyramid row ${pos.row + 1}`,
x: pos.x,
y: pos.y,
w: cardW,
h: cardH,
row: 1 + pos.row,
col: i,
zone: 'pyramid',
index: i,
cardIndex: 0,
cardId: c.id,
selectable: true,
action: 'card',
});
}
return items;
}
const tabSockets = layout.tableau || [];
for (let colIdx = 0; colIdx < tabSockets.length; colIdx++) {
const col = state.tableau?.[colIdx] || [];
const sock = tabSockets[colIdx];
if (col.length === 0) {
items.push({
id: `a11y-col-${colIdx}-empty`,
label: `Column ${colIdx + 1}, empty`,
x: sock.x,
y: sock.y,
w: cardW,
h: cardH,
row: 1,
col: colIdx,
zone: 'tableau',
index: colIdx,
cardIndex: 0,
selectable: false,
action: 'card',
});
continue;
}
let faceUpStep = 0;
for (let ci = 0; ci < col.length; ci++) {
const c = col[ci];
if (!c.faceUp) continue;
const isTop = ci === col.length - 1;
const cy =
typeof getColCardY === 'function'
? getColCardY(colIdx, ci)
: sock.y + ci * Math.min(26, cardH * 0.24);
const nextY =
!isTop && typeof getColCardY === 'function'
? getColCardY(colIdx, ci + 1)
: cy + cardH;
const hitH = isTop ? cardH : Math.max(22, nextY - cy);
const posDesc = isTop ? 'top card' : `card ${ci + 1} of ${col.length}`;
items.push({
id: `a11y-col-${colIdx}-c-${ci}`,
label: `${formatCardSpokenName(c, { includeEnchantment: true })}, column ${colIdx + 1}, ${posDesc}`,
x: sock.x,
y: cy,
w: cardW,
h: hitH,
row: 1 + faceUpStep,
col: colIdx,
zone: 'tableau',
index: colIdx,
cardIndex: ci,
cardId: c.id,
isTopCard: isTop,
selectable: true,
action: 'card',
});
faceUpStep += 1;
}
}
return items;
}
