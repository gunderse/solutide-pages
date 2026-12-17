export function hashString(str) {
let h = 1779033703 ^ str.length;
for (let i = 0; i < str.length; i++) {
h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
h = (h << 13) | (h >>> 19);
}
h = Math.imul(h ^ (h >>> 16), 2246822507);
h = Math.imul(h ^ (h >>> 13), 3266489909);
return (h ^ (h >>> 16)) >>> 0;
}
export function nextRand(rngState) {
let t = (rngState.seed + 0x6d2b79f5) >>> 0;
rngState.seed = t;
t = Math.imul(t ^ (t >>> 15), t | 1);
t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function randInt(rngState, min, maxInclusive) {
return min + Math.floor(nextRand(rngState) * (maxInclusive - min + 1));
}
export function shuffleInPlace(array, rngState) {
for (let i = array.length - 1; i > 0; i--) {
const j = Math.floor(nextRand(rngState) * (i + 1));
[array[i], array[j]] = [array[j], array[i]];
}
return array;
}
export function pickRandom(array, rngState) {
if (!array.length) return null;
return array[Math.floor(nextRand(rngState) * array.length)];
}
export function generateSeedCode() {
const words = ['OAK', 'CROWN', 'HEARTH', 'LUTE', 'STONE', 'BRIAR', 'LANTERN', 'VEIL', 'WELLON', 'WATCH'];
const word = words[Math.floor(Math.random() * words.length)];
const num = Math.floor(1000 + Math.random() * 9000);
return `${word}-${num}`;
}
export function getDailySeedCode(date = new Date()) {
const y = date.getUTCFullYear();
const m = String(date.getUTCMonth() + 1).padStart(2, '0');
const d = String(date.getUTCDate()).padStart(2, '0');
return `DAILY-${y}${m}${d}`;
}
export function isDailySeedCode(seedCode) {
return typeof seedCode === 'string' && /^DAILY-\d{8}$/.test(seedCode);
}
export function isFutureDailySeedCode(seedCode, now = new Date()) {
if (!isDailySeedCode(seedCode)) return false;
const todayCode = getDailySeedCode(now);
return seedCode > todayCode;
}
export function normalizeSeedCode(raw) {
if (typeof raw !== 'string') return null;
const cleaned = raw
.trim()
.toUpperCase()
.replace(/[^A-Z0-9-]/g, '')
.slice(0, 20);
return cleaned.length > 0 ? cleaned : null;
}
