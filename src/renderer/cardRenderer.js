import { SUIT_META, RANK_LABELS, WAX_SEALS, getSuitDisplayMeta } from '../engine/constants.js?v=0.99.6';
let paperNoiseCanvas = null;
function getPaperNoisePattern(ctx) {
if (!paperNoiseCanvas) {
paperNoiseCanvas = document.createElement('canvas');
paperNoiseCanvas.width = 96;
paperNoiseCanvas.height = 96;
const pctx = paperNoiseCanvas.getContext('2d');
const img = pctx.createImageData(96, 96);
const data = img.data;
let s = 1337;
for (let i = 0; i < data.length; i += 4) {
s = (s * 16807) % 2147483647;
const n = (s & 255) / 255;
const v = n > 0.5 ? 255 : 165;
data[i] = v;
data[i + 1] = v - 8;
data[i + 2] = v - 24;
data[i + 3] = Math.floor(Math.abs(n - 0.5) * 18);
}
pctx.putImageData(img, 0, 0);
}
return ctx.createPattern(paperNoiseCanvas, 'repeat');
}
export function roundRectPath(ctx, x, y, w, h, r) {
const rad = Math.max(0, Math.min(r, w / 2, h / 2));
ctx.beginPath();
ctx.moveTo(x + rad, y);
ctx.arcTo(x + w, y, x + w, y + h, rad);
ctx.arcTo(x + w, y + h, x, y + h, rad);
ctx.arcTo(x, y + h, x, y, rad);
ctx.arcTo(x, y, x + w, y, rad);
ctx.closePath();
}
export function drawSuitPip(ctx, suit, cx, cy, size, fill, suitTheme = 'medieval') {
ctx.save();
ctx.translate(cx, cy);
ctx.fillStyle = fill;
const s = size * 0.52;
if (suitTheme === 'medieval') {
ctx.beginPath();
if (suit === 'spades') {
ctx.moveTo(0, -s * 1.04);
ctx.lineTo(s * 0.22, -s * 0.66);
ctx.lineTo(s * 0.17, s * 0.26);
ctx.lineTo(s * 0.68, s * 0.26);
ctx.lineTo(s * 0.68, s * 0.44);
ctx.lineTo(s * 0.15, s * 0.44);
ctx.lineTo(s * 0.14, s * 0.76);
ctx.lineTo(s * 0.28, s * 0.92);
ctx.lineTo(0, s * 1.04);
ctx.lineTo(-s * 0.28, s * 0.92);
ctx.lineTo(-s * 0.14, s * 0.76);
ctx.lineTo(-s * 0.15, s * 0.44);
ctx.lineTo(-s * 0.68, s * 0.44);
ctx.lineTo(-s * 0.68, s * 0.26);
ctx.lineTo(-s * 0.17, s * 0.26);
ctx.lineTo(-s * 0.22, -s * 0.66);
ctx.closePath();
ctx.fill();
} else if (suit === 'hearts') {
ctx.moveTo(-s * 0.72, -s * 0.94);
ctx.lineTo(s * 0.72, -s * 0.94);
ctx.bezierCurveTo(s * 0.74, -s * 0.2, s * 0.42, s * 0.12, s * 0.14, s * 0.2);
ctx.lineTo(s * 0.14, s * 0.62);
ctx.quadraticCurveTo(s * 0.46, s * 0.7, s * 0.58, s * 0.94);
ctx.lineTo(-s * 0.58, s * 0.94);
ctx.quadraticCurveTo(-s * 0.46, s * 0.7, -s * 0.14, s * 0.62);
ctx.lineTo(-s * 0.14, s * 0.2);
ctx.bezierCurveTo(-s * 0.42, s * 0.12, -s * 0.74, -s * 0.2, -s * 0.72, -s * 0.94);
ctx.closePath();
ctx.moveTo(s * 0.21, s * 0.42);
ctx.arc(0, s * 0.42, s * 0.21, 0, Math.PI * 2);
ctx.fill('nonzero');
} else if (suit === 'clubs') {
ctx.moveTo(-s * 0.78, -s * 0.86);
ctx.quadraticCurveTo(0, -s * 1.0, s * 0.78, -s * 0.86);
ctx.lineTo(s * 0.76, -s * 0.08);
ctx.bezierCurveTo(s * 0.72, s * 0.48, s * 0.34, s * 0.82, 0, s * 1.02);
ctx.bezierCurveTo(-s * 0.34, s * 0.82, -s * 0.72, s * 0.48, -s * 0.76, -s * 0.08);
ctx.closePath();
ctx.fill();
} else if (suit === 'diamonds') {
const spikes = 8;
for (let i = 0; i < spikes * 2; i++) {
const angle = (i * Math.PI) / spikes - Math.PI / 2;
const rad = i % 2 === 0 ? (i % 4 === 0 ? s * 1.04 : s * 0.84) : s * 0.42;
const px = Math.cos(angle) * rad;
const py = Math.sin(angle) * rad;
if (i === 0) ctx.moveTo(px, py);
else ctx.lineTo(px, py);
}
ctx.closePath();
ctx.fill();
}
ctx.restore();
return;
}
if (suitTheme === 'arcane') {
ctx.beginPath();
if (suit === 'spades') {
ctx.arc(s * 0.06, 0, s * 0.88, Math.PI * 0.22, Math.PI * 1.78, false);
ctx.arc(s * 0.46, 0, s * 0.68, Math.PI * 1.62, Math.PI * 0.38, true);
ctx.closePath();
ctx.fill();
ctx.beginPath();
const sx = s * 0.48;
const sy = 0;
const sr = s * 0.28;
ctx.moveTo(sx, sy - sr);
ctx.lineTo(sx + sr * 0.32, sy - sr * 0.32);
ctx.lineTo(sx + sr, sy);
ctx.lineTo(sx + sr * 0.32, sy + sr * 0.32);
ctx.lineTo(sx, sy + sr);
ctx.lineTo(sx - sr * 0.32, sy + sr * 0.32);
ctx.lineTo(sx - sr, sy);
ctx.lineTo(sx - sr * 0.32, sy - sr * 0.32);
ctx.closePath();
ctx.fill();
} else if (suit === 'hearts') {
ctx.moveTo(0, -s * 1.04);
ctx.bezierCurveTo(s * 0.48, -s * 0.46, s * 0.88, -s * 0.04, s * 0.68, s * 0.56);
ctx.bezierCurveTo(s * 0.54, s * 0.9, s * 0.24, s * 0.98, 0, s * 0.98);
ctx.bezierCurveTo(-s * 0.24, s * 0.98, -s * 0.54, s * 0.9, -s * 0.68, s * 0.56);
ctx.bezierCurveTo(-s * 0.88, -s * 0.04, -s * 0.48, -s * 0.46, 0, -s * 1.04);
ctx.closePath();
ctx.fill();
} else if (suit === 'clubs') {
ctx.moveTo(0, -s * 1.02);
ctx.lineTo(s * 0.3, -s * 0.3);
ctx.lineTo(s * 0.96, 0);
ctx.lineTo(s * 0.3, s * 0.3);
ctx.lineTo(0, s * 1.02);
ctx.lineTo(-s * 0.3, s * 0.3);
ctx.lineTo(-s * 0.96, 0);
ctx.lineTo(-s * 0.3, -s * 0.3);
ctx.closePath();
ctx.fill();
} else if (suit === 'diamonds') {
ctx.moveTo(-s * 0.78, s * 0.76);
ctx.lineTo(-s * 0.88, -s * 0.54);
ctx.lineTo(-s * 0.36, -s * 0.02);
ctx.lineTo(0, -s * 0.88);
ctx.lineTo(s * 0.36, -s * 0.02);
ctx.lineTo(s * 0.88, -s * 0.54);
ctx.lineTo(s * 0.78, s * 0.76);
ctx.closePath();
ctx.fill();
}
ctx.restore();
return;
}
ctx.beginPath();
if (suit === 'hearts') {
ctx.moveTo(0, s * 0.92);
ctx.bezierCurveTo(-s * 1.15, s * 0.18, -s * 1.05, -s * 0.85, -s * 0.45, -s * 0.85);
ctx.bezierCurveTo(-s * 0.12, -s * 0.85, 0, -s * 0.52, 0, -s * 0.36);
ctx.bezierCurveTo(0, -s * 0.52, s * 0.12, -s * 0.85, s * 0.45, -s * 0.85);
ctx.bezierCurveTo(s * 1.05, -s * 0.85, s * 1.15, s * 0.18, 0, s * 0.92);
ctx.fill();
} else if (suit === 'diamonds') {
ctx.moveTo(0, -s * 1.02);
ctx.quadraticCurveTo(s * 0.34, -s * 0.34, s * 0.82, 0);
ctx.quadraticCurveTo(s * 0.34, s * 0.34, 0, s * 1.02);
ctx.quadraticCurveTo(-s * 0.34, s * 0.34, -s * 0.82, 0);
ctx.quadraticCurveTo(-s * 0.34, -s * 0.34, 0, -s * 1.02);
ctx.fill();
} else if (suit === 'spades') {
ctx.moveTo(0, -s * 1.0);
ctx.bezierCurveTo(s * 1.12, -s * 0.15, s * 1.0, s * 0.72, s * 0.38, s * 0.58);
ctx.bezierCurveTo(s * 0.18, s * 0.54, s * 0.08, s * 0.42, s * 0.07, s * 0.35);
ctx.quadraticCurveTo(s * 0.16, s * 0.78, s * 0.38, s * 0.96);
ctx.lineTo(-s * 0.38, s * 0.96);
ctx.quadraticCurveTo(-s * 0.16, s * 0.78, -s * 0.07, s * 0.35);
ctx.bezierCurveTo(-s * 0.08, s * 0.42, -s * 0.18, s * 0.54, -s * 0.38, s * 0.58);
ctx.bezierCurveTo(-s * 1.0, s * 0.72, -s * 1.12, -s * 0.15, 0, -s * 1.0);
ctx.fill();
} else if (suit === 'clubs') {
const r = s * 0.42;
ctx.beginPath();
ctx.moveTo(r, -s * 0.44);
ctx.arc(0, -s * 0.44, r, 0, Math.PI * 2);
ctx.moveTo(-s * 0.46 + r, s * 0.14);
ctx.arc(-s * 0.46, s * 0.14, r, 0, Math.PI * 2);
ctx.moveTo(s * 0.46 + r, s * 0.14);
ctx.arc(s * 0.46, s * 0.14, r, 0, Math.PI * 2);
ctx.moveTo(s * 0.22, -s * 0.04);
ctx.arc(0, -s * 0.04, s * 0.22, 0, Math.PI * 2);
ctx.moveTo(-s * 0.09, s * 0.05);
ctx.lineTo(s * 0.09, s * 0.05);
ctx.quadraticCurveTo(s * 0.14, s * 0.68, s * 0.36, s * 0.94);
ctx.lineTo(-s * 0.36, s * 0.94);
ctx.quadraticCurveTo(-s * 0.14, s * 0.68, -s * 0.09, s * 0.05);
ctx.closePath();
ctx.fill('nonzero');
}
ctx.restore();
}
const PIP_LAYOUTS = {
2: [
[0.5, 0.27],
[0.5, 0.73, true],
],
3: [
[0.5, 0.24],
[0.5, 0.5],
[0.5, 0.76, true],
],
4: [
[0.37, 0.27],
[0.63, 0.27],
[0.37, 0.73, true],
[0.63, 0.73, true],
],
5: [
[0.37, 0.27],
[0.63, 0.27],
[0.5, 0.5],
[0.37, 0.73, true],
[0.63, 0.73, true],
],
6: [
[0.37, 0.25],
[0.63, 0.25],
[0.37, 0.5],
[0.63, 0.5],
[0.37, 0.75, true],
[0.63, 0.75, true],
],
7: [
[0.37, 0.24],
[0.63, 0.24],
[0.5, 0.37],
[0.37, 0.5],
[0.63, 0.5],
[0.37, 0.76, true],
[0.63, 0.76, true],
],
8: [
[0.37, 0.23],
[0.63, 0.23],
[0.5, 0.36],
[0.37, 0.5],
[0.63, 0.5],
[0.5, 0.64, true],
[0.37, 0.77, true],
[0.63, 0.77, true],
],
9: [
[0.37, 0.22],
[0.63, 0.22],
[0.37, 0.40],
[0.63, 0.40],
[0.5, 0.5],
[0.37, 0.60, true],
[0.63, 0.60, true],
[0.37, 0.78, true],
[0.63, 0.78, true],
],
10: [
[0.37, 0.21],
[0.63, 0.21],
[0.5, 0.32],
[0.37, 0.41],
[0.63, 0.41],
[0.37, 0.59, true],
[0.63, 0.59, true],
[0.5, 0.68, true],
[0.37, 0.79, true],
[0.63, 0.79, true],
],
};
export class CardRenderer {
constructor(assets) {
this.assets = assets;
this.cache = new Map();
this.cachedWidth = 0;
this.cachedHeight = 0;
this.cachedDpr = 1;
this.suitTheme = 'medieval';
this.deckStyle = { id: 'wayfarer', cardBackTint: null, cardBackRim: 'rgba(232, 194, 114, 0.58)' };
}
setSuitTheme(themeId) {
const next = themeId || 'medieval';
if (this.suitTheme === next) return;
this.suitTheme = next;
this.cache.clear();
}
setDeckStyle(deckDef) {
const nextId = deckDef?.id || 'wayfarer';
if (this.deckStyle.id === nextId) return;
this.deckStyle = {
id: nextId,
cardBackTint: deckDef?.cardBackTint || null,
cardBackRim: deckDef?.cardBackRim || 'rgba(232, 194, 114, 0.58)',
};
this.cache.delete('__back__');
}
invalidateCache(w, h, dpr) {
if (
Math.abs(w - this.cachedWidth) > 1 ||
Math.abs(h - this.cachedHeight) > 1 ||
dpr !== this.cachedDpr
) {
this.cache.clear();
this.cachedWidth = w;
this.cachedHeight = h;
this.cachedDpr = dpr;
}
}
getBaseCardCanvas(card, faceUp, w, h, dpr) {
this.invalidateCache(w, h, dpr);
const key = faceUp ? `${card.suit}_${card.rank}` : '__back__';
if (this.cache.has(key)) {
return this.cache.get(key);
}
const off = document.createElement('canvas');
off.width = Math.max(1, Math.round(w * dpr));
off.height = Math.max(1, Math.round(h * dpr));
const ctx = off.getContext('2d');
ctx.scale(dpr, dpr);
if (!faceUp) {
this.paintCardBack(ctx, w, h);
} else {
this.paintCardFace(ctx, card, w, h);
}
this.cache.set(key, off);
return off;
}
paintCardBack(ctx, w, h) {
const r = w * 0.085;
ctx.save();
roundRectPath(ctx, 0.5, 0.5, w - 1, h - 1, r);
ctx.clip();
const bgGrad = ctx.createLinearGradient(0, 0, w, h);
bgGrad.addColorStop(0, '#5a1622');
bgGrad.addColorStop(1, '#330c14');
ctx.fillStyle = bgGrad;
ctx.fillRect(0, 0, w, h);
const deckImg = this.assets.cardBacks?.[this.deckStyle?.id] || this.assets.cardBack;
if (deckImg && deckImg.complete && deckImg.naturalWidth > 0) {
const img = deckImg;
const scale = Math.max((w + 4) / img.naturalWidth, (h + 4) / img.naturalHeight);
const dw = img.naturalWidth * scale;
const dh = img.naturalHeight * scale;
ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
} else {
ctx.strokeStyle = 'rgba(218, 174, 88, 0.72)';
ctx.lineWidth = 1.5;
roundRectPath(ctx, w * 0.09, h * 0.06, w * 0.82, h * 0.88, r * 0.5);
ctx.stroke();
}
if (this.deckStyle?.cardBackTint) {
ctx.fillStyle = this.deckStyle.cardBackTint;
ctx.fillRect(0, 0, w, h);
}
ctx.strokeStyle = this.deckStyle?.cardBackRim || 'rgba(232, 194, 114, 0.55)';
ctx.lineWidth = 1.6;
roundRectPath(ctx, 2.5, 2.5, w - 5, h - 5, r - 1.5);
ctx.stroke();
ctx.restore();
ctx.strokeStyle = '#1b0d09';
ctx.lineWidth = 1;
roundRectPath(ctx, 0.5, 0.5, w - 1, h - 1, r);
ctx.stroke();
}
paintCardFace(ctx, card, w, h) {
const r = w * 0.085;
const meta = getSuitDisplayMeta(card.suit, this.suitTheme);
const rankStr = RANK_LABELS[card.rank];
ctx.save();
roundRectPath(ctx, 0.5, 0.5, w - 1, h - 1, r);
ctx.clip();
const grad = ctx.createLinearGradient(0, 0, w * 0.8, h);
grad.addColorStop(0, '#fbf5e6');
grad.addColorStop(0.55, '#f4e9d1');
grad.addColorStop(1, '#e8d7b6');
ctx.fillStyle = grad;
ctx.fillRect(0, 0, w, h);
const pattern = getPaperNoisePattern(ctx);
if (pattern) {
ctx.fillStyle = pattern;
ctx.fillRect(0, 0, w, h);
}
const edgeGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.28, w * 0.5, h * 0.5, h * 0.7);
edgeGrad.addColorStop(0, 'rgba(255,255,255,0)');
edgeGrad.addColorStop(1, 'rgba(128, 92, 48, 0.14)');
ctx.fillStyle = edgeGrad;
ctx.fillRect(0, 0, w, h);
ctx.strokeStyle = 'rgba(155, 118, 66, 0.36)';
ctx.lineWidth = 1;
roundRectPath(ctx, w * 0.036, h * 0.026, w * 0.928, h * 0.948, r * 0.68);
ctx.stroke();
if (card.rank >= 11) {
this.paintCourtCenter(ctx, card, meta, w, h);
} else if (card.rank === 1) {
this.paintAceCenter(ctx, card, meta, w, h);
} else {
this.paintNumberPips(ctx, card, meta, w, h);
}
this.paintCornerIndex(ctx, rankStr, card.suit, meta.ink, w, h, false);
this.paintCornerIndex(ctx, rankStr, card.suit, meta.ink, w, h, true);
ctx.restore();
ctx.strokeStyle = 'rgba(66, 44, 24, 0.72)';
ctx.lineWidth = 1;
roundRectPath(ctx, 0.5, 0.5, w - 1, h - 1, r);
ctx.stroke();
}
paintCornerIndex(ctx, rankStr, suit, color, w, h, inverted) {
ctx.save();
if (inverted) {
ctx.translate(w, h);
ctx.rotate(Math.PI);
}
const isTen = rankStr === '10';
const rankX = w * (isTen ? 0.185 : 0.155);
const suitX = w * (isTen ? 0.405 : rankStr === 'Q' ? 0.385 : 0.355);
const stripY = h * 0.098;
const fontSize = Math.max(11, Math.round(w * (isTen ? 0.158 : 0.175)));
ctx.fillStyle = color;
ctx.font = `700 ${fontSize}px "IM Fell English SC", Georgia, serif`;
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillText(rankStr, rankX, stripY);
drawSuitPip(ctx, suit, suitX, stripY, w * 0.132, color, this.suitTheme);
ctx.restore();
}
paintAceCenter(ctx, card, meta, w, h) {
const cx = w * 0.5;
const cy = h * 0.52;
const ringR = w * 0.27;
ctx.save();
ctx.strokeStyle = 'rgba(181, 138, 63, 0.45)';
ctx.lineWidth = 1.2;
ctx.beginPath();
ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
ctx.stroke();
ctx.strokeStyle = 'rgba(181, 138, 63, 0.26)';
ctx.lineWidth = 0.8;
ctx.beginPath();
ctx.arc(cx, cy, ringR * 1.16, 0, Math.PI * 2);
ctx.stroke();
for (let i = 0; i < 4; i++) {
const a = (i * Math.PI) / 2;
ctx.beginPath();
ctx.moveTo(cx + Math.cos(a) * ringR * 0.9, cy + Math.sin(a) * ringR * 0.9);
ctx.lineTo(cx + Math.cos(a) * ringR * 1.28, cy + Math.sin(a) * ringR * 1.28);
ctx.stroke();
}
drawSuitPip(ctx, card.suit, cx + 1.2, cy + 1.8, w * 0.44, 'rgba(60, 38, 18, 0.15)', this.suitTheme);
drawSuitPip(ctx, card.suit, cx, cy, w * 0.44, meta.ink, this.suitTheme);
ctx.restore();
}
paintCourtCenter(ctx, card, meta, w, h) {
const fx = w * 0.24;
const fy = h * 0.18;
const fw = w * 0.52;
const fh = h * 0.64;
const portraitImg =
card.rank === 13
? this.assets.courtKing
: card.rank === 12
? this.assets.courtQueen
: this.assets.courtJack;
ctx.save();
ctx.beginPath();
const archR = fw * 0.48;
ctx.moveTo(fx, fy + fh);
ctx.lineTo(fx, fy + archR * 0.6);
ctx.quadraticCurveTo(fx, fy, fx + fw * 0.5, fy);
ctx.quadraticCurveTo(fx + fw, fy, fx + fw, fy + archR * 0.6);
ctx.lineTo(fx + fw, fy + fh);
ctx.closePath();
ctx.save();
ctx.clip();
if (portraitImg && portraitImg.complete && portraitImg.naturalWidth > 0) {
const scale = Math.max(fw / portraitImg.naturalWidth, fh / portraitImg.naturalHeight) * 1.14;
const dw = portraitImg.naturalWidth * scale;
const dh = portraitImg.naturalHeight * scale;
ctx.drawImage(portraitImg, fx + (fw - dw) / 2, fy + (fh - dh) / 2 + fh * 0.02, dw, dh);
ctx.globalCompositeOperation = 'multiply';
ctx.fillStyle =
meta.color === 'red' ? 'rgba(248, 232, 214, 0.32)' : 'rgba(232, 236, 224, 0.30)';
ctx.fillRect(fx, fy, fw, fh);
} else {
ctx.fillStyle = 'rgba(181, 138, 63, 0.14)';
ctx.fillRect(fx, fy, fw, fh);
drawSuitPip(ctx, card.suit, w * 0.5, h * 0.5, w * 0.34, meta.ink, this.suitTheme);
}
ctx.restore();
ctx.strokeStyle = 'rgba(176, 132, 58, 0.78)';
ctx.lineWidth = 1.6;
ctx.stroke();
ctx.fillStyle = '#f6ebd4';
ctx.beginPath();
ctx.arc(w * 0.5, fy + fh, w * 0.095, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = 'rgba(176, 132, 58, 0.85)';
ctx.lineWidth = 1;
ctx.stroke();
drawSuitPip(ctx, card.suit, w * 0.5, fy + fh, w * 0.125, meta.ink, this.suitTheme);
ctx.restore();
}
paintNumberPips(ctx, card, meta, w, h) {
const layout = PIP_LAYOUTS[card.rank];
if (!layout) return;
const pipSize = w * (card.rank >= 8 ? 0.165 : 0.195);
for (const [nx, ny, flip] of layout) {
ctx.save();
ctx.translate(nx * w, ny * h);
if (flip) ctx.rotate(Math.PI);
drawSuitPip(ctx, card.suit, 0, 0, pipSize, meta.ink, this.suitTheme);
ctx.restore();
}
}
drawCard(ctx, card, x, y, w, h, dpr, opts = {}) {
const {
time = 0,
rotation = 0,
scale = 1,
scaleX = 1,
faceUpOverride = null,
lift = 0,
frosted = false,
highlightColor = null,
targetPulse = 0,
ouroborosActive = false,
} = opts;
const effectiveFaceUp = faceUpOverride !== null ? faceUpOverride : card.faceUp;
ctx.save();
ctx.translate(x + w * 0.5, y + h * 0.5);
if (rotation) ctx.rotate(rotation);
if (scale !== 1 || scaleX !== 1) ctx.scale(scale * scaleX, scale);
const drawX = -w * 0.5;
const drawY = -h * 0.5;
const r = w * 0.085;
ctx.save();
ctx.shadowColor = `rgba(12, 8, 5, ${0.38 + lift * 0.14})`;
ctx.shadowBlur = 5 + lift * 22;
ctx.shadowOffsetX = 1 + lift * 4;
ctx.shadowOffsetY = 2.5 + lift * 14;
ctx.fillStyle = '#24170f';
roundRectPath(ctx, drawX + 1, drawY + 1, w - 2, h - 2, r);
ctx.fill();
ctx.restore();
const cached = this.getBaseCardCanvas(card, effectiveFaceUp, w, h, dpr);
ctx.drawImage(cached, drawX, drawY, w, h);
if (effectiveFaceUp && card.enchantment) {
this.drawEnchantmentOverlay(ctx, card.enchantment, drawX, drawY, w, h, r, time);
}
if (effectiveFaceUp && card.seal && WAX_SEALS[card.seal]) {
this.drawWaxSealStamp(ctx, WAX_SEALS[card.seal], drawX + w * 0.18, drawY + h * 0.875, w * 0.112);
}
if (effectiveFaceUp && ouroborosActive && (card.rank === 1 || card.rank === 13)) {
const ox = drawX + w * (card.enchantment ? 0.56 : 0.80);
const oy = drawY + h * 0.13;
this.drawOuroborosCornerBadge(ctx, ox, oy, w * 0.105, time);
}
if (frosted) {
ctx.save();
roundRectPath(ctx, drawX, drawY, w, h, r);
ctx.clip();
const frostGrad = ctx.createLinearGradient(drawX, drawY, drawX + w, drawY + h);
frostGrad.addColorStop(0, 'rgba(145, 212, 245, 0.34)');
frostGrad.addColorStop(0.4, 'rgba(145, 212, 245, 0.08)');
frostGrad.addColorStop(1, 'rgba(130, 198, 238, 0.32)');
ctx.fillStyle = frostGrad;
ctx.fillRect(drawX, drawY, w, h);
ctx.strokeStyle = 'rgba(182, 234, 255, 0.8)';
ctx.lineWidth = 2;
roundRectPath(ctx, drawX + 1, drawY + 1, w - 2, h - 2, r);
ctx.stroke();
ctx.restore();
}
if (highlightColor) {
ctx.save();
const pulse = 0.65 + 0.35 * Math.sin(time * 5 + targetPulse);
ctx.strokeStyle = highlightColor;
ctx.globalAlpha = pulse;
ctx.lineWidth = 2.8;
ctx.shadowColor = highlightColor;
ctx.shadowBlur = 12;
roundRectPath(ctx, drawX - 1, drawY - 1, w + 2, h + 2, r + 1);
ctx.stroke();
ctx.restore();
}
ctx.restore();
}
drawEnchantmentOverlay(ctx, enchantment, x, y, w, h, r, time) {
ctx.save();
roundRectPath(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r);
ctx.clip();
if (enchantment === 'gilded') {
const sweep = ((time * 0.45) % 2.4) - 0.7;
const gx = x + sweep * w;
const sheen = ctx.createLinearGradient(gx - w * 0.4, y, gx + w * 0.4, y + h);
sheen.addColorStop(0, 'rgba(255, 224, 128, 0)');
sheen.addColorStop(0.45, 'rgba(255, 226, 130, 0.24)');
sheen.addColorStop(0.5, 'rgba(255, 248, 200, 0.42)');
sheen.addColorStop(0.55, 'rgba(255, 226, 130, 0.22)');
sheen.addColorStop(1, 'rgba(255, 224, 128, 0)');
ctx.fillStyle = sheen;
ctx.fillRect(x, y, w, h);
ctx.strokeStyle = '#d4a135';
ctx.lineWidth = 2.6;
roundRectPath(ctx, x + 1.5, y + 1.5, w - 3, h - 3, r - 1);
ctx.stroke();
this.drawSealBadge(ctx, x + w * 0.82, y + h * 0.13, w * 0.105, '#c89124', '#fff5cc', '★');
} else if (enchantment === 'wild') {
const phase = Math.sin(time * 2.2) * 0.5 + 0.5;
const sheen = ctx.createLinearGradient(x, y, x + w, y + h);
sheen.addColorStop(0, `rgba(176, 32, 38, ${0.18 + phase * 0.06})`);
sheen.addColorStop(0.46, 'rgba(218, 176, 86, 0.08)');
sheen.addColorStop(0.54, 'rgba(218, 176, 86, 0.08)');
sheen.addColorStop(1, `rgba(22, 24, 28, ${0.24 + (1 - phase) * 0.06})`);
ctx.fillStyle = sheen;
ctx.fillRect(x, y, w, h);
const borderGrad = ctx.createLinearGradient(x, y, x + w, y + h);
borderGrad.addColorStop(0, '#b8252b');
borderGrad.addColorStop(0.48, '#b8252b');
borderGrad.addColorStop(0.52, '#1d2126');
borderGrad.addColorStop(1, '#1d2126');
ctx.strokeStyle = borderGrad;
ctx.lineWidth = 3.2;
roundRectPath(ctx, x + 1.8, y + 1.8, w - 3.6, h - 3.6, r - 1);
ctx.stroke();
this.drawWildSplitBadge(ctx, x + w * 0.80, y + h * 0.135, w * 0.125);
} else if (enchantment === 'stained_glass') {
const sweep = ((time * 0.35 + 0.5) % 2.2) - 0.6;
const gx = x + sweep * w;
const sheen = ctx.createLinearGradient(gx - w * 0.35, y, gx + w * 0.35, y + h);
sheen.addColorStop(0, 'rgba(72, 184, 232, 0)');
sheen.addColorStop(0.5, 'rgba(130, 224, 255, 0.34)');
sheen.addColorStop(1, 'rgba(72, 184, 232, 0)');
ctx.fillStyle = sheen;
ctx.fillRect(x, y, w, h);
ctx.strokeStyle = '#3390ba';
ctx.lineWidth = 2.4;
roundRectPath(ctx, x + 1.5, y + 1.5, w - 3, h - 3, r - 1);
ctx.stroke();
this.drawSealBadge(ctx, x + w * 0.82, y + h * 0.13, w * 0.108, '#257094', '#e8f9ff', '×2');
} else if (enchantment === 'pendulum') {
const sweep = ((time * 0.4 + 0.2) % 2.2) - 0.6;
const gy = y + sweep * h;
const sheen = ctx.createLinearGradient(x, gy - h * 0.3, x + w, gy + h * 0.3);
sheen.addColorStop(0, 'rgba(54, 184, 128, 0)');
sheen.addColorStop(0.5, 'rgba(110, 232, 178, 0.3)');
sheen.addColorStop(1, 'rgba(54, 184, 128, 0)');
ctx.fillStyle = sheen;
ctx.fillRect(x, y, w, h);
ctx.strokeStyle = '#2d8a62';
ctx.lineWidth = 2.6;
roundRectPath(ctx, x + 1.5, y + 1.5, w - 3, h - 3, r - 1);
ctx.stroke();
this.drawSealBadge(ctx, x + w * 0.82, y + h * 0.13, w * 0.108, '#1e6e4a', '#dcffef', '⇅');
} else if (enchantment === 'keystone') {
const sweep = ((time * 0.36 + 0.35) % 2.2) - 0.6;
const gx = x + sweep * w;
const sheen = ctx.createLinearGradient(gx - w * 0.35, y, gx + w * 0.35, y + h);
sheen.addColorStop(0, 'rgba(154, 102, 232, 0)');
sheen.addColorStop(0.5, 'rgba(202, 162, 255, 0.32)');
sheen.addColorStop(1, 'rgba(154, 102, 232, 0)');
ctx.fillStyle = sheen;
ctx.fillRect(x, y, w, h);
ctx.strokeStyle = '#8b57d6';
ctx.lineWidth = 2.8;
roundRectPath(ctx, x + 1.5, y + 1.5, w - 3, h - 3, r - 1);
ctx.stroke();
ctx.strokeStyle = '#f2cc6e';
ctx.lineWidth = 1.6;
const bLen = w * 0.13;
ctx.beginPath();
ctx.moveTo(x + w * 0.36, y + 4);
ctx.lineTo(x + w * 0.64, y + 4);
ctx.moveTo(x + w * 0.36, y + h - 4);
ctx.lineTo(x + w * 0.64, y + h - 4);
ctx.stroke();
this.drawSealBadge(ctx, x + w * 0.82, y + h * 0.13, w * 0.112, '#5c3399', '#f7e7ff', '⚓');
}
ctx.restore();
}
drawSealBadge(ctx, cx, cy, rad, bg, fg, label) {
ctx.save();
ctx.fillStyle = bg;
ctx.beginPath();
ctx.arc(cx, cy, rad, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = 'rgba(255, 240, 195, 0.85)';
ctx.lineWidth = 1.1;
ctx.stroke();
ctx.fillStyle = fg;
ctx.font = `700 ${Math.round(rad * 1.15)}px "IM Fell English SC", Georgia, serif`;
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillText(label, cx, cy + 0.5);
ctx.restore();
}
drawOuroborosCornerBadge(ctx, cx, cy, rad, time = 0) {
ctx.save();
const glow = 0.65 + 0.35 * Math.sin(time * 3.4);
ctx.fillStyle = '#1b3c2d';
ctx.beginPath();
ctx.arc(cx, cy, rad, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = `rgba(246, 206, 98, ${0.75 + glow * 0.25})`;
ctx.lineWidth = 1.4;
ctx.stroke();
ctx.fillStyle = '#ffe588';
ctx.font = `800 ${Math.round(rad * 1.3)}px Georgia, serif`;
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillText('∞', cx, cy + 0.5);
ctx.restore();
}
drawWildSplitBadge(ctx, cx, cy, rad) {
ctx.save();
ctx.beginPath();
ctx.arc(cx, cy, rad, Math.PI * 0.5, Math.PI * 1.5);
ctx.closePath();
ctx.fillStyle = '#b42329';
ctx.fill();
ctx.beginPath();
ctx.arc(cx, cy, rad, -Math.PI * 0.5, Math.PI * 0.5);
ctx.closePath();
ctx.fillStyle = '#1b1f24';
ctx.fill();
ctx.strokeStyle = '#f2d07b';
ctx.lineWidth = 1.25;
ctx.beginPath();
ctx.moveTo(cx, cy - rad);
ctx.lineTo(cx, cy + rad);
ctx.stroke();
ctx.beginPath();
ctx.arc(cx, cy, rad, 0, Math.PI * 2);
ctx.stroke();
drawSuitPip(ctx, 'hearts', cx - rad * 0.43, cy + 0.5, rad * 0.64, '#fff2d8');
drawSuitPip(ctx, 'spades', cx + rad * 0.43, cy + 0.5, rad * 0.64, '#fff2d8');
ctx.restore();
}
drawWaxSealStamp(ctx, sealDef, cx, cy, rad) {
ctx.save();
ctx.shadowColor = 'rgba(20, 10, 6, 0.45)';
ctx.shadowBlur = 4;
ctx.shadowOffsetY = 1.5;
ctx.beginPath();
const lobes = 10;
for (let i = 0; i <= lobes * 4; i++) {
const a = (i / (lobes * 4)) * Math.PI * 2;
const r = rad * (1 + 0.08 * Math.sin(a * lobes));
const px = cx + Math.cos(a) * r;
const py = cy + Math.sin(a) * r;
if (i === 0) ctx.moveTo(px, py);
else ctx.lineTo(px, py);
}
ctx.closePath();
ctx.fillStyle = sealDef.color;
ctx.fill();
ctx.shadowBlur = 0;
ctx.strokeStyle = sealDef.rim;
ctx.globalAlpha = 0.72;
ctx.lineWidth = 1.1;
ctx.beginPath();
ctx.arc(cx, cy, rad * 0.74, 0, Math.PI * 2);
ctx.stroke();
ctx.globalAlpha = 0.96;
ctx.fillStyle = sealDef.rim;
ctx.font = `700 ${Math.round(rad * 1.05)}px "IM Fell English SC", Georgia, serif`;
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillText(sealDef.glyph, cx, cy + 0.5);
ctx.restore();
}
}
