import { SUITS, SUIT_META, RANK_LABELS, STARTER_DECKS, resolveSuitTheme } from '../engine/constants.js?v=0.99.6';
import {
hasRelic,
getDrawCount,
getMagicCandleCount,
hasActiveMagicCandle,
getFreeCellCapacity,
getFreeCells,
isParkLocked,
isCol7Sealed,
isColumnAnyColor,
isValidDraggableRun,
canMoveToFoundation,
canStackOnTableau,
getTableauStackRule,
canTuckAtTableauBase,
canMoveToFreeCell,
isColumnFrosted,
isTriPeaksMode,
isPyramidMode,
isFreeCellMode,
isSpiderMode,
isYukonMode,
getTableauColumnCount,
getSupermoveLimit,
getSpiderStockWavesLeft,
isSpiderSameColorPair,
getSpiderStepRule,
TRIPEAKS_NODES,
TRIPEAKS_PEAK_INDICES,
isPeakCardExposed,
getTriPeaksMatchRule,
PYRAMID_NODES,
PYRAMID_ROW_INDICES,
isPyramidCardExposed,
getPyramidSoloRule,
getPyramidPairRule,
findAllPyramidLegalMoves,
} from '../engine/gameEngine.js?v=0.99.6';
import { isGuidedModeEnabled } from '../storage/optionsManager.js?v=0.99.6';
import { CardRenderer, roundRectPath, drawSuitPip } from './cardRenderer.js?v=0.99.6';
import {
buildA11yTableButtons,
computeLandscapePhoneMetrics,
computePortraitCardMetrics,
formatCardSpokenName,
} from '../ui/tableA11y.js?v=0.99.6';
export class TableRenderer {
constructor(canvas, assets, callbacks) {
this.canvas = canvas;
this.ctx = canvas.getContext('2d');
this.assets = assets;
this.cb = callbacks;
this.cardRenderer = new CardRenderer(assets);
this.state = null;
this.armedScrollSlot = null;
this.width = 1280;
this.height = 720;
this.dpr = Math.min(window.devicePixelRatio || 1, 2);
this.layout = null;
this.actors = new Map();
this.particles = [];
this.popups = [];
this.fireworkShells = [];
this.confetti = [];
this.magicTrails = [];
this.coinArcs = [];
this.cascadeFX = {
active: false,
finale: false,
intensity: 0,
timer: 0,
flash: 0,
cardsAscended: 0,
onFireworkPop: null,
};
this.dustMotes = this.createDustMotes(34);
this.drag = null;
this.lastTap = null;
this.hoveredCardId = null;
this.hoveredHit = null;
this.pyramidSelection = null;
this.activeHint = null;
this.boardShake = 0;
this.options = { singleTapSmartMove: true, animationSpeed: 'normal', suitTheme: 'auto' };
this.lastFrameTime = performance.now();
this.elapsedTime = 0;
this._rafId = null;
this._dirty = true;
this._tick = null;
this.a11yLayer = typeof document !== 'undefined' ? document.getElementById('a11y-card-layer') : null;
this.kbSelection = null;
this._a11yItems = [];
this.bindEvents();
this.bindA11yEvents();
this.resize();
}
createDustMotes(count) {
const motes = [];
for (let i = 0; i < count; i++) {
motes.push({
nx: Math.random(),
ny: Math.random(),
vx: (Math.random() - 0.5) * 0.008,
vy: -0.004 - Math.random() * 0.009,
size: 1.1 + Math.random() * 2.2,
phase: Math.random() * Math.PI * 2,
});
}
return motes;
}
getActiveSuitTheme() {
if (this.state?.funMode && (!this.options.suitTheme || this.options.suitTheme === 'auto')) {
return 'classic';
}
return resolveSuitTheme(this.options.suitTheme || 'auto', this.state?.starterDeckId || 'wayfarer');
}
setState(state, events = []) {
const isFreshDeal = events.some((e) => e.type === 'ROUND_DEALT');
this.state = state;
this.activeHint = null;
this.pyramidSelection = null;
this.cardRenderer.setDeckStyle(STARTER_DECKS[state?.starterDeckId]);
this.cardRenderer.setSuitTheme(this.getActiveSuitTheme());
this.computeLayout();
if (isFreshDeal) {
this.stopCascadeSpectacle(true);
this.actors.clear();
this._frameTargets = null;
const stockPos = this.layout.stock;
const reduced = this.options.animationSpeed === 'reduced';
const dealStep = this.options.animationSpeed === 'snappy' ? 0.008 : 0.013;
let dealIdx = 0;
const nextDealDelay = () => (reduced ? 0 : Math.min(0.36, dealIdx++ * dealStep));
if (isTriPeaksMode(state)) {
for (const c of state.peaks || []) {
if (!c) continue;
this.actors.set(c.id, {
x: stockPos.x,
y: stockPos.y,
vx: 0,
vy: 0,
rot: (Math.random() - 0.5) * 0.14,
scale: 0.92,
lift: 0.4,
zBoost: 10,
dealDelay: nextDealDelay(),
});
}
for (const c of state.waste || []) {
this.actors.set(c.id, {
x: stockPos.x,
y: stockPos.y,
vx: 0,
vy: 0,
rot: 0,
scale: 1,
lift: 0.45,
zBoost: 40,
dealDelay: nextDealDelay(),
});
}
} else if (isPyramidMode(state)) {
for (const c of state.pyramid || []) {
if (!c) continue;
this.actors.set(c.id, {
x: stockPos.x,
y: stockPos.y,
vx: 0,
vy: 0,
rot: (Math.random() - 0.5) * 0.14,
scale: 0.92,
lift: 0.4,
zBoost: 10,
dealDelay: nextDealDelay(),
});
}
} else {
for (const col of state.tableau) {
for (const c of col) {
this.actors.set(c.id, {
x: stockPos.x,
y: stockPos.y,
vx: 0,
vy: 0,
rot: (Math.random() - 0.5) * 0.14,
scale: 0.92,
lift: 0.4,
zBoost: 10,
dealDelay: nextDealDelay(),
});
}
}
}
for (const c of state.stock) {
this.actors.set(c.id, {
x: stockPos.x,
y: stockPos.y,
vx: 0,
vy: 0,
rot: 0,
scale: 1,
lift: 0,
zBoost: 0,
});
}
}
this.processVisualEvents(events);
this.kbSelection = null;
this.syncA11yCardLayer();
this.requestRender();
}
setArmedScroll(armed) {
this.armedScrollSlot = armed;
if (armed) this.activeHint = null;
this.requestRender();
}
setOptions(opts) {
this.options = { ...this.options, ...opts };
this.cardRenderer.setSuitTheme(this.getActiveSuitTheme());
if (this.options.animationSpeed === 'reduced') {
this.boardShake = 0;
}
this.requestRender();
}
showHint(hint) {
if (!hint) {
this.activeHint = null;
this.requestRender();
return;
}
this.activeHint = { hint, timer: 2.9, maxTimer: 2.9 };
this.requestRender();
}
shakeCard(cardId) {
if (!cardId) return;
const actor = this.actors.get(cardId);
if (actor) {
actor.shake = 1.0;
this.requestRender();
}
}
startCascadeSpectacle(onFireworkPop = null) {
this.cascadeFX.active = true;
this.cascadeFX.finale = false;
this.cascadeFX.timer = 0;
this.cascadeFX.cardsAscended = 0;
this.cascadeFX.flash = this.options.animationSpeed === 'reduced' ? 0 : 0.45;
this.cascadeFX.onFireworkPop = onFireworkPop;
if (this.options.animationSpeed !== 'reduced') {
this.launchFireworkShell(this.width * 0.24, this.height * 0.28, '#ffd966', '#ff8c42');
this.launchFireworkShell(this.width * 0.76, this.height * 0.26, '#ff6b7a', '#ffe89c');
this.spawnConfettiBurst(this.width * 0.5, this.height * 0.22, 26);
}
this.requestRender();
}
pulseCascadeCard(cardId, foundationIndex, stepCount, isFinalFew = false) {
if (!this.cascadeFX.active) return;
this.cascadeFX.cardsAscended = stepCount;
this.requestRender();
const actor = cardId ? this.actors.get(cardId) : null;
const fRect = this.layout?.foundations?.[foundationIndex];
const palette = ['#ffe175', '#ff6e76', '#6ae6ff', '#72f0ab', '#d49bff'];
const color = palette[stepCount % palette.length];
if (actor && fRect) {
this.magicTrails.push({
sx: actor.x + this.layout.cardW * 0.5,
sy: actor.y + this.layout.cardH * 0.4,
dx: fRect.x + this.layout.cardW * 0.5,
dy: fRect.y + this.layout.cardH * 0.4,
color,
life: 0.65,
maxLife: 0.65,
});
this.spawnSparks(fRect.x + this.layout.cardW * 0.5, fRect.y + this.layout.cardH * 0.4, color, isFinalFew ? 26 : 14);
}
if (this.options.animationSpeed !== 'reduced') {
if (isFinalFew || stepCount % 3 === 1) {
const tx = this.width * (0.16 + Math.random() * 0.68);
const ty = this.height * (0.15 + Math.random() * 0.32);
const secondColor = palette[(stepCount + 2) % palette.length];
this.launchFireworkShell(tx, ty, color, secondColor);
}
if (isFinalFew) {
this.boardShake = Math.max(this.boardShake, 0.34);
this.spawnConfettiBurst(
fRect ? fRect.x + this.layout.cardW * 0.5 : this.width * 0.5,
fRect ? fRect.y + this.layout.cardH * 0.35 : this.height * 0.22,
14
);
}
}
}
triggerCascadeFinale() {
this.cascadeFX.active = true;
this.cascadeFX.finale = true;
this.cascadeFX.flash = this.options.animationSpeed === 'reduced' ? 0 : 0.72;
if (this.options.animationSpeed !== 'reduced') {
this.boardShake = Math.max(this.boardShake, 0.78);
this.spawnConfettiBurst(this.width * 0.5, this.height * 0.25, 64);
const salvo = [
{ delay: 0, x: 0.22, y: 0.24, c1: '#ffe066', c2: '#ff7052' },
{ delay: 130, x: 0.78, y: 0.22, c1: '#68e8ff', c2: '#ffe994' },
{ delay: 290, x: 0.5, y: 0.18, c1: '#ff6680', c2: '#ffd966' },
{ delay: 480, x: 0.34, y: 0.3, c1: '#6ef2ad', c2: '#fff2b0' },
{ delay: 690, x: 0.66, y: 0.28, c1: '#d89bff', c2: '#ffe178' },
{ delay: 940, x: 0.5, y: 0.24, c1: '#fff099', c2: '#ff8a4c' },
];
salvo.forEach((s) => {
setTimeout(() => {
if (!this.cascadeFX.active) return;
this.launchFireworkShell(this.width * s.x, this.height * s.y, s.c1, s.c2, true);
this.spawnConfettiBurst(this.width * s.x, this.height * s.y, 18);
}, s.delay);
});
}
}
stopCascadeSpectacle(immediate = false) {
this.cascadeFX.active = false;
this.cascadeFX.finale = false;
this.cascadeFX.onFireworkPop = null;
if (immediate) {
this.cascadeFX.intensity = 0;
this.cascadeFX.flash = 0;
this.fireworkShells = [];
this.confetti = [];
this.magicTrails = [];
}
}
launchFireworkShell(targetX, targetY, primaryColor, secondaryColor, isGrand = false) {
const startX = targetX + (Math.random() - 0.5) * 140;
const startY = this.height + 16;
this.fireworkShells.push({
x: startX,
y: startY,
startX,
startY,
targetX,
targetY,
progress: 0,
duration: 0.36 + Math.random() * 0.14,
primaryColor,
secondaryColor,
isGrand,
});
}
detonateFirework(shell) {
this.cascadeFX.onFireworkPop?.(shell.isGrand ? 1.15 : 0.85);
const ringCount = shell.isGrand ? 44 : 28;
for (let i = 0; i < ringCount; i++) {
const angle = (i / ringCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
const speed = (shell.isGrand ? 175 : 130) + Math.random() * 95;
this.particles.push({
x: shell.targetX,
y: shell.targetY,
vx: Math.cos(angle) * speed,
vy: Math.sin(angle) * speed - 22,
size: (shell.isGrand ? 3.2 : 2.5) + Math.random() * 2.4,
color: i % 2 === 0 ? shell.primaryColor : shell.secondaryColor,
life: 0.72 + Math.random() * 0.45,
maxLife: 1.17,
});
}
const coreCount = shell.isGrand ? 18 : 10;
for (let i = 0; i < coreCount; i++) {
const angle = Math.random() * Math.PI * 2;
const speed = 35 + Math.random() * 75;
this.particles.push({
x: shell.targetX,
y: shell.targetY,
vx: Math.cos(angle) * speed,
vy: Math.sin(angle) * speed - 10,
size: 2.2 + Math.random() * 2.0,
color: '#fff8d4',
life: 0.55 + Math.random() * 0.32,
maxLife: 0.87,
});
}
}
spawnConfettiBurst(x, y, count = 24) {
const colors = ['#ffe066', '#e84a5f', '#4ed89c', '#5bc8ff', '#fff4cc', '#d48cff'];
for (let i = 0; i < count; i++) {
const angle = Math.random() * Math.PI * 2;
const speed = 70 + Math.random() * 190;
this.confetti.push({
x,
y,
vx: Math.cos(angle) * speed,
vy: Math.sin(angle) * speed - 110,
w: 5 + Math.random() * 5,
h: 3 + Math.random() * 3.5,
rot: Math.random() * Math.PI * 2,
vRot: (Math.random() - 0.5) * 11,
color: colors[i % colors.length],
life: 1.6 + Math.random() * 1.1,
maxLife: 2.7,
});
}
}
processVisualEvents(events) {
if (!events || !events.length) return;
const targets = this.computeCardTargets();
for (const ev of events) {
if (ev.type === 'SCORE_POP') {
if (this.state?.funMode) continue;
const pos = this.getAnchorForCard(ev.cardId, targets);
this.popups.push({
x: pos.x,
y: pos.y - 12,
vy: -42,
text: ev.text,
subtext: ev.subtext || '',
color: ev.color || '#f7d372',
life: 1.25,
maxLife: 1.25,
scale: ev.points >= 120 ? 1.28 : 1.0,
});
this.spawnSparks(pos.x, pos.y, ev.color || '#f5cc66', 10);
if ((ev.points || 0) >= 250 && this.options.animationSpeed !== 'reduced') {
this.boardShake = Math.max(this.boardShake, 0.42);
}
} else if (ev.type === 'CARD_REVEALED' && ev.cardId) {
const actor = this.actors.get(ev.cardId);
if (actor && this.options.animationSpeed !== 'reduced') {
actor.flipProgress = 0.001;
actor.lift = Math.max(actor.lift, 0.45);
}
const pos = this.getAnchorForCard(ev.cardId, targets);
this.spawnSparks(pos.x, pos.y, '#fae4a8', 9);
} else if (ev.type === 'GOLD_GAINED') {
const pos = this.getAnchorForCard(ev.cardId, targets);
this.popups.push({
x: pos.x + 18,
y: pos.y - 34,
vy: -36,
text: ev.text,
subtext: '',
color: '#ffd966',
life: 1.35,
maxLife: 1.35,
scale: 1.05,
});
this.spawnSparks(pos.x, pos.y, '#ffd966', 14);
if (this.options.animationSpeed !== 'reduced') {
const coins = Math.max(1, Math.min(5, Number(ev.amount || 1)));
for (let i = 0; i < coins; i++) {
const targetX = this.width * 0.74;
const targetY = 14;
this.coinArcs.push({
startX: pos.x + (Math.random() - 0.5) * 18,
startY: pos.y + (Math.random() - 0.5) * 10,
ctrlX: (pos.x + targetX) * 0.5 + (Math.random() - 0.5) * 120,
ctrlY: Math.min(pos.y, targetY) - 45 - Math.random() * 55,
targetX,
targetY,
delay: i * 0.065,
progress: 0,
duration: 0.62 + Math.random() * 0.14,
spin: Math.random() * Math.PI * 2,
});
}
}
} else if (ev.type === 'STREAK_MILESTONE') {
const pos = this.getAnchorForCard(ev.cardId, targets);
const cx = Math.max(180, Math.min(this.width - 180, pos.x || this.width * 0.5));
const cy = Math.max(120, Math.min(this.height * 0.62, (pos.y || this.height * 0.42) - 46));
const rewardBits = [];
if (ev.gold > 0) rewardBits.push(`+${ev.gold}g`);
if (ev.mult > 0) rewardBits.push(`+${ev.mult.toFixed(2)}× Mult`);
this.popups.push({
x: cx,
y: cy,
vy: -24,
text: ev.title,
subtext: rewardBits.join(' · '),
color: ev.color || '#ffe27a',
life: 1.95,
maxLife: 1.95,
scale: 1.18,
});
this.spawnSparks(cx, cy, ev.color || '#ffe27a', 26);
this.spawnSparks(cx, cy, '#ff9d42', 14);
if (this.options.animationSpeed !== 'reduced') {
this.boardShake = Math.max(this.boardShake, 0.32);
}
} else if (ev.type === 'MULT_UP' && ev.cardId) {
if (this.state?.funMode) continue;
const pos = this.getAnchorForCard(ev.cardId, targets);
this.popups.push({
x: pos.x - 16,
y: pos.y - 36,
vy: -38,
text: `+${ev.delta.toFixed(2)}×`,
subtext: ev.reason || '',
color: '#ff9470',
life: 1.25,
maxLife: 1.25,
scale: 1.05,
});
} else if (ev.type === 'FOUNDATION_ASCEND') {
const pos = this.getAnchorForCard(ev.cardId, targets);
this.spawnSparks(pos.x, pos.y, '#ffe182', 20);
if (this.options.animationSpeed !== 'reduced') {
const wardX = this.layout?.isLandscapePhone ? 34 : this.width * 0.42;
const wardY = this.layout?.isLandscapePhone ? this.height * 0.46 : 12;
this.magicTrails.push({
sx: pos.x,
sy: pos.y,
dx: wardX,
dy: wardY,
color: '#79c8ff',
life: 0.54,
maxLife: 0.54,
});
}
} else if (ev.type === 'PEAK_CLEARED') {
const pos = this.getAnchorForCard(ev.cardId, targets);
if (this.options.animationSpeed !== 'reduced') {
const wardX = this.layout?.isLandscapePhone ? 34 : this.width * 0.42;
const wardY = this.layout?.isLandscapePhone ? this.height * 0.46 : 12;
this.magicTrails.push({
sx: pos.x,
sy: pos.y,
dx: wardX,
dy: wardY,
color: '#79c8ff',
life: 0.52,
maxLife: 0.52,
});
}
} else if (ev.type === 'STAR_OMEN_RISEN') {
const cx = this.width * 0.5;
const cy = Math.max(44, this.height * 0.16);
this.spawnSparks(cx, cy, '#a8dcff', 28);
this.spawnSparks(cx, cy, '#ffe696', 16);
this.popups.push({
x: cx,
y: cy + 8,
vy: -18,
text: `✦ ${ev.name}`,
subtext: ev.summary || '',
color: '#bfe4ff',
life: 2.2,
maxLife: 2.2,
scale: 1.14,
});
} else if (ev.type === 'SUIT_COMPLETED') {
const fRect = this.layout.foundations[ev.foundationIndex];
if (fRect) {
this.spawnSparks(fRect.x + this.layout.cardW * 0.5, fRect.y + this.layout.cardH * 0.5, '#ffe885', 32);
}
if (this.options.animationSpeed !== 'reduced') {
this.boardShake = Math.max(this.boardShake, 0.5);
}
} else if (ev.type === 'CARD_ENCHANTED') {
const pos = this.getAnchorForCard(ev.cardId, targets);
if (ev.enchantment === 'wild') {
this.spawnSparks(pos.x, pos.y, '#d63338', 14);
this.spawnSparks(pos.x, pos.y, '#22262b', 12);
this.spawnSparks(pos.x, pos.y, '#f2d07b', 8);
} else {
this.spawnSparks(pos.x, pos.y, '#ffd25a', 24);
}
} else if (ev.type === 'PYRAMID_CLEARED' && ev.cardIds) {
ev.cardIds.forEach((cid) => {
const pos = this.getAnchorForCard(cid, targets);
this.spawnSparks(pos.x, pos.y, ev.isSolo ? '#ffe680' : '#ffd264', 20);
});
} else if (ev.type === 'PYRAMID_ROW_CLEARED') {
const rowNodes = PYRAMID_ROW_INDICES[ev.rowIndex] || [];
const midNode = rowNodes[Math.floor(rowNodes.length / 2)];
const pos = this.layout?.pyramid?.[midNode];
const cx = pos ? pos.x + this.layout.cardW * 0.5 : this.width * 0.5;
const cy = pos ? pos.y + this.layout.cardH * 0.45 : this.height * 0.32;
this.spawnSparks(cx, cy, '#ffe885', 34);
this.spawnSparks(cx, cy, '#ffad42', 18);
this.popups.push({
x: cx,
y: cy - 8,
vy: -34,
text: ev.rowIndex === 0 ? '♛ APEX CROWN!' : `✦ ROW ${ev.rowIndex + 1} CLEARED!`,
subtext: `+${ev.bonusPoints} Base · +${ev.gold}g`,
color: '#ffe680',
life: 1.8,
maxLife: 1.8,
scale: 1.18,
});
if (this.options.animationSpeed !== 'reduced') {
this.boardShake = Math.max(this.boardShake, 0.5);
}
} else if (ev.type === 'PEAK_CROWNED') {
const peakPos = this.layout?.peaks?.[ev.peakIndex];
const cx = peakPos ? peakPos.x + this.layout.cardW * 0.5 : this.width * 0.5;
const cy = peakPos ? peakPos.y + this.layout.cardH * 0.45 : this.height * 0.22;
this.spawnSparks(cx, cy, '#ffe885', 38);
this.spawnSparks(cx, cy, '#ffad42', 20);
this.popups.push({
x: cx,
y: cy - 10,
vy: -34,
text: '♛ SUMMIT CROWN!',
subtext: `+${ev.bonusPoints} Base · +${ev.gold}g · +0.35×`,
color: '#ffe680',
life: 1.85,
maxLife: 1.85,
scale: 1.2,
});
if (this.options.animationSpeed !== 'reduced') {
this.boardShake = Math.max(this.boardShake, 0.55);
}
} else if (ev.type === 'COLUMN_CLEARED') {
const colRect = this.layout.tableau[ev.colIndex];
if (colRect) {
this.spawnSparks(colRect.x + this.layout.cardW * 0.5, colRect.y + this.layout.cardH * 0.5, '#ffe082', 26);
}
if (this.options.animationSpeed !== 'reduced') {
this.boardShake = Math.max(this.boardShake, 0.58);
}
} else if (ev.type === 'BOARD_CLEARED') {
if (this.options.animationSpeed !== 'reduced') {
this.boardShake = Math.max(this.boardShake, 0.72);
}
} else if (ev.type === 'MID_EVENT_RESOLVED') {
const cx = this.width * 0.5;
const cy = this.height * 0.34;
this.spawnSparks(cx, cy, '#ffe182', 26);
this.spawnSparks(cx, cy, '#f4a84b', 16);
this.popups.push({
x: cx,
y: cy,
text: `✦ ${ev.name}`,
subtext: ev.text || '',
color: '#ffe694',
life: 1.75,
maxLife: 1.75,
scale: 1.12,
});
} else if (ev.type === 'ROYAL_WAGER_COMPLETED') {
const pos = this.getAnchorForCard(ev.cardId, targets);
this.spawnSparks(pos.x, pos.y, '#ffe478', 36);
this.spawnSparks(pos.x, pos.y, '#ff9848', 20);
this.popups.push({
x: this.width * 0.5,
y: this.height * 0.32,
text: '♛ ROYAL WAGER WON!',
subtext: `+${ev.rewardGold} Gold & +${ev.rewardPoints} Base Points`,
color: '#ffe680',
life: 2.0,
maxLife: 2.0,
scale: 1.25,
});
if (this.options.animationSpeed !== 'reduced') {
this.boardShake = Math.max(this.boardShake, 0.52);
}
} else if (ev.type === 'STOCK_DRAWN' && ev.cardIds) {
const drawnSet = new Set(ev.cardIds);
for (const wc of this.state.waste) {
if (!drawnSet.has(wc.id)) {
const oldActor = this.actors.get(wc.id);
if (oldActor) oldActor.zBoost = 0;
}
}
ev.cardIds.forEach((id, idx) => {
let actor = this.actors.get(id);
if (!actor) {
actor = {
x: this.layout.stock.x,
y: this.layout.stock.y,
vx: 0,
vy: 0,
rot: 0,
scale: 1,
lift: 0.55,
zBoost: 220 + idx * 10,
};
this.actors.set(id, actor);
} else {
actor.lift = Math.max(actor.lift, 0.55);
actor.zBoost = 220 + idx * 10;
}
});
} else if (ev.type === 'STOCK_RECYCLED') {
const st = this.layout.stock;
this.spawnSparks(st.x + this.layout.cardW * 0.5, st.y + this.layout.cardH + 14, '#c4b8a8', 16);
} else if (ev.type === 'FROST_THAWED') {
const c0 = this.layout.tableau[0];
const c1 = this.layout.tableau[1];
this.spawnSparks(c0.x + this.layout.cardW * 0.5, c0.y + 80, '#a3e4ff', 22);
this.spawnSparks(c1.x + this.layout.cardW * 0.5, c1.y + 80, '#a3e4ff', 22);
} else if (ev.type === 'CARD_MOVED' && ev.cardIds) {
ev.cardIds.forEach((id, idx) => {
const actor = this.actors.get(id);
if (actor) {
actor.lift = Math.max(actor.lift, 0.55);
actor.zBoost = 140 + idx;
}
});
}
}
}
getAnchorForCard(cardId, targets) {
if (cardId) {
const a = this.actors.get(cardId);
if (a) {
return { x: a.x + this.layout.cardW * 0.5, y: a.y + this.layout.cardH * 0.35 };
}
const t = targets.get(cardId);
if (t) {
return { x: t.x + this.layout.cardW * 0.5, y: t.y + this.layout.cardH * 0.35 };
}
}
return { x: this.width * 0.5, y: this.height * 0.32 };
}
spawnSparks(x, y, color, count) {
for (let i = 0; i < count; i++) {
const angle = Math.random() * Math.PI * 2;
const speed = 40 + Math.random() * 145;
this.particles.push({
x,
y,
vx: Math.cos(angle) * speed,
vy: Math.sin(angle) * speed - 35,
size: 2 + Math.random() * 3.2,
color,
life: 0.45 + Math.random() * 0.45,
maxLife: 0.9,
});
}
}
resize() {
const rect = this.canvas.parentElement.getBoundingClientRect();
const nextW = Math.max(280, rect.width);
const nextH = Math.max(180, rect.height);
const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
if (
this.layout &&
Math.abs(nextW - this.width) < 2 &&
Math.abs(nextH - this.height) < 2 &&
nextDpr === this.dpr
) {
return;
}
this.width = nextW;
this.height = nextH;
this.dpr = nextDpr;
this.canvas.width = Math.round(this.width * this.dpr);
this.canvas.height = Math.round(this.height * this.dpr);
this.canvas.style.width = `${this.width}px`;
this.canvas.style.height = `${this.height}px`;
this.computeLayout();
this.requestRender();
}
computeLayout() {
const w = this.width;
const h = this.height;
const isCompact = w < 680;
const isPortraitPhone = isCompact && h >= w * 1.02;
const isShortLandscape = h <= 500 && w > h;
const landscapeLeftGutter = isShortLandscape ? Math.min(72, Math.max(66, Math.round(w * 0.085))) : 0;
const landscapeRightGutter = isShortLandscape ? Math.min(60, Math.max(50, Math.round(w * 0.066))) : 0;
if (isPyramidMode(this.state)) {
const leftSide = isShortLandscape
? landscapeLeftGutter + 14
: isPortraitPhone
? 4
: isCompact
? Math.max(10, w * 0.025)
: Math.max(36, w * 0.05);
const rightSide = isShortLandscape ? landscapeRightGutter + 14 : leftSide;
const topBarReserve = isShortLandscape
? 6
: isPortraitPhone
? Math.max(66, Math.min(76, h * 0.088))
: isCompact
? Math.max(14, h * 0.032)
: Math.max(22, h * 0.042);
const bottomReserve = isShortLandscape ? 12 : isPortraitPhone ? 112 : isCompact ? 58 : Math.max(74, h * 0.088);
const usableW = Math.min(1080, Math.max(220, w - leftSide - rightSide));
const centerBaseX = leftSide + (w - leftSide - rightSide) * 0.5;
const usableH = Math.max(180, h - topBarReserve - bottomReserve);
const gapX = isPortraitPhone
? 2.5
: isCompact || isShortLandscape
? Math.max(4, usableW * 0.01)
: Math.min(12, Math.max(6, usableW * 0.012));
const dockGapY = isShortLandscape ? 8 : isPortraitPhone ? 24 : isCompact ? 14 : 20;
const aspect = isPortraitPhone ? 1.48 : 1.41;
let cardW = (usableW - gapX * 6) / 7;
let cardH = cardW * aspect;
const rowStepRatio = isPortraitPhone ? 0.47 : 0.345;
const maxCardH = (usableH - dockGapY - 10) / (6 * rowStepRatio + 2.02);
if (cardH > maxCardH) {
cardH = maxCardH;
cardW = cardH / aspect;
}
const pitch = cardW + gapX;
const rowStep = cardH * rowStepRatio;
const pyrBlockH = 6 * rowStep + cardH;
const totalBlockH = pyrBlockH + dockGapY + cardH;
const extraY = Math.max(0, (usableH - totalBlockH) * (isPortraitPhone ? 0.22 : 0.3));
const pyrTopY = topBarReserve + extraY;
const pyramid = PYRAMID_NODES.map((node) => {
const rowCount = node.row + 1;
const rowW = rowCount * cardW + (rowCount - 1) * gapX;
const rowStartX = centerBaseX - rowW * 0.5;
return {
x: rowStartX + node.col * pitch,
y: pyrTopY + node.row * rowStep,
row: node.row,
isApex: node.isApex,
};
});
const dockY = pyrTopY + pyrBlockH + dockGapY;
const parkCap = getFreeCellCapacity(this.state);
const dockGapX = isPortraitPhone ? 8 : isCompact || isShortLandscape ? 10 : Math.max(16, cardW * 0.22);
const dockSlots = 3 + parkCap;
const dockTotalW = dockSlots * cardW + (dockSlots - 1) * dockGapX;
const candleLeftAllowance = isShortLandscape ? leftSide + 26 : isPortraitPhone ? 30 : isCompact ? 34 : 52;
const dockStartX = Math.max(candleLeftAllowance + 6, centerBaseX - dockTotalW * 0.5);
const stockPos = { x: dockStartX, y: dockY };
const wastePos = { x: dockStartX + (cardW + dockGapX), y: dockY };
const discardPos = { x: dockStartX + 2 * (cardW + dockGapX), y: dockY };
const freeCells = [];
for (let i = 0; i < Math.max(1, parkCap); i++) {
freeCells.push({ x: dockStartX + (3 + i) * (cardW + dockGapX), y: dockY });
}
this.layout = {
mode: 'pyramid',
isPortraitPhone,
isLandscapePhone: isShortLandscape,
cardW,
cardH,
colGap: gapX,
startX: (w - (7 * cardW + 6 * gapX)) * 0.5,
topRowY: pyrTopY,
tableauY: dockY,
bottomLimit: h - bottomReserve,
pyramid,
discard: discardPos,
stock: stockPos,
waste: wastePos,
freeCell: freeCells[0],
freeCells,
foundations: [],
tableau: [],
};
return;
}
if (isTriPeaksMode(this.state)) {
const leftSide = isShortLandscape
? landscapeLeftGutter + 16
: isPortraitPhone
? 3
: isCompact
? Math.max(8, w * 0.02)
: Math.max(32, w * 0.045);
const rightSide = isShortLandscape ? landscapeRightGutter + 16 : leftSide;
const topBarReserve = isShortLandscape
? 6
: isPortraitPhone
? Math.max(68, Math.min(78, h * 0.09))
: isCompact
? Math.max(16, h * 0.038)
: Math.max(30, h * 0.055);
const bottomReserve = isShortLandscape ? 22 : isPortraitPhone ? 112 : isCompact ? 58 : Math.max(78, h * 0.092);
const usableW = Math.min(1160, Math.max(220, w - leftSide - rightSide));
const centerBaseX = leftSide + (w - leftSide - rightSide) * 0.5;
const usableH = Math.max(170, h - topBarReserve - bottomReserve);
const gapX = isCompact ? (w < 430 ? -2 : 2) : isShortLandscape ? 4 : Math.min(8, Math.max(4, usableW * 0.006));
const dockGapY = isShortLandscape ? 10 : isPortraitPhone ? 30 : isCompact ? 16 : 26;
const aspect = isPortraitPhone ? 1.5 : 1.41;
let cardW = (usableW - gapX * 9) / 10;
let cardH = cardW * aspect;
const rowStepRatio = isShortLandscape ? 0.435 : isPortraitPhone ? 0.64 : 0.5;
const maxCardH = (usableH - dockGapY - (isShortLandscape ? 6 : 18)) / (3 * rowStepRatio + (isShortLandscape ? 2.18 : 2.02));
if (cardH > maxCardH) {
cardH = maxCardH;
cardW = cardH / aspect;
}
const slotPitch = cardW + gapX;
const totalPeaksW = cardW * 10 + gapX * 9;
const peaksStartX = Math.max(leftSide, centerBaseX - totalPeaksW * 0.5);
const rowStep = cardH * rowStepRatio;
const peaksBlockH = 3 * rowStep + cardH;
const totalBlockH = peaksBlockH + dockGapY + cardH;
const extraY = Math.max(0, (usableH - totalBlockH) * (isPortraitPhone ? 0.24 : 0.35));
const peaksTopY = topBarReserve + extraY;
const peaks = TRIPEAKS_NODES.map((node) => ({
x: peaksStartX + node.u * 0.5 * slotPitch,
y: peaksTopY + node.row * rowStep,
row: node.row,
isCrown: node.isCrown,
}));
const dockY = peaksTopY + peaksBlockH + dockGapY;
const parkCap = getFreeCellCapacity(this.state);
const dockGapX = isCompact || isShortLandscape ? 10 : Math.max(16, cardW * 0.22);
const dockSlots = 2 + parkCap;
const dockTotalW = dockSlots * cardW + (dockSlots - 1) * dockGapX;
const candleLeftAllowance = isShortLandscape ? leftSide + 26 : isPortraitPhone ? 30 : isCompact ? 34 : 52;
const dockStartX = Math.max(candleLeftAllowance + 8, centerBaseX - dockTotalW * 0.5);
const stockPos = { x: dockStartX, y: dockY };
const wastePos = { x: dockStartX + (cardW + dockGapX), y: dockY };
const freeCells = [];
for (let i = 0; i < Math.max(1, parkCap); i++) {
freeCells.push({ x: dockStartX + (2 + i) * (cardW + dockGapX), y: dockY });
}
this.layout = {
mode: 'tripeaks',
isPortraitPhone,
isLandscapePhone: isShortLandscape,
cardW,
cardH,
colGap: gapX,
startX: peaksStartX,
topRowY: peaksTopY,
tableauY: dockY,
bottomLimit: h - bottomReserve,
peaks,
stock: stockPos,
waste: wastePos,
freeCell: freeCells[0],
freeCells,
foundations: [],
tableau: [],
};
return;
}
if (isFreeCellMode(this.state)) {
const candleRail = isPortraitPhone ? 0 : isCompact || isShortLandscape ? 26 : 48;
const sidePad = isShortLandscape
? landscapeRightGutter + 8
: isPortraitPhone
? 3
: isCompact
? Math.max(8, w * 0.022)
: Math.max(36, w * 0.05);
const leftPad = isShortLandscape
? landscapeLeftGutter + candleRail + 6
: isPortraitPhone
? sidePad
: Math.max(sidePad, candleRail + 8);
const topBarReserve = isShortLandscape
? 6
: isPortraitPhone
? Math.max(64, Math.min(74, h * 0.084))
: isCompact
? Math.max(16, h * 0.038)
: Math.max(32, h * 0.062);
const bottomReserve = isShortLandscape ? 10 : isPortraitPhone ? 108 : isCompact ? 58 : Math.max(76, h * 0.088);
const usableW = Math.min(1160, Math.max(220, w - leftPad - sidePad));
const colGap = isPortraitPhone
? 2
: isCompact || isShortLandscape
? Math.max(4, usableW * 0.01)
: Math.max(10, usableW * 0.016);
const centerSplit = isPortraitPhone ? 4 : isCompact || isShortLandscape ? 6 : 16;
const aspect = isPortraitPhone ? 1.48 : 1.41;
let cardW = (usableW - colGap * 7 - centerSplit) / 8;
let cardH = cardW * aspect;
const maxCardH = (h - topBarReserve - bottomReserve) * (isShortLandscape ? 0.3 : 0.255);
if (cardH > maxCardH) {
cardH = maxCardH;
cardW = cardH / aspect;
}
const totalBoardW = cardW * 8 + colGap * 7 + centerSplit;
const startX = leftPad + Math.max(0, (w - leftPad - sidePad - totalBoardW) * 0.5);
const topRowY = topBarReserve;
const tableauY = topRowY + cardH + (isShortLandscape ? 6 : isPortraitPhone ? 20 : isCompact ? 18 : 32);
const colX = (i) => startX + i * (cardW + colGap) + (i >= 4 ? centerSplit : 0);
const freeCells = [];
for (let i = 0; i < 4; i++) freeCells.push({ x: colX(i), y: topRowY });
const foundations = [];
for (let i = 0; i < 4; i++) foundations.push({ x: colX(4 + i), y: topRowY });
const tableau = [];
for (let i = 0; i < 8; i++) tableau.push({ x: colX(i), y: tableauY });
this.layout = {
mode: 'freecell',
isPortraitPhone,
portraitCandleStrip: isPortraitPhone,
isLandscapePhone: isShortLandscape,
cardW,
cardH,
colGap,
startX,
topRowY,
tableauY,
bottomLimit: h - bottomReserve,
stock: { x: freeCells[0].x, y: topRowY },
waste: { x: freeCells[1].x, y: topRowY },
freeCell: freeCells[0],
freeCells,
foundations,
tableau,
};
return;
}
const parkCap = this.state ? getFreeCellCapacity(this.state) : 0;
const topSlots = parkCap >= 2 ? 8 : 7;
const portraitMetrics = computePortraitCardMetrics(w, h, topSlots);
const landscapeMetrics = portraitMetrics ? null : computeLandscapePhoneMetrics(w, h, topSlots);
let sidePad;
let leftPad;
let topBarReserve;
let bottomReserve;
let colGap;
let cardW;
let cardH;
let startX;
let topRowY;
let tableauY;
let portraitCandleStrip = false;
if (portraitMetrics) {
portraitCandleStrip = true;
sidePad = portraitMetrics.sidePad;
leftPad = portraitMetrics.leftPad;
topBarReserve = portraitMetrics.topBarReserve;
bottomReserve = portraitMetrics.bottomReserve;
colGap = portraitMetrics.colGap;
cardW = portraitMetrics.cardW;
cardH = portraitMetrics.cardH;
startX = portraitMetrics.startX;
topRowY = portraitMetrics.topRowY;
tableauY = portraitMetrics.tableauY;
} else if (landscapeMetrics) {
portraitCandleStrip = false;
sidePad = landscapeMetrics.sidePad;
leftPad = landscapeMetrics.leftPad;
topBarReserve = landscapeMetrics.topBarReserve;
bottomReserve = landscapeMetrics.bottomReserve;
colGap = landscapeMetrics.colGap;
cardW = landscapeMetrics.cardW;
cardH = landscapeMetrics.cardH;
startX = landscapeMetrics.startX;
topRowY = landscapeMetrics.topRowY;
tableauY = landscapeMetrics.tableauY;
} else {
const candleRail = isCompact ? 34 : 52;
sidePad = isCompact ? Math.max(14, w * 0.035) : Math.max(44, w * 0.06);
leftPad = Math.max(sidePad, candleRail + 12);
topBarReserve = isCompact ? Math.max(22, h * 0.05) : Math.max(36, h * 0.072);
bottomReserve = isCompact ? 78 : Math.max(76, h * 0.09);
const usableW = Math.min(1100, w - leftPad - sidePad);
colGap = isCompact ? Math.max(6, usableW * 0.014) : Math.max(12, usableW * 0.022);
cardW = (usableW - colGap * (topSlots - 1)) / topSlots;
if (topSlots === 8) {
const sevenW = (usableW - colGap * 6) / 7;
const eightGap = Math.max(6, Math.min(colGap, (usableW - sevenW * 8) / 7));
if (sevenW * 8 + eightGap * 7 <= usableW) {
cardW = sevenW;
}
}
cardH = cardW * 1.41;
const maxCardH = (h - topBarReserve - bottomReserve) * 0.255;
if (cardH > maxCardH) {
cardH = maxCardH;
cardW = cardH / 1.41;
}
const totalBoardW = cardW * 7 + colGap * 6;
const centeredStartX = (w - totalBoardW) * 0.5;
startX = Math.max(leftPad, centeredStartX);
if (startX + totalBoardW > w - sidePad) {
const clampedUsable = Math.max(200, w - sidePad * 2);
cardW = (clampedUsable - colGap * 6) / 7;
cardH = cardW * 1.41;
startX = sidePad;
}
topRowY = topBarReserve;
tableauY = topRowY + cardH + (isCompact ? 26 : 34);
}
const colX = (i) => startX + i * (cardW + colGap);
const tableau = [];
for (let i = 0; i < 7; i++) {
tableau.push({ x: colX(i), y: tableauY });
}
let stockPos = { x: colX(0), y: topRowY };
let wastePos = { x: colX(1), y: topRowY };
let freeCells = [{ x: colX(2), y: topRowY }];
const foundations = [];
if (parkCap >= 2) {
const maxTopW = Math.min(1160, w - leftPad - sidePad);
const topGap = Math.max(2, Math.min(colGap, (maxTopW - cardW * 8) / 7));
const topTotalW = cardW * 8 + topGap * 7;
const topStartX = Math.max(sidePad, Math.min((w - topTotalW) * 0.5, w - sidePad - topTotalW));
const topX = (i) => topStartX + i * (cardW + topGap);
stockPos = { x: topX(0), y: topRowY };
wastePos = { x: topX(1), y: topRowY };
freeCells = [
{ x: topX(2), y: topRowY },
{ x: topX(3), y: topRowY },
];
for (let i = 0; i < 4; i++) {
foundations.push({ x: topX(4 + i), y: topRowY });
}
} else {
for (let i = 0; i < 4; i++) {
foundations.push({ x: colX(3 + i), y: topRowY });
}
}
this.layout = {
cardW,
cardH,
colGap,
startX,
topRowY,
tableauY,
bottomLimit: h - bottomReserve,
portraitCandleStrip,
isPortraitPhone: Boolean(portraitMetrics),
isLandscapePhone: Boolean(landscapeMetrics),
stock: stockPos,
waste: wastePos,
freeCell: freeCells[0],
freeCells,
foundations,
tableau,
};
this.syncA11yCardLayer();
}
bindA11yEvents() {
if (!this.a11yLayer) return;
this.a11yLayer.addEventListener('keydown', (e) => {
const btn = e.target?.closest?.('.a11y-card-btn');
if (!btn) return;
if (e.key === 'Escape') {
if (this.kbSelection) {
e.preventDefault();
this.kbSelection = null;
this.syncA11yCardLayer();
this.cb.onAnnounce?.('Selection cancelled.');
}
return;
}
const items = this._a11yItems || [];
const curIdx = items.findIndex((it) => it.id === btn.dataset.a11yId);
if (curIdx < 0) return;
const cur = items[curIdx];
let next = null;
if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
e.preventDefault();
const dir = e.key === 'ArrowRight' ? 1 : -1;
const sameRow = items.filter((it) => it.row === cur.row).sort((a, b) => a.x - b.x);
const pos = sameRow.findIndex((it) => it.id === cur.id);
if (pos >= 0 && sameRow.length > 1) {
next = sameRow[(pos + dir + sameRow.length) % sameRow.length];
} else {
const cands = items
.filter((it) => (dir > 0 ? it.col > cur.col : it.col < cur.col))
.sort((a, b) => {
const colDiff = Math.abs(a.col - cur.col) - Math.abs(b.col - cur.col);
if (colDiff !== 0) return colDiff;
return Math.abs(a.y - cur.y) - Math.abs(b.y - cur.y);
});
next = cands[0] || items[(curIdx + dir + items.length) % items.length];
}
} else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
e.preventDefault();
const dir = e.key === 'ArrowDown' ? 1 : -1;
const sameCol = items
.filter((it) => it.col === cur.col)
.sort((a, b) => a.row - b.row || a.y - b.y);
const pos = sameCol.findIndex((it) => it.id === cur.id);
if (pos >= 0 && pos + dir >= 0 && pos + dir < sameCol.length) {
next = sameCol[pos + dir];
} else {
const targetItems =
dir > 0
? items.filter((it) => it.row > cur.row)
: items.filter((it) => it.row < cur.row);
targetItems.sort((a, b) => {
const xDiff = Math.abs(a.x - cur.x) - Math.abs(b.x - cur.x);
if (Math.abs(xDiff) > 20) return xDiff;
return dir > 0 ? a.row - b.row : b.row - a.row;
});
next = targetItems[0] || null;
}
}
if (next) {
this.a11yLayer.querySelector(`[data-a11y-id="${next.id}"]`)?.focus();
}
});
}
handleA11yActivate(item) {
if (!this.state || this.state.phase !== 'playing') return;
if (this.armedScrollSlot) {
if (item.action === 'stock') return;
this.cb.onScrollTarget?.({
zone: item.zone,
index: item.index,
cardIndex: item.cardIndex,
});
return;
}
if (item.action === 'stock') {
this.kbSelection = null;
this.cb.onStockClick?.();
return;
}
const source = { zone: item.zone, index: item.index, cardIndex: item.cardIndex };
const findCard = () => {
if (item.zone === 'tableau') return this.state.tableau?.[item.index]?.[item.cardIndex] || null;
if (item.zone === 'waste') return this.state.waste?.[this.state.waste.length - 1] || null;
if (item.zone === 'freeCell') return getFreeCells(this.state)[item.index] || null;
if (item.zone === 'foundation') {
const p = this.state.foundations?.[item.index] || [];
return p[p.length - 1] || null;
}
if (item.zone === 'peak') return this.state.peaks?.[item.index] || null;
if (item.zone === 'pyramid') return this.state.pyramid?.[item.index] || null;
return null;
};
if (this.kbSelection) {
const sel = this.kbSelection;
if (sel.id === item.id) {
this.kbSelection = null;
const c = findCard();
if (c) {
this.cb.onSmartTap?.(source, c, [c]);
}
return;
}
this.kbSelection = null;
this.cb.onMove?.(sel.source, { zone: item.zone, index: item.index });
return;
}
const card = findCard();
if (!card || !item.selectable) {
this.cb.onAnnounce?.(`${item.label}. Nothing to pick up here.`);
return;
}
if (isTriPeaksMode(this.state)) {
this.cb.onSmartTap?.(source, card, [card]);
return;
}
if (isPyramidMode(this.state) && getPyramidSoloRule(card, this.state)) {
this.cb.onMove?.(source, { zone: 'discard', index: 0 });
return;
}
this.kbSelection = { id: item.id, source, cardId: card.id };
this.syncA11yCardLayer();
this.requestRender();
this.cb.onSelectCard?.(card, source);
this.cb.onAnnounce?.(
`Picked up ${formatCardSpokenName(card)}. Arrow to a destination and press Enter, or press Enter again to auto-place. Escape cancels.`
);
}
syncA11yCardLayer() {
if (!this.a11yLayer || !this.state || !this.layout) return;
if (this.state.phase !== 'playing') {
this.a11yLayer.innerHTML = '';
this._a11yItems = [];
return;
}
const activeId =
typeof document !== 'undefined' ? document.activeElement?.dataset?.a11yId || null : null;
const colOffsetsCache = new Map();
const getColCardY = (colIdx, cardIdx) => {
if (!colOffsetsCache.has(colIdx)) {
colOffsetsCache.set(colIdx, this.getTableauCardOffsets(this.state.tableau?.[colIdx] || []));
}
const sock = this.layout.tableau?.[colIdx];
const off = colOffsetsCache.get(colIdx)?.[cardIdx] || 0;
return (sock?.y || 0) + off;
};
const items = buildA11yTableButtons(this.state, this.layout, getColCardY);
this._a11yItems = items;
const frag = document.createDocumentFragment();
for (const item of items) {
const btn = document.createElement('button');
btn.type = 'button';
btn.className = 'a11y-card-btn';
btn.dataset.a11yId = item.id;
btn.setAttribute('aria-label', item.label);
if (this.kbSelection && this.kbSelection.id === item.id) {
btn.setAttribute('aria-pressed', 'true');
btn.classList.add('kb-selected');
}
btn.style.left = `${Math.round(item.x)}px`;
btn.style.top = `${Math.round(item.y)}px`;
btn.style.width = `${Math.max(24, Math.round(item.w))}px`;
btn.style.height = `${Math.max(24, Math.round(item.h))}px`;
btn.addEventListener('click', () => this.handleA11yActivate(item));
frag.appendChild(btn);
}
this.a11yLayer.replaceChildren(frag);
if (activeId) {
const restore =
this.a11yLayer.querySelector(`[data-a11y-id="${activeId}"]`) ||
this.a11yLayer.querySelector('.a11y-card-btn');
restore?.focus?.({ preventScroll: true });
}
}
getTableauCardOffsets(col) {
const { cardH, tableauY, bottomLimit, isLandscapePhone, isPortraitPhone } = this.layout;
if (col.length <= 1) return [0];
const available = Math.max(60, bottomLimit - tableauY - cardH);
if (isLandscapePhone) {
const maxDown = Math.max(4.5, cardH * 0.068);
const minDown = 3.5;
const maxUp = Math.max(20, cardH * 0.3);
let downCount = 0;
let upCount = 0;
for (let i = 0; i < col.length - 1; i++) {
if (col[i].faceUp) upCount += 1;
else downCount += 1;
}
let stepDown = maxDown;
let stepUp = maxUp;
const idealNeeded = downCount * maxDown + upCount * maxUp;
if (idealNeeded > available) {
const minDownTotal = downCount * minDown;
if (downCount > 0 && minDownTotal + upCount * maxUp <= available) {
stepDown = Math.max(minDown, (available - upCount * maxUp) / downCount);
} else {
stepDown = downCount > 0 ? Math.min(minDown, available * 0.25 / downCount) : 0;
if (upCount > 0) {
stepUp = Math.max(12, (available - downCount * stepDown) / upCount);
}
}
}
const offsets = [0];
let acc = 0;
for (let i = 0; i < col.length - 1; i++) {
acc += col[i].faceUp ? stepUp : stepDown;
offsets.push(acc);
}
return offsets;
}
const maxDown = isPortraitPhone ? Math.max(15, cardH * 0.22) : Math.max(10, cardH * 0.145);
const maxUp = isPortraitPhone ? Math.max(30, cardH * 0.44) : Math.max(26, cardH * 0.305);
let needed = 0;
for (let i = 0; i < col.length - 1; i++) {
needed += col[i].faceUp ? maxUp : maxDown;
}
const compress = needed > available ? available / needed : 1;
const offsets = [0];
let acc = 0;
for (let i = 0; i < col.length - 1; i++) {
acc += (col[i].faceUp ? maxUp : maxDown) * compress;
offsets.push(acc);
}
return offsets;
}
computeCardTargets() {
const targets = new Map();
if (!this.state || !this.layout) return targets;
const { stock, waste, freeCell, foundations, tableau, cardW } = this.layout;
const sLen = this.state.stock.length;
for (let i = 0; i < sLen; i++) {
const c = this.state.stock[i];
const depth = Math.min(4, Math.floor(i / 6));
targets.set(c.id, {
x: stock.x - depth * 0.8,
y: stock.y - depth * 1.1,
z: 10 + i,
});
}
const wLen = this.state.waste.length;
const isTriPeaks = isTriPeaksMode(this.state);
const isPyramid = isPyramidMode(this.state);
const isStackedWaste = isTriPeaks || isPyramid;
const isDraw3 = getDrawCount(this.state) === 3;
const fanSpread = isStackedWaste ? 0 : isDraw3 ? cardW * 0.24 : cardW * 0.11;
for (let i = 0; i < wLen; i++) {
const c = this.state.waste[i];
const fromTop = wLen - 1 - i;
const fanSlot = fromTop === 0 ? 2 : fromTop === 1 ? 1 : 0;
const offsetX = isStackedWaste
? Math.min(3, Math.floor(i / 6)) * 0.7
: wLen === 1
? 0
: wLen === 2
? fromTop === 0
? fanSpread
: 0
: fanSlot * fanSpread;
const offsetY = isStackedWaste ? -Math.min(3, Math.floor(i / 6)) * 0.9 : 0;
targets.set(c.id, {
x: waste.x + offsetX,
y: waste.y + offsetY,
z: 30 + i,
});
}
const cells = getFreeCells(this.state);
for (let i = 0; i < cells.length; i++) {
const c = cells[i];
const pos = this.layout.freeCells[i] || freeCell;
if (c && pos) {
targets.set(c.id, {
x: pos.x,
y: pos.y,
z: 60 + i,
});
}
}
if (isTriPeaks) {
const peaksLayout = this.layout.peaks || [];
const peaks = this.state.peaks || [];
for (let i = 0; i < peaks.length; i++) {
const c = peaks[i];
const pos = peaksLayout[i];
if (c && pos) {
targets.set(c.id, {
x: pos.x,
y: pos.y,
z: 100 + pos.row * 40 + i,
});
}
}
return targets;
}
if (isPyramid) {
const pyrLayout = this.layout.pyramid || [];
const pyr = this.state.pyramid || [];
for (let i = 0; i < pyr.length; i++) {
const c = pyr[i];
const pos = pyrLayout[i];
if (c && pos) {
targets.set(c.id, {
x: pos.x,
y: pos.y,
z: 100 + pos.row * 40 + i,
});
}
}
return targets;
}
for (let f = 0; f < 4; f++) {
const pile = this.state.foundations[f];
for (let i = 0; i < pile.length; i++) {
const c = pile[i];
const depth = Math.min(3, Math.floor(i / 4));
targets.set(c.id, {
x: foundations[f].x,
y: foundations[f].y - depth * 0.9,
z: 70 + f * 20 + i,
});
}
}
const colCount = getTableauColumnCount(this.state);
for (let col = 0; col < colCount; col++) {
const pile = this.state.tableau[col] || [];
const offsets = this.getTableauCardOffsets(pile);
for (let i = 0; i < pile.length; i++) {
const c = pile[i];
targets.set(c.id, {
x: tableau[col].x,
y: tableau[col].y + offsets[i],
z: 160 + col * 30 + i,
});
}
}
return targets;
}
hitTest(px, py) {
if (!this.state || !this.layout) return null;
const { cardW, cardH, stock, waste, freeCell, foundations, tableau } = this.layout;
if (isPyramidMode(this.state)) {
const pyr = this.state.pyramid || [];
const pyrLayout = this.layout.pyramid || [];
for (let i = pyr.length - 1; i >= 0; i--) {
const card = pyr[i];
const pos = pyrLayout[i];
if (!card || !pos) continue;
if (px >= pos.x && px <= pos.x + cardW && py >= pos.y && py <= pos.y + cardH) {
return {
zone: 'pyramid',
index: i,
cardIndex: i,
card,
cardX: pos.x,
cardY: pos.y,
};
}
}
} else if (isTriPeaksMode(this.state)) {
const peaks = this.state.peaks || [];
const peaksLayout = this.layout.peaks || [];
for (let i = peaks.length - 1; i >= 0; i--) {
const card = peaks[i];
const pos = peaksLayout[i];
if (!card || !pos) continue;
if (px >= pos.x && px <= pos.x + cardW && py >= pos.y && py <= pos.y + cardH) {
return {
zone: 'peak',
index: i,
cardIndex: i,
card,
cardX: pos.x,
cardY: pos.y,
};
}
}
} else {
const colCount = getTableauColumnCount(this.state);
for (let col = 0; col < colCount; col++) {
const pile = this.state.tableau[col] || [];
const offsets = this.getTableauCardOffsets(pile);
for (let i = pile.length - 1; i >= 0; i--) {
const cx = tableau[col].x;
const cy = tableau[col].y + offsets[i];
if (px >= cx && px <= cx + cardW && py >= cy && py <= cy + cardH) {
return {
zone: 'tableau',
index: col,
cardIndex: i,
card: pile[i],
cardX: cx,
cardY: cy,
};
}
}
}
}
if (this.state.waste.length > 0) {
const top = this.state.waste[this.state.waste.length - 1];
const a = this.actors.get(top.id);
const wx = a ? a.x : waste.x;
const wy = a ? a.y : waste.y;
if (px >= wx && px <= wx + cardW && py >= wy && py <= wy + cardH) {
return {
zone: 'waste',
index: 0,
cardIndex: this.state.waste.length - 1,
card: top,
cardX: wx,
cardY: wy,
};
}
}
const freeCells = getFreeCells(this.state);
for (let i = 0; i < freeCells.length; i++) {
const fcCard = freeCells[i];
const pos = this.layout.freeCells[i];
if (fcCard && pos && px >= pos.x && px <= pos.x + cardW && py >= pos.y && py <= pos.y + cardH) {
return {
zone: 'freeCell',
index: i,
cardIndex: 0,
card: fcCard,
cardX: pos.x,
cardY: pos.y,
};
}
}
if (!isTriPeaksMode(this.state) && !isPyramidMode(this.state) && !isSpiderMode(this.state)) {
for (let f = 0; f < 4; f++) {
const pile = this.state.foundations[f];
if (!pile.length) continue;
const fx = foundations[f].x;
const fy = foundations[f].y;
if (px >= fx && px <= fx + cardW && py >= fy && py <= fy + cardH) {
return {
zone: 'foundation',
index: f,
cardIndex: pile.length - 1,
card: pile[pile.length - 1],
cardX: fx,
cardY: fy,
};
}
}
}
if (isFreeCellMode(this.state)) {
const candleHitX = Math.max(4, stock.x - 44);
if (px >= candleHitX && px <= stock.x - 4 && py >= stock.y && py <= stock.y + cardH) {
return { zone: 'stock', index: 0 };
}
return null;
}
if (px >= stock.x - 6 && px <= stock.x + cardW + 6 && py >= stock.y - 6 && py <= stock.y + cardH + 6) {
return { zone: 'stock', index: 0 };
}
return null;
}
findBestDropTarget(drag) {
const { cardW, cardH, foundations, tableau, freeCell } = this.layout;
const leadCard = drag.cards[0];
const leadX = drag.currX - drag.grabOffsetX;
const leadY = drag.currY - drag.grabOffsetY;
const candidates = [];
const overlapArea = (ax, ay, bx, by, bw, bh) => {
const ox = Math.max(0, Math.min(ax + cardW, bx + bw) - Math.max(ax, bx));
const oy = Math.max(0, Math.min(ay + cardH, by + bh) - Math.max(ay, by));
return ox * oy;
};
if (isPyramidMode(this.state)) {
const { waste, discard } = this.layout;
if (drag.cards.length === 1 && getPyramidSoloRule(leadCard, this.state) && discard) {
const area = overlapArea(leadX, leadY, discard.x - 16, discard.y - 16, cardW + 32, cardH + 32);
if (area > 0) {
candidates.push({ target: { zone: 'discard', index: 0 }, score: area * 1.5 });
}
}
const pyr = this.state.pyramid || [];
const pyrLayout = this.layout.pyramid || [];
for (let i = 0; i < pyr.length; i++) {
if (drag.source.zone === 'pyramid' && drag.source.index === i) continue;
if (!isPyramidCardExposed(pyr, i)) continue;
if (!getPyramidPairRule(leadCard, pyr[i], this.state)) continue;
const pos = pyrLayout[i];
if (!pos) continue;
const area = overlapArea(leadX, leadY, pos.x - 12, pos.y - 12, cardW + 24, cardH + 24);
if (area > 0) {
candidates.push({ target: { zone: 'pyramid', index: i }, score: area * 1.4 });
}
}
if (drag.source.zone !== 'waste' && this.state.waste.length > 0) {
const topW = this.state.waste[this.state.waste.length - 1];
if (getPyramidPairRule(leadCard, topW, this.state)) {
const area = overlapArea(leadX, leadY, waste.x - 14, waste.y - 14, cardW + 28, cardH + 28);
if (area > 0) {
candidates.push({ target: { zone: 'waste', index: 0 }, score: area * 1.35 });
}
}
}
const parkCap = getFreeCellCapacity(this.state);
const cells = getFreeCells(this.state);
for (let i = 0; i < parkCap; i++) {
if (drag.source.zone === 'freeCell' && drag.source.index === i) continue;
const pos = this.layout.freeCells[i];
if (!pos) continue;
const fc = cells[i];
if (fc && getPyramidPairRule(leadCard, fc, this.state)) {
const area = overlapArea(leadX, leadY, pos.x - 12, pos.y - 12, cardW + 24, cardH + 24);
if (area > 0) {
candidates.push({ target: { zone: 'freeCell', index: i }, score: area * 1.35 });
}
} else if (!fc && canMoveToFreeCell(drag.cards, this.state, i)) {
const area = overlapArea(leadX, leadY, pos.x - 12, pos.y - 12, cardW + 24, cardH + 24);
if (area > 0) {
candidates.push({ target: { zone: 'freeCell', index: i }, score: area });
}
}
}
if (!candidates.length) return null;
candidates.sort((a, b) => b.score - a.score);
return candidates[0].target;
}
if (isTriPeaksMode(this.state)) {
const { waste } = this.layout;
const wasteTop = this.state.waste.length ? this.state.waste[this.state.waste.length - 1] : null;
if (
drag.cards.length === 1 &&
(drag.source.zone === 'peak' || drag.source.zone === 'freeCell') &&
getTriPeaksMatchRule(leadCard, wasteTop, this.state)
) {
const area = overlapArea(leadX, leadY, waste.x - 18, waste.y - 18, cardW + 36, cardH + 36);
if (area > 0) {
candidates.push({ target: { zone: 'waste', index: 0 }, score: area * 1.4 });
}
}
const parkCap = getFreeCellCapacity(this.state);
for (let i = 0; i < parkCap; i++) {
if (drag.source.zone === 'freeCell' && drag.source.index === i) continue;
if (!canMoveToFreeCell(drag.cards, this.state, i)) continue;
const pos = this.layout.freeCells[i];
if (!pos) continue;
const area = overlapArea(leadX, leadY, pos.x - 12, pos.y - 12, cardW + 24, cardH + 24);
if (area > 0) {
candidates.push({ target: { zone: 'freeCell', index: i }, score: area });
}
}
if (!candidates.length) return null;
candidates.sort((a, b) => b.score - a.score);
return candidates[0].target;
}
if (drag.cards.length === 1) {
for (let f = 0; f < 4; f++) {
if (drag.source.zone === 'foundation' && drag.source.index === f) continue;
const spiderHintDrop = isSpiderMode(this.state);
if (!spiderHintDrop && !canMoveToFoundation(leadCard, f, this.state)) continue;
const area = overlapArea(leadX, leadY, foundations[f].x - 10, foundations[f].y - 10, cardW + 20, cardH + 20);
if (area > 0) {
candidates.push({
target: { zone: 'foundation', index: f },
score: spiderHintDrop ? area * 0.1 : area * 1.35,
});
}
}
}
const parkCap = getFreeCellCapacity(this.state);
for (let i = 0; i < parkCap; i++) {
if (drag.source.zone === 'freeCell' && drag.source.index === i) continue;
if (!canMoveToFreeCell(drag.cards, this.state, i)) continue;
const pos = this.layout.freeCells[i];
if (!pos) continue;
const area = overlapArea(leadX, leadY, pos.x - 10, pos.y - 10, cardW + 20, cardH + 20);
if (area > 0) {
candidates.push({ target: { zone: 'freeCell', index: i }, score: area });
}
}
const colCount = getTableauColumnCount(this.state);
const isFC = isFreeCellMode(this.state);
for (let col = 0; col < colCount; col++) {
if (drag.source.zone === 'tableau' && drag.source.index === col) continue;
if (isFC && drag.cards.length > 1 && drag.cards.length > getSupermoveLimit(this.state, col)) {
continue;
}
const pile = this.state.tableau[col] || [];
const offsets = this.getTableauCardOffsets(pile);
if (pile.length > 0 && canTuckAtTableauBase(drag.cards, col, this.state)) {
const baseY = tableau[col].y;
const baseZoneH = Math.max(36, Math.min(cardH * 0.45, offsets[pile.length - 1] + 18));
const baseArea = overlapArea(leadX, leadY, tableau[col].x - 12, baseY - 24, cardW + 24, baseZoneH + 20);
if (baseArea > 0 && leadY < baseY + cardH * 0.28) {
candidates.push({
target: { zone: 'tableau', index: col, insertAtBase: true },
score: baseArea * 1.45,
});
}
}
if (!canStackOnTableau(leadCard, col, this.state)) continue;
const topY = pile.length ? tableau[col].y + offsets[pile.length - 1] : tableau[col].y;
const area = overlapArea(leadX, leadY, tableau[col].x - 12, topY - 16, cardW + 24, cardH + 42);
if (area > 0) {
candidates.push({ target: { zone: 'tableau', index: col }, score: area });
}
}
if (!candidates.length) return null;
candidates.sort((a, b) => b.score - a.score);
return candidates[0].target;
}
getPointerCoords(e) {
const rect = this.canvas.getBoundingClientRect();
return {
x: e.clientX - rect.left,
y: e.clientY - rect.top,
};
}
bindEvents() {
const scheduleResize = () => {
if (this._resizeRaf) return;
this._resizeRaf = requestAnimationFrame(() => {
this._resizeRaf = null;
this.resize();
});
};
window.addEventListener('resize', scheduleResize);
if (typeof ResizeObserver !== 'undefined') {
this._resizeObserver = new ResizeObserver(scheduleResize);
if (this.canvas.parentElement) this._resizeObserver.observe(this.canvas.parentElement);
const topRail = document.getElementById('top-rail');
const bottomDock = document.getElementById('bottom-dock');
if (topRail) this._resizeObserver.observe(topRail);
if (bottomDock) this._resizeObserver.observe(bottomDock);
}
this.canvas.addEventListener('pointerdown', (e) => {
if (!this.state || this.state.phase !== 'playing') return;
if (e.button !== 0 && e.pointerType === 'mouse') return;
const { x, y } = this.getPointerCoords(e);
const hit = this.hitTest(x, y);
if (this.armedScrollSlot) {
if (hit && hit.card) {
this.cb.onScrollTarget(hit);
} else {
this.cb.onScrollTarget(null);
}
return;
}
if (!hit) {
this.pyramidSelection = null;
this.cb.onSelectCard?.(null, null);
return;
}
if (hit.zone === 'stock') {
this.pyramidSelection = null;
this.cb.onSelectCard?.(null, null);
this.cb.onStockClick();
return;
}
if (!hit.card || !hit.card.faceUp) {
this.cb.onSelectCard?.(null, null);
return;
}
this.cb.onSelectCard?.(hit.card, { zone: hit.zone, index: hit.index, cardIndex: hit.cardIndex });
if (isPyramidMode(this.state)) {
if (hit.zone === 'pyramid' && !isPyramidCardExposed(this.state.pyramid, hit.index)) {
this.cb.onBlocked?.('Clear the two overlapping Pyramid cards beneath this stone first.');
this.shakeCard(hit.card.id);
return;
}
}
if (isTriPeaksMode(this.state)) {
if (hit.zone === 'waste') {
return;
}
if (hit.zone === 'peak' && !isPeakCardExposed(this.state.peaks, hit.index)) {
this.cb.onBlocked?.('Clear the overlapping Peak cards beneath this card first.');
this.shakeCard(hit.card.id);
return;
}
}
let cards = [hit.card];
if (hit.zone === 'tableau') {
if (hit.index === 6 && isCol7Sealed(this.state)) {
this.cb.onBlocked?.('Wax-Sealed Column 7: Ascend 1 Ace to a Foundation to break the seal.');
this.shakeCard(hit.card.id);
return;
}
cards = this.state.tableau[hit.index].slice(hit.cardIndex);
if (!isValidDraggableRun(cards, this.state, hit.index)) {
this.cb.onBlocked?.('Move the unlinked cards resting on top of this card first.');
return;
}
}
try {
this.canvas.setPointerCapture(e.pointerId);
} catch {
}
this.drag = {
pointerId: e.pointerId,
pointerType: e.pointerType || 'mouse',
source: { zone: hit.zone, index: hit.index, cardIndex: hit.cardIndex },
cards,
cardIds: new Set(cards.map((c) => c.id)),
startX: x,
startY: y,
currX: x,
currY: y,
prevX: x,
velX: 0,
grabOffsetX: x - hit.cardX,
grabOffsetY: y - hit.cardY,
isDragging: false,
};
this.requestRender();
});
this.canvas.addEventListener('pointermove', (e) => {
const { x, y } = this.getPointerCoords(e);
if (this.drag && e.pointerId === this.drag.pointerId) {
const dx = x - this.drag.startX;
const dy = y - this.drag.startY;
const dragThreshold = this.drag.pointerType === 'touch' ? 8 : 3;
if (!this.drag.isDragging && Math.hypot(dx, dy) > dragThreshold) {
this.drag.isDragging = true;
this.cb.onDragStart?.();
}
this.drag.velX = (x - this.drag.currX) * 0.65 + this.drag.velX * 0.35;
this.drag.currX = x;
this.drag.currY = y;
this.canvas.style.cursor = 'grabbing';
this.requestRender();
return;
}
const hit = this.hitTest(x, y);
if (hit && (hit.zone === 'stock' || (hit.card && (hit.card.faceUp || this.armedScrollSlot?.needsTarget === 'facedown')))) {
this.canvas.style.cursor = this.armedScrollSlot ? 'crosshair' : 'pointer';
this.hoveredHit = hit.card && hit.card.faceUp ? hit : null;
const nextHover = hit.card ? hit.card.id : null;
if (nextHover !== this.hoveredCardId) {
this.hoveredCardId = nextHover;
this.cb.onHoverCard?.(hit.card && hit.card.faceUp ? hit.card : null);
this.requestRender();
}
} else {
this.canvas.style.cursor = this.armedScrollSlot ? 'crosshair' : 'default';
this.hoveredHit = null;
if (this.hoveredCardId !== null) {
this.hoveredCardId = null;
this.cb.onHoverCard?.(null);
this.requestRender();
}
}
});
const finishPointer = (e) => {
if (!this.drag || e.pointerId !== this.drag.pointerId) return;
const drag = this.drag;
this.drag = null;
this.canvas.style.cursor = 'default';
try {
this.canvas.releasePointerCapture(e.pointerId);
} catch {
}
const runTapAction = () => {
this.activeHint = null;
if (isPyramidMode(this.state)) {
const tappedCard = drag.cards[0];
const tappedSrc = drag.source;
if (getPyramidSoloRule(tappedCard, this.state)) {
this.pyramidSelection = null;
this.cb.onMove(tappedSrc, { zone: 'discard', index: 0 });
return;
}
if (this.pyramidSelection) {
const sel = this.pyramidSelection;
if (sel.card.id === tappedCard.id) {
this.pyramidSelection = null;
return;
}
if (getPyramidPairRule(sel.card, tappedCard, this.state)) {
this.pyramidSelection = null;
this.cb.onMove(sel.source, tappedSrc);
return;
}
}
const allMoves = findAllPyramidLegalMoves(this.state, getFreeCells);
const partners = [];
for (const m of allMoves) {
if (m.isSolo) continue;
const srcMatch =
m.source.zone === tappedSrc.zone && (tappedSrc.zone === 'waste' || m.source.index === tappedSrc.index);
const dstMatch =
m.target.zone === tappedSrc.zone && (tappedSrc.zone === 'waste' || m.target.index === tappedSrc.index);
if (srcMatch) partners.push(m.target);
else if (dstMatch) partners.push(m.source);
}
if ((this.options.singleTapSmartMove || this.state?.funMode) && partners.length === 1) {
this.pyramidSelection = null;
this.cb.onMove(tappedSrc, partners[0]);
return;
}
this.pyramidSelection = { source: tappedSrc, card: tappedCard };
if (partners.length === 0) {
this.shakeCard(tappedCard.id);
}
return;
}
if ((this.options.singleTapSmartMove || this.state?.funMode || isTriPeaksMode(this.state)) && this.cb.onSmartTap) {
const moved = this.cb.onSmartTap(drag.source, drag.cards[0], drag.cards);
if (!moved) {
this.shakeCard(drag.cards[0]?.id);
}
} else if (drag.cards.length === 1 && drag.source.zone !== 'foundation') {
this.cb.onSingleTapFoundation?.(drag.source, drag.cards[0]);
}
};
if (!drag.isDragging) {
runTapAction();
return;
}
this.lastTap = null;
const dropTarget = this.findBestDropTarget(drag);
if (dropTarget) {
this.cb.onMove(drag.source, dropTarget);
} else {
for (const c of drag.cards) {
const a = this.actors.get(c.id);
if (a) a.zBoost = Math.min(a.zBoost, 90);
}
if (drag.pointerType === 'touch') {
runTapAction();
} else {
this.cb.onDropCancelled?.();
}
}
this.cb.onSelectCard?.(drag.cards[0] || null, drag.source, true);
this.requestRender();
};
const cancelPointer = (e) => {
if (!this.drag || (e.pointerId !== undefined && e.pointerId !== this.drag.pointerId)) return;
const drag = this.drag;
this.drag = null;
this.lastTap = null;
if (this.canvas.hasPointerCapture?.(e.pointerId)) {
try {
this.canvas.releasePointerCapture(e.pointerId);
} catch {
}
}
for (const c of drag.cards) {
const a = this.actors.get(c.id);
if (a) a.zBoost = Math.min(a.zBoost, 90);
}
this.cb.onSelectCard?.(null, null);
this.requestRender();
};
this.canvas.addEventListener('pointerup', finishPointer);
this.canvas.addEventListener('pointercancel', cancelPointer);
}
hasActiveAnimation() {
if (this.drag) return true;
if (this.boardShake > 0) return true;
if (this.activeHint) return true;
if (this.cascadeFX.active || this.cascadeFX.intensity > 0 || this.cascadeFX.flash > 0) return true;
if (
this.particles.length > 0 ||
this.popups.length > 0 ||
this.fireworkShells.length > 0 ||
this.confetti.length > 0 ||
this.magicTrails.length > 0 ||
this.coinArcs.length > 0
) {
return true;
}
if (this._frameTargets) {
for (const [id, target] of this._frameTargets.entries()) {
const actor = this.actors.get(id);
if (!actor) continue;
if (
Math.abs(target.x - actor.x) > 0.25 ||
Math.abs(target.y - actor.y) > 0.25 ||
Math.abs(actor.rot) > 0.002 ||
Math.abs(actor.scale - 1) > 0.002 ||
actor.lift > 0.005 ||
actor.zBoost > 0 ||
(actor.shake || 0) > 0 ||
(actor.flipProgress || 0) > 0 ||
(actor.dealDelay || 0) > 0
) {
return true;
}
}
}
return false;
}
requestRender() {
this._dirty = true;
if (!this._loopStarted || !this._tick || this._rafId !== null) return;
this.lastFrameTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
this._rafId = requestAnimationFrame(this._tick);
}
startLoop() {
if (this._loopStarted) return;
this._loopStarted = true;
const hubEl = document.getElementById('hub-screen');
const splashEl = document.getElementById('splash-screen');
const isTabletopCovered = () => {
const splashActive =
splashEl &&
splashEl.isConnected &&
!splashEl.classList.contains('hidden') &&
!splashEl.classList.contains('fade-out');
const hubActive = hubEl && !hubEl.classList.contains('hidden');
return document.hidden || Boolean(hubActive) || Boolean(splashActive);
};
if (typeof MutationObserver !== 'undefined') {
const overlayObs = new MutationObserver(() => {
if (!isTabletopCovered()) this.requestRender();
});
if (hubEl) overlayObs.observe(hubEl, { attributes: true, attributeFilter: ['class'] });
if (splashEl) overlayObs.observe(splashEl, { attributes: true, attributeFilter: ['class'] });
}
document.addEventListener('visibilitychange', () => {
if (!document.hidden && !isTabletopCovered()) this.requestRender();
});
this._tick = (now) => {
this._rafId = null;
if (isTabletopCovered()) {
return;
}
const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
this.lastFrameTime = now;
this.elapsedTime += dt;
this._dirty = false;
this.update(dt);
this.render();
if (this._dirty || this.hasActiveAnimation()) {
this._rafId = requestAnimationFrame(this._tick);
}
};
this.requestRender();
}
update(dt) {
if (this.options.animationSpeed !== 'reduced') {
for (const m of this.dustMotes) {
m.nx += m.vx * dt;
m.ny += m.vy * dt;
if (m.ny < -0.05) {
m.ny = 1.05;
m.nx = Math.random();
}
if (m.nx < -0.05) m.nx = 1.05;
if (m.nx > 1.05) m.nx = -0.05;
}
}
for (let i = this.particles.length - 1; i >= 0; i--) {
const p = this.particles[i];
p.x += p.vx * dt;
p.y += p.vy * dt;
p.vy += 190 * dt;
p.life -= dt;
if (p.life <= 0) this.particles.splice(i, 1);
}
if (this.boardShake > 0) {
this.boardShake = Math.max(0, this.boardShake - dt * 5.2);
}
if (this.activeHint) {
this.activeHint.timer -= dt;
if (this.activeHint.timer <= 0) {
this.activeHint = null;
}
}
if (this.cascadeFX.active) {
this.cascadeFX.timer += dt;
this.cascadeFX.intensity = Math.min(1, this.cascadeFX.intensity + dt * 2.4);
} else if (this.cascadeFX.intensity > 0) {
this.cascadeFX.intensity = Math.max(0, this.cascadeFX.intensity - dt * 1.8);
}
if (this.cascadeFX.flash > 0) {
this.cascadeFX.flash = Math.max(0, this.cascadeFX.flash - dt * 1.9);
}
for (let i = this.fireworkShells.length - 1; i >= 0; i--) {
const sh = this.fireworkShells[i];
sh.progress += dt / sh.duration;
const ease = 1 - Math.pow(1 - Math.min(1, sh.progress), 2);
sh.x = sh.startX + (sh.targetX - sh.startX) * ease;
sh.y = sh.startY + (sh.targetY - sh.startY) * ease;
if (Math.random() < 0.75) {
this.particles.push({
x: sh.x + (Math.random() - 0.5) * 4,
y: sh.y + 4,
vx: (Math.random() - 0.5) * 28,
vy: 25 + Math.random() * 35,
size: 1.8 + Math.random() * 1.5,
color: '#ffe699',
life: 0.22 + Math.random() * 0.14,
maxLife: 0.36,
});
}
if (sh.progress >= 1) {
this.detonateFirework(sh);
this.fireworkShells.splice(i, 1);
}
}
for (let i = this.magicTrails.length - 1; i >= 0; i--) {
this.magicTrails[i].life -= dt;
if (this.magicTrails[i].life <= 0) this.magicTrails.splice(i, 1);
}
for (let i = this.confetti.length - 1; i >= 0; i--) {
const cf = this.confetti[i];
cf.x += cf.vx * dt;
cf.y += cf.vy * dt;
cf.vx *= 0.985;
cf.vy += 170 * dt;
cf.rot += cf.vRot * dt;
cf.life -= dt;
if (cf.life <= 0) this.confetti.splice(i, 1);
}
for (let i = this.coinArcs.length - 1; i >= 0; i--) {
const c = this.coinArcs[i];
if (c.delay > 0) {
c.delay -= dt;
continue;
}
c.progress += dt / c.duration;
c.spin += dt * 14;
if (c.progress >= 1) {
this.spawnSparks(c.targetX, c.targetY + 8, '#ffe278', 4);
this.coinArcs.splice(i, 1);
}
}
for (let i = this.popups.length - 1; i >= 0; i--) {
const pop = this.popups[i];
pop.y += pop.vy * dt;
pop.vy *= 0.96;
pop.life -= dt;
if (pop.life <= 0) this.popups.splice(i, 1);
}
if (this.particles.length > 120) this.particles.splice(0, this.particles.length - 120);
if (this.confetti.length > 90) this.confetti.splice(0, this.confetti.length - 90);
if (this.magicTrails.length > 48) this.magicTrails.splice(0, this.magicTrails.length - 48);
if (this.popups.length > 14) this.popups.splice(0, this.popups.length - 14);
if (!this.state || !this.layout) return;
const targets = this.computeCardTargets();
this._frameTargets = targets;
const stiffness =
this.options.animationSpeed === 'snappy'
? 26
: this.options.animationSpeed === 'reduced'
? 40
: 17;
for (const [id, target] of targets.entries()) {
let actor = this.actors.get(id);
if (!actor) {
actor = {
x: target.x,
y: target.y,
vx: 0,
vy: 0,
rot: 0,
scale: 1,
lift: 0,
zBoost: 0,
};
this.actors.set(id, actor);
}
if (this.drag && this.drag.isDragging && this.drag.cardIds.has(id)) {
const stackIdx = this.drag.cards.findIndex((c) => c.id === id);
const dragStepY = this.layout.cardH * 0.255;
const desiredX = this.drag.currX - this.drag.grabOffsetX;
const desiredY = this.drag.currY - this.drag.grabOffsetY + stackIdx * dragStepY;
const trailRate = Math.max(11, 34 - stackIdx * 4.4);
actor.x += (desiredX - actor.x) * Math.min(1, dt * trailRate);
actor.y += (desiredY - actor.y) * Math.min(1, dt * trailRate);
const baseRot = Math.max(-0.14, Math.min(0.14, this.drag.velX * 0.0045));
const targetRot = Math.max(-0.18, Math.min(0.18, baseRot * (1 + stackIdx * 0.14)));
actor.rot += (targetRot - actor.rot) * Math.min(1, dt * Math.max(9, 16 - stackIdx * 1.4));
actor.scale += (1.045 - actor.scale) * Math.min(1, dt * 18);
actor.lift += (1.0 - actor.lift) * Math.min(1, dt * 18);
actor.zBoost = 1000 + stackIdx;
} else if ((actor.dealDelay || 0) > 0) {
actor.dealDelay = Math.max(0, actor.dealDelay - dt);
} else {
const dx = target.x - actor.x;
const dy = target.y - actor.y;
const dist = Math.hypot(dx, dy);
const factor = 1 - Math.exp(-stiffness * dt);
actor.x += dx * factor;
actor.y += dy * factor;
actor.rot += (0 - actor.rot) * factor;
actor.scale += (1 - actor.scale) * factor;
const targetLift = dist > 18 ? Math.min(0.75, dist / 240) : 0;
actor.lift += (targetLift - actor.lift) * Math.min(1, dt * 14);
const zDecay = dist < 4 ? 750 : 320;
actor.zBoost = Math.max(0, actor.zBoost - dt * zDecay);
if (
Math.abs(target.x - actor.x) <= 0.25 &&
Math.abs(target.y - actor.y) <= 0.25 &&
Math.abs(actor.rot) <= 0.002 &&
Math.abs(actor.scale - 1) <= 0.002 &&
actor.lift <= 0.005
) {
actor.x = target.x;
actor.y = target.y;
actor.rot = 0;
actor.scale = 1;
actor.lift = 0;
actor.zBoost = 0;
}
}
if (actor.shake) {
actor.shake = Math.max(0, actor.shake - dt * 4.5);
}
if (actor.flipProgress > 0) {
const flipDur = this.options.animationSpeed === 'snappy' ? 0.14 : 0.24;
actor.flipProgress += dt / flipDur;
if (actor.flipProgress >= 1) {
actor.flipProgress = 0;
}
}
}
}
render() {
const ctx = this.ctx;
ctx.save();
ctx.scale(this.dpr, this.dpr);
if (this.boardShake > 0) {
const mag = this.boardShake * 3.8;
ctx.translate(
Math.sin(this.elapsedTime * 68) * mag,
Math.cos(this.elapsedTime * 54) * mag * 0.7
);
}
this.renderTabletop(ctx);
this.renderReactiveAtmosphere(ctx);
this.renderCascadeSunburst(ctx);
this.renderDustMotes(ctx);
if (this.state && this.layout) {
this.renderBoardSockets(ctx);
this.renderCandles(ctx);
this.renderAllCards(ctx);
this.renderRuleBenderIndicators(ctx);
this.renderHintOverlay(ctx);
this.renderCascadeMagicAndFireworks(ctx);
this.renderParticles(ctx);
this.renderPopups(ctx);
}
ctx.restore();
}
ensureTabletopCache(w, h, mode, roundNumber = 1) {
const imgLoaded = Boolean(this.assets.tabletop && this.assets.tabletop.complete && this.assets.tabletop.naturalWidth > 0);
const isFinale = roundNumber === 18;
const cacheKey = `${w}x${h}:${mode}:${isFinale ? 'f' : 'n'}:${imgLoaded ? 1 : 0}`;
if (this._bgCache && this._bgCacheKey === cacheKey) return this._bgCache;
const off = document.createElement('canvas');
off.width = Math.max(1, Math.round(w));
off.height = Math.max(1, Math.round(h));
const bctx = off.getContext('2d');
const baseGrad = bctx.createRadialGradient(w * 0.5, h * 0.25, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
baseGrad.addColorStop(0, '#332418');
baseGrad.addColorStop(0.55, '#211710');
baseGrad.addColorStop(1, '#120c08');
bctx.fillStyle = baseGrad;
bctx.fillRect(0, 0, w, h);
if (imgLoaded) {
const img = this.assets.tabletop;
const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
const dw = img.naturalWidth * scale;
const dh = img.naturalHeight * scale;
bctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}
const washes = {
tripeaks: 'rgba(16, 34, 56, 0.22)',
pyramid: 'rgba(56, 30, 12, 0.16)',
freecell: 'rgba(18, 28, 48, 0.24)',
spider: 'rgba(34, 18, 26, 0.20)',
yukon: isFinale ? 'rgba(36, 26, 18, 0.14)' : 'rgba(18, 28, 34, 0.20)',
};
if (washes[mode]) {
bctx.fillStyle = washes[mode];
bctx.fillRect(0, 0, w, h);
}
if (mode === 'tripeaks') {
const moon = bctx.createLinearGradient(w * 0.96, 0, w * 0.22, h * 0.85);
moon.addColorStop(0, 'rgba(162, 212, 255, 0.20)');
moon.addColorStop(0.42, 'rgba(116, 174, 228, 0.08)');
moon.addColorStop(1, 'rgba(8, 12, 20, 0.36)');
bctx.fillStyle = moon;
bctx.fillRect(0, 0, w, h);
} else if (mode === 'pyramid') {
for (const sx of [w * 0.12, w * 0.88]) {
const sconce = bctx.createRadialGradient(sx, h * 0.14, 10, sx, h * 0.22, Math.max(w, h) * 0.48);
sconce.addColorStop(0, 'rgba(248, 198, 104, 0.18)');
sconce.addColorStop(0.5, 'rgba(218, 148, 56, 0.06)');
sconce.addColorStop(1, 'rgba(0, 0, 0, 0)');
bctx.fillStyle = sconce;
bctx.fillRect(0, 0, w, h);
}
} else if (mode === 'freecell') {
const ward = bctx.createRadialGradient(w * 0.5, h * 0.06, 12, w * 0.5, h * 0.24, Math.max(w, h) * 0.62);
ward.addColorStop(0, 'rgba(126, 214, 255, 0.22)');
ward.addColorStop(0.44, 'rgba(72, 152, 224, 0.09)');
ward.addColorStop(1, 'rgba(6, 10, 18, 0.44)');
bctx.fillStyle = ward;
bctx.fillRect(0, 0, w, h);
} else if (mode === 'spider') {
const ash = bctx.createRadialGradient(w * 0.82, h * 0.18, 14, w * 0.65, h * 0.35, Math.max(w, h) * 0.7);
ash.addColorStop(0, 'rgba(198, 188, 206, 0.14)');
ash.addColorStop(0.55, 'rgba(92, 74, 88, 0.05)');
ash.addColorStop(1, 'rgba(8, 6, 10, 0.42)');
bctx.fillStyle = ash;
bctx.fillRect(0, 0, w, h);
bctx.save();
bctx.strokeStyle = 'rgba(224, 216, 232, 0.065)';
bctx.lineWidth = 1;
const webR = Math.min(w, h) * 0.22;
for (const corner of [
{ cx: 0, cy: 0, a0: 0, a1: Math.PI * 0.5 },
{ cx: w, cy: 0, a0: Math.PI * 0.5, a1: Math.PI },
]) {
for (let rIdx = 1; rIdx <= 3; rIdx++) {
bctx.beginPath();
bctx.arc(corner.cx, corner.cy, (webR * rIdx) / 3, corner.a0, corner.a1);
bctx.stroke();
}
for (let ray = 1; ray <= 3; ray++) {
const ang = corner.a0 + ((corner.a1 - corner.a0) * ray) / 4;
bctx.beginPath();
bctx.moveTo(corner.cx, corner.cy);
bctx.lineTo(corner.cx + Math.cos(ang) * webR, corner.cy + Math.sin(ang) * webR);
bctx.stroke();
}
}
bctx.restore();
} else if (mode === 'yukon') {
const split = bctx.createLinearGradient(0, h * 0.5, w, h * 0.45);
split.addColorStop(0, 'rgba(244, 174, 78, 0.16)');
split.addColorStop(0.48, 'rgba(0, 0, 0, 0)');
split.addColorStop(1, 'rgba(128, 152, 174, 0.18)');
bctx.fillStyle = split;
bctx.fillRect(0, 0, w, h);
if (isFinale) {
const dawn = bctx.createLinearGradient(0, 0, 0, h * 0.36);
dawn.addColorStop(0, 'rgba(255, 212, 118, 0.22)');
dawn.addColorStop(1, 'rgba(255, 212, 118, 0)');
bctx.fillStyle = dawn;
bctx.fillRect(0, 0, w, h * 0.36);
}
}
const topRgbs = {
klondike: '240, 186, 108',
tripeaks: '148, 198, 236',
pyramid: '236, 184, 108',
freecell: '148, 206, 248',
spider: '224, 176, 196',
yukon: isFinale ? '252, 204, 118' : '148, 204, 224',
};
const topRgb = topRgbs[mode] || topRgbs.klondike;
const overhead = bctx.createRadialGradient(w * 0.24, h * 0.18, 10, w * 0.45, h * 0.35, Math.max(w, h) * 0.72);
overhead.addColorStop(0, `rgba(${topRgb}, 0.13)`);
overhead.addColorStop(0.45, `rgba(${topRgb}, 0.04)`);
overhead.addColorStop(1, 'rgba(6, 5, 4, 0.42)');
bctx.fillStyle = overhead;
bctx.fillRect(0, 0, w, h);
this._bgCache = off;
this._bgCacheKey = cacheKey;
return off;
}
renderTabletop(ctx) {
const { width: w, height: h } = this;
const mode = this.state?.gameMode || 'klondike';
const roundNum = this.state?.roundNumber || 1;
const bg = this.ensureTabletopCache(w, h, mode, roundNum);
ctx.drawImage(bg, 0, 0, w, h);
const moteRgbs = {
klondike: '255, 224, 150',
tripeaks: '188, 228, 255',
pyramid: '255, 214, 134',
freecell: '154, 224, 255',
spider: '234, 206, 220',
yukon: roundNum === 18 ? '255, 226, 148' : '176, 250, 224',
};
this._activeMoteRgb = moteRgbs[mode] || moteRgbs.klondike;
}
renderReactiveAtmosphere(ctx) {
if (!this.state) return;
const { width: w, height: h } = this;
const reduced = this.options.animationSpeed === 'reduced';
const breathe = reduced ? 1 : 0.86 + 0.14 * Math.sin(this.elapsedTime * 2.1);
const streak = this.state.streak || 0;
const targetScore = this.state.encounter?.targetScore || Infinity;
const wardHolds = (this.state.score || 0) >= targetScore;
const isBoss = Boolean(this.state.encounter?.isBoss);
const candlesLeft = this.state.candles ?? 3;
const magicLeft = this.state.magicCandles || 0;
if (streak >= 3) {
const sAlpha = Math.min(0.17, (0.055 + (streak - 2) * 0.018) * breathe);
const fireGrad = ctx.createRadialGradient(w * 0.08, h * 0.52, 10, w * 0.12, h * 0.52, Math.max(w, h) * 0.56);
fireGrad.addColorStop(0, `rgba(255, 172, 64, ${sAlpha.toFixed(3)})`);
fireGrad.addColorStop(0.5, `rgba(232, 128, 38, ${(sAlpha * 0.42).toFixed(3)})`);
fireGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
ctx.fillStyle = fireGrad;
ctx.fillRect(0, 0, w, h);
}
if (magicLeft > 0 && candlesLeft > 0 && candlesLeft <= magicLeft && this.layout?.stock) {
const sx = this.layout.stock.x + this.layout.cardW * 0.5;
const sy = this.layout.stock.y + this.layout.cardH * 0.5;
const rad = Math.max(this.layout.cardW, this.layout.cardH) * 1.15;
const sAlpha = 0.16 * breathe;
const sapGrad = ctx.createRadialGradient(sx, sy, 6, sx, sy, rad);
sapGrad.addColorStop(0, `rgba(104, 214, 255, ${sAlpha.toFixed(3)})`);
sapGrad.addColorStop(0.6, `rgba(68, 168, 236, ${(sAlpha * 0.35).toFixed(3)})`);
sapGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
ctx.fillStyle = sapGrad;
ctx.fillRect(0, 0, w, h);
}
if (this.state.gameMode === 'freecell') {
const wsAlpha = 0.08 * breathe;
const wsGrad = ctx.createRadialGradient(w * 0.5, h * 0.08, 8, w * 0.5, h * 0.22, Math.max(w, h) * 0.44);
wsGrad.addColorStop(0, `rgba(116, 208, 255, ${wsAlpha.toFixed(3)})`);
wsGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
ctx.fillStyle = wsGrad;
ctx.fillRect(0, 0, w, h);
}
if (wardHolds) {
const gAlpha = 0.11 * breathe;
const goldRim = ctx.createRadialGradient(w * 0.5, h * 0.45, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
goldRim.addColorStop(0, 'rgba(255, 224, 132, 0)');
goldRim.addColorStop(0.7, `rgba(246, 198, 92, ${(gAlpha * 0.45).toFixed(3)})`);
goldRim.addColorStop(1, `rgba(255, 214, 112, ${gAlpha.toFixed(3)})`);
ctx.fillStyle = goldRim;
ctx.fillRect(0, 0, w, h);
} else if (isBoss || candlesLeft <= 1) {
const mAlpha = (isBoss && candlesLeft <= 1 ? 0.19 : 0.12) * breathe;
const mist = ctx.createRadialGradient(w * 0.94, h * 0.22, 16, w * 0.85, h * 0.36, Math.max(w, h) * 0.62);
mist.addColorStop(0, `rgba(148, 164, 184, ${mAlpha.toFixed(3)})`);
mist.addColorStop(0.55, `rgba(92, 108, 126, ${(mAlpha * 0.38).toFixed(3)})`);
mist.addColorStop(1, 'rgba(0, 0, 0, 0)');
ctx.fillStyle = mist;
ctx.fillRect(0, 0, w, h);
}
}
renderDustMotes(ctx) {
if (this.options.animationSpeed === 'reduced') return;
ctx.save();
const moteRgb = this._activeMoteRgb || '255, 224, 150';
for (const m of this.dustMotes) {
const alpha = 0.12 + 0.18 * (Math.sin(this.elapsedTime * 1.4 + m.phase) * 0.5 + 0.5);
ctx.fillStyle = `rgba(${moteRgb}, ${alpha})`;
ctx.beginPath();
ctx.arc(m.nx * this.width, m.ny * this.height, m.size, 0, Math.PI * 2);
ctx.fill();
}
ctx.restore();
}
drawCarvedSocket(ctx, x, y, w, h, opts = {}) {
const r = w * 0.085;
const {
label = '',
suit = null,
highlight = false,
brassBorder = false,
frosted = false,
dimmed = false,
} = opts;
ctx.save();
roundRectPath(ctx, x, y, w, h, r);
ctx.fillStyle = dimmed ? 'rgba(10, 18, 14, 0.22)' : 'rgba(8, 18, 14, 0.34)';
ctx.fill();
ctx.strokeStyle = highlight
? 'rgba(255, 214, 102, 0.95)'
: frosted
? 'rgba(148, 218, 255, 0.7)'
: brassBorder
? 'rgba(218, 172, 82, 0.78)'
: 'rgba(206, 174, 114, 0.32)';
ctx.lineWidth = highlight ? 2.8 : brassBorder ? 2 : 1.25;
if (highlight) {
ctx.shadowColor = 'rgba(255, 206, 92, 0.85)';
ctx.shadowBlur = 16;
}
ctx.stroke();
ctx.shadowBlur = 0;
if (suit) {
const meta = SUIT_META[suit];
drawSuitPip(
ctx,
suit,
x + w * 0.5,
y + h * 0.5,
w * 0.34,
meta.color === 'red' ? 'rgba(220, 120, 100, 0.32)' : 'rgba(225, 212, 180, 0.28)',
this.getActiveSuitTheme()
);
}
if (label) {
ctx.fillStyle = brassBorder ? 'rgba(240, 204, 128, 0.72)' : 'rgba(225, 206, 168, 0.45)';
ctx.font = `600 ${Math.max(8.5, Math.round(Math.min(13, w * 0.145)))}px "IM Fell English SC", Georgia, serif`;
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillText(label, x + w * 0.5, y + h * 0.5, Math.max(16, w - 6));
}
ctx.restore();
}
renderBoardSockets(ctx) {
const { cardW, cardH, stock, waste, freeCell, foundations, tableau } = this.layout;
const dragging = this.drag && this.drag.isDragging;
const leadCard = dragging ? this.drag.cards[0] : null;
const wasteTop = this.state.waste.length ? this.state.waste[this.state.waste.length - 1] : null;
const isTriPeaks = isTriPeaksMode(this.state);
const isPyramid = isPyramidMode(this.state);
const isFreeCell = isFreeCellMode(this.state);
const isSpider = isSpiderMode(this.state);
const isYukon = isYukonMode(this.state);
if (!isFreeCell) {
const isFun = Boolean(this.state?.funMode);
if (!(isFun && isYukon)) {
const canRecycle =
this.state.stock.length === 0 &&
(isSpider || isYukon
? !isFun && this.state.candles > 0
: (isTriPeaks ? this.state.waste.length > 1 : this.state.waste.length > 0) &&
(isFun || this.state.candles > 0));
this.drawCarvedSocket(ctx, stock.x, stock.y, cardW, cardH, {
label: canRecycle
? isYukon
? '✦ VAULT'
: isSpider
? '✦ LOOM'
: '↻ REDRAW'
: this.state.stock.length === 0
? 'EMPTY'
: '',
brassBorder: canRecycle,
dimmed: !canRecycle && this.state.stock.length === 0,
});
}
if (isSpider) {
const vaultsDone = this.state.spiderVaultsCompleted || 0;
const wavesLeft = getSpiderStockWavesLeft(this.state.stock.length);
const parkRightBound =
getFreeCellCapacity(this.state) > 0 && this.layout.freeCells?.[0]
? this.layout.freeCells[0].x
: foundations[0]?.x || waste.x + cardW * 2;
const maxInfoW = Math.max(42, parkRightBound - waste.x - 4);
ctx.save();
ctx.fillStyle = 'rgba(248, 224, 160, 0.88)';
ctx.font = `700 ${Math.max(9, Math.round(Math.min(12.5, cardW * 0.15)))}px "IM Fell English SC", Georgia, serif`;
ctx.textAlign = 'left';
ctx.textBaseline = 'middle';
ctx.fillText(
cardW < 64 ? `♛ ${vaultsDone}/4` : `♛ VAULTS: ${vaultsDone} / 4`,
waste.x + 2,
waste.y + cardH * 0.36,
maxInfoW
);
ctx.fillStyle = wavesLeft > 0 ? 'rgba(226, 174, 190, 0.9)' : 'rgba(244, 198, 112, 0.85)';
ctx.font = `600 ${Math.max(8.5, Math.round(Math.min(11.5, cardW * 0.13)))}px "IM Fell English SC", Georgia, serif`;
ctx.fillText(
wavesLeft > 0
? cardW < 64
? `✦ ${wavesLeft}W`
: `✦ ${wavesLeft} WAVE${wavesLeft === 1 ? '' : 'S'} LEFT`
: '✦ LOOM',
waste.x + 2,
waste.y + cardH * 0.64,
maxInfoW
);
ctx.restore();
} else if (isYukon) {
const hiddenLeft = (this.state.tableau || []).reduce(
(sum, col) => sum + col.filter((c) => !c.faceUp).length,
0
);
const parkRightBound =
getFreeCellCapacity(this.state) > 0 && this.layout.freeCells?.[0]
? this.layout.freeCells[0].x
: foundations[0]?.x || waste.x + cardW * 2;
const maxInfoW = Math.max(46, parkRightBound - waste.x - 6);
ctx.save();
ctx.fillStyle = 'rgba(128, 232, 196, 0.92)';
ctx.font = `700 ${Math.max(9, Math.round(Math.min(12.5, cardW * 0.15)))}px "IM Fell English SC", Georgia, serif`;
ctx.textAlign = 'left';
ctx.textBaseline = 'middle';
ctx.fillText(cardW < 64 ? '✦ UNBOUND' : '✦ UNBOUND LIFT', waste.x + 2, waste.y + cardH * 0.36, maxInfoW);
ctx.fillStyle = 'rgba(244, 214, 146, 0.88)';
ctx.font = `600 ${Math.max(8.5, Math.round(Math.min(11.5, cardW * 0.13)))}px "IM Fell English SC", Georgia, serif`;
ctx.fillText(
hiddenLeft > 0
? cardW < 64
? `${hiddenLeft} BURIED`
: `${hiddenLeft} BURIED · ANY GROUP`
: 'ALL OPEN',
waste.x + 2,
waste.y + cardH * 0.64,
maxInfoW
);
ctx.restore();
} else {
const canDropOnWaste =
isTriPeaks &&
dragging &&
this.drag.cards.length === 1 &&
Boolean(getTriPeaksMatchRule(leadCard, wasteTop, this.state));
this.drawCarvedSocket(ctx, waste.x, waste.y, cardW, cardH, {
dimmed: !isTriPeaks,
brassBorder: isTriPeaks,
highlight: canDropOnWaste,
});
}
}
const parkCap = getFreeCellCapacity(this.state);
const parkLocked = isParkLocked(this.state);
const freeCells = getFreeCells(this.state);
for (let i = 0; i < parkCap; i++) {
const pos = this.layout.freeCells[i];
if (!pos) continue;
const canDropFree =
dragging &&
!(this.drag.source.zone === 'freeCell' && this.drag.source.index === i) &&
canMoveToFreeCell(this.drag.cards, this.state, i);
const cellLabel = freeCells[i]
? ''
: parkLocked
? 'SEALED'
: isFreeCell
? `CELL ${i + 1}`
: parkCap === 2
? `PARK ${i + 1}`
: 'PARK';
this.drawCarvedSocket(ctx, pos.x, pos.y, cardW, cardH, {
label: cellLabel,
brassBorder: !parkLocked,
dimmed: parkLocked,
highlight: canDropFree,
});
}
if (isPyramid) {
const apexPos = this.layout.pyramid?.[0];
if (apexPos) {
this.drawCarvedSocket(ctx, apexPos.x, apexPos.y, cardW, cardH, {
label: this.state.pyramid?.[0] ? '' : '♛ APEX',
brassBorder: true,
highlight: !this.state.pyramid?.[0],
});
}
const disc = this.layout.discard;
if (disc) {
const canDropSolo =
dragging && this.drag.cards.length === 1 && Boolean(getPyramidSoloRule(leadCard, this.state));
const selCard = this.pyramidSelection?.card || (dragging ? leadCard : null);
let altarLabel = '♛ SUM 13';
if (selCard) {
if (getPyramidSoloRule(selCard, this.state)) {
altarLabel = '♛ CLEAR 13';
} else if (selCard.enchantment === 'wild') {
altarLabel = '◐ ANY PAIR';
} else {
const need = 13 - selCard.rank;
altarLabel = need >= 1 && need <= 12 ? `PAIR + ${RANK_LABELS[need]}` : '♛ SUM 13';
}
}
this.drawCarvedSocket(ctx, disc.x, disc.y, cardW, cardH, {
label: altarLabel,
brassBorder: true,
highlight: canDropSolo || Boolean(this.pyramidSelection),
});
}
return;
}
if (isTriPeaks) {
const peaksLayout = this.layout.peaks || [];
for (const crownIdx of TRIPEAKS_PEAK_INDICES) {
const pos = peaksLayout[crownIdx];
if (!pos) continue;
const crowned = Boolean(this.state.crownedPeaks?.[crownIdx]);
this.drawCarvedSocket(ctx, pos.x, pos.y, cardW, cardH, {
label: crowned ? '♛ CROWNED' : '♛ PEAK',
brassBorder: true,
highlight: crowned,
dimmed: !crowned && Boolean(this.state.peaks?.[crownIdx]),
});
}
if (wasteTop) {
const r = wasteTop.rank;
const prevR = r === 1 ? 13 : r - 1;
const nextR = r === 13 ? 1 : r + 1;
const isWildWaste = wasteTop.enchantment === 'wild';
const cueText = isWildWaste
? '◐ WILD · PLAY ANY PEAK'
: `${RANK_LABELS[prevR]}  ◀  ${RANK_LABELS[r]}  ▶  ${RANK_LABELS[nextR]}`;
ctx.save();
ctx.fillStyle = isWildWaste ? 'rgba(246, 166, 204, 0.96)' : 'rgba(248, 222, 152, 0.9)';
ctx.font = `700 ${Math.max(10, Math.round(Math.min(13, cardW * 0.14)))}px "IM Fell English SC", Georgia, serif`;
ctx.textAlign = 'center';
ctx.textBaseline = 'top';
ctx.fillText(cueText, waste.x + cardW * 0.5, waste.y + cardH + 7);
ctx.restore();
}
return;
}
for (let f = 0; f < 4; f++) {
if (isSpider) {
const filled = (this.state.foundations?.[f]?.length || 0) >= 13;
this.drawCarvedSocket(ctx, foundations[f].x, foundations[f].y, cardW, cardH, {
label: filled ? '' : cardW < 64 ? 'K→A' : 'AUTO K→A',
brassBorder: true,
highlight: filled,
});
continue;
}
const canDrop =
dragging &&
this.drag.cards.length === 1 &&
!(this.drag.source.zone === 'foundation' && this.drag.source.index === f) &&
canMoveToFoundation(leadCard, f, this.state);
this.drawCarvedSocket(ctx, foundations[f].x, foundations[f].y, cardW, cardH, {
suit: SUITS[f],
brassBorder: true,
highlight: canDrop,
});
}
const colCount = getTableauColumnCount(this.state);
if (isFreeCell) {
const maxSuper = getSupermoveLimit(this.state, null);
const midX = (this.layout.freeCells[3].x + cardW + foundations[0].x) * 0.5;
ctx.save();
ctx.fillStyle = 'rgba(248, 224, 160, 0.85)';
ctx.font = `700 ${Math.max(9.5, Math.round(Math.min(12, cardW * 0.12)))}px "IM Fell English SC", Georgia, serif`;
ctx.textAlign = 'center';
ctx.textBaseline = 'top';
ctx.fillText(`✦ SUPERMOVE MAX: ${maxSuper} CARDS`, midX, this.layout.topRowY + cardH + 6);
ctx.restore();
}
for (let col = 0; col < colCount; col++) {
const frosted = isColumnFrosted(this.state, col);
const canDrop =
dragging &&
!(this.drag.source.zone === 'tableau' && this.drag.source.index === col) &&
(this.state.tableau[col]?.length || 0) === 0 &&
(!isFreeCell || this.drag.cards.length <= getSupermoveLimit(this.state, col)) &&
canStackOnTableau(leadCard, col, this.state);
const anyColorCol = isColumnAnyColor(this.state, col);
const colSealed = !isFreeCell && !isSpider && col === 6 && isCol7Sealed(this.state);
const emptyLabel =
isFreeCell || isSpider
? 'ANY'
: hasRelic(this.state, 'empty_throne')
? 'ANY'
: hasRelic(this.state, 'kings_decree')
? 'J·Q·K'
: 'K';
this.drawCarvedSocket(ctx, tableau[col].x, tableau[col].y, cardW, cardH, {
label: (this.state.tableau[col]?.length || 0) === 0 ? emptyLabel : '',
highlight: canDrop,
frosted,
brassBorder: anyColorCol,
dimmed: colSealed,
});
if (colSealed) {
ctx.save();
ctx.fillStyle = 'rgba(242, 136, 128, 0.92)';
ctx.font = `700 ${Math.max(9, Math.round(cardW * 0.11))}px "IM Fell English SC", Georgia, serif`;
ctx.textAlign = 'center';
ctx.fillText('SEALED', tableau[col].x + cardW * 0.5, tableau[col].y - 8);
ctx.restore();
} else if (anyColorCol) {
ctx.save();
ctx.fillStyle = 'rgba(242, 150, 180, 0.92)';
ctx.font = `600 ${Math.max(9, Math.round(cardW * 0.11))}px "IM Fell English SC", Georgia, serif`;
ctx.textAlign = 'center';
ctx.fillText('❖ ANY COLOR', tableau[col].x + cardW * 0.5, tableau[col].y - 8);
ctx.restore();
}
}
}
renderCandles(ctx) {
if (this.state?.funMode) return;
const { stock, cardH } = this.layout;
const total = Math.max(1, this.state.maxCandles || 1);
const lit = Math.max(0, Math.min(total, this.state.candles || 0));
const maxMagic = Math.max(0, Math.min(total, Number(this.state.magicCandles || 0)));
const isCompact = this.width < 680;
const isPortraitStrip = Boolean(this.layout.portraitCandleStrip);
const isLandscapePhone = Boolean(this.layout.isLandscapePhone);
const scale = isPortraitStrip
? 0.72
: isLandscapePhone
? total >= 5
? 0.72
: 0.84
: total >= 6
? 0.74
: total === 5
? 0.8
: total === 4
? 0.9
: isCompact
? 0.88
: 1.02;
const bodyW = 11 * scale;
const saucerW = 18 * scale;
const minHorizGap = isCompact ? 12 : 18;
const baseCx = Math.max(18, stock.x - minHorizGap - saucerW * 0.5);
const spanPadTop = total >= 5 ? 2 : 12;
const spanPadBot = total >= 5 ? 10 : 4;
const spanTop = stock.y + spanPadTop;
const spanBottom = stock.y + cardH + spanPadBot;
const availH = Math.max(66, spanBottom - spanTop);
const stepY = total > 1 ? Math.min(36 * scale, availH / (total - 1)) : 0;
const startY = stock.y + cardH * 0.52 - ((total - 1) * stepY) / 2;
const staggerMag = total >= 4 ? (isCompact ? 3.5 : 5.5) : 2.2;
for (let i = 0; i < total; i++) {
const isLit = i >= total - lit;
const isMagic = i >= total - maxMagic;
const heightVar = (1 + ((i % 3) - 1) * 0.1) * scale;
const bodyH = 16 * heightVar;
let cx;
let cy;
if (isPortraitStrip) {
const stepX = 24;
const startStripX = Math.max(20, stock.x + 12);
cx = startStripX + i * stepX;
cy = Math.max(16, (this.layout.topRowY || 42) * 0.54);
} else {
const staggerDir = total >= 4 ? (i % 2 === 0 ? -1 : 1) : (i === 1 ? -0.6 : 0.4);
cx = Math.max(14, Math.min(stock.x - minHorizGap - saucerW * 0.5, baseCx + staggerDir * staggerMag));
cy = startY + i * stepY + (i % 2 === 0 ? -1 : 1) * (total >= 4 ? 1.5 : 0);
}
ctx.save();
ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
ctx.beginPath();
ctx.ellipse(cx, cy + bodyH * 0.5 + 3.2, saucerW * 0.56, 3.2 * scale, 0, 0, Math.PI * 2);
ctx.fill();
const bodyGrad = ctx.createLinearGradient(cx - bodyW * 0.5, cy, cx + bodyW * 0.5, cy);
if (isMagic && isLit) {
bodyGrad.addColorStop(0, '#c8d8ff');
bodyGrad.addColorStop(0.5, '#6476b8');
bodyGrad.addColorStop(1, '#313c6b');
} else if (isLit) {
bodyGrad.addColorStop(0, '#fff4d4');
bodyGrad.addColorStop(0.55, '#eed7a6');
bodyGrad.addColorStop(1, '#c9ab74');
} else {
bodyGrad.addColorStop(0, isMagic ? '#595f75' : '#7c7266');
bodyGrad.addColorStop(1, isMagic ? '#313646' : '#4c453d');
}
ctx.fillStyle = bodyGrad;
roundRectPath(ctx, cx - bodyW * 0.5, cy - bodyH * 0.5, bodyW, bodyH, 2.8 * scale);
ctx.fill();
const saucerGrad = ctx.createLinearGradient(cx - saucerW * 0.5, cy, cx + saucerW * 0.5, cy);
if (isMagic) {
saucerGrad.addColorStop(0, '#44588a');
saucerGrad.addColorStop(0.5, '#d8e8ff');
saucerGrad.addColorStop(1, '#394a75');
} else {
saucerGrad.addColorStop(0, '#8f6321');
saucerGrad.addColorStop(0.5, '#e8bc62');
saucerGrad.addColorStop(1, '#7a5219');
}
ctx.fillStyle = saucerGrad;
roundRectPath(ctx, cx - saucerW * 0.5, cy + bodyH * 0.5 - 1, saucerW, 3.8 * scale, 2);
ctx.fill();
const wickBaseY = cy - bodyH * 0.5;
if (isLit) {
const sway = Math.sin(this.elapsedTime * (isMagic ? 6.2 : 7.5) + i * 2.1) * 1.4 * scale;
const glowR = (isMagic ? 29 : 22) * scale;
const glow = ctx.createRadialGradient(cx + sway, wickBaseY - 7 * scale, 1.5, cx, wickBaseY - 7 * scale, glowR);
if (isMagic) {
glow.addColorStop(0, 'rgba(218, 244, 255, 0.92)');
glow.addColorStop(0.38, 'rgba(92, 186, 255, 0.58)');
glow.addColorStop(0.72, 'rgba(130, 92, 255, 0.24)');
glow.addColorStop(1, 'rgba(72, 120, 240, 0)');
} else {
glow.addColorStop(0, 'rgba(255, 228, 132, 0.82)');
glow.addColorStop(0.45, 'rgba(255, 168, 52, 0.34)');
glow.addColorStop(1, 'rgba(255, 140, 28, 0)');
}
ctx.fillStyle = glow;
ctx.beginPath();
ctx.arc(cx + sway, wickBaseY - 7 * scale, glowR, 0, Math.PI * 2);
ctx.fill();
const flameGrad = ctx.createLinearGradient(cx, wickBaseY, cx + sway, wickBaseY - 15 * scale);
if (isMagic) {
flameGrad.addColorStop(0, '#5a8cff');
flameGrad.addColorStop(0.55, '#68d4ff');
flameGrad.addColorStop(1, '#e8fbff');
ctx.fillStyle = flameGrad;
} else {
ctx.fillStyle = '#ff9824';
}
ctx.beginPath();
ctx.moveTo(cx, wickBaseY);
ctx.quadraticCurveTo(cx - 5.5 * scale, wickBaseY - 5.5 * scale, cx + sway, wickBaseY - 15 * scale);
ctx.quadraticCurveTo(cx + 5.5 * scale, wickBaseY - 5.5 * scale, cx, wickBaseY);
ctx.fill();
ctx.fillStyle = isMagic ? '#f0feff' : '#fff6c4';
ctx.beginPath();
ctx.ellipse(cx + sway * 0.4, wickBaseY - 5 * scale, 2.3 * scale, 4.2 * scale, 0, 0, Math.PI * 2);
ctx.fill();
} else {
ctx.strokeStyle = '#251e19';
ctx.lineWidth = 1.5;
ctx.beginPath();
ctx.moveTo(cx, wickBaseY);
ctx.lineTo(cx + 1.5, wickBaseY - 4.5 * scale);
ctx.stroke();
}
ctx.restore();
}
}
renderAllCards(ctx) {
const targets = this._frameTargets || this.computeCardTargets();
const { cardW, cardH } = this.layout;
const renderList = [];
const pushCard = (card, meta) => {
const target = targets.get(card.id);
const actor = this.actors.get(card.id) || {
x: target?.x || 0,
y: target?.y || 0,
rot: 0,
scale: 1,
lift: 0,
zBoost: 0,
};
renderList.push({
card,
actor,
z: (target?.z || 0) + (actor.zBoost || 0),
...meta,
});
};
const sLen = this.state.stock.length;
for (let i = Math.max(0, sLen - 5); i < sLen; i++) {
pushCard(this.state.stock[i], { zone: 'stock' });
}
const wLen = this.state.waste.length;
for (let i = Math.max(0, wLen - 4); i < wLen; i++) {
pushCard(this.state.waste[i], { zone: 'waste', isTop: i === wLen - 1 });
}
const freeCells = getFreeCells(this.state);
for (let i = 0; i < freeCells.length; i++) {
if (freeCells[i]) {
pushCard(freeCells[i], { zone: 'freeCell', index: i, isTop: true });
}
}
const isTriPeaks = isTriPeaksMode(this.state);
const isPyramid = isPyramidMode(this.state);
if (isPyramid) {
const pyr = this.state.pyramid || [];
for (let i = 0; i < pyr.length; i++) {
const card = pyr[i];
if (!card) continue;
pushCard(card, {
zone: 'pyramid',
index: i,
cardIndex: i,
isTop: isPyramidCardExposed(pyr, i),
frosted: false,
});
}
} else if (isTriPeaks) {
const peaks = this.state.peaks || [];
for (let i = 0; i < peaks.length; i++) {
const card = peaks[i];
if (!card) continue;
pushCard(card, {
zone: 'peak',
index: i,
cardIndex: i,
isTop: isPeakCardExposed(peaks, i),
frosted: false,
});
}
} else {
for (let f = 0; f < 4; f++) {
const pile = this.state.foundations[f];
for (let i = Math.max(0, pile.length - 2); i < pile.length; i++) {
pushCard(pile[i], { zone: 'foundation', index: f, isTop: i === pile.length - 1 });
}
}
const colCount = getTableauColumnCount(this.state);
for (let col = 0; col < colCount; col++) {
const pile = this.state.tableau[col] || [];
const frosted = isColumnFrosted(this.state, col);
for (let i = 0; i < pile.length; i++) {
pushCard(pile[i], {
zone: 'tableau',
index: col,
cardIndex: i,
isTop: i === pile.length - 1,
frosted,
});
}
}
}
renderList.sort((a, b) => a.z - b.z);
const dragging = this.drag && this.drag.isDragging;
const leadCard = dragging ? this.drag.cards[0] : null;
const ouroborosActive = hasRelic(this.state, 'ouroboros_signet');
const wasteTop = this.state.waste.length ? this.state.waste[this.state.waste.length - 1] : null;
for (const item of renderList) {
let highlightColor = null;
if (this.armedScrollSlot) {
if (
this.armedScrollSlot.needsTarget === 'facedown' &&
(((item.zone === 'tableau' || item.zone === 'peak') && !item.card.faceUp) ||
(isPyramid && item.zone === 'pyramid' && item.isTop) ||
(isFreeCellMode(this.state) && (item.zone === 'tableau' || item.zone === 'freeCell') && item.card.faceUp))
) {
highlightColor = '#ffcf5c';
} else if (
this.armedScrollSlot.needsTarget === 'faceup' &&
item.card.faceUp &&
item.zone !== 'foundation'
) {
highlightColor = '#c580ff';
} else if (
this.armedScrollSlot.needsTarget === 'column' &&
((item.zone === 'tableau' && !isColumnAnyColor(this.state, item.index)) ||
(isPyramid && item.isTop && item.card.faceUp))
) {
highlightColor = '#f282b2';
}
} else if (isPyramid && this.pyramidSelection?.card?.id === item.card.id) {
highlightColor = '#ff7b82';
} else if (
isPyramid &&
this.pyramidSelection &&
item.isTop &&
item.card.faceUp &&
item.card.id !== this.pyramidSelection.card.id &&
getPyramidPairRule(this.pyramidSelection.card, item.card, this.state)
) {
highlightColor = '#5ce6a0';
} else if (isTriPeaks && !dragging && item.zone === 'peak' && item.isTop && item.card.faceUp) {
const tpRule = getTriPeaksMatchRule(item.card, wasteTop, this.state);
if (tpRule && this.hoveredCardId === item.card.id) {
highlightColor = tpRule.color || '#ffd264';
}
} else if (
isTriPeaks &&
dragging &&
item.zone === 'waste' &&
item.isTop &&
this.drag.cards.length === 1 &&
getTriPeaksMatchRule(leadCard, item.card, this.state)
) {
const tpRule = getTriPeaksMatchRule(leadCard, item.card, this.state);
highlightColor = tpRule?.color || '#ffd264';
} else if (
dragging &&
item.zone === 'tableau' &&
item.isTop &&
!this.drag.cardIds.has(item.card.id) &&
!(this.drag.source.zone === 'tableau' && this.drag.source.index === item.index)
) {
const rule = getTableauStackRule(leadCard, item.index, this.state);
if (rule) {
highlightColor = rule.color || '#ffd264';
}
} else if (
this.activeHint?.hint?.kind === 'move' &&
this.activeHint.hint.cardId === item.card.id
) {
highlightColor = '#ffe27a';
}
const shakeOffsetX = item.actor.shake
? Math.sin(item.actor.shake * Math.PI * 5) * item.actor.shake * 7
: 0;
const isFlipping = (item.actor.flipProgress || 0) > 0;
const flipScaleX = isFlipping
? Math.max(0.06, Math.abs(Math.cos(item.actor.flipProgress * Math.PI)))
: 1;
const faceUpOverride = isFlipping ? item.actor.flipProgress >= 0.5 : null;
this.cardRenderer.drawCard(
ctx,
item.card,
item.actor.x + shakeOffsetX,
item.actor.y,
cardW,
cardH,
this.dpr,
{
time: this.elapsedTime,
rotation: item.actor.rot,
scale: item.actor.scale,
scaleX: flipScaleX,
faceUpOverride,
lift: item.actor.lift,
frosted: item.frosted && (faceUpOverride !== null ? faceUpOverride : item.card.faceUp),
highlightColor,
targetPulse: item.index || 0,
ouroborosActive,
}
);
if (item.zone === 'waste' && !item.isTop && getDrawCount(this.state) === 3) {
ctx.save();
roundRectPath(ctx, item.actor.x + shakeOffsetX, item.actor.y, cardW, cardH, cardW * 0.085);
ctx.fillStyle = 'rgba(18, 11, 6, 0.28)';
ctx.fill();
ctx.restore();
}
}
if (!isTriPeaks && !isPyramid) {
for (let f = 0; f < 4; f++) {
if (this.state.foundations[f]?.length === 13) {
const fRect = this.layout.foundations[f];
const pulse = 0.65 + 0.35 * Math.sin(this.elapsedTime * 3.2 + f);
ctx.save();
roundRectPath(ctx, fRect.x - 2, fRect.y - 2, cardW + 4, cardH + 4, cardW * 0.095);
ctx.strokeStyle = `rgba(255, 224, 118, ${0.58 + pulse * 0.35})`;
ctx.lineWidth = 2.6;
ctx.shadowColor = 'rgba(255, 206, 92, 0.85)';
ctx.shadowBlur = 14;
ctx.stroke();
const cx = fRect.x + cardW * 0.5;
const cy = fRect.y - 2;
ctx.shadowBlur = 0;
ctx.fillStyle = '#342012';
ctx.beginPath();
ctx.arc(cx, cy, 11, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = '#f2c864';
ctx.lineWidth = 1.4;
ctx.stroke();
ctx.fillStyle = '#ffe58c';
ctx.font = '700 12px "IM Fell English SC", Georgia, serif';
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillText('♛', cx, cy + 0.5);
ctx.restore();
}
}
}
if (this.state.stock.length > 0) {
const { stock } = this.layout;
const topStockCard = this.state.stock[this.state.stock.length - 1];
const depth = Math.min(4, Math.floor((this.state.stock.length - 1) / 6));
const sx = stock.x - depth * 0.8;
const sy = stock.y - depth * 1.1;
if (hasActiveMagicCandle(this.state) && topStockCard) {
const pulse = 0.55 + 0.2 * Math.sin(this.elapsedTime * 2.8);
const suitInfo = SUIT_META[topStockCard.suit] || SUIT_META.spades;
const isRed = suitInfo.color === 'red';
const rankStr = RANK_LABELS[topStockCard.rank] || String(topStockCard.rank);
ctx.save();
roundRectPath(ctx, sx, sy, cardW, cardH, cardW * 0.085);
ctx.clip();
const veilGrad = ctx.createRadialGradient(
sx + cardW * 0.5,
sy + cardH * 0.48,
cardW * 0.06,
sx + cardW * 0.5,
sy + cardH * 0.48,
cardW * 0.56
);
veilGrad.addColorStop(0, `rgba(116, 206, 255, ${(0.28 + pulse * 0.12).toFixed(3)})`);
veilGrad.addColorStop(0.6, `rgba(74, 128, 232, ${(0.14 + pulse * 0.08).toFixed(3)})`);
veilGrad.addColorStop(1, 'rgba(32, 54, 120, 0)');
ctx.fillStyle = veilGrad;
ctx.fillRect(sx, sy, cardW, cardH);
ctx.globalAlpha = 0.42 + pulse * 0.22;
ctx.fillStyle = isRed ? '#ffb4ba' : '#dcf4ff';
ctx.font = `700 ${Math.round(cardW * 0.34)}px "IM Fell English SC", Georgia, serif`;
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillText(rankStr, sx + cardW * 0.5, sy + cardH * 0.38);
drawSuitPip(
ctx,
topStockCard.suit,
sx + cardW * 0.5,
sy + cardH * 0.62,
cardW * 0.16,
isRed ? '#ff9ea8' : '#b8e8ff',
this.getActiveSuitTheme()
);
ctx.restore();
ctx.save();
roundRectPath(ctx, sx - 1, sy - 1, cardW + 2, cardH + 2, cardW * 0.09);
ctx.strokeStyle = `rgba(118, 210, 255, ${(0.45 + pulse * 0.35).toFixed(3)})`;
ctx.lineWidth = 2;
ctx.stroke();
ctx.restore();
}
ctx.save();
const bx = stock.x + cardW - 14;
const by = stock.y + cardH - 14;
ctx.fillStyle = 'rgba(26, 16, 10, 0.86)';
ctx.beginPath();
ctx.arc(bx, by, 12, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = hasActiveMagicCandle(this.state) ? '#7ed4ff' : '#d4a13d';
ctx.lineWidth = 1.2;
ctx.stroke();
ctx.fillStyle = '#f8e6be';
ctx.font = '700 11px "IM Fell English SC", Georgia, serif';
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillText(String(this.state.stock.length), bx, by + 0.5);
ctx.restore();
}
if (isSpiderMode(this.state) && this.layout?.tableau) {
const { tableau } = this.layout;
for (let col = 0; col < 7; col++) {
const pile = this.state.tableau[col] || [];
if (pile.length < 2) continue;
const offsets = this.getTableauCardOffsets(pile);
for (let i = 1; i < pile.length; i++) {
const upper = pile[i - 1];
const lower = pile[i];
if (!upper.faceUp || !lower.faceUp) continue;
const isDraggingCard =
this.drag?.isDragging &&
(this.drag.cards.some((c) => c.id === upper.id) || this.drag.cards.some((c) => c.id === lower.id));
if (isDraggingCard) continue;
const rule = getSpiderStepRule(upper, lower, this.state, col, hasRelic);
const sameSilk = rule && rule !== 'mixed_color';
const xL = tableau[col].x + 2.5;
const xR = tableau[col].x + cardW - 2.5;
const y1 = tableau[col].y + offsets[i - 1] + 6;
const y2 = tableau[col].y + offsets[i] + 10;
ctx.save();
if (sameSilk) {
const isRed = SUIT_META[lower.suit]?.color === 'red';
ctx.strokeStyle = isRed ? 'rgba(232, 92, 118, 0.85)' : 'rgba(232, 190, 96, 0.82)';
ctx.lineWidth = 2.2;
ctx.beginPath();
ctx.moveTo(xL, y1);
ctx.lineTo(xL, y2);
ctx.moveTo(xR, y1);
ctx.lineTo(xR, y2);
ctx.stroke();
} else {
ctx.fillStyle = 'rgba(186, 192, 210, 0.55)';
ctx.beginPath();
ctx.arc(tableau[col].x + cardW * 0.5, tableau[col].y + offsets[i] + 1, 2.5, 0, Math.PI * 2);
ctx.fill();
}
ctx.restore();
}
}
}
}
drawRulePill(ctx, cx, cy, label, color, alpha = 1) {
ctx.save();
ctx.globalAlpha = alpha;
const fontSize = Math.max(9.5, Math.min(11.5, Math.round(this.layout.cardW * 0.115)));
ctx.font = `700 ${fontSize}px "IM Fell English SC", Georgia, serif`;
const textW = ctx.measureText(label).width;
const padX = 7;
const h = fontSize + 8;
const w = textW + padX * 2;
ctx.fillStyle = 'rgba(20, 12, 8, 0.92)';
ctx.shadowColor = color;
ctx.shadowBlur = 10;
roundRectPath(ctx, cx - w * 0.5, cy - h * 0.5, w, h, h * 0.5);
ctx.fill();
ctx.shadowBlur = 0;
ctx.strokeStyle = color;
ctx.lineWidth = 1.4;
ctx.stroke();
ctx.fillStyle = color;
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillText(label, cx, cy + 0.5);
ctx.restore();
}
renderRuleBenderIndicators(ctx) {
if (!this.state || !this.layout || this.state.phase !== 'playing' || this.armedScrollSlot) return;
const { cardW, cardH, tableau } = this.layout;
const dragging = Boolean(this.drag && this.drag.isDragging);
const pulse = 0.65 + 0.35 * Math.sin(this.elapsedTime * 5.2);
const guidedOn = isGuidedModeEnabled(this.options, this.state.gameMode || 'klondike');
if (isPyramidMode(this.state)) {
const pyr = this.state.pyramid || [];
const pyrLayout = this.layout.pyramid || [];
const allMoves = findAllPyramidLegalMoves(this.state, getFreeCells);
if (guidedOn && !dragging && !this.pyramidSelection) {
const guidedCardIds = new Set();
const soloCardIds = new Set();
for (const m of allMoves) {
if (m.isSolo) soloCardIds.add(m.cardId);
else {
guidedCardIds.add(m.cardId);
if (m.partnerCardId) guidedCardIds.add(m.partnerCardId);
}
}
const drawGuidedRim = (x, y, isSolo) => {
ctx.save();
roundRectPath(ctx, x - 1.5, y - 1.5, cardW + 3, cardH + 3, cardW * 0.088);
ctx.strokeStyle = isSolo ? '#ffe27a' : '#6be6a4';
ctx.globalAlpha = 0.32 + pulse * 0.24;
ctx.lineWidth = isSolo ? 2.1 : 1.7;
ctx.stroke();
ctx.restore();
};
for (let i = 0; i < pyr.length; i++) {
const c = pyr[i];
const pos = pyrLayout[i];
if (!c || !pos || !isPyramidCardExposed(pyr, i)) continue;
if (soloCardIds.has(c.id)) drawGuidedRim(pos.x, pos.y, true);
else if (guidedCardIds.has(c.id)) drawGuidedRim(pos.x, pos.y, false);
}
if (this.state.waste.length > 0) {
const wTop = this.state.waste[this.state.waste.length - 1];
if (soloCardIds.has(wTop.id)) drawGuidedRim(this.layout.waste.x, this.layout.waste.y, true);
else if (guidedCardIds.has(wTop.id)) drawGuidedRim(this.layout.waste.x, this.layout.waste.y, false);
}
getFreeCells(this.state).forEach((fc, idx) => {
const pos = this.layout.freeCells[idx];
if (!fc || !pos) return;
if (soloCardIds.has(fc.id)) drawGuidedRim(pos.x, pos.y, true);
else if (guidedCardIds.has(fc.id)) drawGuidedRim(pos.x, pos.y, false);
});
}
const activeSelCard = dragging ? this.drag.cards[0] : this.pyramidSelection?.card;
if (activeSelCard) {
const showPartnerPill = (x, y, card) => {
if (!card || card.id === activeSelCard.id) return;
const rule = getPyramidPairRule(activeSelCard, card, this.state);
if (!rule) return;
this.drawRulePill(ctx, x + cardW * 0.5, y + cardH - 8, rule.label || '13', rule.color, 0.94);
};
for (let i = 0; i < pyr.length; i++) {
if (!pyr[i] || !isPyramidCardExposed(pyr, i)) continue;
showPartnerPill(pyrLayout[i].x, pyrLayout[i].y, pyr[i]);
}
if (this.state.waste.length > 0) {
showPartnerPill(this.layout.waste.x, this.layout.waste.y, this.state.waste[this.state.waste.length - 1]);
}
getFreeCells(this.state).forEach((fc, idx) => {
const pos = this.layout.freeCells[idx];
if (fc && pos) showPartnerPill(pos.x, pos.y, fc);
});
}
if (dragging) {
const snapTarget = this.findBestDropTarget(this.drag);
if (snapTarget) {
let gx = null;
let gy = null;
if (snapTarget.zone === 'discard' && this.layout.discard) {
gx = this.layout.discard.x;
gy = this.layout.discard.y;
} else if (snapTarget.zone === 'pyramid' && pyrLayout[snapTarget.index]) {
gx = pyrLayout[snapTarget.index].x;
gy = pyrLayout[snapTarget.index].y;
} else if (snapTarget.zone === 'waste') {
gx = this.layout.waste.x;
gy = this.layout.waste.y;
} else if (snapTarget.zone === 'freeCell' && this.layout.freeCells[snapTarget.index]) {
gx = this.layout.freeCells[snapTarget.index].x;
gy = this.layout.freeCells[snapTarget.index].y;
}
if (gx !== null && gy !== null) {
ctx.save();
roundRectPath(ctx, gx, gy, cardW, cardH, cardW * 0.088);
ctx.fillStyle = 'rgba(255, 240, 194, 0.14)';
ctx.fill();
ctx.strokeStyle = '#ffe27a';
ctx.globalAlpha = 0.65 + pulse * 0.3;
ctx.lineWidth = 2.4;
ctx.setLineDash([7, 5]);
ctx.shadowColor = '#ffe27a';
ctx.shadowBlur = 14;
ctx.stroke();
ctx.restore();
}
}
}
return;
}
if (isTriPeaksMode(this.state)) {
const wasteTop = this.state.waste.length ? this.state.waste[this.state.waste.length - 1] : null;
const wastePos = this.layout.waste;
const peaks = this.state.peaks || [];
const peaksLayout = this.layout.peaks || [];
for (let i = 0; i < peaks.length; i++) {
if (!isPeakCardExposed(peaks, i)) continue;
const c = peaks[i];
const pos = peaksLayout[i];
if (!c || !pos) continue;
const rule = getTriPeaksMatchRule(c, wasteTop, this.state);
if (!rule) continue;
if (this.drag && this.drag.cardIds.has(c.id)) continue;
const isHovered = this.hoveredCardId === c.id;
if (guidedOn || isHovered) {
ctx.save();
roundRectPath(ctx, pos.x - 1.5, pos.y - 1.5, cardW + 3, cardH + 3, cardW * 0.088);
ctx.strokeStyle = rule.color || '#ffd264';
ctx.globalAlpha = isHovered ? 0.88 : 0.3 + pulse * 0.22;
ctx.lineWidth = isHovered ? 2.4 : 1.7;
ctx.stroke();
ctx.restore();
}
if (rule.label && (isHovered || (dragging && this.drag.cards[0]?.id === c.id))) {
this.drawRulePill(ctx, pos.x + cardW * 0.5, pos.y + cardH - 8, rule.label, rule.color, 0.94);
}
}
if (dragging && wastePos) {
const snapTarget = this.findBestDropTarget(this.drag);
if (snapTarget) {
let gx = null;
let gy = null;
let ghostColor = '#ffd978';
if (snapTarget.zone === 'waste') {
gx = wastePos.x;
gy = wastePos.y;
const rule = getTriPeaksMatchRule(this.drag.cards[0], wasteTop, this.state);
if (rule?.color) ghostColor = rule.color;
if (rule?.label) {
this.drawRulePill(ctx, gx + cardW * 0.5, gy - 14, rule.label, ghostColor, 0.96);
}
} else if (snapTarget.zone === 'freeCell') {
const fcRect = this.layout.freeCells[snapTarget.index] || this.layout.freeCell;
if (fcRect) {
gx = fcRect.x;
gy = fcRect.y;
ghostColor = '#f0c46c';
}
}
if (gx !== null && gy !== null) {
ctx.save();
roundRectPath(ctx, gx, gy, cardW, cardH, cardW * 0.088);
ctx.fillStyle = 'rgba(255, 240, 194, 0.14)';
ctx.fill();
ctx.strokeStyle = ghostColor;
ctx.globalAlpha = 0.62 + pulse * 0.32;
ctx.lineWidth = 2.4;
ctx.setLineDash([7, 5]);
ctx.shadowColor = ghostColor;
ctx.shadowBlur = 14;
ctx.stroke();
ctx.restore();
}
}
}
return;
}
if (guidedOn && !dragging) {
const drawKlondikeGuide = (x, y, isFoundation = false, customH = cardH) => {
ctx.save();
roundRectPath(ctx, x - 1.5, y - 1.5, cardW + 3, customH + 3, cardW * 0.088);
ctx.strokeStyle = isFoundation ? '#ffe484' : '#6be6a4';
ctx.globalAlpha = 0.28 + pulse * 0.22;
ctx.lineWidth = isFoundation ? 2.0 : 1.6;
ctx.stroke();
ctx.restore();
};
if (this.state.waste.length > 0) {
const w = this.state.waste[this.state.waste.length - 1];
const a = this.actors.get(w.id);
const canFound = canMoveToFoundation(w, SUITS.indexOf(w.suit), this.state);
const canTab = !canFound && [0, 1, 2, 3, 4, 5, 6].some((c) => canStackOnTableau(w, c, this.state));
if ((canFound || canTab) && a) {
drawKlondikeGuide(a.x, a.y, canFound);
}
}
getFreeCells(this.state).forEach((fc, idx) => {
const pos = this.layout.freeCells[idx];
if (!fc || !pos) return;
const canFound = canMoveToFoundation(fc, SUITS.indexOf(fc.suit), this.state);
const canTab = !canFound && [0, 1, 2, 3, 4, 5, 6].some((c) => canStackOnTableau(fc, c, this.state));
if (canFound || canTab) drawKlondikeGuide(pos.x, pos.y, canFound);
});
const colCount = getTableauColumnCount(this.state);
const isFC = isFreeCellMode(this.state);
const isSP = isSpiderMode(this.state);
const isYK = isYukonMode(this.state);
for (let col = 0; col < colCount; col++) {
if (!isFC && !isSP && !isYK && col === 6 && isCol7Sealed(this.state)) continue;
const pile = this.state.tableau[col] || [];
if (!pile.length) continue;
const offsets = this.getTableauCardOffsets(pile);
const top = pile[pile.length - 1];
if (!isSP && canMoveToFoundation(top, SUITS.indexOf(top.suit), this.state)) {
drawKlondikeGuide(tableau[col].x, tableau[col].y + offsets[pile.length - 1], true);
continue;
}
for (let idx = 0; idx < pile.length; idx++) {
const c = pile[idx];
const slice = pile.slice(idx);
if (!c.faceUp || !isValidDraggableRun(slice, this.state, col)) continue;
const uncovers = idx > 0 && !pile[idx - 1].faceUp;
const exposesFound =
!isSP &&
idx > 0 &&
pile[idx - 1].faceUp &&
canMoveToFoundation(pile[idx - 1], SUITS.indexOf(pile[idx - 1].suit), this.state);
const clearsCol = idx === 0;
const alreadySameBelow =
isSP &&
idx > 0 &&
pile[idx - 1].faceUp &&
isSpiderSameColorPair(pile[idx - 1], c, this.state, col, hasRelic) &&
pile[idx - 1].rank === c.rank + 1;
let hasTarget = false;
let isSameSilkGoal = false;
for (let tc = 0; tc < colCount; tc++) {
if (tc === col) continue;
if (isFC && slice.length > 1 && slice.length > getSupermoveLimit(this.state, tc)) continue;
const rule = getTableauStackRule(c, tc, this.state);
if (!rule) continue;
const tEmpty = (this.state.tableau[tc]?.length || 0) === 0;
if (clearsCol && tEmpty) continue;
if (isSP) {
if (alreadySameBelow && !uncovers && !clearsCol) continue;
if (rule.kind === 'same_color') {
hasTarget = true;
isSameSilkGoal = true;
break;
}
if (uncovers || (tEmpty && !alreadySameBelow)) {
hasTarget = true;
break;
}
continue;
}
if (isYK) {
if (uncovers || exposesFound || (clearsCol && !tEmpty) || (tEmpty && c.rank === 13)) {
hasTarget = true;
break;
}
continue;
}
const parentId = tEmpty
? 'empty'
: this.state.tableau[tc][this.state.tableau[tc].length - 1].id;
if (uncovers || exposesFound || (clearsCol && !tEmpty) || !c.scoredParents.includes(parentId)) {
hasTarget = true;
break;
}
}
if (hasTarget) {
const runH = (offsets[pile.length - 1] - offsets[idx]) + cardH;
drawKlondikeGuide(tableau[col].x, tableau[col].y + offsets[idx], isSameSilkGoal, runH);
break;
}
}
}
}
let activeCard = null;
let activeSource = null;
let activeCards = null;
if (dragging) {
activeCard = this.drag.cards[0];
activeSource = this.drag.source;
activeCards = this.drag.cards;
} else if (this.hoveredHit && this.hoveredHit.card && this.hoveredHit.card.faceUp) {
const h = this.hoveredHit;
if (h.zone === 'tableau') {
const slice = this.state.tableau[h.index]?.slice(h.cardIndex);
if (slice && isValidDraggableRun(slice, this.state, h.index) && !(h.index === 6 && isCol7Sealed(this.state))) {
activeCard = h.card;
activeSource = { zone: 'tableau', index: h.index, cardIndex: h.cardIndex };
activeCards = slice;
}
} else if (h.zone === 'waste' || h.zone === 'freeCell') {
activeCard = h.card;
activeSource = { zone: h.zone, index: h.index, cardIndex: h.cardIndex };
activeCards = [h.card];
}
}
if (!activeCard || !activeSource) return;
const srcActor = this.actors.get(activeCard.id);
const specialHoverKinds = new Set(['ouroboros', 'bridge_of_two', 'pendulum', 'keystone']);
if (dragging) {
if (isYukonMode(this.state) && activeCards && activeCards.length >= 2) {
const dragLeadX = this.drag.currX - this.drag.grabOffsetX;
const dragLeadY = this.drag.currY - this.drag.grabOffsetY;
this.drawRulePill(
ctx,
dragLeadX + cardW * 0.5,
dragLeadY - 12,
`✦ GROUP LIFT (${activeCards.length})`,
'#5be4b5',
0.95
);
}
const snapTarget = this.findBestDropTarget(this.drag);
if (snapTarget) {
let gx = null;
let gy = null;
let ghostColor = '#ffd978';
if (snapTarget.zone === 'foundation') {
const fRect = this.layout.foundations[snapTarget.index];
if (fRect) {
gx = fRect.x;
gy = fRect.y;
ghostColor = '#ffe48c';
}
} else if (snapTarget.zone === 'freeCell') {
const fcRect = this.layout.freeCells[snapTarget.index] || this.layout.freeCell;
if (fcRect) {
gx = fcRect.x;
gy = fcRect.y;
ghostColor = '#f0c46c';
}
} else if (snapTarget.zone === 'tableau') {
const col = snapTarget.index;
const pile = this.state.tableau[col] || [];
const colRect = tableau[col];
if (colRect) {
gx = colRect.x;
if (snapTarget.insertAtBase) {
gy = colRect.y - 6;
ghostColor = '#d4a6ff';
} else if (pile.length === 0) {
gy = colRect.y;
} else {
const offsets = this.getTableauCardOffsets(pile);
const nextStep = Math.max(22, cardH * 0.255);
gy = Math.min(this.layout.bottomLimit - cardH, colRect.y + offsets[pile.length - 1] + nextStep);
}
const rule = getTableauStackRule(activeCard, col, this.state, {
insertAtBase: Boolean(snapTarget.insertAtBase),
});
if (rule?.color) ghostColor = rule.color;
}
}
if (gx !== null && gy !== null) {
ctx.save();
roundRectPath(ctx, gx, gy, cardW, cardH, cardW * 0.088);
ctx.fillStyle = 'rgba(255, 240, 194, 0.14)';
ctx.fill();
ctx.strokeStyle = ghostColor;
ctx.globalAlpha = 0.62 + pulse * 0.32;
ctx.lineWidth = 2.4;
ctx.setLineDash([7, 5]);
ctx.shadowColor = ghostColor;
ctx.shadowBlur = 14;
ctx.stroke();
ctx.restore();
}
}
}
const rbColCount = getTableauColumnCount(this.state);
for (let col = 0; col < rbColCount; col++) {
if (activeSource.zone === 'tableau' && activeSource.index === col) continue;
const pile = this.state.tableau[col] || [];
const offsets = this.getTableauCardOffsets(pile);
const colX = tableau[col].x;
const topY = pile.length ? tableau[col].y + offsets[pile.length - 1] : tableau[col].y;
if (dragging && pile.length > 0 && canTuckAtTableauBase(activeCards, col, this.state)) {
const baseY = tableau[col].y;
ctx.save();
roundRectPath(ctx, colX - 2, baseY - 10, cardW + 4, 24, 8);
ctx.fillStyle = `rgba(116, 62, 198, ${0.28 + pulse * 0.22})`;
ctx.fill();
ctx.strokeStyle = `rgba(206, 158, 255, ${0.65 + pulse * 0.35})`;
ctx.lineWidth = 1.6;
ctx.setLineDash([5, 4]);
ctx.stroke();
ctx.restore();
this.drawRulePill(ctx, colX + cardW * 0.5, baseY - 2, '⚓ TUCK TOP', '#d9b0ff', 0.95);
}
const rule = getTableauStackRule(activeCard, col, this.state);
if (!rule || !rule.label) continue;
if (!dragging && !specialHoverKinds.has(rule.kind)) continue;
if (!dragging && rule.kind === 'keystone' && pile.length > 0) continue;
if (!dragging && srcActor) {
const sx = srcActor.x + cardW * 0.5;
const sy = srcActor.y + cardH * 0.28;
const dx = colX + cardW * 0.5;
const dy = topY + cardH * 0.28;
const mx = (sx + dx) * 0.5;
const my = Math.min(sy, dy) - Math.max(26, Math.hypot(dx - sx, dy - sy) * 0.16);
ctx.save();
ctx.beginPath();
ctx.moveTo(sx, sy);
ctx.quadraticCurveTo(mx, my, dx, dy);
ctx.strokeStyle = rule.color;
ctx.globalAlpha = 0.38 + pulse * 0.25;
ctx.lineWidth = 2.2;
ctx.setLineDash([6, 5]);
ctx.stroke();
ctx.setLineDash([]);
roundRectPath(ctx, colX - 2, topY - 2, cardW + 4, cardH + 4, cardW * 0.09);
ctx.strokeStyle = rule.color;
ctx.globalAlpha = 0.45 + pulse * 0.3;
ctx.lineWidth = 2.2;
ctx.stroke();
ctx.restore();
}
const pillY = pile.length ? topY + cardH * 0.86 : topY + cardH * 0.72;
this.drawRulePill(ctx, colX + cardW * 0.5, pillY, rule.label, rule.color, dragging ? 0.98 : 0.88);
}
}
renderHintOverlay(ctx) {
if (!this.activeHint || !this.layout || !this.state) return;
const { hint, timer, maxTimer } = this.activeHint;
const { cardW, cardH, stock, freeCell, foundations, tableau } = this.layout;
const fade = Math.min(1, timer / 0.45) * Math.min(1, (maxTimer - timer + 0.15) / 0.2);
const pulse = 0.65 + 0.35 * Math.sin(this.elapsedTime * 7.5);
ctx.save();
ctx.globalAlpha = fade;
if (hint.kind === 'stock') {
roundRectPath(ctx, stock.x - 4, stock.y - 4, cardW + 8, cardH + 8, cardW * 0.1);
ctx.strokeStyle = `rgba(255, 224, 118, ${0.55 + pulse * 0.4})`;
ctx.lineWidth = 3.5;
ctx.shadowColor = 'rgba(255, 206, 92, 0.9)';
ctx.shadowBlur = 18;
ctx.stroke();
ctx.restore();
return;
}
if (hint.kind !== 'move') {
ctx.restore();
return;
}
const targets = this.computeCardTargets();
const srcActor = this.actors.get(hint.cardId) || targets.get(hint.cardId);
if (!srcActor) {
ctx.restore();
return;
}
let dstRect = null;
if (hint.target.zone === 'discard') {
dstRect = this.layout.discard || this.layout.waste;
} else if (hint.target.zone === 'pyramid') {
dstRect = this.layout.pyramid?.[hint.target.index] || null;
} else if (hint.target.zone === 'waste') {
dstRect = this.layout.waste;
} else if (hint.target.zone === 'foundation') {
dstRect = foundations[hint.target.index];
} else if (hint.target.zone === 'freeCell') {
dstRect = this.layout.freeCells[hint.target.index || 0] || freeCell;
} else if (hint.target.zone === 'tableau') {
const col = this.state.tableau[hint.target.index];
const offsets = this.getTableauCardOffsets(col);
const topY = col.length
? tableau[hint.target.index].y + offsets[col.length - 1]
: tableau[hint.target.index].y;
dstRect = { x: tableau[hint.target.index].x, y: topY };
}
if (!dstRect) {
ctx.restore();
return;
}
roundRectPath(ctx, dstRect.x - 3, dstRect.y - 3, cardW + 6, cardH + 6, cardW * 0.095);
ctx.strokeStyle = `rgba(116, 232, 166, ${0.55 + pulse * 0.4})`;
ctx.lineWidth = 3;
ctx.setLineDash([8, 5]);
ctx.shadowColor = 'rgba(116, 232, 166, 0.85)';
ctx.shadowBlur = 14;
ctx.stroke();
ctx.setLineDash([]);
const sx = srcActor.x + cardW * 0.5;
const sy = srcActor.y + cardH * 0.35;
const dx = dstRect.x + cardW * 0.5;
const dy = dstRect.y + cardH * 0.35;
const mx = (sx + dx) * 0.5;
const my = Math.min(sy, dy) - Math.max(36, Math.hypot(dx - sx, dy - sy) * 0.22);
ctx.beginPath();
ctx.moveTo(sx, sy);
ctx.quadraticCurveTo(mx, my, dx, dy);
ctx.strokeStyle = `rgba(255, 224, 122, ${0.55 + pulse * 0.35})`;
ctx.lineWidth = 3;
ctx.shadowColor = 'rgba(255, 206, 92, 0.85)';
ctx.shadowBlur = 12;
ctx.stroke();
const angle = Math.atan2(dy - my, dx - mx);
const headLen = 12;
ctx.fillStyle = '#ffe58c';
ctx.beginPath();
ctx.moveTo(dx, dy);
ctx.lineTo(dx - headLen * Math.cos(angle - 0.45), dy - headLen * Math.sin(angle - 0.45));
ctx.lineTo(dx - headLen * Math.cos(angle + 0.45), dy - headLen * Math.sin(angle + 0.45));
ctx.closePath();
ctx.fill();
ctx.restore();
}
renderCascadeSunburst(ctx) {
const intensity = this.cascadeFX.intensity;
if (intensity <= 0.01) return;
const { width: w, height: h } = this;
const cx = w * 0.5;
const cy = this.layout ? this.layout.topRowY + this.layout.cardH * 0.5 : h * 0.22;
const maxR = Math.hypot(w, h) * 0.85;
ctx.save();
const aura = ctx.createRadialGradient(cx, cy, 12, cx, cy, maxR * 0.72);
aura.addColorStop(0, `rgba(255, 224, 120, ${0.42 * intensity})`);
aura.addColorStop(0.38, `rgba(245, 168, 56, ${0.2 * intensity})`);
aura.addColorStop(1, 'rgba(245, 140, 32, 0)');
ctx.fillStyle = aura;
ctx.fillRect(0, 0, w, h);
const rayCount = 16;
const rot = this.elapsedTime * (this.cascadeFX.finale ? 0.55 : 0.32);
ctx.translate(cx, cy);
ctx.rotate(rot);
for (let i = 0; i < rayCount; i++) {
const a0 = (i / rayCount) * Math.PI * 2;
const spread = (Math.PI / rayCount) * 0.58;
const rayGrad = ctx.createRadialGradient(0, 0, 18, 0, 0, maxR);
const isGold = i % 2 === 0;
rayGrad.addColorStop(
0,
isGold ? `rgba(255, 236, 148, ${0.34 * intensity})` : `rgba(255, 190, 96, ${0.22 * intensity})`
);
rayGrad.addColorStop(0.65, `rgba(255, 192, 84, ${0.07 * intensity})`);
rayGrad.addColorStop(1, 'rgba(255, 192, 84, 0)');
ctx.fillStyle = rayGrad;
ctx.beginPath();
ctx.moveTo(0, 0);
ctx.arc(0, 0, maxR, a0 - spread, a0 + spread);
ctx.closePath();
ctx.fill();
}
ctx.restore();
}
renderCascadeMagicAndFireworks(ctx) {
for (const tr of this.magicTrails) {
const a = Math.max(0, Math.min(1, tr.life / tr.maxLife));
const mx = (tr.sx + tr.dx) * 0.5;
const my = Math.min(tr.sy, tr.dy) - 46;
ctx.save();
ctx.globalAlpha = a * 0.85;
ctx.beginPath();
ctx.moveTo(tr.sx, tr.sy);
ctx.quadraticCurveTo(mx, my, tr.dx, tr.dy);
ctx.strokeStyle = tr.color;
ctx.lineWidth = 4.5 * a;
ctx.shadowColor = tr.color;
ctx.shadowBlur = 16;
ctx.stroke();
ctx.restore();
}
for (const sh of this.fireworkShells) {
ctx.save();
ctx.fillStyle = '#fff9d6';
ctx.shadowColor = sh.primaryColor;
ctx.shadowBlur = 14;
ctx.beginPath();
ctx.arc(sh.x, sh.y, sh.isGrand ? 4.4 : 3.4, 0, Math.PI * 2);
ctx.fill();
ctx.restore();
}
for (const cf of this.confetti) {
const a = Math.max(0, Math.min(1, cf.life / Math.min(0.6, cf.maxLife)));
ctx.save();
ctx.globalAlpha = a;
ctx.translate(cf.x, cf.y);
ctx.rotate(cf.rot);
ctx.scale(1, Math.cos(cf.rot * 1.4));
ctx.fillStyle = cf.color;
ctx.fillRect(-cf.w * 0.5, -cf.h * 0.5, cf.w, cf.h);
ctx.restore();
}
if (this.cascadeFX.flash > 0.01) {
ctx.save();
ctx.fillStyle = `rgba(255, 240, 184, ${this.cascadeFX.flash * 0.42})`;
ctx.fillRect(0, 0, this.width, this.height);
ctx.restore();
}
const intensity = this.cascadeFX.intensity;
if (intensity > 0.05) {
const cx = this.width * 0.5;
const cy = this.height * 0.58;
const pop = this.cascadeFX.finale
? 1.08 + 0.04 * Math.sin(this.elapsedTime * 9)
: 0.96 + 0.03 * Math.sin(this.elapsedTime * 6);
const title = this.cascadeFX.finale ? '✦ HALLELUJAH! ✦' : '✦ CASCADE TO CROWN! ✦';
const sub = this.cascadeFX.finale
? 'FULL 52-CARD CROWN CASCADE!'
: `ALL CARDS ASCENDING · ${this.cascadeFX.cardsAscended} CROWNED`;
ctx.save();
ctx.globalAlpha = Math.min(1, intensity * 1.2);
ctx.translate(cx, cy);
ctx.scale(pop, pop);
const bw = Math.min(this.width - 36, this.cascadeFX.finale ? 430 : 380);
const bh = 74;
const ribGrad = ctx.createLinearGradient(-bw * 0.5, 0, bw * 0.5, 0);
ribGrad.addColorStop(0, 'rgba(38, 18, 10, 0)');
ribGrad.addColorStop(0.18, 'rgba(42, 20, 10, 0.84)');
ribGrad.addColorStop(0.5, 'rgba(66, 28, 12, 0.92)');
ribGrad.addColorStop(0.82, 'rgba(42, 20, 10, 0.84)');
ribGrad.addColorStop(1, 'rgba(38, 18, 10, 0)');
ctx.fillStyle = ribGrad;
ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
const ruleGrad = ctx.createLinearGradient(-bw * 0.45, 0, bw * 0.45, 0);
ruleGrad.addColorStop(0, 'rgba(245, 200, 92, 0)');
ruleGrad.addColorStop(0.5, 'rgba(255, 224, 122, 0.95)');
ruleGrad.addColorStop(1, 'rgba(245, 200, 92, 0)');
ctx.strokeStyle = ruleGrad;
ctx.lineWidth = 2;
ctx.beginPath();
ctx.moveTo(-bw * 0.44, -bh * 0.5 + 3);
ctx.lineTo(bw * 0.44, -bh * 0.5 + 3);
ctx.moveTo(-bw * 0.44, bh * 0.5 - 3);
ctx.lineTo(bw * 0.44, bh * 0.5 - 3);
ctx.stroke();
ctx.font = `800 ${this.cascadeFX.finale ? 34 : 26}px "IM Fell English SC", Georgia, serif`;
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.lineWidth = 5;
ctx.strokeStyle = 'rgba(24, 10, 4, 0.92)';
ctx.strokeText(title, 0, -9);
const textGrad = ctx.createLinearGradient(0, -26, 0, 12);
textGrad.addColorStop(0, '#fff9db');
textGrad.addColorStop(0.5, '#ffe078');
textGrad.addColorStop(1, '#e69f28');
ctx.fillStyle = textGrad;
ctx.shadowColor = 'rgba(255, 208, 86, 0.9)';
ctx.shadowBlur = 18;
ctx.fillText(title, 0, -9);
ctx.shadowBlur = 0;
ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
ctx.fillStyle = '#fbe9c2';
ctx.fillText(sub, 0, 19);
ctx.restore();
}
}
renderParticles(ctx) {
ctx.save();
for (const p of this.particles) {
const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
ctx.globalAlpha = alpha;
ctx.fillStyle = p.color;
ctx.beginPath();
ctx.arc(p.x, p.y, p.size * alpha + 0.6, 0, Math.PI * 2);
ctx.fill();
}
for (const c of this.coinArcs) {
if (c.delay > 0) continue;
const t = Math.max(0, Math.min(1, c.progress));
const inv = 1 - t;
const x = inv * inv * c.startX + 2 * inv * t * c.ctrlX + t * t * c.targetX;
const y = inv * inv * c.startY + 2 * inv * t * c.ctrlY + t * t * c.targetY;
const rx = Math.max(2.2, Math.abs(Math.cos(c.spin)) * 7);
ctx.save();
ctx.globalAlpha = t > 0.85 ? (1 - t) / 0.15 : 0.96;
ctx.translate(x, y);
ctx.shadowColor = 'rgba(255, 210, 78, 0.8)';
ctx.shadowBlur = 10;
ctx.fillStyle = '#f5c242';
ctx.beginPath();
ctx.ellipse(0, 0, rx, 7, 0, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = '#fff3b8';
ctx.lineWidth = 1.4;
ctx.stroke();
ctx.restore();
}
ctx.restore();
}
renderPopups(ctx) {
ctx.save();
for (const pop of this.popups) {
const progress = 1 - pop.life / pop.maxLife;
const alpha = progress < 0.72 ? 1 : Math.max(0, (1 - progress) / 0.28);
const punch = progress < 0.15 ? 0.7 + (progress / 0.15) * 0.42 : 1.0;
ctx.save();
ctx.globalAlpha = alpha;
ctx.translate(pop.x, pop.y);
ctx.scale(pop.scale * punch, pop.scale * punch);
ctx.font = '700 22px "IM Fell English SC", Georgia, serif';
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.lineWidth = 4;
ctx.strokeStyle = 'rgba(22, 12, 6, 0.88)';
ctx.strokeText(pop.text, 0, 0);
ctx.fillStyle = pop.color;
ctx.fillText(pop.text, 0, 0);
if (pop.subtext) {
ctx.font = '600 11px "Crimson Pro", Georgia, serif';
ctx.lineWidth = 3;
ctx.strokeText(pop.subtext, 0, 17);
ctx.fillStyle = '#f5e8cc';
ctx.fillText(pop.subtext, 0, 17);
}
ctx.restore();
}
ctx.restore();
}
}
