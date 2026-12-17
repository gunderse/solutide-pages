import { SUITS, SUIT_META, STARTER_DECKS } from '../engine/constants.js?v=0.49.0';
import { TRIPEAKS_NODES, TRIPEAKS_PEAK_INDICES } from '../engine/tripeaks.js?v=0.49.0';
import { PYRAMID_NODES } from '../engine/pyramid.js?v=0.49.0';
import { CardRenderer, roundRectPath, drawSuitPip } from './cardRenderer.js?v=0.49.0';
const BEAT_ACTUAL_END = 2.45;
const BEAT_REWIND_END = 3.1;
const BEAT_TOTAL = 6.2;
function easeOutCubic(t) {
const c = Math.max(0, Math.min(1, t));
return 1 - Math.pow(1 - c, 3);
}
function easeInOutQuad(t) {
const c = Math.max(0, Math.min(1, t));
return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}
export class ReplayTheater {
constructor(canvas, assets, callbacks = {}) {
this.canvas = canvas;
this.ctx = canvas.getContext('2d');
this.assets = assets;
this.cb = callbacks;
this.cardRenderer = new CardRenderer(assets);
this.mistake = null;
this.suitTheme = 'medieval';
this.playing = true;
this.speed = 1.0;
this.t = 0;
this.lastBeat = '';
this.rafId = null;
this.lastNow = 0;
this.sparks = [];
this.dpr = Math.min(window.devicePixelRatio || 1, 2);
this.width = 840;
this.height = 450;
}
resize() {
if (!this.canvas) return;
const rect = this.canvas.getBoundingClientRect();
const w = Math.max(320, Math.round(rect.width || 840));
const h = Math.max(220, Math.round(rect.height || 450));
this.dpr = Math.min(window.devicePixelRatio || 1, 2);
this.width = w;
this.height = h;
this.canvas.width = Math.round(w * this.dpr);
this.canvas.height = Math.round(h * this.dpr);
}
loadMistake(mistake, suitTheme = 'medieval') {
this.mistake = mistake;
this.suitTheme = suitTheme || 'medieval';
this.cardRenderer.setSuitTheme(this.suitTheme);
this.cardRenderer.setDeckStyle(STARTER_DECKS[mistake?.snapshot?.starterDeckId || 'wayfarer']);
this.t = 0;
this.lastBeat = '';
this.sparks = [];
this.resize();
this.renderFrame();
}
setPlaying(flag) {
this.playing = Boolean(flag);
if (this.playing && !this.rafId) {
this.start();
}
}
setSpeed(mult) {
this.speed = mult;
}
start() {
if (this.rafId) cancelAnimationFrame(this.rafId);
this.lastNow = performance.now();
const loop = (now) => {
const dt = Math.min(0.05, (now - this.lastNow) / 1000);
this.lastNow = now;
if (this.mistake) {
if (this.playing) {
this.t += dt * this.speed;
if (this.t >= BEAT_TOTAL) {
this.t = 0;
this.lastBeat = '';
this.sparks = [];
this.cb.onCycleComplete?.();
}
}
this.updateSparks(dt);
this.emitBeatCallbacks();
this.renderFrame();
}
this.rafId = requestAnimationFrame(loop);
};
this.rafId = requestAnimationFrame(loop);
}
stop() {
if (this.rafId) {
cancelAnimationFrame(this.rafId);
this.rafId = null;
}
}
emitBeatCallbacks() {
let beat = 'actual';
if (this.t >= BEAT_REWIND_END) beat = 'optimal';
else if (this.t >= BEAT_ACTUAL_END) beat = 'rewind';
if (beat !== this.lastBeat) {
this.lastBeat = beat;
this.cb.onBeatSound?.(beat);
}
this.cb.onPhaseChange?.(beat, Math.min(1, this.t / BEAT_TOTAL));
}
spawnSparks(x, y, color, count = 16) {
for (let i = 0; i < count; i++) {
const a = Math.random() * Math.PI * 2;
const spd = 30 + Math.random() * 110;
this.sparks.push({
x,
y,
vx: Math.cos(a) * spd,
vy: Math.sin(a) * spd - 26,
size: 1.8 + Math.random() * 2.6,
color,
life: 0.45 + Math.random() * 0.4,
maxLife: 0.85,
});
}
}
updateSparks(dt) {
for (let i = this.sparks.length - 1; i >= 0; i--) {
const p = this.sparks[i];
p.x += p.vx * dt;
p.y += p.vy * dt;
p.vy += 140 * dt;
p.life -= dt;
if (p.life <= 0) this.sparks.splice(i, 1);
}
}
computeLayout(snap) {
const w = this.width;
const h = this.height;
if (snap?.gameMode === 'freecell') {
const padX = Math.max(14, w * 0.035);
const topY = Math.max(36, h * 0.1);
const usableW = w - padX * 2;
const gap = Math.max(4, usableW * 0.012);
const centerSplit = 10;
let cardW = (usableW - gap * 7 - centerSplit) / 8;
let cardH = cardW * 1.38;
const maxCardH = (h - topY - 18) * 0.28;
if (cardH > maxCardH) {
cardH = maxCardH;
cardW = cardH / 1.38;
}
const totalW = cardW * 8 + gap * 7 + centerSplit;
const startX = (w - totalW) * 0.5;
const colX = (i) => startX + i * (cardW + gap) + (i >= 4 ? centerSplit : 0);
const tableauY = topY + cardH + Math.max(14, h * 0.04);
const freeCells = [];
for (let i = 0; i < 4; i++) freeCells.push({ x: colX(i), y: topY });
const foundations = [];
for (let i = 0; i < 4; i++) foundations.push({ x: colX(4 + i), y: topY });
const tableau = [];
for (let i = 0; i < 8; i++) tableau.push({ x: colX(i), y: tableauY });
return {
mode: 'freecell',
cardW,
cardH,
topY,
tableauY,
bottomLimit: h - 14,
stock: freeCells[0],
waste: freeCells[1],
freeCells,
foundations,
tableau,
};
}
if (snap?.gameMode === 'pyramid') {
const padX = Math.max(14, w * 0.035);
const topY = Math.max(28, h * 0.07);
const usableW = w - padX * 2;
const usableH = Math.max(180, h - topY - 38);
const gapX = Math.max(3, Math.min(7, usableW * 0.008));
const dockGapY = Math.max(10, h * 0.024);
const rowStepRatio = 0.34;
let cardW = (usableW - gapX * 6) / 7;
let cardH = cardW * 1.38;
const maxCardH = (usableH - dockGapY) / (6 * rowStepRatio + 2.02);
if (cardH > maxCardH) {
cardH = maxCardH;
cardW = cardH / 1.38;
}
const pitch = cardW + gapX;
const rowStep = cardH * rowStepRatio;
const pyramid = PYRAMID_NODES.map((node) => {
const rowCount = node.row + 1;
const rowW = rowCount * cardW + (rowCount - 1) * gapX;
const startX = (w - rowW) * 0.5;
return {
x: startX + node.col * pitch,
y: topY + node.row * rowStep,
row: node.row,
};
});
const dockY = topY + 6 * rowStep + cardH + dockGapY;
const parkCap = (snap.freeCells || []).length;
const dockGap = Math.max(8, cardW * 0.18);
const dockSlots = 3 + parkCap;
const dockW = dockSlots * cardW + (dockSlots - 1) * dockGap;
const dockStart = (w - dockW) * 0.5;
const stock = { x: dockStart, y: dockY };
const waste = { x: dockStart + cardW + dockGap, y: dockY };
const discard = { x: dockStart + 2 * (cardW + dockGap), y: dockY };
const freeCells = [];
for (let i = 0; i < Math.max(1, parkCap); i++) {
freeCells.push({ x: dockStart + (3 + i) * (cardW + dockGap), y: dockY });
}
return {
mode: 'pyramid',
cardW,
cardH,
topY,
tableauY: dockY,
bottomLimit: h - 14,
pyramid,
discard,
stock,
waste,
freeCells,
foundations: [],
tableau: [],
};
}
if (snap?.gameMode === 'tripeaks') {
const padX = Math.max(14, w * 0.035);
const topY = Math.max(36, h * 0.09);
const usableW = w - padX * 2;
const usableH = Math.max(180, h - topY - 40);
const gapX = Math.max(2, Math.min(5, usableW * 0.005));
const dockGapY = Math.max(12, h * 0.032);
let cardW = (usableW - gapX * 9) / 10;
let cardH = cardW * 1.38;
const maxCardH = (usableH - dockGapY) / 3.45;
if (cardH > maxCardH) {
cardH = maxCardH;
cardW = cardH / 1.38;
}
const pitch = cardW + gapX;
const totalPeaksW = cardW * 10 + gapX * 9;
const startX = (w - totalPeaksW) * 0.5;
const rowStep = cardH * 0.48;
const peaks = TRIPEAKS_NODES.map((node) => ({
x: startX + node.u * 0.5 * pitch,
y: topY + node.row * rowStep,
row: node.row,
}));
const dockY = topY + 3 * rowStep + cardH + dockGapY;
const parkCap = (snap.freeCells || []).length;
const dockGap = Math.max(8, cardW * 0.18);
const dockSlots = 2 + parkCap;
const dockW = dockSlots * cardW + (dockSlots - 1) * dockGap;
const dockStart = (w - dockW) * 0.5;
const stock = { x: dockStart, y: dockY };
const waste = { x: dockStart + cardW + dockGap, y: dockY };
const freeCells = [];
for (let i = 0; i < Math.max(1, parkCap); i++) {
freeCells.push({ x: dockStart + (2 + i) * (cardW + dockGap), y: dockY });
}
return {
mode: 'tripeaks',
cardW,
cardH,
topY,
tableauY: dockY,
bottomLimit: h - 14,
peaks,
stock,
waste,
freeCells,
foundations: [],
tableau: [],
};
}
const padX = Math.max(18, w * 0.045);
const topY = Math.max(44, h * 0.115);
const usableW = w - padX * 2;
const parkCap = (snap.freeCells || []).length;
const topSlots = parkCap >= 2 ? 8 : 7;
const gap = Math.max(6, usableW * 0.018);
let cardW = (usableW - gap * (topSlots - 1)) / topSlots;
let cardH = cardW * 1.38;
const maxCardH = (h - topY - 18) * 0.30;
if (cardH > maxCardH) {
cardH = maxCardH;
cardW = cardH / 1.38;
}
const total7W = cardW * 7 + gap * 6;
const startX = (w - total7W) * 0.5;
const colX = (i) => startX + i * (cardW + gap);
const tableauY = topY + cardH + Math.max(14, h * 0.042);
const tableau = [];
for (let i = 0; i < 7; i++) tableau.push({ x: colX(i), y: tableauY });
let stock = { x: colX(0), y: topY };
let waste = { x: colX(1), y: topY };
let freeCells = [{ x: colX(2), y: topY }];
const foundations = [];
if (parkCap >= 2) {
const topGap = Math.max(5, Math.min(gap, (usableW - cardW * 8) / 7));
const topTotal = cardW * 8 + topGap * 7;
const topStart = (w - topTotal) * 0.5;
const tx = (i) => topStart + i * (cardW + topGap);
stock = { x: tx(0), y: topY };
waste = { x: tx(1), y: topY };
freeCells = [
{ x: tx(2), y: topY },
{ x: tx(3), y: topY },
];
for (let i = 0; i < 4; i++) foundations.push({ x: tx(4 + i), y: topY });
} else {
for (let i = 0; i < 4; i++) foundations.push({ x: colX(3 + i), y: topY });
}
return {
cardW,
cardH,
topY,
tableauY,
bottomLimit: h - 14,
stock,
waste,
freeCells,
foundations,
tableau,
};
}
getColOffsets(col, layout) {
if (!col || col.length <= 1) return [0];
const maxDown = Math.max(7, layout.cardH * 0.14);
const maxUp = Math.max(17, layout.cardH * 0.28);
let needed = 0;
for (let i = 0; i < col.length - 1; i++) {
needed += col[i].faceUp ? maxUp : maxDown;
}
const avail = Math.max(42, layout.bottomLimit - layout.tableauY - layout.cardH);
const compress = needed > avail ? avail / needed : 1;
const out = [0];
let acc = 0;
for (let i = 0; i < col.length - 1; i++) {
acc += (col[i].faceUp ? maxUp : maxDown) * compress;
out.push(acc);
}
return out;
}
getAnchorPos(zoneRef, snap, layout, isDestination = false) {
if (!zoneRef) return { x: layout.stock.x, y: layout.stock.y };
if (zoneRef.zone === 'pyramid') {
return layout.pyramid?.[zoneRef.index || 0] || { x: layout.stock.x, y: layout.stock.y };
}
if (zoneRef.zone === 'discard') {
return layout.discard || { x: layout.waste.x, y: layout.waste.y };
}
if (zoneRef.zone === 'peak') {
return layout.peaks?.[zoneRef.index || 0] || { x: layout.stock.x, y: layout.stock.y };
}
if (zoneRef.zone === 'stock') return { x: layout.stock.x, y: layout.stock.y };
if (zoneRef.zone === 'waste') return { x: layout.waste.x, y: layout.waste.y };
if (zoneRef.zone === 'freeCell') {
return layout.freeCells[zoneRef.index || 0] || layout.freeCells[0];
}
if (zoneRef.zone === 'foundation') {
return layout.foundations[zoneRef.index || 0] || layout.foundations[0];
}
if (zoneRef.zone === 'tableau') {
const col = snap.tableau[zoneRef.index] || [];
const offsets = this.getColOffsets(col, layout);
if (isDestination) {
if (zoneRef.insertAtBase || col.length === 0) {
return { x: layout.tableau[zoneRef.index].x, y: layout.tableau[zoneRef.index].y };
}
const extraY = Math.min(layout.cardH * 0.25, 22);
return {
x: layout.tableau[zoneRef.index].x,
y: layout.tableau[zoneRef.index].y + offsets[col.length - 1] + extraY,
};
}
const idx = Math.max(0, Math.min(col.length - 1, zoneRef.cardIndex ?? col.length - 1));
return {
x: layout.tableau[zoneRef.index].x,
y: layout.tableau[zoneRef.index].y + (offsets[idx] || 0),
};
}
return { x: layout.stock.x, y: layout.stock.y };
}
getMovingSlice(zoneRef, snap) {
if (!zoneRef) return [];
if (zoneRef.zone === 'pyramid') {
const c = snap.pyramid?.[zoneRef.index];
return c ? [c] : [];
}
if (zoneRef.zone === 'peak') {
const c = snap.peaks?.[zoneRef.index];
return c ? [c] : [];
}
if (zoneRef.zone === 'stock') {
return snap.stock.length ? [snap.stock[snap.stock.length - 1]] : [];
}
if (zoneRef.zone === 'waste') {
return snap.waste.length ? [snap.waste[snap.waste.length - 1]] : [];
}
if (zoneRef.zone === 'freeCell') {
const c = snap.freeCells?.[zoneRef.index || 0];
return c ? [c] : [];
}
if (zoneRef.zone === 'tableau') {
const col = snap.tableau[zoneRef.index] || [];
const idx = Math.max(0, Math.min(col.length - 1, zoneRef.cardIndex ?? col.length - 1));
return col.slice(idx);
}
return [];
}
renderFrame() {
const ctx = this.ctx;
const snap = this.mistake?.snapshot;
if (!ctx || !snap) return;
const layout = this.computeLayout(snap);
const { width: w, height: h } = this;
ctx.save();
ctx.scale(this.dpr, this.dpr);
const bg = ctx.createRadialGradient(w * 0.5, h * 0.25, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
bg.addColorStop(0, '#224938');
bg.addColorStop(0.55, '#153125');
bg.addColorStop(1, '#0b1913');
ctx.fillStyle = bg;
ctx.fillRect(0, 0, w, h);
if (this.assets?.tabletop && this.assets.tabletop.complete && this.assets.tabletop.naturalWidth > 0) {
const img = this.assets.tabletop;
const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
const dw = img.naturalWidth * scale;
const dh = img.naturalHeight * scale;
ctx.globalAlpha = 0.65;
ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
ctx.globalAlpha = 1;
}
const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.22, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
vig.addColorStop(1, 'rgba(6, 3, 2, 0.45)');
ctx.fillStyle = vig;
ctx.fillRect(0, 0, w, h);
this.drawSockets(ctx, snap, layout);
const t = this.t;
const isActualBeat = t < BEAT_ACTUAL_END;
const isRewindBeat = t >= BEAT_ACTUAL_END && t < BEAT_REWIND_END;
const isOptimalBeat = t >= BEAT_REWIND_END;
const actual = this.mistake.actualAction;
const best = this.mistake.bestMove;
let animCards = [];
let animFrom = null;
let animTo = null;
let animProgress = 0;
let animColor = '#e85d56';
let flipHiddenId = null;
let flipHiddenProgress = 0;
let isRecycleFlash = false;
if (isActualBeat || isRewindBeat) {
const rawP = isActualBeat
? easeOutCubic((t - 0.35) / 0.95)
: 1 - easeInOutQuad((t - BEAT_ACTUAL_END) / (BEAT_REWIND_END - BEAT_ACTUAL_END));
animProgress = Math.max(0, Math.min(1, rawP));
animColor = isRewindBeat ? '#f5c04e' : '#f25c54';
if (actual.kind === 'stock_recycle') {
isRecycleFlash = isActualBeat;
animFrom = { x: layout.waste.x, y: layout.waste.y };
animTo = { x: layout.stock.x, y: layout.stock.y };
animCards = snap.waste.length ? [snap.waste[snap.waste.length - 1]] : [];
} else {
animCards = this.getMovingSlice(actual.source, snap);
animFrom = this.getAnchorPos(actual.source, snap, layout, false);
animTo = this.getAnchorPos(actual.target, snap, layout, true);
}
} else if (isOptimalBeat) {
const optT = t - BEAT_REWIND_END;
animProgress = easeOutCubic((optT - 0.45) / 1.05);
animColor = '#5ce6a0';
animCards = this.getMovingSlice(best.source, snap);
animFrom = this.getAnchorPos(best.source, snap, layout, false);
animTo = this.getAnchorPos(best.target, snap, layout, true);
if (best.uncoversHidden && best.revealedCardId && optT > 0.65) {
flipHiddenId = best.revealedCardId;
flipHiddenProgress = Math.min(1, (optT - 0.65) / 0.42);
}
if (optT > 1.42 && optT < 1.52 && this.sparks.length < 10) {
this.spawnSparks(animTo.x + layout.cardW * 0.5, animTo.y + layout.cardH * 0.4, '#ffe182', 22);
}
}
const movingIds = new Set(animCards.map((c) => c.id));
const ouroborosActive = (snap.relics || []).includes('ouroboros_signet');
if (snap.stock.length > 0) {
const topStock = snap.stock[snap.stock.length - 1];
if (!movingIds.has(topStock.id) || snap.stock.length > 1) {
const displayCard = movingIds.has(topStock.id) ? snap.stock[snap.stock.length - 2] : topStock;
this.cardRenderer.drawCard(ctx, displayCard, layout.stock.x, layout.stock.y, layout.cardW, layout.cardH, this.dpr, {
faceUpOverride: false,
time: t,
});
}
}
const wLen = snap.waste.length;
for (let i = Math.max(0, wLen - 2); i < wLen; i++) {
const wc = snap.waste[i];
if (movingIds.has(wc.id)) continue;
const highlight =
isActualBeat && best.source?.zone === 'waste' && i === wLen - 1 ? '#ffe182' : null;
this.cardRenderer.drawCard(ctx, wc, layout.waste.x, layout.waste.y, layout.cardW, layout.cardH, this.dpr, {
time: t,
highlightColor: highlight,
ouroborosActive,
});
}
(snap.freeCells || []).forEach((fc, idx) => {
if (!fc || movingIds.has(fc.id)) return;
const pos = layout.freeCells[idx] || layout.freeCells[0];
this.cardRenderer.drawCard(ctx, fc, pos.x, pos.y, layout.cardW, layout.cardH, this.dpr, {
time: t,
ouroborosActive,
});
});
if (snap.gameMode === 'pyramid') {
const pyr = snap.pyramid || [];
for (let i = 0; i < pyr.length; i++) {
const c = pyr[i];
const pos = layout.pyramid?.[i];
if (!c || !pos || movingIds.has(c.id)) continue;
this.cardRenderer.drawCard(ctx, c, pos.x, pos.y, layout.cardW, layout.cardH, this.dpr, {
time: t,
ouroborosActive,
});
}
} else if (snap.gameMode === 'tripeaks') {
const peaks = snap.peaks || [];
for (let i = 0; i < peaks.length; i++) {
const c = peaks[i];
const pos = layout.peaks?.[i];
if (!c || !pos || movingIds.has(c.id)) continue;
const isFlipping = flipHiddenId === c.id && flipHiddenProgress > 0;
const flipScaleX = isFlipping ? Math.max(0.06, Math.abs(Math.cos(flipHiddenProgress * Math.PI))) : 1;
const faceOverride = isFlipping ? flipHiddenProgress >= 0.5 : null;
const glow = isFlipping && flipHiddenProgress >= 0.5 ? '#ffe385' : null;
this.cardRenderer.drawCard(ctx, c, pos.x, pos.y, layout.cardW, layout.cardH, this.dpr, {
time: t,
scaleX: flipScaleX,
faceUpOverride: faceOverride,
highlightColor: glow,
ouroborosActive,
});
}
} else {
for (let f = 0; f < 4; f++) {
const pile = snap.foundations[f] || [];
if (!pile.length) continue;
const top = pile[pile.length - 1];
this.cardRenderer.drawCard(
ctx,
top,
layout.foundations[f].x,
layout.foundations[f].y,
layout.cardW,
layout.cardH,
this.dpr,
{ time: t, ouroborosActive }
);
}
const colCount = snap.gameMode === 'freecell' ? 8 : 7;
for (let col = 0; col < colCount; col++) {
const pile = snap.tableau[col] || [];
const offsets = this.getColOffsets(pile, layout);
for (let i = 0; i < pile.length; i++) {
const c = pile[i];
if (movingIds.has(c.id)) continue;
const isFlipping = flipHiddenId === c.id && flipHiddenProgress > 0;
const flipScaleX = isFlipping ? Math.max(0.06, Math.abs(Math.cos(flipHiddenProgress * Math.PI))) : 1;
const faceOverride = isFlipping ? flipHiddenProgress >= 0.5 : null;
const glow = isFlipping && flipHiddenProgress >= 0.5 ? '#ffe385' : null;
this.cardRenderer.drawCard(
ctx,
c,
layout.tableau[col].x,
layout.tableau[col].y + offsets[i],
layout.cardW,
layout.cardH,
this.dpr,
{
time: t,
scaleX: flipScaleX,
faceUpOverride: faceOverride,
highlightColor: glow,
ouroborosActive,
}
);
}
}
}
if (animFrom && animTo) {
this.drawArcAndTarget(ctx, animFrom, animTo, layout, animColor, isOptimalBeat);
}
if (animCards.length > 0 && animFrom && animTo) {
const liftArc = Math.sin(animProgress * Math.PI) * 28;
const cx = animFrom.x + (animTo.x - animFrom.x) * animProgress;
const cy = animFrom.y + (animTo.y - animFrom.y) * animProgress - liftArc;
const rot = Math.sin(animProgress * Math.PI) * (animTo.x >= animFrom.x ? 0.07 : -0.07);
const isStockFlip = actual.kind === 'stock_draw' && (isActualBeat || isRewindBeat);
const flipScale = isStockFlip ? Math.max(0.08, Math.abs(Math.cos(animProgress * Math.PI))) : 1;
animCards.forEach((card, idx) => {
const faceUpOver = isStockFlip ? animProgress >= 0.5 : true;
this.cardRenderer.drawCard(
ctx,
card,
cx,
cy + idx * (layout.cardH * 0.24),
layout.cardW,
layout.cardH,
this.dpr,
{
time: t,
rotation: rot,
scale: 1 + Math.sin(animProgress * Math.PI) * 0.06,
scaleX: flipScale,
faceUpOverride: faceUpOver,
lift: Math.sin(animProgress * Math.PI) * 0.9,
highlightColor: animColor,
ouroborosActive,
}
);
});
}
if (isActualBeat && t > 0.55) {
const msg = isRecycleFlash
? `✕ BURNED A CANDLE · ${best.label} WAS OPEN!`
: `✕ ${actual.label.toUpperCase()}`;
this.drawCalloutBanner(ctx, w * 0.5, h - 24, msg, '#ffd2cc', '#7a191c', '#f26a63');
} else if (isRewindBeat) {
this.drawCalloutBanner(ctx, w * 0.5, h * 0.5, '⏪  REWINDING TURN…', '#fff2c4', '#4d3012', '#f5c04e');
} else if (isOptimalBeat && t - BEAT_REWIND_END > 0.7) {
const bonusTag = best.uncoversHidden
? ' · UNCOVERS HIDDEN CARD!'
: best.ruleLabel
? ` · ${best.ruleLabel}`
: ` · ${best.reason.toUpperCase()}`;
this.drawCalloutBanner(
ctx,
w * 0.5,
h - 24,
`✦ OPTIMAL: ${best.label}${bonusTag}`,
'#eafff3',
'#154d33',
'#5ce6a0'
);
}
for (const p of this.sparks) {
const a = Math.max(0, Math.min(1, p.life / p.maxLife));
ctx.globalAlpha = a;
ctx.fillStyle = p.color;
ctx.beginPath();
ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
ctx.fill();
}
ctx.globalAlpha = 1;
ctx.restore();
}
drawSockets(ctx, snap, layout) {
const { cardW, cardH } = layout;
const drawSlot = (x, y, label = '', suit = null) => {
ctx.save();
roundRectPath(ctx, x, y, cardW, cardH, cardW * 0.085);
ctx.fillStyle = 'rgba(8, 18, 14, 0.36)';
ctx.fill();
ctx.strokeStyle = 'rgba(206, 174, 114, 0.34)';
ctx.lineWidth = 1.2;
ctx.stroke();
if (suit) {
const meta = SUIT_META[suit];
drawSuitPip(
ctx,
suit,
x + cardW * 0.5,
y + cardH * 0.5,
cardW * 0.32,
meta.color === 'red' ? 'rgba(220, 120, 100, 0.3)' : 'rgba(225, 212, 180, 0.25)',
this.suitTheme
);
}
if (label) {
ctx.fillStyle = 'rgba(232, 206, 152, 0.52)';
ctx.font = `600 ${Math.max(8, Math.round(cardW * 0.13))}px "IM Fell English SC", Georgia, serif`;
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillText(label, x + cardW * 0.5, y + cardH * 0.5);
}
ctx.restore();
};
if (snap.gameMode === 'freecell') {
for (let i = 0; i < 4; i++) {
const pos = layout.freeCells[i];
if (pos) drawSlot(pos.x, pos.y, `CELL ${i + 1}`);
}
for (let f = 0; f < 4; f++) {
drawSlot(layout.foundations[f].x, layout.foundations[f].y, '', SUITS[f]);
}
for (let c = 0; c < 8; c++) {
drawSlot(layout.tableau[c].x, layout.tableau[c].y, snap.tableau[c]?.length ? '' : 'ANY');
}
return;
}
drawSlot(
layout.stock.x,
layout.stock.y,
snap.stock.length ? '' : snap.gameMode === 'yukon' ? 'VAULT' : snap.gameMode === 'spider' ? 'LOOM' : 'STOCK'
);
if (snap.gameMode !== 'spider' && snap.gameMode !== 'yukon') {
drawSlot(layout.waste.x, layout.waste.y, '');
}
(snap.freeCells || []).forEach((_, idx) => {
const pos = layout.freeCells[idx];
if (pos) drawSlot(pos.x, pos.y, 'PARK');
});
if (snap.gameMode === 'pyramid') {
if (layout.pyramid?.[0]) drawSlot(layout.pyramid[0].x, layout.pyramid[0].y, '♛');
if (layout.discard) drawSlot(layout.discard.x, layout.discard.y, '13');
return;
}
if (snap.gameMode === 'tripeaks') {
for (const crownIdx of TRIPEAKS_PEAK_INDICES) {
const pos = layout.peaks?.[crownIdx];
if (pos) drawSlot(pos.x, pos.y, '♛');
}
return;
}
for (let f = 0; f < 4; f++) {
if (snap.gameMode === 'spider') {
drawSlot(layout.foundations[f].x, layout.foundations[f].y, 'K→A');
} else {
drawSlot(layout.foundations[f].x, layout.foundations[f].y, '', SUITS[f]);
}
}
for (let c = 0; c < 7; c++) {
drawSlot(layout.tableau[c].x, layout.tableau[c].y, snap.tableau[c]?.length ? '' : 'K');
}
}
drawArcAndTarget(ctx, from, to, layout, color, isOptimal) {
const { cardW, cardH } = layout;
ctx.save();
roundRectPath(ctx, to.x - 3, to.y - 3, cardW + 6, cardH + 6, cardW * 0.095);
ctx.strokeStyle = color;
ctx.lineWidth = isOptimal ? 3 : 2.2;
ctx.setLineDash([7, 4]);
ctx.shadowColor = color;
ctx.shadowBlur = 14;
ctx.stroke();
ctx.setLineDash([]);
const sx = from.x + cardW * 0.5;
const sy = from.y + cardH * 0.35;
const dx = to.x + cardW * 0.5;
const dy = to.y + cardH * 0.35;
const mx = (sx + dx) * 0.5;
const my = Math.min(sy, dy) - Math.max(28, Math.hypot(dx - sx, dy - sy) * 0.22);
ctx.beginPath();
ctx.moveTo(sx, sy);
ctx.quadraticCurveTo(mx, my, dx, dy);
ctx.strokeStyle = color;
ctx.lineWidth = isOptimal ? 3 : 2.2;
ctx.stroke();
const angle = Math.atan2(dy - my, dx - mx);
const head = 10;
ctx.fillStyle = color;
ctx.beginPath();
ctx.moveTo(dx, dy);
ctx.lineTo(dx - head * Math.cos(angle - 0.45), dy - head * Math.sin(angle - 0.45));
ctx.lineTo(dx - head * Math.cos(angle + 0.45), dy - head * Math.sin(angle + 0.45));
ctx.closePath();
ctx.fill();
ctx.restore();
}
drawCalloutBanner(ctx, cx, cy, text, fg, bg, border) {
ctx.save();
ctx.font = '700 12px "IM Fell English SC", Georgia, serif';
const textW = ctx.measureText(text).width;
const padX = 16;
const bw = Math.min(this.width - 24, textW + padX * 2);
const bh = 28;
roundRectPath(ctx, cx - bw * 0.5, cy - bh * 0.5, bw, bh, 14);
ctx.fillStyle = bg;
ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
ctx.shadowBlur = 12;
ctx.fill();
ctx.shadowBlur = 0;
ctx.strokeStyle = border;
ctx.lineWidth = 1.6;
ctx.stroke();
ctx.fillStyle = fg;
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillText(text, cx, cy + 0.5, bw - 14);
ctx.restore();
}
}
