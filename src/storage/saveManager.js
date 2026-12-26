import { APP_VERSION } from '../version.js?v=0.99.6';
const DB_NAME = 'solutide_solitaire_db';
const DB_VERSION = 1;
const STORE_NAME = 'saves';
const ACTIVE_KEY = 'active_run_v2';
const META_KEY = 'meta_stats_v1';
const LOCAL_FALLBACK_KEY = 'solutide_active_run_v2';
const LOCAL_FUN_RUN_KEY = 'solutide_fun_run_v1';
const LOCAL_META_KEY = 'solutide_meta_stats_v1';
const LOCAL_OPTIONS_KEY = 'solutide_options_v3';
export const WELLON_CHRONICLE_KEY = 'wellon_chronicle_solitary_warden_v1';
export const WELLON_LIBRARY_BOOKS_KEY = 'wellon_library_books_v1';
export const SAVE_BACKUP_FORMAT = 'solitary-warden-backup';
export const SAVE_BACKUP_SCHEMA_VERSION = 1;
export const SAVE_CODE_PREFIX = 'SW1:';
const EXPORTABLE_PREF_KEYS = [
'solutide_tutorial_seen_v1',
'solutide_chamber_tour_seen_v1',
'solutide_first_foul_seen_v1',
'solutide_hide_ward_holds_notice_v1',
'solutide_music_enabled',
'solutide_music_favorites',
'solutide_music_dislikes',
'solutide_sfx_muted',
'solutide_variant_tutorial_v1_klondike',
'solutide_variant_tutorial_v1_tripeaks',
'solutide_variant_tutorial_v1_pyramid',
'solutide_variant_tutorial_v1_freecell',
'solutide_variant_tutorial_v1_spider',
'solutide_variant_tutorial_v1_yukon',
'solutide_guided_grad_v1_klondike',
'solutide_guided_grad_v1_tripeaks',
'solutide_guided_grad_v1_pyramid',
'solutide_guided_grad_v1_freecell',
'solutide_guided_grad_v1_spider',
'solutide_guided_grad_v1_yukon',
];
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
export function saveFunRunSnapshot(payload) {
const ls = getLocalStorageSafe();
if (!ls || !payload || typeof payload !== 'object') return { ok: false };
const envelope = {
version: CURRENT_SAVE_VERSION,
savedAt: Date.now(),
payload: trimRunPayloadForStorage(payload),
};
try {
ls.setItem(LOCAL_FUN_RUN_KEY, JSON.stringify(envelope));
return { ok: true, savedAt: envelope.savedAt };
} catch {
return { ok: false };
}
}
const FUN_UNDO_KEY = 'fun_undo_v1';
let funUndoTimer = null;
let funUndoPending = null;
function funUndoStateKey(payload) {
if (!payload) return '';
return `${payload.seedCode || ''}|${payload.gameMode || ''}|${payload.movesMade || 0}|${(payload.undoStack || []).length}`;
}
async function writeFunUndoHistory(payload) {
const db = await openDB();
if (!db || !payload) return false;
const record = {
version: 1,
savedAt: Date.now(),
key: funUndoStateKey(payload),
undoStack: payload.undoStack || [],
};
return new Promise((resolve) => {
try {
const tx = db.transaction(STORE_NAME, 'readwrite');
tx.objectStore(STORE_NAME).put(record, FUN_UNDO_KEY);
tx.oncomplete = () => resolve(true);
tx.onerror = () => resolve(false);
tx.onabort = () => resolve(false);
} catch {
resolve(false);
}
});
}
export function saveFunUndoHistory(payload, delayMs = 1200) {
if (!payload || !payload.funMode) return;
funUndoPending = payload;
clearTimeout(funUndoTimer);
funUndoTimer = setTimeout(() => {
const p = funUndoPending;
funUndoPending = null;
writeFunUndoHistory(p);
}, delayMs);
}
export function flushFunUndoHistory() {
if (!funUndoPending) return Promise.resolve(false);
clearTimeout(funUndoTimer);
const p = funUndoPending;
funUndoPending = null;
return writeFunUndoHistory(p);
}
export async function loadFunUndoHistory(payload) {
if (!payload) return null;
const rec = await readDbRecord(FUN_UNDO_KEY);
if (!rec || rec.version !== 1 || !Array.isArray(rec.undoStack)) return null;
const savedTail = (payload.undoStack || []).length;
const wantKey = `${payload.seedCode || ''}|${payload.gameMode || ''}|${payload.movesMade || 0}|`;
if (!rec.key || !rec.key.startsWith(wantKey)) return null;
if (rec.undoStack.length < savedTail) return null;
if (savedTail) {
const mine = JSON.stringify(payload.undoStack);
const theirs = JSON.stringify(rec.undoStack.slice(-savedTail));
if (mine !== theirs) return null;
}
return rec.undoStack;
}
export function loadFunRunSnapshot() {
const rec = readLocalEnvelope(LOCAL_FUN_RUN_KEY);
return isValidV2Run(rec) ? rec : null;
}
export function clearFunRunSnapshot() {
const ls = getLocalStorageSafe();
if (!ls) return;
try {
ls.removeItem(LOCAL_FUN_RUN_KEY);
} catch {
}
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
unlockedDecks: ['wayfarer'],
selectedDeckId: 'wayfarer',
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
const deckSet = new Set(['wayfarer', ...(Array.isArray(raw.unlockedDecks) ? raw.unlockedDecks : [])]);
if (raw.deckVictories && typeof raw.deckVictories === 'object') {
for (const [dId, tier] of Object.entries(raw.deckVictories)) {
if (typeof tier === 'number') deckSet.add(dId);
}
}
const selectedDeckId =
typeof raw.selectedDeckId === 'string' && raw.selectedDeckId.trim() ? raw.selectedDeckId.trim() : 'wayfarer';
return {
...DEFAULT_META,
...raw,
unlockedDecks: Array.from(deckSet),
selectedDeckId,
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
function deriveChamberRankTitle(totalLevels) {
if (totalLevels >= 27) return 'Greyveil Watchtower';
if (totalLevels >= 19) return "Keeper's Watchtower";
if (totalLevels >= 11) return "Warden's Study";
if (totalLevels >= 5) return 'Lived-In Chamber';
if (totalLevels >= 1) return 'Warming Hearth';
return 'Cold Tower Room';
}
export function syncWellonLibraryChronicle(metaStats) {
const ls = getLocalStorageSafe();
if (!ls || !metaStats || typeof metaStats !== 'object') return null;
const levels = metaStats.chamberLevels || {};
const chamberLit = Object.values(levels).reduce((sum, v) => sum + Math.max(0, Number(v || 0)), 0);
const cleared = Array.isArray(metaStats.chaptersCleared) ? metaStats.chaptersCleared : [];
const deckVictories = metaStats.deckVictories && typeof metaStats.deckVictories === 'object' ? metaStats.deckVictories : {};
const bestStakeTier = Object.values(deckVictories).reduce(
(best, tier) => (typeof tier === 'number' && tier > best ? tier : best),
-1
);
const campaignWon = Boolean((metaStats.runsWon || 0) > 0 || cleared.includes(18));
const snapshot = {
version: 1,
gameId: 'solitary-warden',
title: 'Solitary Warden — A Tale from Wellon',
appVersion: APP_VERSION,
nightsCleared: cleared.length,
highestNightUnlocked: Number(metaStats.highestChapterUnlocked || 1),
campaignWon,
epilogueUnlocked: campaignWon,
queensRevealed: Array.isArray(metaStats.unlockedGalleryFrames) ? metaStats.unlockedGalleryFrames.length : 0,
lettersOpened: Array.isArray(metaStats.unlockedLetters) ? metaStats.unlockedLetters.length : 0,
chamberRank: deriveChamberRankTitle(chamberLit),
chamberLit,
bestStakeTier,
decksUnlocked: Array.isArray(metaStats.unlockedDecks) ? metaStats.unlockedDecks.length : 1,
dailyWatchesCleared: Array.isArray(metaStats.completedDailyDates) ? metaStats.completedDailyDates.length : 0,
updatedAt: Number(metaStats.updatedAt || Date.now()),
};
try {
ls.setItem(WELLON_CHRONICLE_KEY, JSON.stringify(snapshot));
let books = {};
try {
const rawBooks = ls.getItem(WELLON_LIBRARY_BOOKS_KEY);
if (rawBooks) {
const parsed = JSON.parse(rawBooks);
if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) books = parsed;
}
} catch {
books = {};
}
books['solitary-warden'] = snapshot;
ls.setItem(WELLON_LIBRARY_BOOKS_KEY, JSON.stringify(books));
return snapshot;
} catch {
return null;
}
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
syncWellonLibraryChronicle(record);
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
function utf8ToBase64(str) {
if (typeof Buffer !== 'undefined') {
return Buffer.from(str, 'utf8').toString('base64');
}
const bytes = new TextEncoder().encode(str);
let binary = '';
const chunk = 0x8000;
for (let i = 0; i < bytes.length; i += chunk) {
binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
}
return btoa(binary);
}
function base64ToUtf8(b64) {
if (typeof Buffer !== 'undefined') {
return Buffer.from(b64, 'base64').toString('utf8');
}
const binary = atob(b64);
const bytes = new Uint8Array(binary.length);
for (let i = 0; i < binary.length; i++) {
bytes[i] = binary.charCodeAt(i);
}
return new TextDecoder().decode(bytes);
}
export function encodeSaveBackupCode(backup) {
const json = typeof backup === 'string' ? backup : JSON.stringify(backup);
return `${SAVE_CODE_PREFIX}${utf8ToBase64(json)}`;
}
export function decodeSaveBackupCode(rawText) {
if (typeof rawText !== 'string') return null;
const trimmed = rawText.trim();
if (!trimmed) return null;
if (trimmed.startsWith(SAVE_CODE_PREFIX)) {
const compact = trimmed.slice(SAVE_CODE_PREFIX.length).replace(/\s+/g, '');
return base64ToUtf8(compact);
}
return trimmed;
}
export async function exportCompleteGameState({ activeRunOverride = undefined, funRunOverride = undefined } = {}) {
const [loadedRun, metaStats] = await Promise.all([loadRunSnapshot(), loadMetaStats()]);
const loadedFun = loadFunRunSnapshot();
const ls = getLocalStorageSafe();
let options = null;
if (ls) {
try {
const rawOpt = ls.getItem(LOCAL_OPTIONS_KEY);
if (rawOpt) options = JSON.parse(rawOpt);
} catch {
options = null;
}
}
const preferences = {};
if (ls) {
for (const key of EXPORTABLE_PREF_KEYS) {
try {
const val = ls.getItem(key);
if (val !== null) preferences[key] = val;
} catch {
}
}
}
const activeRunPayload =
activeRunOverride !== undefined
? activeRunOverride
? trimRunPayloadForStorage(activeRunOverride)
: null
: loadedRun?.payload
? trimRunPayloadForStorage(loadedRun.payload)
: null;
const funRunPayload =
funRunOverride !== undefined
? funRunOverride
? trimRunPayloadForStorage(funRunOverride)
: null
: loadedFun?.payload
? trimRunPayloadForStorage(loadedFun.payload)
: null;
return {
format: SAVE_BACKUP_FORMAT,
schemaVersion: SAVE_BACKUP_SCHEMA_VERSION,
appVersion: APP_VERSION,
exportedAt: new Date().toISOString(),
metaStats: normalizeMetaRecord(metaStats),
activeRun: activeRunPayload,
funRun: funRunPayload,
options,
preferences,
};
}
export function summarizeSaveBackup(backup) {
const meta = normalizeMetaRecord(backup?.metaStats || null);
const chamberLit = Object.values(meta.chamberLevels || {}).reduce(
(sum, v) => sum + Math.max(0, Number(v || 0)),
0
);
const cleared = Array.isArray(meta.chaptersCleared) ? meta.chaptersCleared.length : 0;
return {
appVersion: String(backup?.appVersion || 'unknown'),
exportedAt: backup?.exportedAt || null,
nightsCleared: cleared,
highestNightUnlocked: Number(meta.highestChapterUnlocked || 1),
hearthEmbers: Number(meta.hearthEmbers || 0),
chamberLit,
decksUnlocked: Array.isArray(meta.unlockedDecks) ? meta.unlockedDecks.length : 1,
queensRevealed: Array.isArray(meta.unlockedGalleryFrames) ? meta.unlockedGalleryFrames.length : 0,
playMode: backup?.options?.funMode ? 'fun' : 'standard',
hasActiveRun: Boolean(backup?.activeRun && typeof backup.activeRun === 'object'),
activeRoundNumber: Number(backup?.activeRun?.roundNumber || 0),
hasFunRun: Boolean(backup?.funRun && typeof backup.funRun === 'object'),
funGameMode: backup?.funRun?.gameMode || null,
};
}
export function parseAndValidateSaveBackup(rawInput) {
let obj = rawInput;
if (typeof rawInput === 'string') {
try {
const decoded = decodeSaveBackupCode(rawInput);
if (!decoded) {
return { ok: false, error: 'That save box is empty. Choose a backup file or paste a save code.' };
}
obj = JSON.parse(decoded);
} catch {
return {
ok: false,
error: 'Could not read that save. Make sure you pasted the full save code or picked a Solitary Warden .json backup file.',
};
}
}
if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
return { ok: false, error: 'This file is not a valid Solitary Warden save backup.' };
}
if (obj.format !== SAVE_BACKUP_FORMAT) {
return {
ok: false,
error: 'Unrecognized backup format. Please select a save exported from Solitary Warden.',
};
}
if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion > SAVE_BACKUP_SCHEMA_VERSION) {
return {
ok: false,
error: 'This save comes from a newer version of Solitary Warden. Refresh to update the game first.',
};
}
if (obj.metaStats !== null && obj.metaStats !== undefined && typeof obj.metaStats !== 'object') {
return { ok: false, error: 'Save backup progress data is damaged.' };
}
if (obj.activeRun !== null && obj.activeRun !== undefined) {
if (typeof obj.activeRun !== 'object' || !obj.activeRun.encounter || !Array.isArray(obj.activeRun.tableau)) {
return { ok: false, error: 'Save backup active game board is damaged.' };
}
}
if (obj.funRun !== null && obj.funRun !== undefined) {
if (typeof obj.funRun !== 'object' || !Array.isArray(obj.funRun.tableau)) {
return { ok: false, error: 'Save backup Fun Mode game board is damaged.' };
}
}
if (obj.options !== null && obj.options !== undefined && typeof obj.options !== 'object') {
return { ok: false, error: 'Save backup settings data is damaged.' };
}
const normalized = {
format: SAVE_BACKUP_FORMAT,
schemaVersion: obj.schemaVersion,
appVersion: String(obj.appVersion || APP_VERSION),
exportedAt: obj.exportedAt || null,
metaStats: normalizeMetaRecord(obj.metaStats || null),
activeRun: obj.activeRun ? trimRunPayloadForStorage(obj.activeRun) : null,
funRun: obj.funRun ? trimRunPayloadForStorage(obj.funRun) : null,
options: obj.options && typeof obj.options === 'object' ? { ...obj.options } : null,
preferences: obj.preferences && typeof obj.preferences === 'object' ? { ...obj.preferences } : {},
};
return {
ok: true,
backup: normalized,
summary: summarizeSaveBackup(normalized),
};
}
export async function importCompleteGameState(rawInput) {
const parsed = parseAndValidateSaveBackup(rawInput);
if (!parsed.ok) return parsed;
const { backup, summary } = parsed;
const restoredMeta = normalizeMetaRecord({
...backup.metaStats,
updatedAt: Math.max(Date.now(), Number(backup.metaStats?.updatedAt || 0) + 1),
});
await new Promise((resolve) => {
const task = metaUpdateQueue.then(async () => {
await writeMetaRecord(restoredMeta);
return restoredMeta;
});
metaUpdateQueue = task.catch(() => {});
task.finally(resolve);
});
if (backup.activeRun) {
await saveRunSnapshot(backup.activeRun);
} else {
await clearRunSnapshot();
}
if (backup.funRun) {
saveFunRunSnapshot(backup.funRun);
} else {
clearFunRunSnapshot();
}
const ls = getLocalStorageSafe();
if (ls) {
if (backup.options) {
try {
ls.setItem(LOCAL_OPTIONS_KEY, JSON.stringify(backup.options));
} catch {
}
}
for (const key of EXPORTABLE_PREF_KEYS) {
try {
if (Object.prototype.hasOwnProperty.call(backup.preferences, key) && backup.preferences[key] !== null) {
ls.setItem(key, String(backup.preferences[key]));
} else {
ls.removeItem(key);
}
} catch {
}
}
}
return {
ok: true,
summary,
metaStats: restoredMeta,
activeRun: backup.activeRun,
funRun: backup.funRun,
options: backup.options,
};
}
