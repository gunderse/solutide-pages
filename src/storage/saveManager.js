const DB_NAME = 'solutide_solitaire_db';
const DB_VERSION = 1;
const STORE_NAME = 'saves';
const ACTIVE_KEY = 'active_run_v2';
const META_KEY = 'meta_stats_v1';
const LOCAL_FALLBACK_KEY = 'solutide_active_run_v2';
const LOCAL_META_KEY = 'solutide_meta_stats_v1';
export const CURRENT_SAVE_VERSION = 2;
export const MAX_SAVED_UNDO_SNAPSHOTS = 3;
let dbPromise = null;
let cachedIndexedDbRef = null;
let metaUpdateQueue = Promise.resolve();
function getLocalStorageSafe() {
try {
return typeof localStorage !== 'undefined' ? localStorage : null;
} catch {
return null;
}
}
function openDB() {
const idb = typeof indexedDB !== 'undefined' ? indexedDB : null;
if (!idb) {
dbPromise = null;
cachedIndexedDbRef = null;
return Promise.resolve(null);
}
if (dbPromise && cachedIndexedDbRef === idb) return dbPromise;
cachedIndexedDbRef = idb;
dbPromise = new Promise((resolve) => {
try {
const req = idb.open(DB_NAME, DB_VERSION);
req.onupgradeneeded = () => {
const db = req.result;
if (!db.objectStoreNames.contains(STORE_NAME)) {
db.createObjectStore(STORE_NAME);
}
};
req.onsuccess = () => resolve(req.result);
req.onerror = () => resolve(null);
} catch {
resolve(null);
}
});
return dbPromise;
}
export function trimRunPayloadForStorage(payload) {
if (!payload || typeof payload !== 'object') return payload;
if (!Array.isArray(payload.undoStack) || payload.undoStack.length <= MAX_SAVED_UNDO_SNAPSHOTS) {
return payload;
}
return {
...payload,
undoStack: payload.undoStack.slice(-MAX_SAVED_UNDO_SNAPSHOTS),
};
}
export async function saveRunSnapshot(payload) {
const savedAt = Date.now();
const envelope = {
version: CURRENT_SAVE_VERSION,
savedAt,
payload: trimRunPayloadForStorage(payload),
};
let localOk = false;
const ls = getLocalStorageSafe();
if (ls) {
try {
ls.setItem(LOCAL_FALLBACK_KEY, JSON.stringify(envelope));
localOk = true;
} catch {
localOk = false;
}
}
let dbOk = false;
const db = await openDB();
if (db) {
dbOk = await new Promise((resolve) => {
try {
const tx = db.transaction(STORE_NAME, 'readwrite');
tx.objectStore(STORE_NAME).put(envelope, ACTIVE_KEY);
tx.oncomplete = () => resolve(true);
tx.onerror = () => resolve(false);
tx.onabort = () => resolve(false);
} catch {
resolve(false);
}
});
}
return { ok: localOk || dbOk, savedAt, localOk, dbOk };
}
function readLocalEnvelope(key) {
const ls = getLocalStorageSafe();
if (!ls) return null;
try {
const raw = ls.getItem(key);
if (!raw) return null;
return JSON.parse(raw);
} catch {
return null;
}
}
async function readDbRecord(key) {
const db = await openDB();
if (!db) return null;
return new Promise((resolve) => {
try {
const tx = db.transaction(STORE_NAME, 'readonly');
const req = tx.objectStore(STORE_NAME).get(key);
req.onsuccess = () => resolve(req.result || null);
req.onerror = () => resolve(null);
} catch {
resolve(null);
}
});
}
function isValidV2Run(rec) {
return Boolean(rec && rec.version === CURRENT_SAVE_VERSION && rec.payload && typeof rec.payload === 'object');
}
function isLegacyIncompatibleRun(rec) {
if (!rec || typeof rec !== 'object') return false;
if (rec.version === CURRENT_SAVE_VERSION) return false;
return Boolean(rec.payload || rec.encounter || rec.roundNumber || typeof rec.version === 'number');
}
export async function loadRunSnapshot() {
const [fromDb, fromLocal] = await Promise.all([
readDbRecord(ACTIVE_KEY),
Promise.resolve(readLocalEnvelope(LOCAL_FALLBACK_KEY)),
]);
const validCandidates = [fromDb, fromLocal].filter(isValidV2Run);
if (validCandidates.length > 0) {
validCandidates.sort((a, b) => Number(b.savedAt || 0) - Number(a.savedAt || 0));
return validCandidates[0];
}
const legacyCandidate = [fromDb, fromLocal].find(isLegacyIncompatibleRun);
if (legacyCandidate) {
await clearRunSnapshot();
return {
migratedLegacyRun: true,
legacyVersion: legacyCandidate.version ?? 1,
payload: null,
};
}
return null;
}
export async function clearRunSnapshot() {
const ls = getLocalStorageSafe();
if (ls) {
try {
ls.removeItem(LOCAL_FALLBACK_KEY);
} catch {
}
}
const db = await openDB();
if (!db) return;
return new Promise((resolve) => {
try {
const tx = db.transaction(STORE_NAME, 'readwrite');
tx.objectStore(STORE_NAME).delete(ACTIVE_KEY);
tx.oncomplete = () => resolve();
tx.onerror = () => resolve();
} catch {
resolve();
}
});
}
const DEFAULT_META = {
runsPlayed: 0,
runsWon: 0,
bestRound: 0,
highestChapterUnlocked: 1,
chaptersCleared: [],
bestSingleRoundScore: 0,
bestTotalScore: 0,
totalRoundsWon: 0,
completedDailyDates: [],
unlockedDeeds: [],
unlockedLetters: [],
seenLetters: [],
unlockedGalleryFrames: [],
introducedNights: [],
seenWitherIntro: false,
deckVictories: {},
variantEndlessBest: {},
dailyEndlessEmbers: { date: '', earned: 0 },
discoveredRelics: [],
hearthEmbers: 0,
totalEmbersEarned: 0,
updatedAt: 0,
chamberLevels: {
hearth_brazier: 0,
wayfarer_tapestry: 0,
chronomancer_hourglass: 0,
apothecary_shelf: 0,
sovereign_candelabra: 1,
minstrels_lute_stand: 0,
brass_telescope: 0,
map_table: 0,
leather_books: 0,
letters_desk: 0,
east_window: 0,
wardstone_alcove: 0,
},
};
function normalizeMetaRecord(raw) {
if (!raw || typeof raw !== 'object') {
return {
...DEFAULT_META,
chamberLevels: { ...DEFAULT_META.chamberLevels },
};
}
const mergedLevels = { ...DEFAULT_META.chamberLevels, ...(raw.chamberLevels || {}) };
if ((mergedLevels.sovereign_candelabra || 0) < 1) mergedLevels.sovereign_candelabra = 1;
const cleared = Array.isArray(raw.chaptersCleared) ? raw.chaptersCleared : [];
const gallerySet = new Set(Array.isArray(raw.unlockedGalleryFrames) ? raw.unlockedGalleryFrames : []);
for (const ch of cleared) {
if (ch >= 1 && ch <= 11) gallerySet.add(ch);
if (ch >= 18) gallerySet.add(12);
}
const letterSet = new Set(Array.isArray(raw.unlockedLetters) ? raw.unlockedLetters : []);
if (cleared.includes(8)) letterSet.add('first_good_night');
if (cleared.includes(9)) letterSet.add('architecture');
const seenSet = new Set(Array.isArray(raw.seenLetters) ? raw.seenLetters : []);
return {
...DEFAULT_META,
...raw,
unlockedLetters: Array.from(letterSet),
seenLetters: Array.from(seenSet),
unlockedGalleryFrames: Array.from(gallerySet).sort((a, b) => a - b),
introducedNights: Array.isArray(raw.introducedNights) ? [...raw.introducedNights] : [],
seenWitherIntro: Boolean(raw.seenWitherIntro),
variantEndlessBest:
raw.variantEndlessBest && typeof raw.variantEndlessBest === 'object' ? { ...raw.variantEndlessBest } : {},
dailyEndlessEmbers:
raw.dailyEndlessEmbers && typeof raw.dailyEndlessEmbers === 'object'
? { date: String(raw.dailyEndlessEmbers.date || ''), earned: Number(raw.dailyEndlessEmbers.earned || 0) }
: { date: '', earned: 0 },
chamberLevels: mergedLevels,
};
}
export async function loadMetaStats() {
const [fromDb, fromLocal] = await Promise.all([
readDbRecord(META_KEY),
Promise.resolve(readLocalEnvelope(LOCAL_META_KEY)),
]);
const candidates = [fromDb, fromLocal].filter((r) => r && typeof r === 'object');
if (candidates.length === 0) {
return normalizeMetaRecord(null);
}
candidates.sort((a, b) => {
const timeDiff = Number(b.updatedAt || 0) - Number(a.updatedAt || 0);
if (timeDiff !== 0) return timeDiff;
const emberDiff = Number(b.totalEmbersEarned || 0) - Number(a.totalEmbersEarned || 0);
if (emberDiff !== 0) return emberDiff;
return Number(b.runsPlayed || 0) - Number(a.runsPlayed || 0);
});
return normalizeMetaRecord(candidates[0]);
}
async function writeMetaRecord(record) {
let localOk = false;
const ls = getLocalStorageSafe();
if (ls) {
try {
ls.setItem(LOCAL_META_KEY, JSON.stringify(record));
localOk = true;
} catch {
localOk = false;
}
}
let dbOk = false;
const db = await openDB();
if (db) {
dbOk = await new Promise((resolve) => {
try {
const tx = db.transaction(STORE_NAME, 'readwrite');
tx.objectStore(STORE_NAME).put(record, META_KEY);
tx.oncomplete = () => resolve(true);
tx.onerror = () => resolve(false);
tx.onabort = () => resolve(false);
} catch {
resolve(false);
}
});
}
return localOk || dbOk;
}
export function updateMetaStats(patchFn) {
const task = metaUpdateQueue.then(async () => {
const current = await loadMetaStats();
const patched = patchFn(current);
const next = normalizeMetaRecord({
...patched,
updatedAt: Math.max(Date.now(), Number(current.updatedAt || 0) + 1),
});
await writeMetaRecord(next);
return next;
});
metaUpdateQueue = task.catch(() => {});
return task;
}
export function resetMetaStats() {
const task = metaUpdateQueue.then(async () => {
const fresh = normalizeMetaRecord({
...DEFAULT_META,
highestChapterUnlocked: 1,
chaptersCleared: [],
completedDailyDates: [],
unlockedDeeds: [],
unlockedLetters: [],
seenLetters: [],
unlockedGalleryFrames: [],
introducedNights: [],
seenWitherIntro: false,
deckVictories: {},
variantEndlessBest: {},
dailyEndlessEmbers: { date: '', earned: 0 },
discoveredRelics: [],
chamberLevels: { ...DEFAULT_META.chamberLevels },
updatedAt: Date.now(),
});
await writeMetaRecord(fresh);
return fresh;
});
metaUpdateQueue = task.catch(() => {});
return task;
}
