const OPTIONS_KEY = 'solutide_options_v3';
const LEGACY_OPTIONS_V2_KEY = 'solutide_options_v2';
const LEGACY_OPTIONS_KEY = 'solutide_options_v1';
const TUTORIAL_SEEN_KEY = 'solutide_tutorial_seen_v1';
const CHAMBER_TOUR_SEEN_KEY = 'solutide_chamber_tour_seen_v1';
const FIRST_FOUL_SEEN_KEY = 'solutide_first_foul_seen_v1';
const VARIANT_TUTORIAL_PREFIX = 'solutide_variant_tutorial_v1_';
const GUIDED_GRAD_PREFIX = 'solutide_guided_grad_v1_';
export const DEFAULT_GUIDED_MODES = {
klondike: true,
tripeaks: true,
pyramid: true,
freecell: true,
spider: true,
yukon: true,
};
export const DEFAULT_OPTIONS = {
funMode: false,
modeSelected: false,
musicVolume: 0.35,
sfxVolume: 0.85,
voiceEnabled: true,
voiceVolume: 0.9,
ambienceEnabled: true,
hapticsEnabled: true,
singleTapSmartMove: false,
earlyMistakeCoach: true,
animationSpeed: 'normal',
suitTheme: 'auto',
unlockAllModes: false,
guidedModes: { ...DEFAULT_GUIDED_MODES },
};
export function getDefaultAnimationSpeed() {
try {
if (
typeof window !== 'undefined' &&
typeof window.matchMedia === 'function' &&
window.matchMedia('(prefers-reduced-motion: reduce)').matches
) {
return 'reduced';
}
} catch {
}
return 'normal';
}
export function loadOptions() {
const defaultAnim = getDefaultAnimationSpeed();
if (typeof window === 'undefined') {
return { ...DEFAULT_OPTIONS, animationSpeed: defaultAnim, guidedModes: { ...DEFAULT_GUIDED_MODES } };
}
try {
const raw = window.localStorage.getItem(OPTIONS_KEY);
if (raw) {
const parsed = JSON.parse(raw);
return {
...DEFAULT_OPTIONS,
...parsed,
musicVolume: clamp01(parsed.musicVolume ?? DEFAULT_OPTIONS.musicVolume),
sfxVolume: clamp01(parsed.sfxVolume ?? DEFAULT_OPTIONS.sfxVolume),
voiceEnabled:
typeof parsed.voiceEnabled === 'boolean'
? parsed.voiceEnabled
: DEFAULT_OPTIONS.voiceEnabled,
voiceVolume: clamp01(parsed.voiceVolume ?? DEFAULT_OPTIONS.voiceVolume),
singleTapSmartMove:
typeof parsed.singleTapSmartMove === 'boolean'
? parsed.singleTapSmartMove
: DEFAULT_OPTIONS.singleTapSmartMove,
earlyMistakeCoach:
typeof parsed.earlyMistakeCoach === 'boolean'
? parsed.earlyMistakeCoach
: DEFAULT_OPTIONS.earlyMistakeCoach,
animationSpeed: ['normal', 'snappy', 'reduced'].includes(parsed.animationSpeed)
? parsed.animationSpeed
: defaultAnim,
suitTheme: ['auto', 'classic', 'medieval', 'arcane'].includes(parsed.suitTheme)
? parsed.suitTheme
: DEFAULT_OPTIONS.suitTheme,
ambienceEnabled:
typeof parsed.ambienceEnabled === 'boolean'
? parsed.ambienceEnabled
: DEFAULT_OPTIONS.ambienceEnabled,
hapticsEnabled:
typeof parsed.hapticsEnabled === 'boolean'
? parsed.hapticsEnabled
: DEFAULT_OPTIONS.hapticsEnabled,
unlockAllModes: Boolean(parsed.unlockAllModes),
funMode: Boolean(parsed.funMode),
modeSelected: Boolean(parsed.modeSelected),
guidedModes: {
...DEFAULT_GUIDED_MODES,
...(parsed.guidedModes && typeof parsed.guidedModes === 'object' ? parsed.guidedModes : {}),
},
};
}
const legacyV2Raw = window.localStorage.getItem(LEGACY_OPTIONS_V2_KEY);
if (legacyV2Raw) {
const legacy2 = JSON.parse(legacyV2Raw);
const migrated2 = {
...DEFAULT_OPTIONS,
...legacy2,
musicVolume: clamp01(legacy2.musicVolume ?? DEFAULT_OPTIONS.musicVolume),
sfxVolume: clamp01(legacy2.sfxVolume ?? DEFAULT_OPTIONS.sfxVolume),
voiceEnabled:
typeof legacy2.voiceEnabled === 'boolean'
? legacy2.voiceEnabled
: DEFAULT_OPTIONS.voiceEnabled,
voiceVolume: clamp01(legacy2.voiceVolume ?? DEFAULT_OPTIONS.voiceVolume),
singleTapSmartMove: false,
earlyMistakeCoach:
typeof legacy2.earlyMistakeCoach === 'boolean'
? legacy2.earlyMistakeCoach
: DEFAULT_OPTIONS.earlyMistakeCoach,
animationSpeed: ['normal', 'snappy', 'reduced'].includes(legacy2.animationSpeed)
? legacy2.animationSpeed
: defaultAnim,
suitTheme: ['auto', 'classic', 'medieval', 'arcane'].includes(legacy2.suitTheme)
? legacy2.suitTheme
: DEFAULT_OPTIONS.suitTheme,
ambienceEnabled:
typeof legacy2.ambienceEnabled === 'boolean'
? legacy2.ambienceEnabled
: DEFAULT_OPTIONS.ambienceEnabled,
hapticsEnabled:
typeof legacy2.hapticsEnabled === 'boolean'
? legacy2.hapticsEnabled
: DEFAULT_OPTIONS.hapticsEnabled,
unlockAllModes: Boolean(legacy2.unlockAllModes),
guidedModes: {
...DEFAULT_GUIDED_MODES,
...(legacy2.guidedModes && typeof legacy2.guidedModes === 'object' ? legacy2.guidedModes : {}),
},
};
return saveOptions(migrated2);
}
const legacyRaw = window.localStorage.getItem(LEGACY_OPTIONS_KEY);
if (legacyRaw) {
const legacy = JSON.parse(legacyRaw);
const migrated = {
...DEFAULT_OPTIONS,
musicVolume: clamp01(legacy.musicVolume ?? DEFAULT_OPTIONS.musicVolume),
sfxVolume: clamp01(legacy.sfxVolume ?? DEFAULT_OPTIONS.sfxVolume),
singleTapSmartMove:
typeof legacy.singleTapSmartMove === 'boolean'
? legacy.singleTapSmartMove
: DEFAULT_OPTIONS.singleTapSmartMove,
earlyMistakeCoach:
typeof legacy.earlyMistakeCoach === 'boolean'
? legacy.earlyMistakeCoach
: DEFAULT_OPTIONS.earlyMistakeCoach,
animationSpeed: ['normal', 'snappy', 'reduced'].includes(legacy.animationSpeed)
? legacy.animationSpeed
: DEFAULT_OPTIONS.animationSpeed,
suitTheme: 'auto',
};
return saveOptions(migrated);
}
return { ...DEFAULT_OPTIONS, animationSpeed: defaultAnim, guidedModes: { ...DEFAULT_GUIDED_MODES } };
} catch {
return { ...DEFAULT_OPTIONS, animationSpeed: defaultAnim, guidedModes: { ...DEFAULT_GUIDED_MODES } };
}
}
export function saveOptions(next) {
const clean = {
...DEFAULT_OPTIONS,
...next,
musicVolume: clamp01(next.musicVolume ?? DEFAULT_OPTIONS.musicVolume),
sfxVolume: clamp01(next.sfxVolume ?? DEFAULT_OPTIONS.sfxVolume),
voiceEnabled:
typeof next.voiceEnabled === 'boolean'
? next.voiceEnabled
: DEFAULT_OPTIONS.voiceEnabled,
voiceVolume: clamp01(next.voiceVolume ?? DEFAULT_OPTIONS.voiceVolume),
suitTheme: ['auto', 'classic', 'medieval', 'arcane'].includes(next.suitTheme)
? next.suitTheme
: DEFAULT_OPTIONS.suitTheme,
funMode: Boolean(next.funMode),
modeSelected: Boolean(next.modeSelected),
guidedModes: {
...DEFAULT_GUIDED_MODES,
...(next.guidedModes && typeof next.guidedModes === 'object' ? next.guidedModes : {}),
},
};
if (typeof window !== 'undefined') {
try {
window.localStorage.setItem(OPTIONS_KEY, JSON.stringify(clean));
} catch {
}
}
return clean;
}
export function hasSeenTutorial() {
if (typeof window === 'undefined') return true;
try {
return window.localStorage.getItem(TUTORIAL_SEEN_KEY) === 'true';
} catch {
return false;
}
}
export function markTutorialSeen(seen = true) {
if (typeof window === 'undefined') return;
try {
window.localStorage.setItem(TUTORIAL_SEEN_KEY, seen ? 'true' : 'false');
} catch {
}
}
export function hasSeenChamberTour() {
if (typeof window === 'undefined') return true;
try {
return window.localStorage.getItem(CHAMBER_TOUR_SEEN_KEY) === 'true';
} catch {
return false;
}
}
export function markChamberTourSeen(seen = true) {
if (typeof window === 'undefined') return;
try {
window.localStorage.setItem(CHAMBER_TOUR_SEEN_KEY, seen ? 'true' : 'false');
} catch {
}
}
export function hasSeenFirstFoul() {
if (typeof window === 'undefined') return false;
try {
return window.localStorage.getItem(FIRST_FOUL_SEEN_KEY) === 'true';
} catch {
return false;
}
}
export function markFirstFoulSeen(seen = true) {
if (typeof window === 'undefined') return;
try {
window.localStorage.setItem(FIRST_FOUL_SEEN_KEY, seen ? 'true' : 'false');
} catch {
}
}
export function hasSeenVariantTutorial(variantId = 'tripeaks') {
if (typeof window === 'undefined') return true;
try {
return window.localStorage.getItem(`${VARIANT_TUTORIAL_PREFIX}${variantId}`) === 'true';
} catch {
return false;
}
}
export function markVariantTutorialSeen(variantId = 'tripeaks', seen = true) {
if (typeof window === 'undefined') return;
try {
window.localStorage.setItem(`${VARIANT_TUTORIAL_PREFIX}${variantId}`, seen ? 'true' : 'false');
} catch {
}
}
export function clearAllVariantTutorials() {
if (typeof window === 'undefined') return;
try {
for (const id of ['klondike', 'tripeaks', 'pyramid', 'freecell', 'spider', 'yukon']) {
window.localStorage.removeItem(`${VARIANT_TUTORIAL_PREFIX}${id}`);
}
} catch {
}
}
export function isFunModeEnabled(options) {
return Boolean(options?.funMode);
}
export function isGuidedModeEnabled(options, gameMode = 'klondike') {
if (options?.funMode) return true;
const mode = gameMode || 'klondike';
const map = options?.guidedModes;
if (map && typeof map[mode] === 'boolean') {
return map[mode];
}
return true;
}
export function hasGraduatedGuidedMode(gameMode = 'klondike') {
if (typeof window === 'undefined') return false;
try {
return window.localStorage.getItem(`${GUIDED_GRAD_PREFIX}${gameMode}`) === 'true';
} catch {
return false;
}
}
export function markGuidedModeGraduated(gameMode = 'klondike', graduated = true) {
if (typeof window === 'undefined') return;
try {
window.localStorage.setItem(`${GUIDED_GRAD_PREFIX}${gameMode}`, graduated ? 'true' : 'false');
} catch {
}
}
export function clearAllGuidedGraduations() {
if (typeof window === 'undefined') return;
try {
for (const id of ['klondike', 'tripeaks', 'pyramid', 'freecell', 'spider', 'yukon']) {
window.localStorage.removeItem(`${GUIDED_GRAD_PREFIX}${id}`);
}
} catch {
}
}
function clamp01(val) {
const n = Number(val);
if (!Number.isFinite(n)) return 0.5;
return Math.max(0, Math.min(1, n));
}
