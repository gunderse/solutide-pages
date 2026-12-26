const DORIAN_SCALE_HZ = [
293.66,
329.63,
349.23,
392.00,
440.00,
493.88,
523.25,
587.33,
659.25,
698.46,
783.99,
880.00,
];
const SFX_PREF_KEY = 'solutide_sfx_muted';
try {
if (typeof navigator !== 'undefined' && navigator.audioSession) navigator.audioSession.type = 'playback';
} catch {
}
class SoundEngine {
constructor() {
this.ctx = null;
this.masterGain = null;
this.volume = 0.85;
this.muted = false;
if (typeof window !== 'undefined') {
try {
this.muted = window.localStorage.getItem(SFX_PREF_KEY) === 'true';
} catch {
this.muted = false;
}
}
this.noiseBuffer = null;
this.ambienceEnabled = true;
this.hapticsEnabled = true;
this.hearthNodes = null;
this.hearthCrackleTimer = null;
this.actAmbienceNodes = null;
this.currentAmbienceAct = 1;
if (typeof document !== 'undefined') {
document.addEventListener('visibilitychange', () => {
if (!this.ctx) return;
if (document.hidden) {
if (this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
} else if (this.ctx.state === 'suspended' && !this.muted) {
this.ctx.resume().catch(() => {});
}
});
}
}
ensureContext() {
if (this.muted || this.volume <= 0.001) return null;
if (!this.ctx) {
const AudioCtx = window.AudioContext || window.webkitAudioContext;
if (!AudioCtx) return null;
this.ctx = new AudioCtx();
this.masterGain = this.ctx.createGain();
this.masterGain.gain.value = this.volume;
this.masterGain.connect(this.ctx.destination);
}
if (this.ctx.state === 'suspended' && !(typeof document !== 'undefined' && document.hidden)) {
this.ctx.resume().catch(() => {});
}
if (!this.noiseBuffer && this.ctx) {
const len = Math.floor(this.ctx.sampleRate * 0.5);
const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
const data = buf.getChannelData(0);
for (let i = 0; i < len; i++) {
data[i] = Math.random() * 2 - 1;
}
this.noiseBuffer = buf;
}
return this.ctx;
}
getOutput() {
return this.masterGain || this.ctx?.destination;
}
setVolume(vol) {
this.volume = Math.max(0, Math.min(1, Number(vol) || 0));
if (this.masterGain) {
this.masterGain.gain.value = this.volume;
}
}
setMuted(muted) {
this.muted = muted;
if (muted) {
this.stopHearthAmbience();
} else if (this.ambienceEnabled) {
this.startHearthAmbience();
}
if (typeof window !== 'undefined') {
try {
window.localStorage.setItem(SFX_PREF_KEY, muted ? 'true' : 'false');
} catch {
}
}
}
setAmbienceEnabled(enabled) {
this.ambienceEnabled = Boolean(enabled);
if (!this.ambienceEnabled) {
this.stopHearthAmbience();
} else if (!this.muted && this.ctx && this.ctx.state === 'running') {
this.startHearthAmbience();
}
}
setHapticsEnabled(enabled) {
this.hapticsEnabled = Boolean(enabled);
}
triggerHaptic(pattern = 8) {
if (!this.hapticsEnabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
return;
}
try {
navigator.vibrate(pattern);
} catch {
}
}
startHearthAmbience() {
if (!this.ambienceEnabled || this.muted || this.hearthNodes) return;
const ctx = this.ensureContext();
if (!ctx || !this.noiseBuffer) return;
try {
const rumbleSrc = ctx.createBufferSource();
rumbleSrc.buffer = this.noiseBuffer;
rumbleSrc.loop = true;
const lp = ctx.createBiquadFilter();
lp.type = 'lowpass';
lp.frequency.value = 185;
lp.Q.value = 0.7;
const gain = ctx.createGain();
gain.gain.setValueAtTime(0.0001, ctx.currentTime);
gain.gain.linearRampToValueAtTime(0.032, ctx.currentTime + 1.2);
rumbleSrc.connect(lp).connect(gain).connect(this.getOutput());
rumbleSrc.start();
this.hearthNodes = { rumbleSrc, gain };
const scheduleCrackle = () => {
if (!this.hearthNodes || this.muted || !this.ambienceEnabled) return;
if (this.ctx && this.ctx.state === 'running' && (!document.hidden)) {
const now = this.ctx.currentTime;
const snap = this.ctx.createBufferSource();
snap.buffer = this.noiseBuffer;
const bp = this.ctx.createBiquadFilter();
bp.type = 'bandpass';
bp.frequency.value = 1800 + Math.random() * 2400;
bp.Q.value = 3.2;
const g = this.ctx.createGain();
const peak = 0.014 + Math.random() * 0.022;
g.gain.setValueAtTime(0.0001, now);
g.gain.linearRampToValueAtTime(peak, now + 0.004);
g.gain.exponentialRampToValueAtTime(0.0001, now + 0.022 + Math.random() * 0.02);
snap.connect(bp).connect(g).connect(this.getOutput());
snap.start(now, Math.random() * 0.3, 0.05);
}
this.hearthCrackleTimer = setTimeout(scheduleCrackle, 420 + Math.random() * 1450);
};
this.hearthCrackleTimer = setTimeout(scheduleCrackle, 600);
this.applyActAmbienceLayer(this.currentAmbienceAct);
} catch {
this.hearthNodes = null;
}
}
setAmbienceAct(actNumber = 1) {
const normalized = Math.max(1, Math.min(6, Number(actNumber) || 1));
if (this.currentAmbienceAct === normalized && this.actAmbienceNodes) return;
this.currentAmbienceAct = normalized;
if (this.hearthNodes && this.ambienceEnabled && !this.muted) {
this.applyActAmbienceLayer(normalized);
}
}
stopActAmbienceLayer() {
if (!this.actAmbienceNodes) return;
const nodes = this.actAmbienceNodes;
this.actAmbienceNodes = null;
for (const stoppable of nodes.stoppables || []) {
try {
stoppable.stop();
stoppable.disconnect();
} catch {
}
}
try {
nodes.gain?.disconnect();
} catch {
}
}
applyActAmbienceLayer(actNumber = 1) {
this.stopActAmbienceLayer();
if (!this.ambienceEnabled || this.muted || !this.hearthNodes) return;
if (actNumber === 1 || actNumber === 3) return;
const ctx = this.ensureContext();
if (!ctx || !this.noiseBuffer) return;
try {
const now = ctx.currentTime;
const gain = ctx.createGain();
gain.gain.setValueAtTime(0.0001, now);
gain.connect(this.getOutput());
const stoppables = [];
if (actNumber === 4) {
const osc1 = ctx.createOscillator();
const osc2 = ctx.createOscillator();
const lp = ctx.createBiquadFilter();
osc1.type = 'sine';
osc2.type = 'sine';
osc1.frequency.setValueAtTime(110, now);
osc2.frequency.setValueAtTime(165, now);
lp.type = 'lowpass';
lp.frequency.setValueAtTime(240, now);
const subGain2 = ctx.createGain();
subGain2.gain.setValueAtTime(0.42, now);
osc1.connect(lp);
osc2.connect(subGain2).connect(lp);
lp.connect(gain);
gain.gain.linearRampToValueAtTime(0.0075, now + 1.8);
osc1.start(now);
osc2.start(now);
stoppables.push(osc1, osc2);
} else {
const src = ctx.createBufferSource();
src.buffer = this.noiseBuffer;
src.loop = true;
const bp = ctx.createBiquadFilter();
bp.type = 'bandpass';
bp.frequency.setValueAtTime(actNumber === 5 ? 390 : 310, now);
bp.Q.setValueAtTime(actNumber === 5 ? 2.4 : 1.7, now);
const lfo = ctx.createOscillator();
const lfoDepth = ctx.createGain();
lfo.type = 'sine';
lfo.frequency.setValueAtTime(0.11, now);
lfoDepth.gain.setValueAtTime(65, now);
lfo.connect(lfoDepth).connect(bp.frequency);
src.connect(bp).connect(gain);
gain.gain.linearRampToValueAtTime(actNumber === 5 ? 0.009 : 0.011, now + 1.8);
src.start(now);
lfo.start(now);
stoppables.push(src, lfo);
}
this.actAmbienceNodes = { stoppables, gain };
} catch {
this.stopActAmbienceLayer();
}
}
stopHearthAmbience() {
clearTimeout(this.hearthCrackleTimer);
this.hearthCrackleTimer = null;
this.stopActAmbienceLayer();
if (this.hearthNodes) {
try {
this.hearthNodes.rumbleSrc.stop();
this.hearthNodes.rumbleSrc.disconnect();
this.hearthNodes.gain.disconnect();
} catch {
}
this.hearthNodes = null;
}
}
playDealRiffle() {
const ctx = this.ensureContext();
if (!ctx || !this.noiseBuffer) return;
const now = ctx.currentTime;
for (let i = 0; i < 4; i++) {
const t = now + i * 0.068;
const src = ctx.createBufferSource();
src.buffer = this.noiseBuffer;
const bp = ctx.createBiquadFilter();
bp.type = 'bandpass';
bp.frequency.setValueAtTime(1150 + i * 190, t);
bp.Q.value = 1.9;
const g = ctx.createGain();
g.gain.setValueAtTime(0.0001, t);
g.gain.linearRampToValueAtTime(0.055, t + 0.008);
g.gain.exponentialRampToValueAtTime(0.0001, t + 0.052);
src.connect(bp).connect(g).connect(this.getOutput());
src.start(t, (i * 0.09) % 0.4, 0.06);
}
}
playStarOmenChime() {
const ctx = this.ensureContext();
if (!ctx) return;
const now = ctx.currentTime;
[880, 1108.73, 1318.51].forEach((freq, idx) => {
const t = now + idx * 0.09;
const osc = ctx.createOscillator();
const g = ctx.createGain();
osc.type = 'sine';
osc.frequency.setValueAtTime(freq, t);
g.gain.setValueAtTime(0.0001, t);
g.gain.linearRampToValueAtTime(0.06, t + 0.018);
g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
osc.connect(g).connect(this.getOutput());
osc.start(t);
osc.stop(t + 0.58);
});
}
playCardPickup() {
const ctx = this.ensureContext();
if (!ctx) return;
const now = ctx.currentTime;
const src = ctx.createBufferSource();
src.buffer = this.noiseBuffer;
const filter = ctx.createBiquadFilter();
filter.type = 'bandpass';
filter.frequency.setValueAtTime(1600 + Math.random() * 350, now);
filter.Q.value = 1.6;
const gain = ctx.createGain();
gain.gain.setValueAtTime(0.001, now);
gain.gain.linearRampToValueAtTime(0.08, now + 0.015);
gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
src.connect(filter).connect(gain).connect(this.getOutput());
src.start(now);
src.stop(now + 0.08);
}
playCardPlace() {
const ctx = this.ensureContext();
if (!ctx) return;
const now = ctx.currentTime;
const osc = ctx.createOscillator();
osc.type = 'triangle';
const baseFreq = 135 + Math.random() * 25;
osc.frequency.setValueAtTime(baseFreq, now);
osc.frequency.exponentialRampToValueAtTime(52, now + 0.07);
const gOsc = ctx.createGain();
gOsc.gain.setValueAtTime(0.16, now);
gOsc.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
osc.connect(gOsc).connect(this.getOutput());
osc.start(now);
osc.stop(now + 0.09);
const src = ctx.createBufferSource();
src.buffer = this.noiseBuffer;
const filter = ctx.createBiquadFilter();
filter.type = 'highpass';
filter.frequency.value = 1100;
const gNoise = ctx.createGain();
gNoise.gain.setValueAtTime(0.06, now);
gNoise.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
src.connect(filter).connect(gNoise).connect(this.getOutput());
src.start(now);
src.stop(now + 0.05);
}
playCardFlip() {
const ctx = this.ensureContext();
if (!ctx) return;
const now = ctx.currentTime;
const src = ctx.createBufferSource();
src.buffer = this.noiseBuffer;
const filter = ctx.createBiquadFilter();
filter.type = 'bandpass';
filter.frequency.setValueAtTime(950, now);
filter.frequency.exponentialRampToValueAtTime(2400, now + 0.06);
filter.Q.value = 1.4;
const gain = ctx.createGain();
gain.gain.setValueAtTime(0.001, now);
gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
src.connect(filter).connect(gain).connect(this.getOutput());
src.start(now);
src.stop(now + 0.1);
}
playHarpNote(stepIndex = 0, volume = 0.12, delay = 0) {
const ctx = this.ensureContext();
if (!ctx) return;
const now = ctx.currentTime + delay;
const idx = Math.max(0, Math.min(DORIAN_SCALE_HZ.length - 1, stepIndex));
const freq = DORIAN_SCALE_HZ[idx];
const osc1 = ctx.createOscillator();
const osc2 = ctx.createOscillator();
osc1.type = 'triangle';
osc2.type = 'sine';
osc1.frequency.setValueAtTime(freq, now);
osc2.frequency.setValueAtTime(freq * 2, now);
const filter = ctx.createBiquadFilter();
filter.type = 'lowpass';
filter.frequency.setValueAtTime(freq * 4.2, now);
filter.frequency.exponentialRampToValueAtTime(freq * 1.4, now + 0.45);
const gain = ctx.createGain();
gain.gain.setValueAtTime(0.001, now);
gain.gain.linearRampToValueAtTime(volume, now + 0.012);
gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.6);
const gain2 = ctx.createGain();
gain2.gain.value = 0.25;
osc1.connect(filter);
osc2.connect(gain2).connect(filter);
filter.connect(gain).connect(this.getOutput());
osc1.start(now);
osc2.start(now);
osc1.stop(now + 0.65);
osc2.stop(now + 0.65);
}
playFoundationAscend(rank = 1, streak = 1) {
const step = Math.min(DORIAN_SCALE_HZ.length - 1, Math.floor((rank - 1) * 0.7) + Math.min(4, streak));
this.playHarpNote(step, 0.14, 0);
this.playHarpNote(Math.min(DORIAN_SCALE_HZ.length - 1, step + 2), 0.08, 0.055);
}
playRelicClack() {
const ctx = this.ensureContext();
if (!ctx) return;
const now = ctx.currentTime;
const freqs = [587.33, 880, 1480];
freqs.forEach((f, i) => {
const osc = ctx.createOscillator();
osc.type = 'sine';
osc.frequency.setValueAtTime(f, now);
const g = ctx.createGain();
g.gain.setValueAtTime(0.06 / (i + 1), now);
g.gain.exponentialRampToValueAtTime(0.0008, now + 0.25 + i * 0.08);
osc.connect(g).connect(this.getOutput());
osc.start(now);
osc.stop(now + 0.4);
});
}
playGoldClink() {
const ctx = this.ensureContext();
if (!ctx) return;
const now = ctx.currentTime;
[2217, 2793].forEach((f, idx) => {
const osc = ctx.createOscillator();
osc.type = 'sine';
osc.frequency.setValueAtTime(f, now + idx * 0.045);
const g = ctx.createGain();
g.gain.setValueAtTime(0.06, now + idx * 0.045);
g.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.045 + 0.16);
osc.connect(g).connect(this.getOutput());
osc.start(now + idx * 0.045);
osc.stop(now + idx * 0.045 + 0.18);
});
}
playCandleSnuff() {
const ctx = this.ensureContext();
if (!ctx) return;
const now = ctx.currentTime;
const src = ctx.createBufferSource();
src.buffer = this.noiseBuffer;
const filter = ctx.createBiquadFilter();
filter.type = 'lowpass';
filter.frequency.setValueAtTime(1400, now);
filter.frequency.exponentialRampToValueAtTime(220, now + 0.24);
const g = ctx.createGain();
g.gain.setValueAtTime(0.1, now);
g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
src.connect(filter).connect(g).connect(this.getOutput());
src.start(now);
src.stop(now + 0.28);
}
playScrollShimmer() {
[4, 6, 8, 11].forEach((n, idx) => {
this.playHarpNote(n, 0.09, idx * 0.055);
});
}
playVictoryFanfare() {
[0, 2, 4, 7, 9, 11].forEach((n, idx) => {
this.playHarpNote(n, 0.12, idx * 0.08);
});
}
playCrossroadsChime() {
[0, 4, 7, 11].forEach((n, idx) => {
this.playHarpNote(n, 0.11, idx * 0.075);
});
}
playStreakMilestone(streak = 5) {
const base = streak >= 8 ? 5 : 3;
[base, base + 2, base + 4, Math.min(11, base + 6)].forEach((n, idx) => {
this.playHarpNote(n, 0.1, idx * 0.05);
});
}
playDeedUnlocked() {
this.playRelicClack();
[4, 7, 11].forEach((n, idx) => {
this.playHarpNote(n, 0.11, 0.04 + idx * 0.07);
});
}
playBlocked() {
const ctx = this.ensureContext();
if (!ctx) return;
const now = ctx.currentTime;
const osc = ctx.createOscillator();
osc.type = 'triangle';
osc.frequency.setValueAtTime(140, now);
osc.frequency.linearRampToValueAtTime(98, now + 0.11);
const g = ctx.createGain();
g.gain.setValueAtTime(0.11, now);
g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
osc.connect(g).connect(this.getOutput());
osc.start(now);
osc.stop(now + 0.13);
}
playFoulMissedMove() {
const ctx = this.ensureContext();
if (!ctx) return;
const now = ctx.currentTime;
const notes = [
{ start: 0, dur: 0.16, freqStart: 207.65, freqEnd: 196.0, vol: 0.13 },
{ start: 0.15, dur: 0.34, freqStart: 155.56, freqEnd: 130.81, vol: 0.15 },
];
for (const n of notes) {
const t0 = now + n.start;
const osc = ctx.createOscillator();
const oscSub = ctx.createOscillator();
osc.type = 'sawtooth';
oscSub.type = 'triangle';
osc.frequency.setValueAtTime(n.freqStart, t0);
osc.frequency.exponentialRampToValueAtTime(n.freqEnd, t0 + n.dur);
oscSub.frequency.setValueAtTime(n.freqStart * 0.5, t0);
oscSub.frequency.exponentialRampToValueAtTime(n.freqEnd * 0.5, t0 + n.dur);
const filter = ctx.createBiquadFilter();
filter.type = 'lowpass';
filter.frequency.setValueAtTime(720, t0);
filter.frequency.exponentialRampToValueAtTime(320, t0 + n.dur);
filter.Q.value = 3.2;
const gain = ctx.createGain();
gain.gain.setValueAtTime(0.001, t0);
gain.gain.linearRampToValueAtTime(n.vol, t0 + 0.025);
gain.gain.setValueAtTime(n.vol * 0.85, t0 + n.dur * 0.65);
gain.gain.exponentialRampToValueAtTime(0.0008, t0 + n.dur);
const subGain = ctx.createGain();
subGain.gain.value = 0.45;
osc.connect(filter);
oscSub.connect(subGain).connect(filter);
filter.connect(gain).connect(this.getOutput());
osc.start(t0);
oscSub.start(t0);
osc.stop(t0 + n.dur + 0.03);
oscSub.stop(t0 + n.dur + 0.03);
}
}
playRewindWhoosh() {
const ctx = this.ensureContext();
if (!ctx) return;
const now = ctx.currentTime;
const src = ctx.createBufferSource();
src.buffer = this.noiseBuffer;
const filter = ctx.createBiquadFilter();
filter.type = 'bandpass';
filter.frequency.setValueAtTime(420, now);
filter.frequency.exponentialRampToValueAtTime(1950, now + 0.22);
filter.Q.value = 2.0;
const g = ctx.createGain();
g.gain.setValueAtTime(0.001, now);
g.gain.linearRampToValueAtTime(0.09, now + 0.06);
g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
src.connect(filter).connect(g).connect(this.getOutput());
src.start(now);
src.stop(now + 0.26);
}
playCascadeFanfareStart() {
const ctx = this.ensureContext();
if (!ctx) return;
const now = ctx.currentTime;
const motif = [
{ t: 0.0, dur: 0.28, freqs: [293.66, 440.0, 587.33] },
{ t: 0.18, dur: 0.18, freqs: [369.99, 554.37, 739.99] },
{ t: 0.34, dur: 0.22, freqs: [392.0, 493.88, 783.99] },
{ t: 0.54, dur: 0.72, freqs: [293.66, 369.99, 440.0, 587.33, 880.0] },
];
for (const m of motif) {
const t0 = now + m.t;
for (const freq of m.freqs) {
const osc = ctx.createOscillator();
const osc2 = ctx.createOscillator();
osc.type = 'sawtooth';
osc2.type = 'triangle';
osc.frequency.setValueAtTime(freq, t0);
osc2.frequency.setValueAtTime(freq * 1.003, t0);
const filter = ctx.createBiquadFilter();
filter.type = 'lowpass';
filter.frequency.setValueAtTime(freq * 3.8, t0);
filter.frequency.exponentialRampToValueAtTime(freq * 2.1, t0 + m.dur);
const gain = ctx.createGain();
const perVoice = 0.045;
gain.gain.setValueAtTime(0.0008, t0);
gain.gain.linearRampToValueAtTime(perVoice, t0 + 0.025);
gain.gain.setValueAtTime(perVoice * 0.85, t0 + m.dur * 0.65);
gain.gain.exponentialRampToValueAtTime(0.0006, t0 + m.dur);
osc.connect(filter);
osc2.connect(filter);
filter.connect(gain).connect(this.getOutput());
osc.start(t0);
osc2.start(t0);
osc.stop(t0 + m.dur + 0.04);
osc2.stop(t0 + m.dur + 0.04);
}
}
}
playCascadeStep(stepIndex = 0) {
const scale = [
293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 554.37, 587.33,
659.25, 739.99, 783.99, 880.0, 987.77, 1108.73, 1174.66,
];
const ctx = this.ensureContext();
if (!ctx) return;
const now = ctx.currentTime;
const idx = stepIndex % scale.length;
const freq = scale[idx];
const osc = ctx.createOscillator();
const bell = ctx.createOscillator();
osc.type = 'triangle';
bell.type = 'sine';
osc.frequency.setValueAtTime(freq, now);
bell.frequency.setValueAtTime(freq * 2, now);
const g = ctx.createGain();
g.gain.setValueAtTime(0.001, now);
g.gain.linearRampToValueAtTime(0.11, now + 0.01);
g.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);
const gBell = ctx.createGain();
gBell.gain.value = 0.28;
osc.connect(g);
bell.connect(gBell).connect(g);
g.connect(this.getOutput());
osc.start(now);
bell.start(now);
osc.stop(now + 0.45);
bell.stop(now + 0.45);
}
playFireworkBurst(intensity = 1.0) {
const ctx = this.ensureContext();
if (!ctx) return;
const now = ctx.currentTime;
const boom = ctx.createOscillator();
boom.type = 'sine';
boom.frequency.setValueAtTime(125 + Math.random() * 35, now);
boom.frequency.exponentialRampToValueAtTime(36, now + 0.28);
const gBoom = ctx.createGain();
gBoom.gain.setValueAtTime(0.18 * intensity, now);
gBoom.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
boom.connect(gBoom).connect(this.getOutput());
boom.start(now);
boom.stop(now + 0.34);
const src = ctx.createBufferSource();
src.buffer = this.noiseBuffer;
const bp = ctx.createBiquadFilter();
bp.type = 'bandpass';
bp.frequency.setValueAtTime(2200 + Math.random() * 1400, now);
bp.Q.value = 0.9;
const gNoise = ctx.createGain();
gNoise.gain.setValueAtTime(0.001, now);
gNoise.gain.linearRampToValueAtTime(0.13 * intensity, now + 0.012);
gNoise.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);
src.connect(bp).connect(gNoise).connect(this.getOutput());
src.start(now);
src.stop(now + 0.38);
this.playHarpNote(7 + Math.floor(Math.random() * 5), 0.065 * intensity, 0.03);
}
playCascadeFinale() {
const ctx = this.ensureContext();
if (!ctx) return;
const now = ctx.currentTime;
const chords = [
{ t: 0.0, dur: 0.26, freqs: [196.0, 293.66, 392.0, 493.88, 587.33] },
{ t: 0.24, dur: 0.28, freqs: [220.0, 329.63, 440.0, 554.37, 659.25] },
{ t: 0.5, dur: 1.55, freqs: [146.83, 293.66, 369.99, 440.0, 587.33, 739.99, 880.0, 1174.66] },
];
for (const c of chords) {
const t0 = now + c.t;
for (const freq of c.freqs) {
const osc = ctx.createOscillator();
const choir = ctx.createOscillator();
osc.type = 'sawtooth';
choir.type = 'triangle';
osc.frequency.setValueAtTime(freq, t0);
choir.frequency.setValueAtTime(freq * 0.997, t0);
const filter = ctx.createBiquadFilter();
filter.type = 'lowpass';
filter.frequency.setValueAtTime(Math.min(5400, freq * 4.5), t0);
filter.frequency.exponentialRampToValueAtTime(Math.min(2600, freq * 2.2), t0 + c.dur);
const g = ctx.createGain();
const v = c.dur > 1 ? 0.048 : 0.038;
g.gain.setValueAtTime(0.0008, t0);
g.gain.linearRampToValueAtTime(v, t0 + 0.035);
g.gain.setValueAtTime(v * 0.88, t0 + c.dur * 0.58);
g.gain.exponentialRampToValueAtTime(0.0006, t0 + c.dur);
osc.connect(filter);
choir.connect(filter);
filter.connect(g).connect(this.getOutput());
osc.start(t0);
choir.start(t0);
osc.stop(t0 + c.dur + 0.05);
choir.stop(t0 + c.dur + 0.05);
}
}
[0, 2, 4, 6, 7, 9, 11].forEach((n, idx) => {
this.playHarpNote(n, 0.11, 0.52 + idx * 0.065);
});
setTimeout(() => this.playFireworkBurst(1.15), 140);
setTimeout(() => this.playFireworkBurst(1.25), 520);
setTimeout(() => this.playFireworkBurst(1.1), 920);
}
playVisitorArrive() {
const ctx = this.ensureContext();
if (!ctx) return;
const now = ctx.currentTime;
[0, 0.14].forEach((offset) => {
const osc = ctx.createOscillator();
osc.type = 'triangle';
osc.frequency.setValueAtTime(165, now + offset);
osc.frequency.exponentialRampToValueAtTime(58, now + offset + 0.075);
const g = ctx.createGain();
g.gain.setValueAtTime(0.16, now + offset);
g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.085);
osc.connect(g).connect(this.getOutput());
osc.start(now + offset);
osc.stop(now + offset + 0.09);
});
[0, 2, 4, 7].forEach((noteIdx, i) => {
this.playHarpNote(noteIdx, 0.095, 0.24 + i * 0.075);
});
}
playVisitorBlessing() {
const ctx = this.ensureContext();
if (!ctx) return;
[4, 7, 9, 11].forEach((noteIdx, i) => {
this.playHarpNote(noteIdx, 0.11, i * 0.06);
});
this.playRelicClack();
}
}
export const soundEngine = new SoundEngine();
