const SILENT_WAV_DATA_URI =
'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
export class VoicePlayer {
constructor() {
this.enabled = true;
this.muted = false;
this.volume = 0.9;
this.clips = {};
this.initialized = false;
this._initPromise = null;
this.currentId = null;
this.queue = [];
this._queueTimer = null;
this.audio = null;
this._audioUnlocked = false;
this._primeToken = 0;
this._unlockBound = false;
this._pendingRequest = null;
this.onDuckChange = null;
this.onStateChange = null;
this.onClipNearEnd = null;
this.onClipEnded = null;
this._ducked = false;
this._playToken = 0;
this._nearEndToken = -1;
this._nearEndTimer = null;
}
_bindGlobalUnlock() {
if (this._unlockBound || typeof window === 'undefined') return;
this._unlockBound = true;
const onGesture = () => {
if (this._pendingRequest) {
this._flushPendingRequest();
return;
}
if (!this._audioUnlocked && !this.currentId) {
this.unlock();
}
if (this._audioUnlocked && !this._pendingRequest) {
window.removeEventListener('click', onGesture, true);
window.removeEventListener('touchend', onGesture, true);
window.removeEventListener('keydown', onGesture, true);
this._unlockBound = false;
}
};
window.addEventListener('click', onGesture, { capture: true, passive: true });
window.addEventListener('touchend', onGesture, { capture: true, passive: true });
window.addEventListener('keydown', onGesture, { capture: true, passive: true });
}
unlock() {
if (typeof window === 'undefined' || !this.audio) return false;
if (this._audioUnlocked || this.currentId) return this._audioUnlocked;
const myPrime = ++this._primeToken;
try {
this.audio.muted = true;
this.audio.src = SILENT_WAV_DATA_URI;
const p = this.audio.play();
if (p && typeof p.then === 'function') {
p.then(() => {
if (this._primeToken !== myPrime || this.currentId) return;
this.audio.pause();
this.audio.currentTime = 0;
this.audio.muted = false;
this.audio.volume = this.volume;
this._audioUnlocked = true;
this._flushPendingRequest();
}).catch(() => {
if (this._primeToken !== myPrime || this.currentId) return;
this.audio.muted = false;
});
} else {
if (this._primeToken === myPrime && !this.currentId) {
this.audio.pause();
this.audio.muted = false;
this.audio.volume = this.volume;
this._audioUnlocked = true;
}
}
} catch {
if (!this.currentId) this.audio.muted = false;
}
return this._audioUnlocked;
}
_flushPendingRequest() {
const req = this._pendingRequest;
if (!req) return;
if (req.token !== this._playToken) {
this._pendingRequest = null;
return;
}
this._pendingRequest = null;
if (req.ids.length > 1) {
this.playSequence(req.ids, { gapMs: req.gapMs, force: req.force });
} else if (req.ids.length === 1) {
this.play(req.ids[0], { force: req.force });
}
}
async init() {
if (this._initPromise) return this._initPromise;
this.initialized = true;
this._bindGlobalUnlock();
if (typeof window === 'undefined') {
this._initPromise = Promise.resolve(this.clips);
return this._initPromise;
}
if (typeof Audio !== 'undefined' && !this.audio) {
this.audio = new Audio();
this.audio.preload = 'auto';
this.audio.playsInline = true;
this.audio.setAttribute?.('playsinline', '');
const scheduleNearEnd = () => {
clearTimeout(this._nearEndTimer);
this._nearEndTimer = null;
if (!this.currentId || this._nearEndToken === this._playToken || this.audio.paused) return;
const dur = this.audio?.duration;
const cur = this.audio?.currentTime;
if (!Number.isFinite(dur) || dur <= 1.5 || !Number.isFinite(cur)) return;
const remainingMs = (dur - cur - 0.45) * 1000;
const tok = this._playToken;
const clipId = this.currentId;
if (remainingMs <= 16) {
this._nearEndToken = tok;
this.onClipNearEnd?.(clipId);
return;
}
this._nearEndTimer = setTimeout(() => {
this._nearEndTimer = null;
if (this._playToken !== tok || this._nearEndToken === tok || this.currentId !== clipId) return;
this._nearEndToken = tok;
this.onClipNearEnd?.(clipId);
}, remainingMs);
};
this.audio.addEventListener('playing', () => {
if (!this.currentId) return;
this._audioUnlocked = true;
this._setDuck(true);
scheduleNearEnd();
this._notify();
});
this.audio.addEventListener('loadedmetadata', scheduleNearEnd);
this.audio.addEventListener('seeked', scheduleNearEnd);
this.audio.addEventListener('timeupdate', () => {
if (!this.currentId || this._nearEndToken === this._playToken) return;
const dur = this.audio?.duration;
const cur = this.audio?.currentTime;
if (Number.isFinite(dur) && dur > 1.5 && Number.isFinite(cur) && dur - cur <= 0.45) {
clearTimeout(this._nearEndTimer);
this._nearEndTimer = null;
this._nearEndToken = this._playToken;
this.onClipNearEnd?.(this.currentId);
}
});
this.audio.addEventListener('ended', () => {
if (!this.currentId) return;
this._handleClipEnded(this._playToken);
});
this.audio.addEventListener('error', () => {
if (!this.currentId) return;
const failedId = this.currentId;
this._clearPlaybackState();
this.onClipEnded?.(failedId);
});
}
this._initPromise = (async () => {
try {
const res = await fetch('./assets/voices/voice-manifest.json', { cache: 'no-cache' });
if (res && res.ok) {
const data = await res.json();
if (data && data.clips && typeof data.clips === 'object') {
this.clips = data.clips;
}
}
} catch {
}
this._notify();
return this.clips;
})();
return this._initPromise;
}
hasClip(id) {
return Boolean(id && this.clips && this.clips[id] && this.clips[id].file);
}
isPlaying(id = null) {
if (!this.audio || this.audio.paused || !this.currentId) return false;
return id ? this.currentId === id : Boolean(this.currentId);
}
setEnabled(enabled) {
this.enabled = Boolean(enabled);
if (!this.enabled) {
this.stop();
}
this._notify();
}
setMuted(muted) {
this.muted = Boolean(muted);
if (this.muted) {
this.stop();
}
this._notify();
}
setVolume(vol) {
const n = Number(vol);
this.volume = Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0.9;
if (this.audio && !this.audio.paused) {
this.audio.volume = this.volume;
}
this._notify();
}
_setDuck(active) {
const next = Boolean(active);
if (this._ducked === next) return;
this._ducked = next;
this.onDuckChange?.(next);
}
_notify() {
this.onStateChange?.({
enabled: this.enabled,
muted: this.muted,
volume: this.volume,
currentId: this.currentId,
playing: this.isPlaying(),
clipCount: Object.keys(this.clips).length,
});
}
_clearPlaybackState() {
this.queue = [];
clearTimeout(this._queueTimer);
this._queueTimer = null;
this.currentId = null;
this._setDuck(false);
this._notify();
}
_handleClipEnded(token) {
if (this._playToken !== token) return;
const finishedId = this.currentId;
if (this.queue.length > 0 && this.enabled && !this.muted) {
const next = this.queue.shift();
this.onClipEnded?.(finishedId);
clearTimeout(this._queueTimer);
this._queueTimer = setTimeout(() => {
if (this._playToken !== token) return;
this._startClip(next.id, next.gapMs, token, next.force);
}, next.gapMs ?? 360);
return;
}
this.currentId = null;
this._setDuck(false);
this._notify();
this.onClipEnded?.(finishedId);
}
stop() {
this._playToken += 1;
this._primeToken += 1;
this._pendingRequest = null;
this.queue = [];
clearTimeout(this._queueTimer);
this._queueTimer = null;
clearTimeout(this._nearEndTimer);
this._nearEndTimer = null;
if (this.audio) {
try {
this.audio.pause();
this.audio.currentTime = 0;
this.audio.muted = false;
} catch {
}
}
this.currentId = null;
this._setDuck(false);
this._notify();
}
_startClip(id, gapMs, token, force = false) {
if (!id || !this.hasClip(id) || !this.audio) {
this._clearPlaybackState();
return false;
}
this._primeToken += 1;
const entry = this.clips[id];
this.currentId = id;
this._setDuck(true);
try {
this.audio.pause();
this.audio.muted = false;
this.audio.volume = this.volume;
this.audio.src = entry.file;
const p = this.audio.play();
if (p && typeof p.then === 'function') {
p.then(() => {
if (this._playToken !== token) return;
this._audioUnlocked = true;
this._setDuck(true);
this._notify();
}).catch(() => {
if (this._playToken !== token) return;
const remaining = [id, ...this.queue.map((q) => q.id)];
this._pendingRequest = { ids: remaining, gapMs: gapMs || 360, force, token };
this.queue = [];
this.currentId = null;
this._setDuck(false);
this._bindGlobalUnlock();
this._notify();
});
} else {
this._audioUnlocked = true;
this._setDuck(true);
this._notify();
}
return true;
} catch {
this._clearPlaybackState();
return false;
}
}
play(id, { force = false } = {}) {
this.stop();
if (!id) return false;
if (!force && (!this.enabled || this.muted)) return false;
if (!this.hasClip(id)) {
if (this._initPromise && Object.keys(this.clips).length === 0) {
const token = ++this._playToken;
this._initPromise.then(() => {
if (this._playToken !== token || !this.hasClip(id)) return;
if (!force && (!this.enabled || this.muted)) return;
this._startClip(id, 0, token, force);
});
return true;
}
return false;
}
const token = ++this._playToken;
return this._startClip(id, 0, token, force);
}
playSequence(ids = [], { gapMs = 360, force = false } = {}) {
this.stop();
const rawIds = Array.isArray(ids) ? ids.filter(Boolean) : [];
if (rawIds.length === 0) return false;
if (!force && (!this.enabled || this.muted)) return false;
if (Object.keys(this.clips).length === 0 && this._initPromise) {
const token = ++this._playToken;
this._initPromise.then(() => {
if (this._playToken !== token) return;
const validAfter = rawIds.filter((id) => this.hasClip(id));
if (validAfter.length === 0) return;
if (!force && (!this.enabled || this.muted)) return;
const [first, ...rest] = validAfter;
this.queue = rest.map((id) => ({ id, gapMs, force }));
this._startClip(first, gapMs, token, force);
});
return true;
}
const valid = rawIds.filter((id) => this.hasClip(id));
if (valid.length === 0) return false;
const token = ++this._playToken;
const [first, ...rest] = valid;
this.queue = rest.map((id) => ({ id, gapMs, force }));
return this._startClip(first, gapMs, token, force);
}
}
export const voicePlayer = new VoicePlayer();
