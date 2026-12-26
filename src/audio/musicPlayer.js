const MUSIC_PREF_KEY = 'solutide_music_enabled';
const FAVORITES_PREF_KEY = 'solutide_music_favorites';
const DISLIKES_PREF_KEY = 'solutide_music_dislikes';
const DEFAULT_TRACKS = [
'Ashen Dawn.mp3',
'Astral Cathedral Chants.mp3',
'Cascade-Triumphant Liturgical Chorale.mp3',
'Cathedral Orbit (Extended).mp3',
'Clockwork Abbey (Tabor & Nakers).mp3',
'Clockwork Cloister 2.mp3',
'Clockwork Cloister.mp3',
'Clockwork Gambit.mp3',
'Clockwork Vespers.mp3',
'Dirge for a Princess.mp3',
'Faded Lanterns.mp3',
'Final Gambit III.mp3',
'Harpsichord Endgame (Choral Chant).mp3',
'Hearthstone Puzzle.mp3',
'Iron Pendulum.mp3',
'Lute & Harpsichord Chorale.mp3',
'Lute & Hearth.mp3',
'Meadows of Yore.mp3',
'Moss & Parchment.mp3',
'Ouldeon Theme.mp3',
'Runestone Rush.mp3',
'Sanctum of Thought (Harp & Harpsichord).mp3',
'Sanctum of Thought.mp3',
'Strings in Duel.mp3',
'Tavern Grid (Medieval Acoustic).mp3',
'Tavern Grid.mp3',
'The Princess.mp3',
'Twin Harpsichords Gambit (Dark Phrygian).mp3',
'Vault of Echoes (Majestic Harpsichord Edit).mp3',
'Win-Blazing Liturgical Fanfare.mp3',
'Win-Cathedral Hallelujah.mp3',
'Win-Renaissance Medieval Chorale Finale.mp3',
];
const MAIN_THEME_PATTERN = /runestone\s*rush/i;
const OULDEON_THEME_PATTERN = /ouldeon\s*theme/i;
const PRINCESS_THEME_PATTERN = /^the\s*princess/i;
const DIRGE_THEME_PATTERN = /dirge\s*for\s*a\s*princess/i;
const CHAMBER_THEME_PATTERN = /^the\s*princess|lute\s*&\s*hearth|moss\s*&\s*parchment|faded\s*lanterns|tavern\s*grid\s*\(medieval\s*acoustic\)|meadows\s*of\s*yore/i;
const FALLBACK_THEME_PATTERN = /cathedral\s*orbit/i;
const WIN_TRACK_PATTERN = /^win-/i;
const CASCADE_TRACK_PATTERN = /^cascade-/i;
const CASCADE_FALLBACK_PATTERN = /harpsichord\s*endgame|choral\s*chant|vault\s*of\s*echoes|final\s*gambit/i;
const BOSS_TRACK_PATTERN = /gambit|duel|boss|battle|final|crown|endgame|phrygian/i;
const DEFAULT_TARGET_VOLUME = 0.35;
const MAX_CONSECUTIVE_ERRORS = 3;
const FAVORITE_WEIGHT = 3.2;
const SILENT_WAV_DATA_URI =
'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
function readSavedEnabled() {
if (typeof window === 'undefined') return true;
try {
const raw = window.localStorage.getItem(MUSIC_PREF_KEY);
if (raw === null) return true;
return raw !== 'false';
} catch {
return true;
}
}
function writeSavedEnabled(enabled) {
if (typeof window === 'undefined') return;
try {
window.localStorage.setItem(MUSIC_PREF_KEY, enabled ? 'true' : 'false');
} catch {
}
}
function readSavedFavorites() {
if (typeof window === 'undefined') return [];
try {
const raw = window.localStorage.getItem(FAVORITES_PREF_KEY);
if (!raw) return [];
const parsed = JSON.parse(raw);
return Array.isArray(parsed) ? parsed.filter((f) => typeof f === 'string') : [];
} catch {
return [];
}
}
function writeSavedFavorites(list) {
if (typeof window === 'undefined') return;
try {
window.localStorage.setItem(FAVORITES_PREF_KEY, JSON.stringify(list));
} catch {
}
}
function readSavedDislikes() {
if (typeof window === 'undefined') return [];
try {
const raw = window.localStorage.getItem(DISLIKES_PREF_KEY);
if (!raw) return [];
const parsed = JSON.parse(raw);
return Array.isArray(parsed) ? parsed.filter((f) => typeof f === 'string') : [];
} catch {
return [];
}
}
function writeSavedDislikes(list) {
if (typeof window === 'undefined') return;
try {
window.localStorage.setItem(DISLIKES_PREF_KEY, JSON.stringify(list));
} catch {
}
}
export function buildWeightedShuffleQueue(list, favorites = [], avoidFirst = null, rngFn = Math.random, dislikes = []) {
if (!Array.isArray(list) || list.length === 0) return [];
const dislikeSet = dislikes instanceof Set ? dislikes : new Set(dislikes || []);
const eligible = dislikeSet.size > 0 ? list.filter((t) => !dislikeSet.has(t)) : list;
const pool = eligible.length > 0 ? eligible : list;
const favSet = favorites instanceof Set ? favorites : new Set(favorites || []);
const scored = pool.map((track) => {
const weight = favSet.has(track) ? FAVORITE_WEIGHT : 1;
const u = Math.max(1e-9, Math.min(0.999999999, rngFn()));
return { track, key: Math.pow(u, 1 / weight) };
});
scored.sort((a, b) => b.key - a.key);
const arr = scored.map((s) => s.track);
if (avoidFirst && arr.length > 1 && arr[0] === avoidFirst) {
const swapIdx = 1 + Math.floor(rngFn() * Math.min(arr.length - 1, 3));
[arr[0], arr[swapIdx]] = [arr[swapIdx], arr[0]];
}
return arr;
}
const TRACK_TITLE_OVERRIDES = {
'Astral Cathedral Chants.mp3': 'High Tower Chants',
'Cathedral Orbit (Extended).mp3': 'Greyveil Vespers',
'Clockwork Cloister.mp3': 'Iron Cloister',
'Clockwork Cloister 2.mp3': 'Iron Cloister II',
'Clockwork Gambit.mp3': 'Castle Gambit',
'Clockwork Vespers.mp3': 'Gatehouse Vespers',
'Hearthstone Puzzle.mp3': 'Hearthside Counting',
'Tavern Grid.mp3': 'Watchtower Vigil',
'Tavern Grid (Medieval Acoustic).mp3': 'Watchtower Vigil (Acoustic)',
};
export function formatTrackTitle(filename) {
if (!filename) return '';
if (TRACK_TITLE_OVERRIDES[filename]) return TRACK_TITLE_OVERRIDES[filename];
return filename.replace(/\.(mp3|ogg|m4a|wav)$/i, '').trim();
}
export function getTrackCategory(filename = '') {
if (CASCADE_TRACK_PATTERN.test(filename)) return 'cascade';
if (WIN_TRACK_PATTERN.test(filename)) return 'win';
if (DIRGE_THEME_PATTERN.test(filename)) return 'defeat';
if (
MAIN_THEME_PATTERN.test(filename) ||
OULDEON_THEME_PATTERN.test(filename) ||
PRINCESS_THEME_PATTERN.test(filename) ||
FALLBACK_THEME_PATTERN.test(filename)
) {
return 'theme';
}
return 'gameplay';
}
export function isSpecialEventTrack(filename = '') {
return WIN_TRACK_PATTERN.test(filename) || CASCADE_TRACK_PATTERN.test(filename) || DIRGE_THEME_PATTERN.test(filename);
}
export function findOuldeonThemeTrack(tracks = []) {
return tracks.find((t) => OULDEON_THEME_PATTERN.test(t)) || findMainThemeTrack(tracks);
}
export function findPrincessThemeTrack(tracks = []) {
return tracks.find((t) => PRINCESS_THEME_PATTERN.test(t)) || findChamberTracks(tracks)[0] || findMainThemeTrack(tracks);
}
export function findDirgeTrack(tracks = []) {
return tracks.find((t) => DIRGE_THEME_PATTERN.test(t)) || null;
}
export function findWinTracks(tracks = []) {
return tracks.filter((t) => WIN_TRACK_PATTERN.test(t));
}
export function findCascadeTracks(tracks = []) {
const dedicated = tracks.filter((t) => CASCADE_TRACK_PATTERN.test(t));
if (dedicated.length > 0) return dedicated;
return tracks.filter((t) => CASCADE_FALLBACK_PATTERN.test(t));
}
export function findChamberTracks(tracks = []) {
const regular = tracks.filter((t) => !isSpecialEventTrack(t));
const cozy = regular.filter((t) => CHAMBER_THEME_PATTERN.test(t));
const rank = (name) => (PRINCESS_THEME_PATTERN.test(name) ? 0 : /lute\s*&\s*hearth/i.test(name) ? 1 : 2);
cozy.sort((a, b) => rank(a) - rank(b));
return cozy.length > 0 ? cozy : regular;
}
export function findMainThemeTrack(tracks = []) {
const regular = tracks.filter((t) => !isSpecialEventTrack(t));
const pool = regular.length > 0 ? regular : tracks;
return (
pool.find((t) => MAIN_THEME_PATTERN.test(t)) ||
pool.find((t) => FALLBACK_THEME_PATTERN.test(t)) ||
pool[0] ||
null
);
}
export class MusicPlayer {
constructor() {
this.enabled = readSavedEnabled();
this.favorites = new Set(readSavedFavorites());
this.dislikes = new Set(readSavedDislikes());
for (const d of this.dislikes) this.favorites.delete(d);
this.unavailableTracks = new Set();
this.targetVolume = DEFAULT_TARGET_VOLUME;
this.voiceDucked = false;
this.volumeIsReadOnly = false;
this.pausedByVoice = false;
this._voiceResumeTimer = null;
this._unduckTimer = null;
this._audioCtx = null;
this._mediaSource = null;
this._gainNode = null;
this._useGainNode = false;
this._audioCtxResumeBound = false;
this._currentGain = DEFAULT_TARGET_VOLUME;
this.deferredStart = false;
this._silentPrimeToken = 0;
this._pendingInitialSeekSec = 0;
this._pendingInitialFadeMs = null;
this.tracks = [];
this.queue = [];
this.queueIndex = 0;
this.audio = null;
this.fadeRaf = null;
this.fadeSafetyTimer = null;
this.retryTimer = null;
this.loadToken = 0;
this.gestureArmed = false;
this.unlockHandler = null;
this.userActivated = false;
this.autoplayBlocked = false;
this.lastError = '';
this.pausedByVisibility = false;
this.consecutiveErrors = 0;
this.initialized = false;
this.pendingBossMood = false;
this.activeCelebration = null;
this.onStateChange = null;
}
filterAllowed(pool = []) {
if (!Array.isArray(pool) || !pool.length) return [];
return pool.filter((t) => !this.dislikes.has(t) && !this.unavailableTracks.has(t));
}
getRegularTracks() {
const available = this.tracks.filter((t) => !this.unavailableTracks.has(t));
const regular = available.filter((t) => !isSpecialEventTrack(t));
const allowedRegular = this.filterAllowed(regular);
if (allowedRegular.length > 0) return allowedRegular;
const allowedAll = this.filterAllowed(available);
if (allowedAll.length > 0) return allowedAll;
return regular.length > 0 ? regular : [...available];
}
pickWeightedFromPool(pool, avoid = null) {
const allowed = this.filterAllowed(pool);
if (!allowed.length) return null;
const ordered = buildWeightedShuffleQueue(allowed, this.favorites, avoid, Math.random, this.dislikes);
return ordered[0] || allowed[0];
}
async init(onStateChange = null) {
this.onStateChange = onStateChange;
this.tracks = await this.loadPlaylist();
this.unavailableTracks.clear();
const regular = this.getRegularTracks();
const mainThemeCandidate = findMainThemeTrack(this.tracks);
const mainTheme =
mainThemeCandidate && !this.dislikes.has(mainThemeCandidate) && !this.unavailableTracks.has(mainThemeCandidate)
? mainThemeCandidate
: null;
if (mainTheme) {
this.queue = [
mainTheme,
...buildWeightedShuffleQueue(
regular.filter((t) => t !== mainTheme),
this.favorites,
mainTheme,
Math.random,
this.dislikes
),
];
} else {
this.queue = buildWeightedShuffleQueue(regular, this.favorites, null, Math.random, this.dislikes);
}
this.queueIndex = 0;
this.initialized = true;
if (typeof Audio !== 'undefined') {
this.audio = new Audio();
this.audio.preload = 'auto';
this.audio.volume = this.targetVolume;
const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
const platform = typeof navigator !== 'undefined' ? navigator.platform || '' : '';
const maxTouch = typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0;
const isAppleMobile = /iPad|iPhone|iPod/i.test(ua) || (/Mac/i.test(platform) && maxTouch > 1);
try {
const probe = 0.25;
this.audio.volume = probe;
this.volumeIsReadOnly = isAppleMobile || Math.abs(this.audio.volume - probe) > 0.05;
this.audio.volume = this.getEffectiveVolume();
} catch {
this.volumeIsReadOnly = true;
}
this.audio.addEventListener('playing', () => {
if (!this.audio?.getAttribute('data-track')) return;
this.consecutiveErrors = 0;
this.userActivated = true;
this.autoplayBlocked = false;
this.lastError = '';
this.disarmAutoplayUnlock();
if (this.voiceDucked) {
if (this.volumeIsReadOnly && !this._useGainNode) {
this.pausedByVoice = true;
this.audio.pause();
this.notify();
return;
}
this.cancelFade();
this._setOutputLevel(this.getEffectiveVolume());
}
this.notify();
});
this.audio.addEventListener('pause', () => {
this.notify();
});
this.audio.addEventListener('ended', () => {
const dur = this.audio?.duration;
if (!Number.isFinite(dur) || dur < 1) return;
this.consecutiveErrors = 0;
if (this.enabled) {
if (this.activeCelebration) {
this.audio.currentTime = 0;
this.playCurrentTrack(true);
return;
}
this.advanceAndPlay();
}
});
this.audio.addEventListener('error', () => {
const errCode = this.audio?.error?.code;
if (errCode === 1 || !this.enabled || !this.audio?.getAttribute('data-track')) return;
const failedTrack = this.audio.getAttribute('data-track');
this.lastError = `Failed loading "${formatTrackTitle(failedTrack)}" (code ${errCode || '?'})`;
if (errCode === 4 && failedTrack) {
this.unavailableTracks.add(failedTrack);
const filtered = this.queue.filter((t) => t !== failedTrack);
if (filtered.length > 0) {
this.queue = filtered;
this.queueIndex = this.queueIndex % this.queue.length;
}
}
const tokenAtError = this.loadToken;
this.consecutiveErrors += 1;
clearTimeout(this.retryTimer);
if (this.consecutiveErrors >= MAX_CONSECUTIVE_ERRORS) {
this.armAutoplayUnlock();
this.notify();
return;
}
this.retryTimer = setTimeout(() => {
if (this.enabled && this.loadToken === tokenAtError) {
this.advanceAndPlay();
}
}, 900);
this.notify();
});
}
if (typeof document !== 'undefined') {
document.addEventListener('visibilitychange', () => {
if (!this.audio) return;
if (document.hidden) {
if (this.enabled && !this.audio.paused) {
this.pausedByVisibility = true;
this.fadeTo(0, 220, () => this.audio.pause());
}
} else if (this.pausedByVisibility && this.enabled) {
this.pausedByVisibility = false;
this._resumeAudioContext();
if (!this.deferredStart) {
this.playCurrentTrack(true);
}
}
});
}
if (this.pendingBossMood) {
this.setMood(true);
}
this.notify();
}
async loadPlaylist() {
try {
const res = await fetch('./assets/music/playlist.json', { cache: 'no-cache' });
if (res.ok) {
const list = await res.json();
if (Array.isArray(list) && list.length > 0) {
return list.filter((f) => typeof f === 'string' && f.trim().length > 0);
}
}
} catch {
}
return [...DEFAULT_TRACKS];
}
getCurrentFilename() {
if (!this.queue.length) return null;
return this.queue[this.queueIndex] || this.queue[0];
}
getCurrentTrackName() {
return formatTrackTitle(this.getCurrentFilename());
}
getTrackList() {
return [...this.tracks];
}
getFavorites() {
const active = new Set(this.tracks);
return [...this.favorites].filter((f) => active.has(f));
}
isFavorite(filename) {
return this.favorites.has(filename);
}
getDislikes() {
const active = new Set(this.tracks);
return [...this.dislikes].filter((d) => active.has(d));
}
isDisliked(filename) {
return this.dislikes.has(filename);
}
toggleFavorite(filename) {
if (!filename || !this.tracks.includes(filename)) return false;
if (this.favorites.has(filename)) {
this.favorites.delete(filename);
} else {
this.favorites.add(filename);
if (this.dislikes.has(filename)) {
this.dislikes.delete(filename);
writeSavedDislikes([...this.dislikes]);
}
}
writeSavedFavorites([...this.favorites]);
const current = this.getCurrentFilename();
const regular = this.getRegularTracks();
if (current) {
const upcoming = buildWeightedShuffleQueue(
regular.filter((t) => t !== current),
this.favorites,
current,
Math.random,
this.dislikes
);
this.queue = [current, ...upcoming];
this.queueIndex = 0;
}
this.notify();
return this.favorites.has(filename);
}
toggleDislike(filename) {
if (!filename || !this.tracks.includes(filename)) return false;
const nowDisliked = !this.dislikes.has(filename);
if (nowDisliked) {
this.dislikes.add(filename);
if (this.favorites.has(filename)) {
this.favorites.delete(filename);
writeSavedFavorites([...this.favorites]);
}
} else {
this.dislikes.delete(filename);
}
writeSavedDislikes([...this.dislikes]);
const current = this.getCurrentFilename();
const regular = this.getRegularTracks();
if (nowDisliked && current === filename) {
const allowedPool = this.filterAllowed(regular);
if (allowedPool.length > 0) {
this.queue = buildWeightedShuffleQueue(allowedPool, this.favorites, filename, Math.random, this.dislikes);
this.queueIndex = 0;
this.activeCelebration = null;
this.notify();
if (this.enabled && this.audio) {
this.playCurrentTrack(false);
}
} else {
if (this.audio) this.audio.pause();
this.queue = [];
this.queueIndex = 0;
this.notify();
}
} else if (current && !this.dislikes.has(current)) {
const upcoming = buildWeightedShuffleQueue(
regular.filter((t) => t !== current),
this.favorites,
current,
Math.random,
this.dislikes
);
this.queue = [current, ...upcoming];
this.queueIndex = 0;
this.notify();
} else {
this.queue = buildWeightedShuffleQueue(regular, this.favorites, null, Math.random, this.dislikes);
this.queueIndex = 0;
this.notify();
}
return nowDisliked;
}
_resumeAudioContext() {
if (this._audioCtx && this._audioCtx.state !== 'running') {
try {
this._audioCtx.resume().catch(() => {});
} catch {
}
}
}
_bindAudioCtxResume() {
if (this._audioCtxResumeBound || typeof window === 'undefined') return;
this._audioCtxResumeBound = true;
const wake = () => this._resumeAudioContext();
window.addEventListener('click', wake, { capture: true, passive: true });
window.addEventListener('touchend', wake, { capture: true, passive: true });
window.addEventListener('keydown', wake, { capture: true, passive: true });
}
_ensureWebAudioGain() {
if (!this.volumeIsReadOnly || !this.audio || typeof window === 'undefined') {
return false;
}
if (this._useGainNode && this._audioCtx && this._gainNode) {
this._resumeAudioContext();
return true;
}
const AudioCtx = window.AudioContext || window.webkitAudioContext;
if (!AudioCtx) return false;
try {
const ctx = new AudioCtx();
const source = ctx.createMediaElementSource(this.audio);
const gain = ctx.createGain();
const initLevel = this.getEffectiveVolume();
this._currentGain = initLevel;
gain.gain.setValueAtTime(initLevel, ctx.currentTime);
source.connect(gain);
gain.connect(ctx.destination);
this._audioCtx = ctx;
this._mediaSource = source;
this._gainNode = gain;
this._useGainNode = true;
this._resumeAudioContext();
this._bindAudioCtxResume();
return true;
} catch {
this._useGainNode = false;
return false;
}
}
_setOutputLevel(vol) {
const clamped = Math.max(0, Math.min(1, Number(vol) || 0));
this._currentGain = clamped;
if (this._useGainNode && this._gainNode && this._audioCtx) {
try {
const now = this._audioCtx.currentTime;
this._gainNode.gain.cancelScheduledValues(now);
this._gainNode.gain.setValueAtTime(clamped, now);
} catch {
}
return;
}
if (this.audio) {
try {
this.audio.volume = clamped;
} catch {
}
}
}
prepareDeferredMainTheme({ mode = 'ouldeon' } = {}) {
this.deferredStart = true;
this._deferredThemeMode = mode;
this.disarmAutoplayUnlock();
if (typeof fetch === 'function') {
const opening = mode === 'ouldeon' ? findOuldeonThemeTrack(this.tracks) : findMainThemeTrack(this.tracks);
const mainTheme = findMainThemeTrack(this.tracks);
for (const t of new Set([opening, mainTheme].filter(Boolean))) {
if (!this.dislikes.has(t)) {
fetch(`./assets/music/${encodeURIComponent(t)}`, { cache: 'force-cache' }).catch(() => {});
}
}
}
if (!this.audio) return;
if (this.volumeIsReadOnly) {
this._ensureWebAudioGain();
}
if (!this.userActivated) {
const primeTok = ++this._silentPrimeToken;
try {
this.audio.removeAttribute('data-track');
this.audio.muted = true;
this.audio.src = SILENT_WAV_DATA_URI;
const p = this.audio.play();
if (p && typeof p.then === 'function') {
p.then(() => {
if (this._silentPrimeToken !== primeTok || !this.audio) return;
this.audio.pause();
this.audio.muted = false;
this.userActivated = true;
this.autoplayBlocked = false;
}).catch(() => {
if (this._silentPrimeToken !== primeTok || !this.audio) return;
this.audio.muted = false;
});
} else {
this.audio.pause();
this.audio.muted = false;
this.userActivated = true;
}
} catch {
if (this.audio) this.audio.muted = false;
}
}
this.notify();
}
releaseDeferredTheme({ immediate = false, leadTrimSec = 0 } = {}) {
if (!this.deferredStart) return false;
this.deferredStart = false;
const mode = this._deferredThemeMode || 'main';
this._deferredThemeMode = null;
this._silentPrimeToken += 1;
if (immediate) {
clearTimeout(this._unduckTimer);
this._unduckTimer = null;
this.voiceDucked = false;
this._pendingInitialFadeMs = 220;
}
if (leadTrimSec > 0) {
this._pendingInitialSeekSec = leadTrimSec;
}
if (this.enabled) {
if (mode === 'ouldeon') {
this.playOuldeonTheme();
} else {
this.playMainTheme();
}
} else {
this.notify();
}
return true;
}
getEffectiveVolume(boost = 1) {
if (this.voiceDucked) {
return Math.min(0.11, this.targetVolume * 0.26);
}
return Math.max(0, Math.min(1, this.targetVolume * boost));
}
duckForVoice(active) {
const next = Boolean(active);
clearTimeout(this._unduckTimer);
this._unduckTimer = null;
clearTimeout(this._voiceResumeTimer);
this._voiceResumeTimer = null;
if (next) {
const changed = !this.voiceDucked;
this.voiceDucked = true;
if (!this.audio) return;
if (this.volumeIsReadOnly && !this._useGainNode) {
if (this.enabled) {
if (!this.audio.paused) {
this.pausedByVoice = true;
this.audio.pause();
}
}
return;
}
if (this.enabled && (changed || !this.audio.paused)) {
this._resumeAudioContext();
if (!this.audio.paused) {
this.fadeTo(this.getEffectiveVolume(), 130);
} else {
this.cancelFade();
this._setOutputLevel(this.getEffectiveVolume());
}
}
return;
}
if (!this.voiceDucked) return;
this._unduckTimer = setTimeout(() => {
this._unduckTimer = null;
this.voiceDucked = false;
if (!this.audio || !this.enabled || this.pausedByVisibility) return;
if (this.volumeIsReadOnly && !this._useGainNode) {
if (this.pausedByVoice && !this.deferredStart) {
this.pausedByVoice = false;
this.playCurrentTrack(true);
}
return;
}
if (!this.audio.paused) {
this._resumeAudioContext();
this.fadeTo(this.getEffectiveVolume(), 620);
} else {
this._setOutputLevel(this.getEffectiveVolume());
}
}, 200);
}
setVolume(vol) {
this.targetVolume = Math.max(0, Math.min(1, Number(vol) || 0));
if (this.audio && this.enabled) {
this.cancelFade();
this._setOutputLevel(this.getEffectiveVolume());
}
this.notify();
}
selectTrack(filename) {
if (!filename || !this.tracks.includes(filename)) return null;
this.deferredStart = false;
if (this.dislikes.has(filename)) {
this.dislikes.delete(filename);
writeSavedDislikes([...this.dislikes]);
}
this.consecutiveErrors = 0;
this.lastError = '';
this.activeCelebration = isSpecialEventTrack(filename)
? CASCADE_TRACK_PATTERN.test(filename)
? 'cascade'
: 'win'
: null;
const rest = buildWeightedShuffleQueue(
this.getRegularTracks().filter((t) => t !== filename),
this.favorites,
filename
);
this.queue = [filename, ...rest];
this.queueIndex = 0;
if (!this.enabled) {
this.enabled = true;
writeSavedEnabled(true);
}
this.pausedByVisibility = false;
this.playCurrentTrack(false);
return this.getCurrentTrackName();
}
hasTracks() {
return this.queue.length > 0;
}
isPlaying() {
return Boolean(this.enabled && this.audio && !this.audio.paused);
}
notify() {
this.onStateChange?.({
enabled: this.enabled,
playing: this.isPlaying(),
autoplayBlocked: this.autoplayBlocked,
lastError: this.lastError,
volume: this.targetVolume,
trackFilename: this.getCurrentFilename(),
trackName: this.getCurrentTrackName(),
tracks: this.getTrackList(),
favorites: this.getFavorites(),
dislikes: this.getDislikes(),
trackCount: this.tracks.length,
activeCelebration: this.activeCelebration,
});
}
disarmAutoplayUnlock() {
if (!this.gestureArmed || typeof window === 'undefined' || !this.unlockHandler) return;
window.removeEventListener('click', this.unlockHandler, true);
window.removeEventListener('touchend', this.unlockHandler, true);
window.removeEventListener('keydown', this.unlockHandler, true);
this.gestureArmed = false;
this.unlockHandler = null;
}
armAutoplayUnlock() {
if (this.gestureArmed || typeof window === 'undefined') return;
this.gestureArmed = true;
this.unlockHandler = () => {
this._resumeAudioContext();
if (this.deferredStart || !this.enabled || !this.audio || document.hidden || this.pausedByVoice || this.pausedByVisibility) return;
if (!this.audio.paused) {
this.disarmAutoplayUnlock();
return;
}
this.consecutiveErrors = 0;
this.playCurrentTrack(true);
};
window.addEventListener('click', this.unlockHandler, { capture: true, passive: true });
window.addEventListener('touchend', this.unlockHandler, { capture: true, passive: true });
window.addEventListener('keydown', this.unlockHandler, { capture: true, passive: true });
}
cancelFade() {
if (this.fadeRaf && typeof cancelAnimationFrame === 'function') {
cancelAnimationFrame(this.fadeRaf);
this.fadeRaf = null;
}
clearTimeout(this.fadeSafetyTimer);
this.fadeSafetyTimer = null;
}
fadeTo(targetVol, durationMs = 550, onDone = null) {
if (!this.audio) {
onDone?.();
return;
}
this.cancelFade();
const clampedTarget = Math.max(0, Math.min(1, targetVol));
this._currentGain = clampedTarget;
if (this._useGainNode && this._gainNode && this._audioCtx) {
try {
this._resumeAudioContext();
const now = this._audioCtx.currentTime;
const curr = Number.isFinite(this._gainNode.gain.value) ? this._gainNode.gain.value : clampedTarget;
this._gainNode.gain.cancelScheduledValues(now);
this._gainNode.gain.setValueAtTime(curr, now);
if (durationMs <= 16) {
this._gainNode.gain.setValueAtTime(clampedTarget, now);
} else {
this._gainNode.gain.linearRampToValueAtTime(clampedTarget, now + durationMs / 1000);
}
} catch {
}
if (onDone) {
this.fadeSafetyTimer = setTimeout(() => {
this.fadeSafetyTimer = null;
onDone();
}, Math.max(20, durationMs + 30));
}
return;
}
if (typeof requestAnimationFrame !== 'function') {
this.audio.volume = clampedTarget;
onDone?.();
return;
}
const startVol = this.audio.volume;
const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
const step = (now) => {
const t = Math.min(1, (now - startTime) / Math.max(1, durationMs));
this.audio.volume = Math.max(0, Math.min(1, startVol + (clampedTarget - startVol) * t));
if (t < 1) {
this.fadeRaf = requestAnimationFrame(step);
} else {
this.fadeRaf = null;
clearTimeout(this.fadeSafetyTimer);
onDone?.();
}
};
this.fadeRaf = requestAnimationFrame(step);
this.fadeSafetyTimer = setTimeout(() => {
if (this.fadeRaf && typeof cancelAnimationFrame === 'function') {
cancelAnimationFrame(this.fadeRaf);
this.fadeRaf = null;
}
if (this.audio) {
this.audio.volume = clampedTarget;
}
onDone?.();
}, durationMs + 140);
}
playCurrentTrack(isResume = false) {
if (!this.audio || !this.queue.length || this.deferredStart) return;
const filename = this.getCurrentFilename();
if (!filename) return;
this._silentPrimeToken += 1;
clearTimeout(this.retryTimer);
this.loadToken += 1;
const myToken = this.loadToken;
if (this.volumeIsReadOnly) {
this._ensureWebAudioGain();
}
const preloadedUrl =
this._preloadedCascade &&
this._preloadedCascade.filename === filename &&
this._preloadedCascade.blobUrl
? this._preloadedCascade.blobUrl
: null;
const desiredSrc = preloadedUrl || `./assets/music/${encodeURIComponent(filename)}`;
const currentTrackAttr = this.audio.getAttribute('data-track');
const isSameTrack = currentTrackAttr === filename && Boolean(this.audio.src);
const startPlayback = (fadeMs) => {
if (this.loadToken !== myToken || !this.audio) return;
if (this.volumeIsReadOnly && !this._useGainNode && this.voiceDucked) {
this.pausedByVoice = true;
this.notify();
return;
}
this.audio.muted = false;
this._resumeAudioContext();
const playPromise = this.audio.play();
if (playPromise && typeof playPromise.then === 'function') {
playPromise
.then(() => {
if (this.loadToken !== myToken) return;
this.consecutiveErrors = 0;
this.userActivated = true;
this.autoplayBlocked = false;
this.lastError = '';
this.disarmAutoplayUnlock();
this.fadeTo(this.getEffectiveVolume(), fadeMs);
this.notify();
})
.catch((err) => {
if (this.loadToken !== myToken) return;
if (err?.name === 'NotAllowedError') {
this.autoplayBlocked = true;
this.armAutoplayUnlock();
this.notify();
return;
}
if (err?.name === 'AbortError') {
return;
}
this.lastError = err?.message || 'Playback blocked';
this.armAutoplayUnlock();
this.notify();
});
} else {
this._setOutputLevel(this.getEffectiveVolume());
this.notify();
}
};
if (isSameTrack) {
if (!this.audio.paused) {
this.fadeTo(this.getEffectiveVolume(), 260);
this.notify();
return;
}
startPlayback(isResume ? 360 : 480);
return;
}
this.cancelFade();
const swapAndPlay = () => {
if (this.loadToken !== myToken || !this.audio) return;
const initialSeek = this._pendingInitialSeekSec || 0;
const initialFade = this._pendingInitialFadeMs;
this._pendingInitialSeekSec = 0;
this._pendingInitialFadeMs = null;
this.audio.setAttribute('data-track', filename);
this.audio.src = desiredSrc;
if (initialSeek > 0) {
const applySeek = () => {
if (this.loadToken !== myToken || !this.audio) return;
try {
if (this.audio.currentTime < initialSeek) {
this.audio.currentTime = initialSeek;
}
} catch {
}
};
applySeek();
this.audio.addEventListener?.('loadedmetadata', applySeek, { once: true });
}
this._setOutputLevel(Math.min(this.getEffectiveVolume(), initialFade ? 0.1 : 0.04));
startPlayback(initialFade ?? 560);
};
if (!this.audio.paused && currentTrackAttr && this.audio.src && this._currentGain > 0.02) {
this.fadeTo(0, 220, swapAndPlay);
} else {
swapAndPlay();
}
}
advanceAndPlay() {
if (!this.queue.length) return;
const prevTrack = this.getCurrentFilename();
this.activeCelebration = null;
this.queueIndex += 1;
if (this.queueIndex >= this.queue.length) {
this.queue = buildWeightedShuffleQueue(this.getRegularTracks(), this.favorites, prevTrack, Math.random, this.dislikes);
this.queueIndex = 0;
}
this.playCurrentTrack(false);
}
prevTrack() {
if (!this.queue.length) return null;
this.deferredStart = false;
this.consecutiveErrors = 0;
this.activeCelebration = null;
if (!this.enabled) {
this.enabled = true;
writeSavedEnabled(true);
}
this.pausedByVisibility = false;
this.queueIndex = (this.queueIndex - 1 + this.queue.length) % this.queue.length;
this.playCurrentTrack(false);
return this.getCurrentTrackName();
}
toggle() {
this.enabled = !this.enabled;
writeSavedEnabled(this.enabled);
clearTimeout(this.retryTimer);
if (this.enabled) {
this.deferredStart = false;
}
if (!this.audio || !this.queue.length) {
this.notify();
return this.enabled;
}
if (this.enabled) {
this.consecutiveErrors = 0;
this.pausedByVisibility = false;
this.playCurrentTrack(Boolean(this.audio.getAttribute('data-track') && this.audio.currentTime > 0));
} else {
this.disarmAutoplayUnlock();
this.fadeTo(0, 260, () => {
if (!this.enabled && this.audio) {
this.audio.pause();
this.notify();
}
});
}
this.notify();
return this.enabled;
}
nextTrack() {
if (!this.queue.length) return null;
this.deferredStart = false;
this.consecutiveErrors = 0;
if (!this.enabled) {
this.enabled = true;
writeSavedEnabled(true);
}
this.pausedByVisibility = false;
this.advanceAndPlay();
return this.getCurrentTrackName();
}
playWinCelebration() {
if (!this.initialized || !this.tracks.length || !this.enabled) return;
const winTracks = this.filterAllowed(findWinTracks(this.tracks));
if (!winTracks.length) return;
const chosen = this.pickWeightedFromPool(winTracks) || winTracks[0];
this.activeCelebration = 'win';
const current = this.getCurrentFilename();
if (current === chosen && this.audio && !this.audio.paused) {
this.fadeTo(this.getEffectiveVolume(1.15), 320);
return;
}
this.consecutiveErrors = 0;
this.queue = [chosen, ...buildWeightedShuffleQueue(this.getRegularTracks(), this.favorites)];
this.queueIndex = 0;
this.pausedByVisibility = false;
this.playCurrentTrack(false);
}
preloadCascadeTrack() {
if (!this.initialized || !this.tracks.length || !this.enabled) return null;
const cascadeTracks = this.filterAllowed(findCascadeTracks(this.tracks));
if (!cascadeTracks.length) return null;
if (this._preloadedCascade && cascadeTracks.includes(this._preloadedCascade.filename)) {
return this._preloadedCascade.filename;
}
const epicTrack = this.pickWeightedFromPool(cascadeTracks) || cascadeTracks[0];
if (!epicTrack) return null;
if (this._preloadedCascade?.blobUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
try {
URL.revokeObjectURL(this._preloadedCascade.blobUrl);
} catch {
}
}
const entry = { filename: epicTrack, blobUrl: null, status: 'loading' };
this._preloadedCascade = entry;
if (typeof fetch === 'function') {
const url = `./assets/music/${encodeURIComponent(epicTrack)}`;
fetch(url, { cache: 'force-cache' })
.then((res) => (res && res.ok ? res.blob() : null))
.then((blob) => {
if (!blob || this._preloadedCascade !== entry) return;
if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
entry.blobUrl = URL.createObjectURL(blob);
}
entry.status = 'ready';
})
.catch(() => {
if (this._preloadedCascade === entry) entry.status = 'error';
});
}
return epicTrack;
}
playCascadeClimax() {
if (!this.initialized || !this.tracks.length || !this.enabled) return;
const cascadeTracks = this.filterAllowed(findCascadeTracks(this.tracks));
this.activeCelebration = 'cascade';
if (!cascadeTracks.length) {
if (this.audio && !this.audio.paused) {
this.fadeTo(this.getEffectiveVolume(1.25), 350);
}
return;
}
const preloadedName =
this._preloadedCascade && cascadeTracks.includes(this._preloadedCascade.filename)
? this._preloadedCascade.filename
: null;
const epicTrack = preloadedName || this.pickWeightedFromPool(cascadeTracks) || cascadeTracks[0];
const current = this.getCurrentFilename();
if (current === epicTrack && this.audio && !this.audio.paused) {
this.fadeTo(this.getEffectiveVolume(1.25), 320);
return;
}
this.consecutiveErrors = 0;
this.queue = [epicTrack, ...buildWeightedShuffleQueue(this.getRegularTracks(), this.favorites)];
this.queueIndex = 0;
this.pausedByVisibility = false;
this._pendingInitialFadeMs = 140;
this.playCurrentTrack(false);
setTimeout(() => {
if (this.enabled && this.audio && !this.audio.paused && this.activeCelebration === 'cascade') {
this.fadeTo(this.getEffectiveVolume(1.22), 400);
}
}, 180);
}
restoreNormalVolume() {
if (this.enabled && this.audio && !this.audio.paused) {
this.fadeTo(this.getEffectiveVolume(), 700);
}
}
ensureEnabled() {
this.enabled = true;
writeSavedEnabled(true);
this.consecutiveErrors = 0;
this.pausedByVisibility = false;
this.notify();
}
playChamberTheme() {
if (!this.initialized || !this.tracks.length) return;
this.activeCelebration = null;
const cozyPool = this.filterAllowed(findChamberTracks(this.tracks));
if (!cozyPool.length) {
this.playMainTheme();
return;
}
const current = this.getCurrentFilename();
if (current && cozyPool.includes(current)) {
if (this.enabled && this.audio && this.audio.paused) {
this.playCurrentTrack(false);
}
return;
}
const lead =
cozyPool.find((t) => PRINCESS_THEME_PATTERN.test(t)) ||
cozyPool.find((t) => /lute\s*&\s*hearth/i.test(t)) ||
this.pickWeightedFromPool(cozyPool) ||
cozyPool[0];
const restCozy = buildWeightedShuffleQueue(
cozyPool.filter((t) => t !== lead),
this.favorites,
lead
);
const otherRegular = buildWeightedShuffleQueue(
this.getRegularTracks().filter((t) => !cozyPool.includes(t)),
this.favorites,
lead
);
this.queue = [lead, ...restCozy, ...otherRegular];
this.queueIndex = 0;
this.consecutiveErrors = 0;
if (this.enabled && this.audio) {
if (!this.audio.paused) {
this.playCurrentTrack(false);
} else {
this.playCurrentTrack(false);
}
} else {
this.notify();
}
}
playOuldeonTheme() {
if (!this.initialized || !this.tracks.length) return;
this.activeCelebration = null;
const cand = findOuldeonThemeTrack(this.tracks);
const regular = this.getRegularTracks();
const chosen = cand && !this.dislikes.has(cand) ? cand : findMainThemeTrack(regular) || regular[0];
if (!chosen) return;
const current = this.getCurrentFilename();
const loadedTrack = this.audio?.getAttribute('data-track');
if (current === chosen && loadedTrack === chosen) {
if (this.enabled && this.audio && this.audio.paused) {
this.playCurrentTrack(true);
}
return;
}
this.consecutiveErrors = 0;
const mainTheme = findMainThemeTrack(regular);
const rest = buildWeightedShuffleQueue(
regular.filter((t) => t !== chosen && t !== mainTheme),
this.favorites,
chosen,
Math.random,
this.dislikes
);
this.queue = mainTheme && mainTheme !== chosen ? [chosen, mainTheme, ...rest] : [chosen, ...rest];
this.queueIndex = 0;
if (this.enabled && this.audio) {
if (!this.audio.paused && loadedTrack) {
this.fadeTo(0, 260, () => {
if (this.enabled) this.playCurrentTrack(false);
});
} else {
this.playCurrentTrack(false);
}
} else {
this.notify();
}
}
playDefeatDirge() {
if (!this.initialized || !this.tracks.length || !this.enabled) return;
const dirge = findDirgeTrack(this.tracks);
if (!dirge || this.dislikes.has(dirge)) return;
this.activeCelebration = 'defeat';
const current = this.getCurrentFilename();
const loadedTrack = this.audio?.getAttribute('data-track');
if (current === dirge && loadedTrack === dirge && this.audio && !this.audio.paused) {
return;
}
this.consecutiveErrors = 0;
this.queue = [dirge, ...buildWeightedShuffleQueue(this.getRegularTracks(), this.favorites, dirge, Math.random, this.dislikes)];
this.queueIndex = 0;
this.pausedByVisibility = false;
this.playCurrentTrack(false);
}
playMainTheme() {
if (!this.initialized || !this.tracks.length) return;
this.activeCelebration = null;
const mainCandidate = findMainThemeTrack(this.tracks);
const regular = this.getRegularTracks();
const mainTheme =
mainCandidate && !this.dislikes.has(mainCandidate)
? mainCandidate
: this.pickWeightedFromPool(regular) || regular[0];
if (!mainTheme) return;
const current = this.getCurrentFilename();
const loadedTrack = this.audio?.getAttribute('data-track');
if (current === mainTheme && loadedTrack === mainTheme) {
if (this.enabled && this.audio && this.audio.paused) {
this.playCurrentTrack(true);
}
return;
}
this.consecutiveErrors = 0;
const rest = buildWeightedShuffleQueue(
this.getRegularTracks().filter((t) => t !== mainTheme),
this.favorites,
mainTheme
);
this.queue = [mainTheme, ...rest];
this.queueIndex = 0;
if (this.enabled && this.audio) {
if (!this.audio.paused && loadedTrack) {
this.fadeTo(0, 300, () => {
if (this.enabled) this.playCurrentTrack(false);
});
} else {
this.playCurrentTrack(false);
}
} else {
this.notify();
}
}
playGameplayMusic() {
this.setMood(false);
if (this.enabled && this.audio && this.audio.paused && this.queue.length && !this.deferredStart) {
this.playCurrentTrack(true);
}
}
setMood(isBoss) {
this.pendingBossMood = Boolean(isBoss);
if (!this.initialized || !this.tracks.length) return;
const regular = this.getRegularTracks();
const wasCelebration = Boolean(this.activeCelebration);
this.activeCelebration = null;
if (!isBoss) {
if (wasCelebration) {
this.queue = buildWeightedShuffleQueue(regular, this.favorites);
this.queueIndex = 0;
if (this.enabled && this.audio) {
if (!this.audio.paused) {
this.fadeTo(0, 340, () => {
if (this.enabled && !this.activeCelebration) {
this.playCurrentTrack(false);
}
});
} else {
this.playCurrentTrack(false);
}
} else {
this.notify();
}
} else if (this.enabled && this.audio && this.audio.paused) {
this.playCurrentTrack(false);
}
return;
}
const current = this.getCurrentFilename();
if (!wasCelebration && current && BOSS_TRACK_PATTERN.test(current)) {
if (this.enabled && this.audio && this.audio.paused) {
this.playCurrentTrack(false);
}
return;
}
const bossTracks = regular.filter((t) => BOSS_TRACK_PATTERN.test(t));
if (!bossTracks.length) return;
const chosen = this.pickWeightedFromPool(bossTracks) || bossTracks[0];
const rest = buildWeightedShuffleQueue(
regular.filter((t) => t !== chosen),
this.favorites,
chosen
);
this.queue = [chosen, ...rest];
this.queueIndex = 0;
if (this.enabled && this.audio) {
if (!this.audio.paused && loadedTrack) {
this.fadeTo(0, 300, () => {
if (this.enabled) this.playCurrentTrack(false);
});
} else {
this.playCurrentTrack(false);
}
} else {
this.notify();
}
}
}
export const musicPlayer = new MusicPlayer();
