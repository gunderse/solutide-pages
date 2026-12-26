import {
SUITS,
SCROLLS,
STARTER_DECKS,
ROYAL_STAKES,
CHRONICLE_DEEDS,
CHAMBER_UPGRADES,
CAMPAIGN_CHAPTERS,
CAMPAIGN_FINAL_ROUND,
SOLITAIRE_VARIANTS,
STAGED_NIGHT_INTROS,
WITHER_INTRO_TEXT,
getNextUnseenLetter,
resolveSuitTheme,
} from './engine/constants.js?v=0.99.6';
import {
createNewRun,
createFunModeDeal,
moveCards,
canMoveToFoundation,
drawFromStock,
slipDrawOne,
undoLastMove,
useScroll,
tallyAndEndRound,
openCrossroads,
chooseCrossroadsBoon,
openShop,
buyShopItem,
resolveCasketChoice,
rerollShop,
sellRelic,
advanceToNextRound,
canAutoComplete,
performNextAutoCompleteStep,
findSmartMoveForSource,
findBestHintMove,
evaluateDeeds,
calculateRunEmbers,
purchaseChamberUpgrade,
isDeckUnlocked,
purchaseDeckUnlock,
selectStarterDeck,
resolveMidHandEvent,
retryCurrentChapter,
DAILY_ENDLESS_EMBER_CAP,
VARIANT_ENDLESS_MASTERY_DEPTH,
VARIANT_ENDLESS_MASTERY_BONUS,
} from './engine/gameEngine.js?v=0.99.6';
import { evaluateActionForMistake, appendRoundMistake } from './engine/mistakeAnalyzer.js?v=0.99.6';
import { getDailySeedCode, isDailySeedCode, isFutureDailySeedCode } from './engine/rng.js?v=0.99.6';
import {
saveRunSnapshot,
loadRunSnapshot,
clearRunSnapshot,
saveFunRunSnapshot,
loadFunRunSnapshot,
saveFunUndoHistory,
flushFunUndoHistory,
loadFunUndoHistory,
clearFunRunSnapshot,
loadMetaStats,
updateMetaStats,
resetMetaStats,
syncWellonLibraryChronicle,
exportCompleteGameState,
encodeSaveBackupCode,
importCompleteGameState,
} from './storage/saveManager.js?v=0.99.6';
import {
loadOptions,
saveOptions,
hasSeenTutorial,
markTutorialSeen,
hasSeenChamberTour,
markChamberTourSeen,
hasSeenFirstFoul,
markFirstFoulSeen,
hasSeenVariantTutorial,
markVariantTutorialSeen,
clearAllVariantTutorials,
isGuidedModeEnabled,
hasGraduatedGuidedMode,
markGuidedModeGraduated,
clearAllGuidedGraduations,
} from './storage/optionsManager.js?v=0.99.6';
import { soundEngine } from './audio/soundEngine.js?v=0.99.6';
import { musicPlayer } from './audio/musicPlayer.js?v=0.99.6';
import { voicePlayer } from './audio/voicePlayer.js?v=0.99.6';
import { TableRenderer } from './renderer/tableRenderer.js?v=0.99.6';
import { HudController } from './ui/hudController.js?v=0.99.6';
import { buildMoveAnnouncement } from './ui/tableA11y.js?v=0.99.6';
import { APP_VERSION } from './version.js?v=0.99.6';
(() => {
try {
const htmlVer = document.documentElement?.dataset?.appVersion;
const guardKey = `solutide_ver_reload_${htmlVer}`;
if (htmlVer && htmlVer !== APP_VERSION && !sessionStorage.getItem(guardKey)) {
sessionStorage.setItem(guardKey, '1');
if ('caches' in window) {
caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).finally(() => {
window.location.reload();
});
} else {
window.location.reload();
}
}
} catch {
}
})();
function loadImage(src) {
return new Promise((resolve) => {
const img = new Image();
img.decoding = 'async';
img.onload = () => {
if (typeof img.decode === 'function') {
img.decode().catch(() => {}).finally(() => resolve(img));
} else {
resolve(img);
}
};
img.onerror = () => resolve(null);
img.src = src;
});
}
async function loadAssets(onProgress = null) {
const isPhone = typeof window !== 'undefined' && window.innerWidth <= 768;
const criticalSources = [
['tabletop', isPhone ? './assets/tabletop-mobile.webp' : './assets/tabletop.webp'],
['cardBack', './assets/card-back.webp'],
['courtKing', './assets/court-king.webp'],
['courtQueen', './assets/court-queen.webp'],
['courtJack', './assets/court-jack.webp'],
['chamberBg', isPhone ? './assets/chamber-hub-bg-mobile.webp' : './assets/chamber-hub-bg.webp'],
['portraitOuldeon', './assets/portrait-ouldeon.webp'],
['portraitEryss', './assets/portrait-eryss.webp'],
['ornamentCandelabra', './assets/ornament-candelabra.webp'],
['ornamentHearth', './assets/ornament-hearth.webp'],
['beltPouch', './assets/belt-pouch.webp'],
];
let loadedCount = 0;
const loaded = {};
await Promise.all(
criticalSources.map(async ([key, url]) => {
loaded[key] = await loadImage(url);
loadedCount += 1;
onProgress?.(loadedCount / criticalSources.length);
})
);
const cardBack = loaded.cardBack;
const assets = {
tabletop: loaded.tabletop,
cardBack,
cardBacks: {
wayfarer: cardBack,
merchant_draw3: cardBack,
gilded_court: cardBack,
chronomancer: cardBack,
starlight_observatory: cardBack,
alchemist: cardBack,
jesters_troupe: cardBack,
ironwood_sentinel: cardBack,
morwens_heirloom: cardBack,
},
courtKing: loaded.courtKing,
courtQueen: loaded.courtQueen,
courtJack: loaded.courtJack,
};
const altCardBacks = [
['merchant_draw3', './assets/card-back-merchant.webp'],
['gilded_court', './assets/card-back-gilded.webp'],
['chronomancer', './assets/card-back-chronomancer.webp'],
['starlight_observatory', './assets/card-back-starlight.webp'],
['alchemist', './assets/card-back-alchemist.webp'],
['jesters_troupe', './assets/card-back-jester.webp'],
['ironwood_sentinel', './assets/card-back-ironwood.webp'],
['morwens_heirloom', './assets/card-back-heirloom.webp'],
];
Promise.all(
altCardBacks.map(async ([deckId, url]) => {
const img = await loadImage(url);
if (img) assets.cardBacks[deckId] = img;
})
).catch(() => {});
return assets;
}
async function bootstrap() {
const splashEl = document.getElementById('splash-screen');
const splashLoader = document.getElementById('splash-loader');
const splashBarFill = document.getElementById('splash-bar-fill');
const splashPrompt = document.getElementById('splash-prompt');
const splashCtaWrap = document.getElementById('splash-cta-wrap');
const splashEnterBtn = document.getElementById('btn-splash-enter');
const splashEnterLabel = document.getElementById('splash-enter-label');
const splashFunBtn = document.getElementById('btn-splash-fun');
const splashFunLabel = document.getElementById('splash-fun-label');
let currentOptions = loadOptions();
soundEngine.setVolume(currentOptions.sfxVolume);
soundEngine.setAmbienceEnabled(currentOptions.ambienceEnabled !== false);
soundEngine.setHapticsEnabled(currentOptions.hapticsEnabled !== false);
musicPlayer.setVolume(currentOptions.musicVolume);
voicePlayer.setEnabled(currentOptions.voiceEnabled !== false);
voicePlayer.setVolume(currentOptions.voiceVolume ?? 0.9);
voicePlayer.setMuted(false);
voicePlayer.onDuckChange = (ducked) => musicPlayer.duckForVoice(ducked);
voicePlayer.onClipNearEnd = (clipId) => {
if (clipId === 'prologue_1') {
musicPlayer.releaseDeferredTheme({ immediate: true, leadTrimSec: 0.08 });
}
};
voicePlayer.onClipEnded = (clipId) => {
if (clipId === 'prologue_1') {
musicPlayer.releaseDeferredTheme({ immediate: true, leadTrimSec: 0.08 });
}
};
const voiceInitPromise = voicePlayer.init();
const armHearthAmbience = () => {
window.removeEventListener('click', armHearthAmbience, true);
window.removeEventListener('touchend', armHearthAmbience, true);
window.removeEventListener('keydown', armHearthAmbience, true);
voicePlayer.unlock();
if (currentOptions.ambienceEnabled !== false && !soundEngine.muted) {
soundEngine.startHearthAmbience();
}
};
window.addEventListener('click', armHearthAmbience, { capture: true, passive: true });
window.addEventListener('touchend', armHearthAmbience, { capture: true, passive: true });
window.addEventListener('keydown', armHearthAmbience, { capture: true, passive: true });
const waitForFontsReady = async () => {
if (typeof document === 'undefined' || !document.fonts?.ready) return;
await Promise.race([
document.fonts.ready.catch(() => {}),
new Promise((resolve) => setTimeout(resolve, 1200)),
]);
};
if (splashBarFill) splashBarFill.style.width = '18%';
const [assets, initialMeta] = await Promise.all([
loadAssets((pct) => {
if (splashBarFill) splashBarFill.style.width = `${Math.round(18 + pct * 82)}%`;
}),
loadMetaStats(),
voiceInitPromise,
waitForFontsReady(),
]);
if (splashBarFill) splashBarFill.style.width = '100%';
if (splashPrompt) splashPrompt.textContent = 'Click or Press Any Key to Enter';
syncWellonLibraryChronicle(initialMeta);
let state = null;
let armedScroll = null;
let autoCompleting = false;
let isFactoryResetting = false;
let hasEnteredGameplayOnce = false;
let saveFailureNoticed = false;
const persistRunSnapshot = async (currState) => {
if (!currState) return { ok: false };
if (currState.funMode) {
saveFunUndoHistory(currState);
const res = saveFunRunSnapshot(currState);
if (res && res.ok) hud.flashSaved();
return res;
}
const res = await saveRunSnapshot(currState);
if (res && res.ok) {
hud.flashSaved();
} else if (!saveFailureNoticed) {
saveFailureNoticed = true;
hud.showToast('This night could not be saved. Your browser may be out of storage.', 5200);
}
return res;
};
const canvas = document.getElementById('game-canvas');
let metaStatsCache = initialMeta;
const unlockLetterIfNeeded = async (letterId) => {
if (!letterId) return;
if ((metaStatsCache?.unlockedLetters || []).includes(letterId)) return;
const updated = await updateMetaStats((m) => {
const prev = Array.isArray(m.unlockedLetters) ? m.unlockedLetters : [];
if (prev.includes(letterId)) return m;
return { ...m, unlockedLetters: [...prev, letterId] };
});
metaStatsCache = updated;
hud.setMetaStats(updated);
};
const maybePresentPendingMorwenLetter = () => {
if (hud.hubOpen) return;
const unseen = getNextUnseenLetter(metaStatsCache);
if (unseen) {
hud.showMorwenLetterCard?.(unseen);
}
};
const recordStatsIfNeeded = async (events, currState) => {
if (currState?.funMode) return;
const dailySeed = isDailySeedCode(currState?.seedCode)
? currState.seedCode
: getDailySeedCode();
const newlyUnlockedDeeds = evaluateDeeds(
currState,
events,
metaStatsCache?.unlockedDeeds || [],
dailySeed
);
const prevDiscovered = new Set(metaStatsCache?.discoveredRelics || []);
const newRelics = (currState.relics || []).filter((rid) => !prevDiscovered.has(rid));
const hasRoundEnd = events.some((ev) => ev.type === 'ROUND_WON' || ev.type === 'ROUND_LOST');
if (!hasRoundEnd && newlyUnlockedDeeds.length === 0 && newRelics.length === 0) return;
const updated = await updateMetaStats((m) => {
let next = { ...m };
for (const ev of events) {
if (ev.type === 'ROUND_WON') {
const isPractice = Boolean(currState.isPracticeRun);
const isVariantEndless = Boolean(currState.variantEndless);
const didAdvance = ev.summary?.advanced !== false && Boolean(ev.summary?.fullClear);
if (isVariantEndless) {
const modeKey = currState.variantEndlessMode || currState.gameMode || 'klondike';
const depthNow = Number(ev.summary?.endlessDepth ?? currState.endlessDepth ?? currState.roundsWon ?? 0);
const prevBestMap = { ...(next.variantEndlessBest || {}) };
const prevRec = prevBestMap[modeKey] || { bestDepth: 0, bestScore: 0, mastered: false };
const newlyMastered = !prevRec.mastered && didAdvance && depthNow >= VARIANT_ENDLESS_MASTERY_DEPTH;
prevBestMap[modeKey] = {
bestDepth: Math.max(prevRec.bestDepth || 0, depthNow),
bestScore: Math.max(prevRec.bestScore || 0, Number(ev.summary?.score || 0)),
mastered: Boolean(prevRec.mastered || newlyMastered),
};
const todayUtc = new Date().toISOString().slice(0, 10);
const prevDailyRec =
next.dailyEndlessEmbers?.date === todayUtc
? { date: todayUtc, earned: Number(next.dailyEndlessEmbers.earned || 0) }
: { date: todayUtc, earned: 0 };
const perClearEmbers = didAdvance ? calculateRunEmbers(currState, { ...ev.summary, won: true }).totalEmbers : 0;
const remainingCap = Math.max(0, DAILY_ENDLESS_EMBER_CAP - prevDailyRec.earned);
const grantedDaily = Math.min(remainingCap, perClearEmbers);
const masteryBonus = newlyMastered ? VARIANT_ENDLESS_MASTERY_BONUS : 0;
const totalGranted = grantedDaily + masteryBonus;
next = {
...next,
variantEndlessBest: prevBestMap,
dailyEndlessEmbers: { date: todayUtc, earned: prevDailyRec.earned + grantedDaily },
bestSingleRoundScore: Math.max(next.bestSingleRoundScore || 0, ev.summary.score),
hearthEmbers: (next.hearthEmbers || 0) + totalGranted,
totalEmbersEarned: (next.totalEmbersEarned || 0) + totalGranted,
};
continue;
}
const runDailySeed = !isPractice && didAdvance && isDailySeedCode(currState.seedCode) ? currState.seedCode : null;
const prevDaily = Array.isArray(next.completedDailyDates) ? next.completedDailyDates : [];
const nextDaily =
runDailySeed && !prevDaily.includes(runDailySeed) ? [...prevDaily, runDailySeed] : prevDaily;
const nextDeckVictories = { ...(next.deckVictories || {}) };
let runsWon = next.runsWon || 0;
let bonusEmbers = 0;
const prevCleared = Array.isArray(next.chaptersCleared) ? next.chaptersCleared : [];
const nextCleared =
!isPractice && didAdvance && !prevCleared.includes(currState.roundNumber)
? [...prevCleared, currState.roundNumber]
: prevCleared;
const prevGallery = Array.isArray(next.unlockedGalleryFrames) ? next.unlockedGalleryFrames : [];
const gallerySet = new Set(prevGallery);
if (!isPractice && didAdvance) {
if (currState.roundNumber >= 1 && currState.roundNumber <= 11) {
gallerySet.add(currState.roundNumber);
}
if (currState.roundNumber >= CAMPAIGN_FINAL_ROUND) {
gallerySet.add(12);
}
}
const letterSet = new Set(Array.isArray(next.unlockedLetters) ? next.unlockedLetters : []);
if (!isPractice && didAdvance) {
if (currState.roundNumber === 8) letterSet.add('first_good_night');
if (currState.roundNumber === 9) letterSet.add('architecture');
}
const nextUnlocked =
isPractice || !didAdvance
? next.highestChapterUnlocked || 1
: Math.min(
CAMPAIGN_CHAPTERS.length,
Math.max(next.highestChapterUnlocked || 1, currState.roundNumber + 1)
);
bonusEmbers = calculateRunEmbers(currState, { ...ev.summary, won: true }).totalEmbers;
if (!isPractice && didAdvance && ev.summary.grandVictory) {
runsWon += 1;
const stakeTier = ROYAL_STAKES[ev.summary.stakeId || currState.stakeId]?.tier ?? 0;
const prevTier = nextDeckVictories[currState.starterDeckId];
nextDeckVictories[currState.starterDeckId] =
typeof prevTier === 'number' ? Math.max(prevTier, stakeTier) : stakeTier;
}
next = {
...next,
runsWon,
deckVictories: nextDeckVictories,
highestChapterUnlocked: nextUnlocked,
chaptersCleared: nextCleared,
unlockedGalleryFrames: Array.from(gallerySet).sort((a, b) => a - b),
unlockedLetters: Array.from(letterSet),
bestRound: Math.max(next.bestRound || 0, currState.roundNumber),
bestSingleRoundScore: Math.max(next.bestSingleRoundScore || 0, ev.summary.score),
bestTotalScore: Math.max(next.bestTotalScore || 0, currState.totalScoreAllRounds),
totalRoundsWon: (next.totalRoundsWon || 0) + (didAdvance ? 1 : 0),
completedDailyDates: nextDaily,
hearthEmbers: (next.hearthEmbers || 0) + bonusEmbers,
totalEmbersEarned: (next.totalEmbersEarned || 0) + bonusEmbers,
};
} else if (ev.type === 'ROUND_LOST') {
const letterSet = new Set(Array.isArray(next.unlockedLetters) ? next.unlockedLetters : []);
letterSet.add('first_bad_night');
next = {
...next,
unlockedLetters: Array.from(letterSet),
bestRound: Math.max(next.bestRound || 0, currState.roundNumber),
bestSingleRoundScore: Math.max(next.bestSingleRoundScore || 0, ev.summary.score),
bestTotalScore: Math.max(
next.bestTotalScore || 0,
currState.totalScoreAllRounds + ev.summary.score
),
};
}
}
if (newlyUnlockedDeeds.length > 0) {
const merged = Array.from(new Set([...(next.unlockedDeeds || []), ...newlyUnlockedDeeds]));
next = { ...next, unlockedDeeds: merged };
}
if (newRelics.length > 0) {
const mergedRelics = Array.from(new Set([...(next.discoveredRelics || []), ...newRelics]));
next = { ...next, discoveredRelics: mergedRelics };
}
return next;
});
metaStatsCache = updated;
hud.setMetaStats(updated);
if (currState.phase === 'gameover') {
hud.renderGameOverModal(currState);
}
if (newlyUnlockedDeeds.length > 0) {
soundEngine.playDeedUnlocked();
const firstDef = CHRONICLE_DEEDS.find((d) => d.id === newlyUnlockedDeeds[0]);
if (firstDef) {
const extra = newlyUnlockedDeeds.length > 1 ? ` (+${newlyUnlockedDeeds.length - 1} more)` : '';
hud.showToast(`Deed unlocked: ${firstDef.name}${extra}.`, 3400);
}
}
};
const maybeGraduateGuidedMode = (currState) => {
if (currState?.funMode || currentOptions.funMode) return;
const mode = currState?.gameMode || 'klondike';
if (!isGuidedModeEnabled(currentOptions, mode) || hasGraduatedGuidedMode(mode)) {
hud.setGuidedGraduationNotice(null);
return;
}
markGuidedModeGraduated(mode, true);
const nextGuided = { ...(currentOptions.guidedModes || {}), [mode]: false };
currentOptions = saveOptions({ ...currentOptions, guidedModes: nextGuided });
renderer.setOptions(currentOptions);
hud.setOptions(currentOptions);
const vDef = SOLITAIRE_VARIANTS[mode] || SOLITAIRE_VARIANTS.klondike;
hud.setGuidedGraduationNotice({
variantId: mode,
variantName: vDef.name,
narrator: vDef.narrator || 'Ouldeon',
});
if (currState.phase === 'victory_summary') {
hud.renderVictoryModal(currState);
} else if (currState.phase === 'gameover') {
hud.renderGameOverModal(currState);
}
};
const PLAYER_MOVE_EVENTS = new Set([
'CARD_MOVED',
'STOCK_DRAWN',
'STOCK_RECYCLED',
'PEAK_CLEARED',
'PYRAMID_CLEARED',
'FOUNDATION_ASCEND',
'SCROLL_USED',
'UNDO_PERFORMED',
]);
const applyTransition = (nextState, events = [], moveMeta = null) => {
const prevState = state;
state = nextState;
armedScroll = null;
if (events.some((ev) => PLAYER_MOVE_EVENTS.has(ev.type))) {
hud.dismissChapterLoreBanner?.();
}
renderer.setArmedScroll(null);
renderer.setState(state, events);
hud.render(state, events, null);
playAudioForEvents(events, state);
const announcement = buildMoveAnnouncement(prevState, state, events, moveMeta);
if (announcement) {
hud.announce(announcement);
}
recordStatsIfNeeded(events, state);
persistRunSnapshot(state);
};
const playAudioForEvents = (events, currState) => {
for (const ev of events) {
if (ev.type === 'CARD_MOVED') {
soundEngine.playCardPlace();
soundEngine.triggerHaptic(7);
} else if (ev.type === 'CARD_REVEALED') {
soundEngine.playCardFlip();
soundEngine.playHarpNote(Math.min(11, currState.streak + 1), 0.08, 0.04);
} else if (ev.type === 'FOUNDATION_ASCEND') {
soundEngine.playFoundationAscend(ev.rank, currState.streak);
soundEngine.triggerHaptic(12);
} else if (ev.type === 'PEAK_CROWNED') {
soundEngine.playVictoryFanfare();
soundEngine.triggerHaptic([14, 24, 18]);
hud.showToast(
currState.funMode
? '♛ Peak cleared!'
: `♛ Ridge summit cleared. +${ev.bonusPoints} Base · +${ev.gold} hm · +0.35× Mult`,
2600
);
} else if (ev.type === 'PYRAMID_CLEARED') {
soundEngine.playFoundationAscend(ev.isSolo ? 13 : 8, currState.streak);
soundEngine.triggerHaptic(11);
} else if (ev.type === 'PYRAMID_ROW_CLEARED') {
soundEngine.playVictoryFanfare();
soundEngine.triggerHaptic([14, 24, 18]);
hud.showToast(
currState.funMode
? ev.rowIndex === 0
? '♛ Top of the Pyramid cleared!'
: `✦ Row ${ev.rowIndex + 1} cleared!`
: ev.rowIndex === 0
? `♛ Apex cleared. +${ev.bonusPoints} Base · +${ev.gold} hm`
: `✦ Pyramid row ${ev.rowIndex + 1} cleared. +${ev.bonusPoints} Base · +${ev.gold} hm`,
2600
);
} else if (ev.type === 'SPIDER_VAULT_CLEARED') {
soundEngine.playVictoryFanfare();
soundEngine.triggerHaptic([16, 26, 20]);
hud.showToast(
currState.funMode
? `♛ Full ${ev.color === 'red' ? 'Red' : 'Black'} K→A run cleared!`
: `♛ 13-card ${ev.color === 'red' ? 'Crimson' : 'Slate'} run completed. +420 Base · +0.60× Mult · +4 hm`,
3000
);
} else if (ev.type === 'SUIT_COMPLETED') {
soundEngine.playVictoryFanfare();
hud.showToast(currState.funMode ? '♛ Full suit completed!' : '♛ Full Suit Completed on the Foundation.', 2600);
} else if (ev.type === 'STOCK_DRAWN') {
soundEngine.playCardFlip();
} else if (ev.type === 'STOCK_RECYCLED') {
if (currState.funMode) {
soundEngine.playCardFlip();
hud.showToast('Deck turned over — keep playing!', 1600);
} else {
soundEngine.playCandleSnuff();
if (ev.arcaneBoost > 0) {
soundEngine.playScrollShimmer();
}
hud.onStockRecycledInDeal?.(currState, ev.candlesLeft);
hud.showToast(
ev.isVaultSanctuary
? `Vigil respite. +1 Rewind · +${(0.35 + (ev.arcaneBoost || 0)).toFixed(2)}× Mult · 1 card turned face-up (${ev.candlesLeft} Vigil Candle${ev.candlesLeft === 1 ? '' : 's'} remain).`
: ev.isLoomSanctuary
? `Vigil respite. +1 Rewind · +${(0.35 + (ev.arcaneBoost || 0)).toFixed(2)}× Mult · 1 card turned face-up (${ev.candlesLeft} Vigil Candle${ev.candlesLeft === 1 ? '' : 's'} remain).`
: ev.isSanctuary
? `Vigil respite. +1 Rewind · +${(0.25 + (ev.arcaneBoost || 0)).toFixed(2)}× Mult (${ev.candlesLeft} Vigil Candle${ev.candlesLeft === 1 ? '' : 's'} remain).`
: ev.arcaneBoost > 0
? `Sapphire Ward-Flame flares. +${ev.arcaneBoost.toFixed(2)}× Mult (${ev.candlesLeft} Vigil Candle${ev.candlesLeft === 1 ? '' : 's'} remain).`
: ev.candlesLeft > 0
? `One Vigil Candle spent. ${ev.candlesLeft} redraw Candle${ev.candlesLeft === 1 ? '' : 's'} remain.`
: 'Final Vigil Candle spent. Play remaining cards or End Vigil.',
2800
);
}
} else if (ev.type === 'RELIC_TRIGGER') {
soundEngine.playRelicClack();
} else if (ev.type === 'GOLD_GAINED') {
if (!currState.funMode) soundEngine.playGoldClink();
} else if (ev.type === 'STREAK_MILESTONE') {
if (currState.funMode) continue;
soundEngine.playCrossroadsChime();
soundEngine.triggerHaptic([12, 22, 16]);
const bits = [];
if (ev.gold > 0) bits.push(`+${ev.gold} hm`);
if (ev.mult > 0) bits.push(`+${ev.mult.toFixed(2)}× Mult`);
hud.showToast(`${ev.title} (${ev.streak}× Streak) · ${bits.join(' & ')}`, 2800);
} else if (ev.type === 'SCROLL_USED') {
soundEngine.playScrollShimmer();
hud.showToast(ev.text, 2200);
} else if (ev.type === 'TRIBUTE_REACHED') {
soundEngine.playVictoryFanfare();
soundEngine.triggerHaptic([14, 30, 22]);
hud.onSpoilsGoalReachedInDeal?.(currState);
hud.showToast('The ward holds. Bank half-marks and Embers now, or clear every card to win the Night and move on.', 3800);
} else if (ev.type === 'BOUNTY_COMPLETED') {
soundEngine.playVictoryFanfare();
hud.showToast(`Watch Task Met: ${ev.name} · +${ev.goldReward} hm & +${ev.multReward.toFixed(2)}× Mult`, 3200);
} else if (ev.type === 'ROUND_DEALT') {
hasEnteredGameplayOnce = true;
hud.setGuidedGraduationNotice(null);
if (currState.funMode) {
soundEngine.setAmbienceAct(1);
soundEngine.playDealRiffle();
hud.dismissChapterLoreBanner();
continue;
}
soundEngine.setAmbienceAct(Math.ceil((currState?.roundNumber || 1) / 3));
soundEngine.playDealRiffle();
const curTrack = musicPlayer.getCurrentFilename() || '';
if (!ev.encounter?.isBoss && /ouldeon\s*theme/i.test(curTrack)) {
musicPlayer.playMainTheme();
} else {
musicPlayer.setMood(Boolean(ev.encounter?.isBoss));
}
const attemptsNow = currState.chapterAttempts || 1;
const willOpenFirstNightLetter =
currState.roundNumber === 1 &&
!currState.isPracticeRun &&
!(metaStatsCache?.seenLetters || []).includes('first_night');
const willOpenPendingLetter = Boolean(getNextUnseenLetter(metaStatsCache));
if (attemptsNow <= 1) {
hud.showChapterLoreBanner(ev.encounter, attemptsNow, {
deferVoice: willOpenFirstNightLetter || willOpenPendingLetter,
});
} else {
hud.dismissChapterLoreBanner();
}
hud.onRoundDealtMobilePouch?.(currState);
const nightNum = currState.roundNumber || 1;
const introMsg = STAGED_NIGHT_INTROS[nightNum];
if (introMsg && !(metaStatsCache?.introducedNights || []).includes(nightNum)) {
hud.showToast(introMsg, 4800);
updateMetaStats((m) => {
const prev = Array.isArray(m.introducedNights) ? m.introducedNights : [];
if (prev.includes(nightNum)) return m;
return { ...m, introducedNights: [...prev, nightNum] };
}).then((updated) => {
metaStatsCache = updated;
hud.setMetaStats(updated);
});
}
if (ev.encounter?.peril && !metaStatsCache?.seenWitherIntro) {
hud.showToast(WITHER_INTRO_TEXT, 5400);
updateMetaStats((m) => ({ ...m, seenWitherIntro: true })).then((updated) => {
metaStatsCache = updated;
hud.setMetaStats(updated);
});
}
if (currState.roundNumber === 1 && !currState.isPracticeRun) {
unlockLetterIfNeeded('first_night').then(() => {
if (!hud.hubOpen) maybePresentPendingMorwenLetter();
});
} else {
setTimeout(() => maybePresentPendingMorwenLetter(), 180);
}
const mode = currState.gameMode || 'klondike';
if ((mode === 'tripeaks' || mode === 'pyramid' || mode === 'freecell' || mode === 'spider' || mode === 'yukon') && !hasSeenVariantTutorial(mode)) {
setTimeout(() => {
if (state?.gameMode === mode && !hud.hubOpen) {
hud.openVariantTutorial(mode, 0);
}
}, 260);
}
} else if (ev.type === 'ROUND_WON') {
maybeGraduateGuidedMode(currState);
soundEngine.playVictoryFanfare();
if (!hasSeenChamberTour()) {
hud.setChamberTourPending(true);
}
if (!ev.summary?.fullClear) {
musicPlayer.playWinCelebration();
}
} else if (ev.type === 'ROUND_LOST') {
maybeGraduateGuidedMode(currState);
musicPlayer.playDefeatDirge();
if (!hasSeenChamberTour()) {
hud.setChamberTourPending(true);
}
} else if (ev.type === 'CROSSROADS_OPENED') {
soundEngine.playCrossroadsChime();
} else if (ev.type === 'CROSSROADS_CHOSEN') {
soundEngine.playCrossroadsChime();
hud.showToast(`Act Boon Chosen: ${ev.name}`, 3000);
} else if (ev.type === 'STREAK_UP' && (ev.streak === 5 || ev.streak === 8 || ev.streak === 12)) {
soundEngine.playStreakMilestone(ev.streak);
hud.showToast(`${ev.streak}-Move Streak — Multiplier rising.`, 2000);
} else if (ev.type === 'SHOP_BOUGHT' || ev.type === 'RELIC_SOLD') {
soundEngine.playGoldClink();
} else if (ev.type === 'FROST_THAWED') {
soundEngine.playScrollShimmer();
hud.showToast('The Grey Rime has cleared. Columns 1 and 2 now score full Points.', 3000);
} else if (ev.type === 'PARK_UNLOCKED') {
soundEngine.playScrollShimmer();
hud.showToast(ev.text, 3000);
} else if (ev.type === 'MOVE_BLOCKED') {
soundEngine.playBlocked();
hud.showToast(ev.reason, 2800);
} else if (ev.type === 'UNDO_PERFORMED') {
soundEngine.playScrollShimmer();
hud.showToast(`Rewound (${ev.rewindsLeft} Rewind${ev.rewindsLeft === 1 ? '' : 's'} left this night)`, 1900);
} else if (ev.type === 'STAR_OMEN_RISEN') {
soundEngine.playStarOmenChime();
hud.showToast(`✦ Starlight Omen · ${ev.name} — ${ev.summary}`, 4200);
} else if (ev.type === 'MID_EVENT_ARRIVED') {
soundEngine.playVisitorArrive();
hud.showToast(`✦ Caller at the Window: ${ev.name}. Tap the banner (or press E).`, 3600);
} else if (ev.type === 'MID_EVENT_RESOLVED') {
soundEngine.playVisitorBlessing();
hud.showToast(ev.text, 3200);
} else if (ev.type === 'ROYAL_WAGER_COMPLETED') {
soundEngine.playVictoryFanfare();
hud.showToast(`♛ Wager met. +${ev.rewardGold} hm · +${ev.rewardPoints} Base Points`, 3400);
} else if (ev.type === 'MID_EVENT_BUFF_ENDED') {
if (ev.failed) {
hud.showToast('The wager expired — the rider moved on.', 2200);
}
}
}
};
const runAutoComplete = () => {
if (autoCompleting || !canAutoComplete(state)) return;
autoCompleting = true;
hud.hideFoulCallout();
hud.setVictoryModalHold(true);
musicPlayer.playCascadeClimax();
soundEngine.playCascadeFanfareStart();
renderer.startCascadeSpectacle((intensity) => soundEngine.playFireworkBurst(intensity));
let stepNum = 0;
const countRemaining = (st) => {
if (st.gameMode === 'tripeaks') {
return (st.peaks || []).filter(Boolean).length;
}
if (st.gameMode === 'pyramid') {
return (st.pyramid || []).filter(Boolean).length;
}
return (
(st.stock?.length || 0) +
(st.waste?.length || 0) +
(st.freeCells || []).filter(Boolean).length +
(st.tableau || []).reduce((sum, col) => sum + col.length, 0)
);
};
const step = () => {
if (!autoCompleting || state.phase !== 'playing') {
autoCompleting = false;
return;
}
const remainingBefore = countRemaining(state);
const res = performNextAutoCompleteStep(state);
if (res.moved) {
stepNum += 1;
const ascendEv = res.events.find((e) => e.type === 'FOUNDATION_ASCEND');
if (ascendEv) {
renderer.pulseCascadeCard(ascendEv.cardId, ascendEv.foundationIndex, stepNum, remainingBefore <= 3);
soundEngine.playCascadeStep(stepNum);
} else if (state.gameMode === 'tripeaks' || state.gameMode === 'pyramid') {
soundEngine.playCascadeStep(stepNum);
}
const isFinished = res.state.phase === 'victory_summary';
if (isFinished) {
const filteredEvents = res.events.filter((e) => e.type !== 'ROUND_WON');
applyTransition(res.state, filteredEvents);
recordStatsIfNeeded(res.events, res.state);
maybeGraduateGuidedMode(res.state);
if (!res.state.funMode && !hasSeenChamberTour()) {
hud.setChamberTourPending(true);
}
renderer.triggerCascadeFinale();
soundEngine.playCascadeFinale();
const holdMs = currentOptions.animationSpeed === 'reduced' ? 650 : 2100;
setTimeout(() => {
autoCompleting = false;
renderer.stopCascadeSpectacle(false);
musicPlayer.restoreNormalVolume();
hud.setVictoryModalHold(false);
}, holdMs);
return;
}
const nonAscendEvents = res.events.filter((e) => e.type !== 'FOUNDATION_ASCEND');
applyTransition(res.state, nonAscendEvents);
const remAfter = countRemaining(state);
let delay = 82;
if (currentOptions.animationSpeed === 'reduced') {
delay = 45;
} else if (remAfter === 1) {
delay = 310;
} else if (remAfter === 2) {
delay = 225;
} else if (remAfter === 3) {
delay = 165;
} else {
delay =
currentOptions.animationSpeed === 'snappy'
? Math.max(48, 72 - stepNum)
: Math.max(62, 102 - stepNum * 1.4);
}
setTimeout(step, delay);
} else {
autoCompleting = false;
hud.setVictoryModalHold(false);
renderer.stopCascadeSpectacle(false);
musicPlayer.restoreNormalVolume();
}
};
setTimeout(step, currentOptions.animationSpeed === 'reduced' ? 60 : 240);
};
const startFreshRun = async (
deckId,
customSeed = null,
stakeId = 'oak',
forcedGameMode = null,
startRound = 1,
activeTrials = [],
opts = {}
) => {
if (customSeed && isFutureDailySeedCode(customSeed)) {
hud.showToast('Future Daily Deal seeds remain sealed until that UTC dawn.', 3600);
return;
}
autoCompleting = false;
hud.setVictoryModalHold(false);
renderer.stopCascadeSpectacle(true);
voicePlayer.unlock();
await clearRunSnapshot();
const updatedMeta = await updateMetaStats((m) => ({ ...m, runsPlayed: (m.runsPlayed || 0) + 1 }));
metaStatsCache = updatedMeta;
hud.setMetaStats(updatedMeta);
const chamberLevels = updatedMeta?.chamberLevels || {};
const fresh = customSeed
? createNewRun(deckId, customSeed, stakeId, chamberLevels, forcedGameMode, startRound, activeTrials, opts)
: createNewRun(deckId, undefined, stakeId, chamberLevels, forcedGameMode, startRound, activeTrials, opts);
hud.setHasActiveRun(true);
applyTransition(fresh.state, fresh.events);
if ((updatedMeta?.runsPlayed || 0) > 1 || deckId !== 'wayfarer' || customSeed || forcedGameMode || (activeTrials && activeTrials.length)) {
const deckName = STARTER_DECKS[deckId]?.name || "Wayfarer's Deck";
const stake = ROYAL_STAKES[stakeId] || ROYAL_STAKES.oak;
const dailyTag = fresh.state.seedCode === getDailySeedCode() ? 'Daily Deal · ' : '';
const modeTag =
fresh.state.gameMode === 'tripeaks'
? 'Act II · Tri-Peaks · '
: fresh.state.gameMode === 'pyramid'
? 'Act III · Pyramid · '
: fresh.state.gameMode === 'freecell'
? 'Act IV · FreeCell · '
: fresh.state.gameMode === 'spider'
? 'Act V · Spider · '
: fresh.state.gameMode === 'yukon'
? 'Act VI · Yukon · '
: '';
const stakeTag = stake.tier > 0 ? ` · ${stake.name}` : '';
const trialTag = activeTrials?.length ? ` · ${activeTrials.length} Royal Trial${activeTrials.length === 1 ? '' : 's'}` : '';
hud.showToast(`${dailyTag}${modeTag}${deckName}${stakeTag}${trialTag} · Seed ${fresh.state.seedCode}`, 2800);
}
};
const triggerHint = () => {
if (!state || state.phase !== 'playing' || autoCompleting) return;
const mode = state.gameMode || 'klondike';
const vName = SOLITAIRE_VARIANTS[mode]?.name || 'Klondike';
const guideAction = {
actionLabel: `${vName} Guide`,
onAction: () => hud.openVariantTutorial(mode, 0),
};
const hint = findBestHintMove(state);
if (!hint) {
soundEngine.playBlocked();
hud.showToast('No legal moves left. Use a Letter, Rewind, or End Vigil.', 4600, guideAction);
return;
}
renderer.showHint(hint);
soundEngine.playCardPickup();
hud.showToast(`Hint: ${hint.reason}`, 4400, guideAction);
};
const handlePossibleMistake = (prevState, nextState, action) => {
if (prevState?.funMode || currentOptions.funMode) return;
const suitTheme = resolveSuitTheme(currentOptions.suitTheme || 'auto', prevState.starterDeckId);
const isFirstFoul = !hasSeenFirstFoul();
const mistake = evaluateActionForMistake(prevState, action, suitTheme, {
gentleIntroOnly: isFirstFoul,
});
if (!mistake) return;
appendRoundMistake(nextState, mistake);
const isCoachingRound =
(prevState.encounter?.ante || 1) === 1 ||
prevState.roundNumber === 4 ||
prevState.roundNumber === 7 ||
prevState.roundNumber === 10 ||
prevState.roundNumber === 13 ||
prevState.roundNumber === 16 ||
((prevState.gameMode === 'tripeaks' || prevState.gameMode === 'pyramid' || prevState.gameMode === 'freecell' || prevState.gameMode === 'spider' || prevState.gameMode === 'yukon') &&
(prevState.encounter?.stageInAnte || 1) === 1);
if (isCoachingRound && currentOptions.earlyMistakeCoach !== false) {
const canRewindNow = (nextState.rewindsLeft ?? 0) > 0;
if (isFirstFoul) {
markFirstFoulSeen(true);
hud.nudgeRewindButton();
hud.showFoulCallout(mistake, canRewindNow, { isFirstFoul: true });
} else {
soundEngine.playFoulMissedMove();
soundEngine.triggerHaptic([20, 32, 20]);
hud.nudgeRewindButton();
hud.showFoulCallout(mistake, canRewindNow, { isFirstFoul: false });
}
}
};
const triggerStockDraw = () => {
if (!state || state.phase !== 'playing' || autoCompleting) return;
const prevState = state;
const actionKind = prevState.stock.length > 0 ? 'stock_draw' : 'stock_recycle';
const res = drawFromStock(prevState);
if (res.acted) {
handlePossibleMistake(prevState, res.state, { kind: actionKind });
applyTransition(res.state, res.events);
} else if (res.events.length) {
playAudioForEvents(res.events, state);
}
};
const hud = new HudController({
onEnterHub: ({ introActive } = {}) => {
soundEngine.setAmbienceAct(1);
if (!introActive && hasEnteredGameplayOnce) {
musicPlayer.playChamberTheme();
}
},
onPurchaseChamberUpgrade: async (upgradeId) => {
const check = purchaseChamberUpgrade(metaStatsCache, upgradeId);
if (!check.upgraded) {
soundEngine.playBlocked();
hud.showToast(check.reason || 'Not enough Hearth Embers yet.', 2200);
return;
}
const updated = await updateMetaStats((m) => purchaseChamberUpgrade(m, upgradeId).meta);
metaStatsCache = updated;
hud.setMetaStats(updated);
hud.renderHub();
hud.triggerChamberUpgradeBurst();
soundEngine.playCrossroadsChime();
const def = CHAMBER_UPGRADES[upgradeId];
const envMessages = {
sovereign_candelabra:
check.newLevel >= 4
? 'Arcane Sapphire Candelabra lit. Pale blue light steadies the chamber.'
: check.newLevel === 3
? 'Five-Wick Candelabra lit. The final Sapphire Candle now grants Veil-Sight.'
: `${def?.name || 'Candelabra'} tended to Tier ${check.newLevel}. Warmer candlelight fills the chamber.`,
hearth_brazier: `Hearthfire Brazier stoked to Tier ${check.newLevel}. Steady coals warm the stone hearth.`,
wayfarer_tapestry: `Tapestry hung (Tier ${check.newLevel}). Heavy wool softens the stone walls.`,
chronomancer_hourglass: `Hourglass turned (Tier ${check.newLevel}). Fine sand measures the watch.`,
apothecary_shelf: `Apothecary's Shelf stocked (Tier ${check.newLevel}). Glass vials catch the candlelight.`,
minstrels_lute_stand: `Lute tuned (Tier ${check.newLevel}). Warm cedar rests beside the hearth.`,
};
hud.showToast(envMessages[upgradeId] || `${def?.name || 'Chamber'} tended to Tier ${check.newLevel}.`, 3200);
},
onPurchaseDeckUnlock: async (deckId) => {
const check = purchaseDeckUnlock(metaStatsCache, deckId);
if (!check.unlocked) {
soundEngine.playBlocked();
hud.showToast(check.reason || 'Not enough Hearth Embers yet.', 2400);
return;
}
const updated = await updateMetaStats((m) => purchaseDeckUnlock(m, deckId).meta);
metaStatsCache = updated;
hud.setMetaStats(updated);
hud.renderHub();
hud.triggerChamberUpgradeBurst();
soundEngine.playCrossroadsChime();
const def = STARTER_DECKS[deckId];
hud.showToast(`${def?.name || 'New Deck'} unlocked & equipped for your next watch.`, 3200);
},
onSelectDeck: async (deckId) => {
const unlockAll = Boolean(currentOptions?.unlockAllModes);
const check = selectStarterDeck(metaStatsCache, deckId, unlockAll);
if (!check.selected) {
soundEngine.playBlocked();
hud.showToast(check.reason || 'Unlock this deck first.', 2200);
return;
}
const updated = await updateMetaStats((m) => selectStarterDeck(m, deckId, unlockAll).meta);
metaStatsCache = updated;
hud.setMetaStats(updated);
hud.renderHub();
soundEngine.playCardPickup();
const def = STARTER_DECKS[deckId];
hud.showToast(`${def?.name || 'Deck'} equipped for upcoming watches.`, 2400);
},
onPlayWithDeck: async (deckId) => {
const unlockAll = Boolean(currentOptions?.unlockAllModes);
if (!isDeckUnlocked(deckId, metaStatsCache, unlockAll)) {
soundEngine.playBlocked();
hud.showToast('Unlock this deck with Hearth Embers or Night milestones first.', 2400);
return;
}
const updated = await updateMetaStats((m) => selectStarterDeck(m, deckId, unlockAll).meta);
metaStatsCache = updated;
hud.setMetaStats(updated);
hud.closeHub();
const startCh = Math.max(1, Math.min(18, Number(hud.selectedChapterNum || 1)));
startFreshRun(deckId, null, 'oak', null, startCh);
},
onPrologueClaimCandelabra: () => {
soundEngine.playCrossroadsChime();
soundEngine.triggerHaptic([12, 24, 18]);
},
onPrologueAdvanceFromFirstPanel: () => {
musicPlayer.releaseDeferredTheme();
},
onTutorialFinished: (shouldLaunchFirstDeal = false) => {
markTutorialSeen(true);
if (shouldLaunchFirstDeal) {
hud.closeHub();
startFreshRun('wayfarer', null, 'oak');
}
},
onVariantTutorialFinished: (variantId = 'tripeaks') => {
markVariantTutorialSeen(variantId, true);
},
onStartTriPeaksShowcase: () => {
startFreshRun('wayfarer', null, 'oak', 'tripeaks', 4);
},
onStartPyramidShowcase: () => {
startFreshRun('wayfarer', null, 'oak', 'pyramid', 7);
},
onStartFreeCellShowcase: () => {
startFreshRun('wayfarer', null, 'oak', 'freecell', 10);
},
onStartSpiderShowcase: () => {
startFreshRun('wayfarer', null, 'oak', 'spider', 13);
},
onStartYukonShowcase: () => {
startFreshRun('wayfarer', null, 'oak', 'yukon', 16);
},
onStartVariantEndless: (mode) => {
const equippedDeck =
isDeckUnlocked(metaStatsCache?.selectedDeckId, metaStatsCache, Boolean(currentOptions?.unlockAllModes))
? metaStatsCache.selectedDeckId
: 'wayfarer';
startFreshRun(equippedDeck, null, 'oak', mode || 'klondike', 1, [], { variantEndless: true });
},
onStartSelectedChapter: (chapterNum) => {
const ch = Math.max(1, Math.min(18, Number(chapterNum) || 1));
const equippedDeck =
isDeckUnlocked(metaStatsCache?.selectedDeckId, metaStatsCache, Boolean(currentOptions?.unlockAllModes))
? metaStatsCache.selectedDeckId
: 'wayfarer';
startFreshRun(equippedDeck, null, 'oak', null, ch);
},
onChamberTourOpened: () => {
musicPlayer.playOuldeonTheme();
},
onChamberTourFinished: () => {
markChamberTourSeen(true);
hud.setChamberTourPending(false);
if (hud.hubOpen) {
musicPlayer.playChamberTheme();
}
},
onHint: () => triggerHint(),
onDrawStock: () => triggerStockDraw(),
onSlipDrawOne: () => {
if (!state || state.phase !== 'playing' || autoCompleting) return;
const res = slipDrawOne(state);
if (res.acted) {
applyTransition(res.state, res.events);
} else if (res.events.length) {
playAudioForEvents(res.events, state);
}
},
onRewind: () => {
if (autoCompleting) return;
const res = undoLastMove(state);
if (res.rewound) {
applyTransition(res.state, res.events);
} else if (res.events.length) {
playAudioForEvents(res.events, state);
}
},
onToggleMusic: () => {
const enabled = musicPlayer.toggle();
const track = musicPlayer.getCurrentTrackName();
hud.showToast(
enabled
? track
? `Music On · ${track}`
: 'Music On'
: 'Music Off',
1800
);
return enabled;
},
onPrevMusicTrack: () => {
const track = musicPlayer.prevTrack();
if (track) {
hud.showToast(`Previous · ${track}`, 1900);
}
},
onNextMusicTrack: () => {
const track = musicPlayer.nextTrack();
if (track) {
hud.showToast(`Next Track · ${track}`, 2100);
}
},
onSelectMusicTrack: (filename) => {
const track = musicPlayer.selectTrack(filename);
if (track) {
hud.showToast(`Playing · ${track}`, 2100);
}
},
onToggleFavoriteTrack: (filename) => {
const fav = musicPlayer.toggleFavorite(filename);
const title = filename.replace(/\.(mp3|ogg|m4a|wav)$/i, '').trim();
hud.showToast(
fav ? `Favorited "${title}" — plays 3× more often in shuffle.` : `Removed "${title}" from Favorites.`,
2200
);
return fav;
},
onToggleDislikeTrack: (filename) => {
const disliked = musicPlayer.toggleDislike(filename);
const title = filename.replace(/\.(mp3|ogg|m4a|wav)$/i, '').trim();
hud.showToast(
disliked ? `Skipped "${title}" — will not play in rotation.` : `Restored "${title}" to the Songbook rotation.`,
2200
);
return disliked;
},
onToggleMute: () => {
const next = !soundEngine.muted;
soundEngine.setMuted(next);
return next;
},
onTestSfx: () => {
soundEngine.playFoundationAscend(5, 2);
},
onReplaySound: (beat) => {
if (beat === 'actual') {
soundEngine.playFoulMissedMove();
} else if (beat === 'rewind') {
soundEngine.playRewindWhoosh();
} else if (beat === 'optimal') {
soundEngine.playFoundationAscend(7, 3);
}
},
onChangeOptions: (patch) => {
currentOptions = saveOptions({ ...currentOptions, ...patch });
musicPlayer.setVolume(currentOptions.musicVolume);
voicePlayer.setEnabled(currentOptions.voiceEnabled !== false);
voicePlayer.setVolume(currentOptions.voiceVolume ?? 0.9);
soundEngine.setVolume(currentOptions.sfxVolume);
soundEngine.setAmbienceEnabled(currentOptions.ambienceEnabled !== false);
soundEngine.setHapticsEnabled(currentOptions.hapticsEnabled !== false);
renderer.setOptions(currentOptions);
hud.setOptions(currentOptions);
if (patch.earlyMistakeCoach === false) {
hud.hideFoulCallout();
}
if (patch.suitTheme && state) {
hud.render(state, [], armedScroll);
}
},
onClearSavedRun: async () => {
autoCompleting = false;
await clearRunSnapshot();
state = null;
hud.lastState = null;
hud.setHasActiveRun(false);
hud.showToast('Saved run cleared.', 2000);
},
onDisableFoulWarnings: () => {
currentOptions = saveOptions({ ...currentOptions, earlyMistakeCoach: false });
hud.setOptions(currentOptions);
hud.hideFoulCallout();
if (state) hud.render(state, [], armedScroll);
hud.showToast('Foul warnings turned off. You can re-enable them anytime in Options.', 3400);
},
onResetMetaStats: async () => {
const fresh = await resetMetaStats();
metaStatsCache = fresh;
hud.setMetaStats(fresh);
hud.showToast('Chronicle stats & Deeds reset.', 2200);
},
onFactoryReset: async () => {
isFactoryResetting = true;
autoCompleting = false;
hud.setVictoryModalHold(false);
renderer.stopCascadeSpectacle(true);
state = null;
hud.lastState = null;
hud.setHasActiveRun(false);
await Promise.all([clearRunSnapshot(), resetMetaStats()]);
clearFunRunSnapshot();
markTutorialSeen(false);
markChamberTourSeen(false);
markFirstFoulSeen(false);
clearAllVariantTutorials();
clearAllGuidedGraduations();
try {
localStorage.removeItem('solutide_hide_ward_holds_notice_v1');
} catch {
}
currentOptions = saveOptions({
...currentOptions,
funMode: false,
modeSelected: false,
unlockAllModes: false,
guidedModes: { klondike: true, tripeaks: true, pyramid: true, freecell: true, spider: true, yukon: true },
});
musicPlayer.ensureEnabled();
window.location.reload();
},
onStartRunWithDeck: (deckId, customSeed, stakeId, activeTrials = []) =>
startFreshRun(deckId, customSeed, stakeId, null, 1, activeTrials),
onStartFunGame: (gameMode = 'klondike') => {
autoCompleting = false;
hud.setVictoryModalHold(false);
renderer.stopCascadeSpectacle(true);
const dealt = createFunModeDeal(gameMode);
hasEnteredGameplayOnce = true;
hud.setHasActiveRun(true);
applyTransition(dealt.state, dealt.events);
soundEngine.setAmbienceAct(1);
musicPlayer.playGameplayMusic();
},
onResumeFunGame: () => {
if (state && state.funMode && state.phase === 'playing') {
hasEnteredGameplayOnce = true;
hud.render(state, [], armedScroll);
renderer.setState(state, []);
musicPlayer.playGameplayMusic();
} else {
const dealt = createFunModeDeal(state?.gameMode || 'klondike');
hasEnteredGameplayOnce = true;
hud.setHasActiveRun(true);
applyTransition(dealt.state, dealt.events);
musicPlayer.playGameplayMusic();
}
},
onFunNewDeal: () => {
const mode = state?.gameMode || 'klondike';
autoCompleting = false;
hud.setVictoryModalHold(false);
renderer.stopCascadeSpectacle(true);
const dealt = createFunModeDeal(mode);
hasEnteredGameplayOnce = true;
hud.setHasActiveRun(true);
applyTransition(dealt.state, dealt.events);
musicPlayer.playGameplayMusic();
},
onSwitchPlayMode: async (toFunMode) => {
await switchPlayMode(Boolean(toFunMode));
},
onExportSaveFile: async () => {
const activeRunOverride = state && !state.funMode && hud.hasActiveRun ? state : undefined;
const funRunOverride = state && state.funMode && hud.hasActiveRun ? state : undefined;
const backup = await exportCompleteGameState({ activeRunOverride, funRunOverride });
const json = JSON.stringify(backup, null, 2);
const dateStamp = new Date().toISOString().slice(0, 10);
const filename = `solitary-warden-save-${dateStamp}.json`;
try {
const blob = new Blob([json], { type: 'application/json' });
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = filename;
document.body.appendChild(a);
a.click();
a.remove();
setTimeout(() => URL.revokeObjectURL(url), 4000);
hud.showToast(`Downloaded ${filename}. Transfer it to your other device and choose Import Save.`, 3600);
} catch {
const code = encodeSaveBackupCode(backup);
hud.openSaveTransferDialog('export_code', code);
}
},
onExportSaveCode: async () => {
const activeRunOverride = state && !state.funMode && hud.hasActiveRun ? state : undefined;
const funRunOverride = state && state.funMode && hud.hasActiveRun ? state : undefined;
const backup = await exportCompleteGameState({ activeRunOverride, funRunOverride });
const code = encodeSaveBackupCode(backup);
let copied = false;
try {
if (navigator.clipboard?.writeText) {
await navigator.clipboard.writeText(code);
copied = true;
}
} catch {
copied = false;
}
hud.el.optionsDialog?.close();
hud.openSaveTransferDialog('export_code', code);
if (copied) {
hud.showToast('Save code copied to clipboard! Paste it on your other device.', 3200);
}
},
onImportSaveBackup: async (rawText) => {
const res = await importCompleteGameState(rawText);
if (!res.ok) {
hud.showToast(res.error || 'Could not import that save.', 3800);
return false;
}
isFactoryResetting = true;
hud.showToast('Save restored! Reloading your game…', 2400);
setTimeout(() => {
window.location.reload();
}, 450);
return true;
},
onStartCampaign: () => {
if (state && hud.hasActiveRun) {
hasEnteredGameplayOnce = true;
if (state.phase === 'gameover') {
const res = retryCurrentChapter(state, metaStatsCache?.chamberLevels);
hud.closeHub();
applyTransition(res.state, res.events);
return;
}
hud.closeHub();
if (state.phase === 'playing') {
musicPlayer.setMood(Boolean(state.encounter?.isBoss));
maybePresentPendingMorwenLetter();
} else {
hud.render(state, [], armedScroll);
}
return;
}
const equippedDeck =
isDeckUnlocked(metaStatsCache?.selectedDeckId, metaStatsCache, Boolean(currentOptions?.unlockAllModes))
? metaStatsCache.selectedDeckId
: 'wayfarer';
startFreshRun(equippedDeck, null, 'oak');
},
onRetryChapter: () => {
if (!state) {
startFreshRun('wayfarer', null, 'oak');
return;
}
autoCompleting = false;
hud.setVictoryModalHold(false);
renderer.stopCascadeSpectacle(true);
const res = retryCurrentChapter(state, metaStatsCache?.chamberLevels);
hud.closeHub();
applyTransition(res.state, res.events);
},
onScrollClick: (slotIndex) => {
if (state.phase !== 'playing' || autoCompleting) return;
const scrollId = state.scrolls[slotIndex];
if (!scrollId) return;
const def = SCROLLS[scrollId];
const instantInTriPeaks = state.gameMode === 'tripeaks' && scrollId === 'scroll_of_anarchy';
if (!def.needsTarget || instantInTriPeaks) {
const res = useScroll(state, slotIndex, null);
if (res.used) applyTransition(res.state, res.events);
} else {
if (armedScroll && armedScroll.slotIndex === slotIndex) {
armedScroll = null;
} else {
armedScroll = { slotIndex, needsTarget: def.needsTarget };
soundEngine.playCardPickup();
}
renderer.setArmedScroll(armedScroll);
hud.render(state, [], armedScroll);
}
},
onCancelScroll: () => {
if (!armedScroll) return;
armedScroll = null;
renderer.setArmedScroll(null);
hud.render(state, [], null);
},
onTallyRound: () => {
autoCompleting = false;
const res = tallyAndEndRound(state);
applyTransition(res.state, res.events);
},
onAutoComplete: () => runAutoComplete(),
onCascadeReady: () => musicPlayer.preloadCascadeTrack(),
onOpenCrossroads: () => {
const res = openCrossroads(state);
applyTransition(res.state, res.events);
},
onChooseBoon: (boonId) => {
const res = chooseCrossroadsBoon(state, boonId);
if (res.chosen) {
applyTransition(res.state, res.events);
}
},
onOpenShop: () => {
const res = openShop(state);
applyTransition(res.state, res.events);
},
onBuyShopItem: (kind, idx) => {
const res = buyShopItem(state, kind, idx);
if (res.bought) {
applyTransition(res.state, res.events);
} else if (res.events.length) {
playAudioForEvents(res.events, state);
}
},
onResolveCasket: (cardId) => {
const res = resolveCasketChoice(state, cardId);
if (res.resolved) {
soundEngine.playScrollShimmer();
applyTransition(res.state, res.events);
}
},
onRerollShop: () => {
const res = rerollShop(state);
if (res.rerolled) {
applyTransition(res.state, res.events);
} else if (res.events.length) {
playAudioForEvents(res.events, state);
}
},
onSellRelic: (relicIdx) => {
const res = sellRelic(state, relicIdx);
if (res.events.length) {
applyTransition(res.state, res.events);
}
},
onNextRound: () => {
const res = advanceToNextRound(state, metaStatsCache?.chamberLevels || null);
applyTransition(res.state, res.events);
},
onResolveMidEvent: (optionId) => {
if (!state || state.phase !== 'playing' || !state.pendingMidEvent) return;
const res = resolveMidHandEvent(state, optionId);
if (res.resolved) {
applyTransition(res.state, res.events);
}
},
onMarkLetterSeen: async (letterId) => {
if (!letterId) return;
const updated = await updateMetaStats((m) => {
const prev = Array.isArray(m.seenLetters) ? m.seenLetters : [];
if (prev.includes(letterId)) return m;
return { ...m, seenLetters: [...prev, letterId] };
});
metaStatsCache = updated;
hud.setMetaStats(updated);
},
});
hud.setAssets(assets);
hud.setMetaStats(initialMeta);
hud.setOptions(currentOptions);
hud.setSfxMuted(soundEngine.muted);
await musicPlayer.init((musicState) => hud.setMusicState(musicState));
const renderer = new TableRenderer(canvas, assets, {
onDragStart: () => {
soundEngine.playCardPickup();
},
onDropCancelled: () => {
soundEngine.playCardPickup();
},
onBlocked: (reason) => {
soundEngine.playBlocked();
hud.showToast(reason, 2400);
},
onAnnounce: (msg) => {
hud.announce(msg);
},
onMove: (source, target) => {
if (autoCompleting) return;
const prevState = state;
const res = moveCards(prevState, source, target);
if (res.moved) {
handlePossibleMistake(prevState, res.state, { kind: 'move', source, target });
applyTransition(res.state, res.events, { source, target });
} else if (res.events.length) {
playAudioForEvents(res.events, state);
}
},
onSmartTap: (source, card, cards) => {
if (autoCompleting || !card) return false;
const prevState = state;
const target = findSmartMoveForSource(prevState, source);
if (target) {
const res = moveCards(prevState, source, target);
if (res.moved) {
handlePossibleMistake(prevState, res.state, { kind: 'move', source, target });
applyTransition(res.state, res.events, { source, target });
return true;
}
if (res.events.length) playAudioForEvents(res.events, state);
return false;
}
if (cards && cards.length === 1 && source.zone !== 'foundation') {
const fIdx = SUITS.indexOf(card.suit);
if (fIdx >= 0 && !canMoveToFoundation(card, fIdx, state)) {
const check = moveCards(state, source, { zone: 'foundation', index: fIdx });
if (check.events.length) {
playAudioForEvents(check.events, state);
return false;
}
}
}
soundEngine.playBlocked();
return false;
},
onStockClick: () => triggerStockDraw(),
onScrollTarget: (hit) => {
if (!armedScroll) return;
if (!hit) {
armedScroll = null;
renderer.setArmedScroll(null);
hud.render(state, [], null);
return;
}
const res = useScroll(state, armedScroll.slotIndex, hit);
if (res.used) {
applyTransition(res.state, res.events);
} else {
soundEngine.playBlocked();
hud.showToast('Click a valid glowing card for this Letter.', 1800);
}
},
onHoverCard: (card) => {
hud.setHoveredCard(card);
},
onSelectCard: (card, sourceMeta, autoFade = false) => {
hud.setSelectedCard(card, sourceMeta, autoFade);
},
onSingleTapFoundation: (source, card) => {
if (autoCompleting || !card) return false;
const fIdx = SUITS.indexOf(card.suit);
if (fIdx < 0) return false;
const prevState = state;
if (!canMoveToFoundation(card, fIdx, prevState)) {
const check = moveCards(prevState, source, { zone: 'foundation', index: fIdx });
if (check.events?.some((e) => e.type === 'BLOCKED')) {
playAudioForEvents(check.events, prevState);
}
return false;
}
const target = { zone: 'foundation', index: fIdx };
const res = moveCards(prevState, source, target);
if (res.moved) {
handlePossibleMistake(prevState, res.state, { kind: 'move', source, target });
applyTransition(res.state, res.events, { source, target });
return true;
}
if (res.events.length) playAudioForEvents(res.events, prevState);
return false;
},
onDoubleTapFoundation: (source, card) => {
if (autoCompleting || !card) return;
const fIdx = SUITS.indexOf(card.suit);
if (fIdx < 0) return;
const res = moveCards(state, source, { zone: 'foundation', index: fIdx });
if (res.moved) {
applyTransition(res.state, res.events);
} else if (res.events.length) {
playAudioForEvents(res.events, state);
}
},
});
renderer.setOptions(currentOptions);
const loadStandardStateIntoMemory = async () => {
const saved = await loadRunSnapshot();
if (saved && saved.payload && saved.payload.encounter) {
state = saved.payload;
hud.setHasActiveRun(true);
renderer.setState(state, []);
hud.render(state, [], null);
return { saved, hasRun: true };
}
const preview = createNewRun('wayfarer');
state = preview.state;
hud.setHasActiveRun(false);
renderer.setState(state, []);
hud.render(state, [], null);
if (saved?.migratedLegacyRun) {
hud.showToast('An older saved night could not be resumed. Your Chamber progress and Embers are safe.', 5200);
}
return { saved, hasRun: false };
};
const loadFunStateIntoMemory = () => {
const savedFun = loadFunRunSnapshot();
if (savedFun && savedFun.payload && Array.isArray(savedFun.payload.tableau)) {
state = savedFun.payload;
hud.setHasActiveRun(true);
renderer.setState(state, []);
hud.render(state, [], null);
const restoring = state;
loadFunUndoHistory(restoring)
.then((fullStack) => {
if (fullStack && state === restoring && fullStack.length > (state.undoStack || []).length) {
state.undoStack = fullStack;
hud.render(state, [], armedScroll);
}
})
.catch(() => {});
return { savedFun, hasRun: true };
}
const preview = createFunModeDeal('klondike');
state = preview.state;
hud.setHasActiveRun(false);
renderer.setState(state, []);
hud.render(state, [], null);
return { savedFun: null, hasRun: false };
};
const switchPlayMode = async (toFunMode) => {
autoCompleting = false;
hud.setVictoryModalHold(false);
renderer.stopCascadeSpectacle(true);
voicePlayer.stop();
if (state && hud.hasActiveRun) {
await persistRunSnapshot(state);
}
currentOptions = saveOptions({ ...currentOptions, funMode: Boolean(toFunMode), modeSelected: true });
hud.setOptions(currentOptions);
renderer.setOptions(currentOptions);
if (toFunMode) {
loadFunStateIntoMemory();
hud.openHub(false);
hud.showToast('Switched to Fun Mode — relaxed solitaire with unlimited Undo & redraws.', 2800);
} else {
const { hasRun } = await loadStandardStateIntoMemory();
const brandNewStandard = !hasSeenTutorial() && !hasRun;
hud.openHub(brandNewStandard);
hud.showToast('Switched to Standard Mode — welcome back to Greyveil Tower.', 2600);
}
};
let saved = null;
if (currentOptions.funMode) {
loadFunStateIntoMemory();
} else {
const loadedStd = await loadStandardStateIntoMemory();
saved = loadedStd.saved;
}
let splashActive = false;
const dismissSplash = async (chosenMode = null) => {
if (!splashActive) return;
splashActive = false;
if (splashEl) splashEl.classList.add('fade-out');
window.removeEventListener('keydown', onSplashKeyDown, true);
splashEnterBtn?.removeEventListener('click', onSplashStandardClick);
splashFunBtn?.removeEventListener('click', onSplashFunClick);
soundEngine.playCrossroadsChime();
if (currentOptions.ambienceEnabled !== false && !soundEngine.muted) {
soundEngine.startHearthAmbience();
}
const wantFun = chosenMode === 'fun' ? true : chosenMode === 'standard' ? false : Boolean(currentOptions.funMode);
if (wantFun !== Boolean(currentOptions.funMode) || !currentOptions.modeSelected) {
currentOptions = saveOptions({ ...currentOptions, funMode: wantFun, modeSelected: true });
hud.setOptions(currentOptions);
renderer.setOptions(currentOptions);
}
if (wantFun) {
loadFunStateIntoMemory();
hud.openHub(false, { deferTour: true, suppressHubMusic: true });
voicePlayer.unlock();
musicPlayer.playChamberTheme();
return;
}
if (state?.funMode) {
const loadedStd = await loadStandardStateIntoMemory();
const brandNewStd = !hasSeenTutorial() && !loadedStd.hasRun;
hud.openHub(brandNewStd, { deferTour: true, suppressHubMusic: true });
}
const isFreshPrologue = hud.introActive && hud.introMode === 'prologue' && hud.tutorialStep === 0;
const willSpeakOpeningLine =
isFreshPrologue && voicePlayer.enabled && !voicePlayer.muted && voicePlayer.hasClip('prologue_1');
if (willSpeakOpeningLine) {
musicPlayer.prepareDeferredMainTheme({ mode: 'ouldeon' });
voicePlayer.play('prologue_1');
} else {
if (isFreshPrologue) {
voicePlayer.play('prologue_1');
musicPlayer.playOuldeonTheme();
} else if (!hud.maybeOpenPendingChamberTour()) {
voicePlayer.unlock();
musicPlayer.playMainTheme();
}
}
};
const onSplashStandardClick = (e) => {
e.stopPropagation();
dismissSplash('standard');
};
const onSplashFunClick = (e) => {
e.stopPropagation();
dismissSplash('fun');
};
const onSplashKeyDown = (e) => {
if (!splashActive) return;
if (e.metaKey || e.ctrlKey || e.altKey) return;
if (['Shift', 'Control', 'Alt', 'Meta', 'Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
if (e.key === 'Enter' || e.key === ' ') {
const active = document.activeElement;
if (active === splashFunBtn) {
e.preventDefault();
dismissSplash('fun');
return;
}
if (active === splashEnterBtn) {
e.preventDefault();
dismissSplash('standard');
return;
}
}
e.preventDefault();
dismissSplash(currentOptions.funMode ? 'fun' : 'standard');
};
const showSplashScreen = () => {
if (!splashEl) return;
splashActive = true;
if (splashLoader) splashLoader.classList.add('hidden');
if (splashCtaWrap) splashCtaWrap.classList.remove('hidden');
if (splashEnterLabel) {
splashEnterLabel.textContent = 'STANDARD MODE';
}
if (splashFunLabel) {
splashFunLabel.textContent = 'FUN MODE';
}
if (splashEnterBtn && splashFunBtn) {
const highlightFun = Boolean(currentOptions.funMode);
splashEnterBtn.classList.toggle('is-preferred', !highlightFun && Boolean(currentOptions.modeSelected));
splashFunBtn.classList.toggle('is-preferred', highlightFun);
}
splashEl.classList.remove('fade-out');
setTimeout(() => {
if (!splashActive) return;
splashEnterBtn?.addEventListener('click', onSplashStandardClick);
splashFunBtn?.addEventListener('click', onSplashFunClick);
window.addEventListener('keydown', onSplashKeyDown, true);
}, 80);
};
const isBrandNewPlayer = !currentOptions.funMode && !hasSeenTutorial() && !hud.hasActiveRun;
const hasCompletedOrBankedWatch = Boolean(
saved?.payload?.roundsWon > 0 ||
saved?.payload?.pendingRetrySameNight ||
saved?.payload?.strengthenPasses > 0 ||
saved?.payload?.lastRoundSummary ||
(initialMeta?.totalEmbersEarned || 0) > 0 ||
(initialMeta?.totalRoundsWon || 0) > 0
);
hud.setChamberTourPending(!hasSeenChamberTour() && hasCompletedOrBankedWatch);
if (isBrandNewPlayer) {
hud.openHub(true, { deferTour: true, suppressHubMusic: true });
} else {
hud.openHub(false, { deferTour: true, suppressHubMusic: true });
}
showSplashScreen();
document.addEventListener('visibilitychange', () => {
if (isFactoryResetting) return;
if (
document.visibilityState === 'hidden' &&
state &&
hud.hasActiveRun &&
((state.movesMade || 0) > 0 || (state.roundNumber || 1) > 1 || state.phase !== 'playing')
) {
persistRunSnapshot(state);
}
if (document.visibilityState === 'hidden') flushFunUndoHistory();
});
window.addEventListener('pagehide', () => {
flushFunUndoHistory();
});
if ('serviceWorker' in navigator) {
const swBanner = document.getElementById('sw-update-banner');
const swReloadBtn = document.getElementById('btn-sw-reload');
const swDismissBtn = document.getElementById('btn-sw-dismiss');
let pendingWorker = null;
let userAcceptedReload = false;
const showUpdatePrompt = (worker) => {
if (!worker) return;
pendingWorker = worker;
swBanner?.classList.remove('hidden');
};
swReloadBtn?.addEventListener('click', () => {
userAcceptedReload = true;
swBanner?.classList.add('hidden');
if (pendingWorker) {
pendingWorker.postMessage({ type: 'SKIP_WAITING' });
} else {
window.location.reload();
}
});
swDismissBtn?.addEventListener('click', () => {
swBanner?.classList.add('hidden');
});
navigator.serviceWorker.addEventListener('controllerchange', () => {
if (userAcceptedReload) {
userAcceptedReload = false;
window.location.reload();
}
});
window.addEventListener('load', () => {
navigator.serviceWorker
.register('./sw.js', { updateViaCache: 'none' })
.then((reg) => {
if (reg.waiting && navigator.serviceWorker.controller) {
showUpdatePrompt(reg.waiting);
}
reg.addEventListener('updatefound', () => {
const installing = reg.installing;
if (!installing) return;
installing.addEventListener('statechange', () => {
if (installing.state === 'installed' && navigator.serviceWorker.controller) {
showUpdatePrompt(installing);
}
});
});
reg.update().catch(() => {});
})
.catch(() => {});
});
}
renderer.startLoop();
}
bootstrap();
