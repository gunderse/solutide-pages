import { scheduleTopRailFit, installTopRailFit } from './topRailFit.js?v=0.99.6';
import {
canUseFullscreen,
isStandaloneApp,
isFullscreen,
prefersFullscreen,
setFullscreenPreference,
installFullscreen,
} from './fullscreen.js?v=0.99.6';
import {
SUITS,
SUIT_META,
SUIT_THEMES,
SUIT_THEME_LIST,
getSuitDisplayMeta,
resolveSuitTheme,
RANK_LABELS,
STARTER_DECKS,
STARTER_DECK_LIST,
ROYAL_STAKES,
ROYAL_STAKE_LIST,
ROYAL_TRIALS,
ROYAL_TRIAL_LIST,
getTrialsEmberBonusPct,
CAMPAIGN_FINAL_ROUND,
RELICS,
RELIC_LIST,
RELIC_GUILDS,
RELIC_GUILD_LIST,
SCROLLS,
SCROLL_LIST,
TAVERN_PERILS,
BOSS_DECREES,
ENCHANTMENTS,
WAX_SEALS,
GUILD_UPGRADES,
GUILD_UPGRADE_LIST,
CROSSROADS_BOONS,
CHRONICLE_DEEDS,
CHAMBER_UPGRADE_LIST,
getChamberUpgradeArt,
getChamberUpgradeTitle,
getChamberRankInfo,
CAMPAIGN_CHAPTERS,
OULDEON_VICTORY_LINES,
OULDEON_DEFEAT_LINES,
pickOuldeonLine,
EXPEDITION_UNLOCK_RULES,
SOLITAIRE_VARIANTS,
SOLITAIRE_VARIANT_LIST,
getRelicDescriptionForMode,
getScrollDescriptionForMode,
getMidEventForMode,
getNarratorPortrait,
MID_HAND_EVENTS,
MORWEN_LETTERS,
GALLERY_OF_QUEENS,
getUnlockedGalleryFrameSet,
EPILOGUE_STEPS,
isEpilogueUnlocked,
WITHER_INTRO_TEXT,
getNightSystemVisibility,
MAX_RELICS,
MAX_SCROLLS,
} from '../engine/constants.js?v=0.99.6';
import {
canAutoComplete,
getNextEncounterPreview,
getMaxRelics,
getMaxScrolls,
getGuildRelicCounts,
getActiveGuildSynergies,
getFreeCellCapacity,
getAnyColorColumns,
hasRelic,
calculateRunEmbers,
buildRunChronicleText,
getCandlesForAttempt,
isVariantEndlessUnlocked,
isDeckUnlocked,
VARIANT_ENDLESS_BOSS_ROUND,
DAILY_ENDLESS_EMBER_CAP,
VARIANT_ENDLESS_MASTERY_DEPTH,
VARIANT_ENDLESS_MASTERY_BONUS,
} from '../engine/gameEngine.js?v=0.99.6';
import { analyzeCouldHaveWon } from '../engine/mistakeAnalyzer.js?v=0.99.6';
import { ReplayTheater } from '../renderer/replayTheater.js?v=0.99.6';
import { getDailySeedCode, normalizeSeedCode, isFutureDailySeedCode } from '../engine/rng.js?v=0.99.6';
import { APP_VERSION_LABEL, GAME_TITLE, GAME_SUBTITLE } from '../version.js?v=0.99.6';
import { formatTrackTitle, getTrackCategory } from '../audio/musicPlayer.js?v=0.99.6';
import { iconSvg, emberMedallionHtml } from './icons.js?v=0.99.6';
import { renderItemArtHtml, renderItemGlyphSvg } from './itemArt.js?v=0.99.6';
import { voicePlayer } from '../audio/voicePlayer.js?v=0.99.6';
import { syncWellonLibraryChronicle, parseAndValidateSaveBackup } from '../storage/saveManager.js?v=0.99.6';
import { extractBonusBadges, renderScannableCopy, renderMiniDemoHtml } from './badgeSystem.js?v=0.99.6';
const SCROLL_SHORT_LABELS = {
scroll_of_dawn: 'Dawn',
alchemists_wax: 'Smudge',
artisans_leaf: 'Glass',
scroll_of_midas: 'Gild',
royal_pardon: 'Candle',
sands_of_return: 'Turn',
scroll_of_fortune: 'Draft',
scroll_of_anarchy: 'Loose',
scroll_of_pendulum: 'Two-Way',
scroll_of_keystone: 'Corner',
};
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII'];
export class HudController {
constructor(actions) {
this.actions = actions;
this.armedScrollSlot = null;
this.toastTimer = null;
this.overlayMode = null;
this.chronicleTab = 'deck';
this.selectedStakeId = 'oak';
this.lastState = null;
this.metaStats = null;
this.displayedScore = 0;
this.scoreAnimRaf = null;
this.musicState = {
enabled: true,
playing: false,
autoplayBlocked: false,
lastError: '',
trackName: '',
trackFilename: '',
tracks: [],
favorites: [],
trackCount: 0,
};
this.jukeboxFilter = 'all';
this.chapterBannerTimer = null;
this.sfxMuted = false;
this.options = {
musicVolume: 0.35,
sfxVolume: 0.85,
singleTapSmartMove: false,
earlyMistakeCoach: true,
animationSpeed: 'normal',
suitTheme: 'auto',
unlockAllModes: false,
};
this.tooltipAnchor = null;
this.foulCalloutTimer = null;
this.selectedCardTimer = null;
this.selectedCardInfo = null;
this.holdVictoryModal = false;
this.assets = null;
this.replayTheater = null;
this.replayMistakes = [];
this.replayIndex = 0;
this.replaySpeedIdx = 0;
this.introMode = 'prologue';
this.introActive = false;
this.tutorialStep = 0;
this.tutorialLaunchFirstDeal = false;
this.variantTutorialId = 'tripeaks';
this.variantTutorialStep = 0;
this.guidedGraduatedNotice = null;
this.chamberTourPending = false;
this.chamberTourStep = 0;
this.hubOpen = false;
this.hasActiveRun = false;
this.openedOverlayFromHub = false;
this._resetRunArmed = false;
this._resetMetaArmed = false;
this.el = {
roundBadge: document.getElementById('round-badge'),
variantTag: document.getElementById('variant-tag'),
bossTag: document.getElementById('boss-tag'),
encounterTitle: document.getElementById('encounter-title'),
decreeLine: document.getElementById('decree-line'),
ledgerPanel: document.getElementById('ledger-panel'),
ledgerLabel: document.getElementById('ledger-label'),
scoreValue: document.getElementById('score-value'),
targetValue: document.getElementById('target-value'),
tributeBarFill: document.getElementById('tribute-bar-fill'),
multPill: document.getElementById('mult-pill'),
multValue: document.getElementById('mult-value'),
streakBadge: document.getElementById('streak-badge'),
goldPill: document.getElementById('gold-pill'),
goldValue: document.getElementById('gold-value'),
relicCount: document.getElementById('relic-count'),
relicShelfWrap: document.getElementById('relic-shelf-wrap'),
relicShelf: document.getElementById('relic-shelf'),
saveIndicator: document.getElementById('save-indicator'),
btnHint: document.getElementById('btn-hint'),
btnRewind: document.getElementById('btn-rewind'),
btnRewindLabel: document.getElementById('btn-rewind-label'),
rewindBadge: document.getElementById('rewind-badge'),
btnUpgrades: document.getElementById('btn-upgrades'),
upgradesBadge: document.getElementById('upgrades-badge'),
btnDeck: document.getElementById('btn-deck'),
btnFunNewDeal: document.getElementById('btn-fun-new-deal'),
btnFunRules: document.getElementById('btn-fun-rules'),
funMovesPill: document.getElementById('fun-moves-pill'),
btnMusic: document.getElementById('btn-music'),
btnMute: document.getElementById('btn-mute'),
btnOptions: document.getElementById('btn-options'),
btnHub: document.getElementById('btn-hub'),
btnHubLabel: document.getElementById('btn-hub-label'),
funHubPanel: document.getElementById('fun-hub-panel'),
funHubResume: document.getElementById('fun-hub-resume'),
funHubResumeTitle: document.getElementById('fun-hub-resume-title'),
funHubResumeMeta: document.getElementById('fun-hub-resume-meta'),
btnFunResumePlay: document.getElementById('btn-fun-resume-play'),
funGamesGrid: document.getElementById('fun-games-grid'),
btnFunSwitchStandard: document.getElementById('btn-fun-switch-standard'),
btnFunHubOptions: document.getElementById('btn-fun-hub-options'),
ruleBendersBar: document.getElementById('rule-benders-bar'),
chapterLoreBanner: document.getElementById('chapter-lore-banner'),
firstDealWhisper: document.getElementById('first-deal-whisper'),
toastBanner: document.getElementById('toast-banner'),
a11yAnnouncer: document.getElementById('a11y-announcer'),
visitorArrivalToast: document.getElementById('visitor-arrival-toast'),
foulCallout: document.getElementById('foul-callout'),
btnMidEvent: document.getElementById('btn-mid-event'),
midBuffPill: document.getElementById('mid-buff-pill'),
starOmenPill: document.getElementById('star-omen-pill'),
bountyPill: document.getElementById('bounty-pill'),
btnFunUndo: document.getElementById('btn-fun-undo'),
btnSlipDraw: document.getElementById('btn-slip-draw'),
btnMissedLog: document.getElementById('btn-missed-log'),
chamberUpgradeBurst: document.getElementById('chamber-upgrade-burst'),
cardInspector: document.getElementById('card-inspector'),
scrollTargetBanner: document.getElementById('scroll-target-banner'),
scrollTargetText: document.getElementById('scroll-target-text'),
btnCancelScroll: document.getElementById('btn-cancel-scroll'),
stalemateBanner: document.getElementById('stalemate-banner'),
btnTallyStalled: document.getElementById('btn-tally-stalled'),
btnAutoComplete: document.getElementById('btn-auto-complete'),
btnClaimVictory: document.getElementById('btn-claim-victory'),
btnEndDeal: document.getElementById('btn-end-deal'),
scrollPouchWrap: document.getElementById('scroll-pouch-wrap'),
scrollPouch: document.getElementById('scroll-pouch'),
btnPouchDrawerToggle: document.getElementById('btn-pouch-drawer-toggle'),
btnPouchDrawerClose: document.getElementById('btn-pouch-drawer-close'),
pouchDrawerCount: document.getElementById('pouch-drawer-count'),
tooltip: document.getElementById('tooltip'),
modalBackdrop: document.getElementById('modal-backdrop'),
modalCard: document.getElementById('modal-card'),
confirmDialog: document.getElementById('confirm-dialog'),
confirmDialogTitle: document.getElementById('confirm-dialog-title'),
confirmDialogBody: document.getElementById('confirm-dialog-body'),
confirmDialogCancel: document.getElementById('confirm-dialog-cancel'),
confirmDialogOk: document.getElementById('confirm-dialog-ok'),
wardHoldsDialog: document.getElementById('ward-holds-dialog'),
wardHoldsDialogBody: document.getElementById('ward-holds-dialog-body'),
wardHoldsDontShow: document.getElementById('ward-holds-dont-show'),
casketPickerDialog: document.getElementById('casket-picker-dialog'),
casketPickerEyebrow: document.getElementById('casket-picker-eyebrow'),
casketPickerTitle: document.getElementById('casket-picker-title'),
casketPickerDesc: document.getElementById('casket-picker-desc'),
casketPickerCards: document.getElementById('casket-picker-cards'),
casketPickerSkip: document.getElementById('casket-picker-skip'),
optionsDialog: document.getElementById('options-dialog'),
optModeStandard: document.getElementById('opt-mode-standard'),
optModeFun: document.getElementById('opt-mode-fun'),
optExportFile: document.getElementById('opt-export-file'),
optExportCode: document.getElementById('opt-export-code'),
optOpenImport: document.getElementById('opt-open-import'),
saveTransferDialog: document.getElementById('save-transfer-dialog'),
saveTransferEyebrow: document.getElementById('save-transfer-eyebrow'),
saveTransferTitle: document.getElementById('save-transfer-title'),
saveTransferSubtitle: document.getElementById('save-transfer-subtitle'),
saveTransferImportControls: document.getElementById('save-transfer-import-controls'),
btnSaveChooseFile: document.getElementById('btn-save-choose-file'),
saveFileName: document.getElementById('save-file-name'),
saveImportFileInput: document.getElementById('save-import-file-input'),
saveTransferTextarea: document.getElementById('save-transfer-textarea'),
saveTransferError: document.getElementById('save-transfer-error'),
saveTransferPreview: document.getElementById('save-transfer-preview'),
btnSaveTransferCancel: document.getElementById('btn-save-transfer-cancel'),
btnSaveTransferCopy: document.getElementById('btn-save-transfer-copy'),
btnSaveTransferApply: document.getElementById('btn-save-transfer-apply'),
optMusicEnabled: document.getElementById('opt-music-enabled'),
optMusicVolume: document.getElementById('opt-music-volume'),
optMusicVolLabel: document.getElementById('opt-music-vol-label'),
optTrackSelect: document.getElementById('opt-track-select'),
optTrackNext: document.getElementById('opt-track-next'),
optOpenJukebox: document.getElementById('opt-open-jukebox'),
optSfxEnabled: document.getElementById('opt-sfx-enabled'),
optSfxVolume: document.getElementById('opt-sfx-volume'),
optSfxVolLabel: document.getElementById('opt-sfx-vol-label'),
optSfxTest: document.getElementById('opt-sfx-test'),
optVoiceEnabled: document.getElementById('opt-voice-enabled'),
optVoiceVolume: document.getElementById('opt-voice-volume'),
optVoiceVolLabel: document.getElementById('opt-voice-vol-label'),
optAmbience: document.getElementById('opt-ambience'),
optHaptics: document.getElementById('opt-haptics'),
optFullscreen: document.getElementById('opt-fullscreen'),
optFullscreenRow: document.getElementById('opt-fullscreen-row'),
optSmartTap: document.getElementById('opt-smart-tap'),
optMistakeCoach: document.getElementById('opt-mistake-coach'),
optGuidedKlondike: document.getElementById('opt-guided-klondike'),
optGuidedTripeaks: document.getElementById('opt-guided-tripeaks'),
optGuidedPyramid: document.getElementById('opt-guided-pyramid'),
optGuidedFreecell: document.getElementById('opt-guided-freecell'),
optGuidedSpider: document.getElementById('opt-guided-spider'),
optGuidedYukon: document.getElementById('opt-guided-yukon'),
optSuitTheme: document.getElementById('opt-suit-theme'),
optAnimSpeed: document.getElementById('opt-anim-speed'),
optUnlockAll: document.getElementById('opt-unlock-all'),
optReplayTutorial: document.getElementById('opt-replay-tutorial'),
optReplayEpilogue: document.getElementById('opt-replay-epilogue'),
optReplayTour: document.getElementById('opt-replay-tour'),
optTripeaksGuide: document.getElementById('opt-tripeaks-guide'),
optPlayTripeaks: document.getElementById('opt-play-tripeaks'),
optPyramidGuide: document.getElementById('opt-pyramid-guide'),
optPlayPyramid: document.getElementById('opt-play-pyramid'),
optFreecellGuide: document.getElementById('opt-freecell-guide'),
optPlayFreecell: document.getElementById('opt-play-freecell'),
optSpiderGuide: document.getElementById('opt-spider-guide'),
optPlaySpider: document.getElementById('opt-play-spider'),
optYukonGuide: document.getElementById('opt-yukon-guide'),
optPlayYukon: document.getElementById('opt-play-yukon'),
variantTutorialDialog: document.getElementById('variant-tutorial-dialog'),
vtutPortrait: document.getElementById('vtut-portrait'),
vtutEyebrow: document.getElementById('vtut-eyebrow'),
vtutTitle: document.getElementById('vtut-title'),
vtutSubtitle: document.getElementById('vtut-subtitle'),
vtutStage: document.getElementById('vtut-stage'),
vtutDots: document.getElementById('vtut-dots'),
btnVtutSkip: document.getElementById('btn-vtut-skip'),
btnVtutPrev: document.getElementById('btn-vtut-prev'),
btnVtutNext: document.getElementById('btn-vtut-next'),
optResetRun: document.getElementById('opt-reset-run'),
optResetMeta: document.getElementById('opt-reset-meta'),
optFactoryReset: document.getElementById('opt-factory-reset'),
missedLogDialog: document.getElementById('missed-log-dialog'),
missedLogBody: document.getElementById('missed-log-body'),
midEventDialog: document.getElementById('mid-event-dialog'),
midEventIcon: document.getElementById('mid-event-icon'),
midEventEyebrow: document.getElementById('mid-event-eyebrow'),
midEventTitle: document.getElementById('mid-event-title'),
midEventPrompt: document.getElementById('mid-event-prompt'),
midEventChoices: document.getElementById('mid-event-choices'),
midEventReply: document.getElementById('mid-event-reply'),
midEventFooter: document.getElementById('mid-event-footer'),
midEventDeclineBtn: document.getElementById('mid-event-decline-btn'),
jukeboxDialog: document.getElementById('jukebox-dialog'),
jukeboxDisc: document.getElementById('jukebox-disc'),
jukeboxCountBadge: document.getElementById('jukebox-count-badge'),
jukeboxStatusPill: document.getElementById('jukebox-status-pill'),
jukeboxNowTitle: document.getElementById('jukebox-now-title'),
jukeboxErrorLine: document.getElementById('jukebox-error-line'),
btnJbNowHeart: document.getElementById('btn-jb-now-heart'),
btnJbNowDislike: document.getElementById('btn-jb-now-dislike'),
btnJbPrev: document.getElementById('btn-jb-prev'),
btnJbPlay: document.getElementById('btn-jb-play'),
btnJbNext: document.getElementById('btn-jb-next'),
jukeboxFilters: document.getElementById('jukebox-filters'),
jukeboxList: document.getElementById('jukebox-list'),
chamberDialog: document.getElementById('chamber-dialog'),
decksDialog: document.getElementById('decks-dialog'),
hubDecksGallery: document.getElementById('hub-decks-gallery'),
decksDlgEmbersVal: document.getElementById('decks-dlg-embers-val'),
decksUnlockedBadge: document.getElementById('decks-unlocked-badge'),
lettersDialog: document.getElementById('letters-dialog'),
lettersList: document.getElementById('letters-list'),
lettersCountBadge: document.getElementById('letters-count-badge'),
galleryDialog: document.getElementById('gallery-dialog'),
galleryGrid: document.getElementById('gallery-grid'),
galleryCountBadge: document.getElementById('gallery-count-badge'),
letterCardDialog: document.getElementById('letter-card-dialog'),
letterCardEyebrow: document.getElementById('letter-card-eyebrow'),
letterCardTitle: document.getElementById('letter-card-title'),
letterCardBody: document.getElementById('letter-card-body'),
chamberDlgRank: document.getElementById('chamber-dlg-rank'),
chamberDlgEmbersVal: document.getElementById('chamber-dlg-embers-val'),
expeditionsDialog: document.getElementById('expeditions-dialog'),
expeditionsBody: document.getElementById('expeditions-body'),
upgradesDialog: document.getElementById('upgrades-dialog'),
upgradesDialogEyebrow: document.getElementById('upgrades-dialog-eyebrow'),
upgradesDialogSubtitle: document.getElementById('upgrades-dialog-subtitle'),
upgradesDialogBody: document.getElementById('upgrades-dialog-body'),
replayDialog: document.getElementById('replay-dialog'),
replayEyebrow: document.getElementById('replay-eyebrow'),
replayVerdictStamp: document.getElementById('replay-verdict-stamp'),
replaySummaryStrip: document.getElementById('replay-summary-strip'),
replayPhasePill: document.getElementById('replay-phase-pill'),
replayTurnCounter: document.getElementById('replay-turn-counter'),
replayCanvas: document.getElementById('replay-canvas'),
replayProgressFill: document.getElementById('replay-progress-fill'),
replayComparison: document.getElementById('replay-comparison'),
replayFilmstrip: document.getElementById('replay-filmstrip'),
btnReplayPrev: document.getElementById('btn-replay-prev'),
btnReplayPlay: document.getElementById('btn-replay-play'),
btnReplayNext: document.getElementById('btn-replay-next'),
btnReplaySpeed: document.getElementById('btn-replay-speed'),
btnReplayRetrySeed: document.getElementById('btn-replay-retry-seed'),
btnReplayClose: document.getElementById('btn-replay-close'),
btnHubGuide: document.getElementById('btn-hub-guide'),
hubScreen: document.getElementById('hub-screen'),
chamberLivingProps: document.getElementById('chamber-living-props'),
chamberRoomHotspots: document.getElementById('chamber-room-hotspots'),
chamberRoomHint: document.getElementById('chamber-room-hint'),
chamberRankTitle: document.getElementById('chamber-rank-title'),
hubEmbersValue: document.getElementById('hub-embers-value'),
hubEmberDot: document.getElementById('hub-ember-dot'),
chamberLevelBadge: document.getElementById('chamber-level-badge'),
hubChamberGallery: document.getElementById('hub-chamber-gallery'),
hubActBadge: document.getElementById('hub-act-badge'),
hubChapterCount: document.getElementById('hub-chapter-count'),
hubChapterTrack: document.getElementById('hub-chapter-track'),
hubChapterTitle: document.getElementById('hub-chapter-title'),
hubChapterLore: document.getElementById('hub-chapter-lore'),
hubResumeCard: document.getElementById('hub-resume-card'),
hubResumeEyebrow: document.getElementById('hub-resume-eyebrow'),
hubResumeTitle: document.getElementById('hub-resume-title'),
hubResumeMeta: document.getElementById('hub-resume-meta'),
btnHubRestartCampaign: document.getElementById('btn-hub-restart-campaign'),
btnHubPlayCampaign: document.getElementById('btn-hub-play-campaign'),
hubPlayCtaTitle: document.getElementById('hub-play-cta-title'),
hubPlayCtaSub: document.getElementById('hub-play-cta-sub'),
btnHubEmbers: document.getElementById('btn-hub-embers'),
btnHubChamber: document.getElementById('btn-hub-chamber'),
btnHubLetters: document.getElementById('btn-hub-letters'),
hubLettersSub: document.getElementById('hub-letters-sub'),
btnHubGallery: document.getElementById('btn-hub-gallery'),
hubGallerySub: document.getElementById('hub-gallery-sub'),
hubChamberTabSub: document.getElementById('hub-chamber-tab-sub'),
hubChamberDot: document.getElementById('hub-chamber-dot'),
btnHubExpeditions: document.getElementById('btn-hub-expeditions'),
hubExpeditionsSub: document.getElementById('hub-expeditions-sub'),
btnHubJukeboxTop: document.getElementById('btn-hub-jukebox-top'),
btnHubJukebox: document.getElementById('btn-hub-jukebox'),
hubJukeboxSub: document.getElementById('hub-jukebox-sub'),
btnHubDecks: document.getElementById('btn-hub-decks'),
hubDecksSub: document.getElementById('hub-decks-sub'),
hubDecksDot: document.getElementById('hub-decks-dot'),
btnHubDeeds: document.getElementById('btn-hub-deeds'),
hubDeedsSub: document.getElementById('hub-deeds-sub'),
btnHubOptions: document.getElementById('btn-hub-options'),
hubStatsStrip: document.getElementById('hub-stats-strip'),
hubMusicNow: document.getElementById('hub-music-now'),
chamberIntroStage: document.getElementById('chamber-intro-stage'),
introEyebrow: document.getElementById('intro-eyebrow'),
introBody: document.getElementById('intro-body'),
introDots: document.getElementById('intro-dots'),
btnIntroSkip: document.getElementById('btn-intro-skip'),
btnIntroPrev: document.getElementById('btn-intro-prev'),
btnIntroSecondary: document.getElementById('btn-intro-secondary'),
btnIntroNext: document.getElementById('btn-intro-next'),
chamberTourOverlay: document.getElementById('chamber-tour-overlay'),
tourEyebrow: document.getElementById('tour-eyebrow'),
tourTitle: document.getElementById('tour-title'),
tourEmbersPill: document.getElementById('tour-embers-pill'),
tourText: document.getElementById('tour-text'),
btnTourListen: document.getElementById('btn-tour-listen'),
btnTourSkip: document.getElementById('btn-tour-skip'),
btnTourPrev: document.getElementById('btn-tour-prev'),
btnTourNext: document.getElementById('btn-tour-next'),
};
this._deferredBannerVoice = null;
this._lastModalVoiceKey = null;
this._pouchDrawerOpen = false;
this._pouchCollapseTimer = null;
this._lastPouchCount = 0;
this.applyVersionBadges();
this.hydrateStaticIcons();
this.bindControls();
this.installClosedByFallback();
}
installClosedByFallback() {
if (typeof window === 'undefined' || typeof HTMLDialogElement === 'undefined') return;
if ('closedBy' in HTMLDialogElement.prototype) return;
const isOutside = (e, dialog) => {
const r = dialog.getBoundingClientRect();
return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
};
document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
let pressedOutside = false;
dialog.addEventListener('pointerdown', (e) => {
if (!dialog.open) return;
pressedOutside = isOutside(e, dialog);
});
dialog.addEventListener('pointerup', (e) => {
if (!dialog.open) return;
if (pressedOutside && isOutside(e, dialog)) {
dialog.close();
}
pressedOutside = false;
});
});
}
isSmallPouchViewport() {
if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
return window.matchMedia('(max-width: 768px), (max-height: 520px)').matches;
}
setPouchDrawerOpen(open, { autoCollapseMs = 0 } = {}) {
const wrap = this.el.scrollPouchWrap;
if (!wrap) return;
clearTimeout(this._pouchCollapseTimer);
this._pouchCollapseTimer = null;
this._pouchDrawerOpen = Boolean(open);
wrap.classList.toggle('pouch-open', this._pouchDrawerOpen);
wrap.classList.toggle('pouch-collapsed', !this._pouchDrawerOpen);
if (this.el.btnPouchDrawerToggle) {
this.el.btnPouchDrawerToggle.setAttribute('aria-expanded', String(this._pouchDrawerOpen));
this.el.btnPouchDrawerToggle.setAttribute(
'aria-label',
this._pouchDrawerOpen ? 'Collapse Letter Pouch' : 'Open Letter Pouch'
);
}
if (this._pouchDrawerOpen && autoCollapseMs > 0) {
this._pouchCollapseTimer = setTimeout(() => {
if (this.isSmallPouchViewport()) {
this.setPouchDrawerOpen(false);
}
}, autoCollapseMs);
}
}
onRoundDealtMobilePouch(state) {
if (!this.isSmallPouchViewport()) return;
const vis = getNightSystemVisibility(state);
if (!vis.showLetterPouch) return;
this.setPouchDrawerOpen(false);
}
hydrateStaticIcons() {
document.querySelectorAll('[data-icon]').forEach((el) => {
el.innerHTML = iconSvg(el.dataset.icon);
});
}
applyVersionBadges() {
document.querySelectorAll('.js-app-version').forEach((el) => {
el.textContent = APP_VERSION_LABEL;
});
}
getActiveSuitTheme(state = this.lastState) {
return resolveSuitTheme(this.options.suitTheme || 'auto', state?.starterDeckId || 'wayfarer');
}
setOptions(options) {
this.options = { ...this.options, ...options };
if (typeof document !== 'undefined' && document.body) {
document.body.classList.toggle('fun-mode', Boolean(this.options.funMode));
}
this.syncOptionsDialogValues();
if (this.hubOpen) this.renderHub();
}
setAssets(assets) {
this.assets = assets;
}
setVictoryModalHold(flag) {
this.holdVictoryModal = Boolean(flag);
if (!this.holdVictoryModal && this.lastState && this.lastState.phase === 'victory_summary') {
this.renderVictoryModal(this.lastState);
}
}
nudgeRewindButton() {
const btn = this.el.btnRewind;
if (!btn) return;
btn.classList.remove('rewind-nudge');
void btn.offsetWidth;
btn.classList.add('rewind-nudge');
clearTimeout(this._rewindNudgeTimer);
this._rewindNudgeTimer = setTimeout(() => {
btn.classList.remove('rewind-nudge');
}, 1750);
}
setHasActiveRun(flag) {
this.hasActiveRun = Boolean(flag);
if (this.hubOpen) this.renderHub();
}
setChamberTourPending(flag) {
this.chamberTourPending = Boolean(flag);
}
openHub(startIntroSequence = false, opts = {}) {
const deferTour = Boolean(opts?.deferTour);
const suppressHubMusic = Boolean(opts?.suppressHubMusic);
this.hideTooltip();
this.hideFoulCallout();
this._lastModalVoiceKey = null;
this._deferredBannerVoice = null;
voicePlayer.stop();
this.hubOpen = true;
this.overlayMode = null;
const isFun = Boolean(this.options?.funMode);
this.introActive = !isFun && Boolean(startIntroSequence);
if (this.introActive) {
this.introMode = 'prologue';
this.tutorialStep = 0;
this.tutorialLaunchFirstDeal = true;
}
document.body.classList.remove('ease-in-mode');
this.el.modalBackdrop.classList.add('hidden');
this.renderHub();
this.el.hubScreen?.classList.remove('hidden');
if (this.introActive) {
this.el.chamberIntroStage?.classList.remove('hidden');
this.renderTutorialStep();
} else {
this.el.chamberIntroStage?.classList.add('hidden');
}
if (!suppressHubMusic) {
this.actions.onEnterHub?.({ introActive: this.introActive });
}
if (!isFun && !deferTour && !this.introActive && this.chamberTourPending) {
this.openChamberTour(0);
}
}
maybeOpenPendingChamberTour() {
if (this.hubOpen && !this.introActive && this.chamberTourPending) {
this.openChamberTour(0);
return true;
}
return false;
}
closeHub() {
this._lastModalVoiceKey = null;
this._deferredBannerVoice = null;
voicePlayer.stop();
this.hubOpen = false;
this.introActive = false;
this.el.chamberIntroStage?.classList.add('hidden');
this.closeChamberTour(false);
this.el.hubScreen?.classList.add('hidden');
}
clearTourSpotlights() {
document.querySelectorAll('.tour-spotlight').forEach((el) => el.classList.remove('tour-spotlight'));
}
openChamberTour(stepIndex = 0) {
if (!this.el.chamberTourOverlay) return;
this.chamberTourStep = Math.max(0, Math.min(3, stepIndex));
this.el.chamberTourOverlay.classList.remove('hidden');
this.actions.onChamberTourOpened?.();
this.renderChamberTourStep();
}
closeChamberTour(markComplete = true) {
voicePlayer.stop();
this.clearTourSpotlights();
this.el.chamberTourOverlay?.classList.add('hidden');
if (markComplete) {
this.chamberTourPending = false;
this.actions.onChamberTourFinished?.();
}
}
renderChamberTourStep() {
const embers = Number(this.metaStats?.hearthEmbers || 0);
const hasEmbers = embers > 0;
const steps = [
{
title: "The Warden's Chamber",
voiceId: 'tour_1',
text: "Her first watch is done. This cold stone room is hers now — sparse at the start, with the Warden's Candelabra burning upon the mantel.",
spotlightSelectors: ['.aaa-brand-plaque', '[data-room-furnishing="sovereign_candelabra"]'],
},
{
title: 'Hearth Embers & Her Things',
voiceId: hasEmbers ? 'tour_2_earned' : 'tour_2',
embersPill: hasEmbers
? `✦ ${embers} Hearth Ember${embers === 1 ? '' : 's'} ready to spend`
: '',
text: hasEmbers
? 'Hearth Embers have arrived from holding the ward. Spend them on the Chamber Hearth, the Candelabra, or her other things to warm the room and strengthen every vigil to come.'
: 'Each night the ward holds, Hearth Embers arrive. Spend them here to furnish her tower room — extra Vigil Candles, more half-marks, a brass telescope, and letters from the Reach.',
spotlightSelectors: ['#btn-hub-embers', '#chamber-room-hotspots'],
},
{
title: 'The Oak Table',
voiceId: 'tour_3',
text: 'Six Acts of nights wait upon the oak. Meet the Ward Strength mark to bank your spoils and grow stronger; clear the full board to win the night and advance.',
spotlightSelectors: ['.table-charter-scroll'],
},
{
title: "The Warden's Songbook",
voiceId: 'tour_4',
text: "Open The Warden's Songbook anytime from the Chamber or Options to hear the ballads and mark favorites. More furnishings and side vigils open as the nights lengthen.",
spotlightSelectors: ['#btn-hub-jukebox-top', '#btn-hub-chamber'],
},
];
const step = steps[this.chamberTourStep] || steps[0];
this.clearTourSpotlights();
step.spotlightSelectors.forEach((sel) => {
document.querySelectorAll(sel).forEach((el) => el.classList.add('tour-spotlight'));
});
if (this.el.tourEyebrow) {
this.el.tourEyebrow.textContent = `OULDEON · STEP ${this.chamberTourStep + 1} OF ${steps.length}`;
}
if (this.el.tourTitle) this.el.tourTitle.textContent = step.title;
if (this.el.tourEmbersPill) {
if (step.embersPill) {
this.el.tourEmbersPill.textContent = step.embersPill;
this.el.tourEmbersPill.classList.remove('hidden');
} else {
this.el.tourEmbersPill.textContent = '';
this.el.tourEmbersPill.classList.add('hidden');
}
}
if (this.el.tourText) this.el.tourText.textContent = step.text;
if (this.el.btnTourListen) {
const hasClip = Boolean(step.voiceId && voicePlayer.hasClip(step.voiceId));
this.el.btnTourListen.dataset.voiceId = step.voiceId || '';
this.el.btnTourListen.classList.toggle('hidden', !hasClip);
}
if (this.el.btnTourPrev) {
this.el.btnTourPrev.style.visibility = this.chamberTourStep === 0 ? 'hidden' : 'visible';
}
if (this.el.btnTourNext) {
this.el.btnTourNext.textContent =
this.chamberTourStep === steps.length - 1 ? 'Leave Her to It →' : 'Next →';
}
voicePlayer.stop();
if (step.voiceId) {
voicePlayer.play(step.voiceId);
}
}
openOptions() {
if (!this.el.optionsDialog || typeof this.el.optionsDialog.showModal !== 'function') return;
this._resetRunArmed = false;
this._resetMetaArmed = false;
this._factoryResetArmed = false;
if (this.el.optResetRun) this.el.optResetRun.textContent = 'Clear Saved Deal';
if (this.el.optResetMeta) this.el.optResetMeta.textContent = 'Reset Stats Only';
if (this.el.optFactoryReset) {
this.el.optFactoryReset.textContent = 'Start Over';
this.el.optFactoryReset.disabled = false;
this.el.optFactoryReset.classList.remove('confirm-armed');
}
this.syncOptionsDialogValues();
if (!this.el.optionsDialog.open) {
this.el.optionsDialog.returnValue = '';
this.el.optionsDialog.showModal();
}
this.el.optionsDialog.scrollTop = 0;
}
syncOptionsDialogValues() {
if (!this.el.optionsDialog) return;
const isFun = Boolean(this.options.funMode);
if (this.el.optModeStandard) {
this.el.optModeStandard.classList.toggle('active', !isFun);
this.el.optModeStandard.setAttribute('aria-checked', !isFun ? 'true' : 'false');
}
if (this.el.optModeFun) {
this.el.optModeFun.classList.toggle('active', isFun);
this.el.optModeFun.setAttribute('aria-checked', isFun ? 'true' : 'false');
}
if (this.el.optMusicEnabled) this.el.optMusicEnabled.checked = Boolean(this.musicState.enabled);
const mPct = Math.round((this.options.musicVolume ?? 0.35) * 100);
if (this.el.optMusicVolume) this.el.optMusicVolume.value = String(mPct);
if (this.el.optMusicVolLabel) this.el.optMusicVolLabel.textContent = `${mPct}%`;
if (this.el.optSfxEnabled) this.el.optSfxEnabled.checked = !this.sfxMuted;
const sPct = Math.round((this.options.sfxVolume ?? 0.85) * 100);
if (this.el.optSfxVolume) this.el.optSfxVolume.value = String(sPct);
if (this.el.optSfxVolLabel) this.el.optSfxVolLabel.textContent = `${sPct}%`;
if (this.el.optVoiceEnabled) this.el.optVoiceEnabled.checked = this.options.voiceEnabled !== false;
const vPct = Math.round((this.options.voiceVolume ?? 0.9) * 100);
if (this.el.optVoiceVolume) this.el.optVoiceVolume.value = String(vPct);
if (this.el.optVoiceVolLabel) this.el.optVoiceVolLabel.textContent = `${vPct}%`;
if (this.el.optAmbience) this.el.optAmbience.checked = this.options.ambienceEnabled !== false;
if (this.el.optHaptics) this.el.optHaptics.checked = this.options.hapticsEnabled !== false;
this.syncFullscreenOption();
if (this.el.optSmartTap) this.el.optSmartTap.checked = Boolean(this.options.singleTapSmartMove);
if (this.el.optMistakeCoach) this.el.optMistakeCoach.checked = this.options.earlyMistakeCoach !== false;
const gm = this.options.guidedModes || {};
if (this.el.optGuidedKlondike) this.el.optGuidedKlondike.checked = gm.klondike !== false;
if (this.el.optGuidedTripeaks) this.el.optGuidedTripeaks.checked = gm.tripeaks !== false;
if (this.el.optGuidedPyramid) this.el.optGuidedPyramid.checked = gm.pyramid !== false;
if (this.el.optGuidedFreecell) this.el.optGuidedFreecell.checked = gm.freecell !== false;
if (this.el.optGuidedSpider) this.el.optGuidedSpider.checked = gm.spider !== false;
if (this.el.optGuidedYukon) this.el.optGuidedYukon.checked = gm.yukon !== false;
if (this.el.optSuitTheme) this.el.optSuitTheme.value = this.options.suitTheme || 'auto';
if (this.el.optAnimSpeed) this.el.optAnimSpeed.value = this.options.animationSpeed || 'normal';
if (this.el.optUnlockAll) this.el.optUnlockAll.checked = Boolean(this.options.unlockAllModes);
if (this.el.optReplayEpilogue) {
const unlocked = isEpilogueUnlocked(this.metaStats);
this.el.optReplayEpilogue.disabled = !unlocked;
this.el.optReplayEpilogue.title = unlocked
? 'Replay the five-beat finale epilogue'
: 'Complete Night 18 to unlock';
}
if (this.el.optTrackSelect) {
const tracks = this.musicState.tracks || [];
const current = this.musicState.trackFilename || '';
const existingValues = Array.from(this.el.optTrackSelect.options).map((o) => o.value);
if (tracks.join('|') !== existingValues.join('|')) {
this.el.optTrackSelect.innerHTML = tracks
.map((t) => `<option value="${t.replace(/"/g, '&quot;')}">${formatTrackTitle(t)}</option>`)
.join('');
}
if (current && tracks.includes(current)) {
this.el.optTrackSelect.value = current;
}
}
}
isExpeditionUnlocked(modeKey) {
if (this.options.unlockAllModes) return true;
const rule = EXPEDITION_UNLOCK_RULES[modeKey];
if (!rule) return true;
const highest = Math.max(
Number(this.metaStats?.highestChapterUnlocked || 1),
Number(this.metaStats?.bestRound || 0) + (this.metaStats?.totalRoundsWon > 0 ? 1 : 0)
);
return highest >= rule.unlockChapter;
}
getChamberProgressionChapter() {
const meta = this.metaStats || {};
const cleared = Array.isArray(meta.chaptersCleared) ? meta.chaptersCleared.length : 0;
return Math.max(
1,
Number(meta.highestChapterUnlocked || 1),
cleared + 1,
Number(meta.bestRound || 0)
);
}
getVisibleChamberUpgrades() {
const meta = this.metaStats || {};
const chamberLevels = meta.chamberLevels || {};
const progCh = this.getChamberProgressionChapter();
return CHAMBER_UPGRADE_LIST.filter((u) => {
const lvl = Number(chamberLevels[u.id] || 0);
return this.options.unlockAllModes || lvl > 0 || progCh >= (u.revealChapter || 1);
});
}
renderChamberGallery() {
const meta = this.metaStats || {};
const chamberLevels = meta.chamberLevels || {};
const embers = Number(meta.hearthEmbers || 0);
const rank = getChamberRankInfo(chamberLevels);
const visibleUpgrades = this.getVisibleChamberUpgrades();
const hiddenCount = CHAMBER_UPGRADE_LIST.length - visibleUpgrades.length;
if (this.el.chamberDlgRank) this.el.chamberDlgRank.textContent = rank.title.toUpperCase();
if (this.el.chamberDlgEmbersVal) this.el.chamberDlgEmbersVal.textContent = embers.toLocaleString();
if (this.el.chamberLevelBadge) {
this.el.chamberLevelBadge.textContent = `${rank.totalLevels} / ${rank.maxTotal} Lit`;
}
if (!this.el.hubChamberGallery) return;
const cardsHtml = visibleUpgrades.map((u) => {
const lvl = Math.max(0, Math.min(u.maxLevel, Number(chamberLevels[u.id] || 0)));
const isLit = lvl > 0;
const isMax = lvl >= u.maxLevel;
const nextCost = isMax ? 0 : u.costs[lvl];
const canAfford = !isMax && embers >= nextCost;
const artSrc = getChamberUpgradeArt(u, lvl);
const displayName = getChamberUpgradeTitle(u, lvl);
const activeDesc = isLit ? u.tierDescriptions[lvl - 1] : u.subtitle;
const nextDesc = !isMax ? u.tierDescriptions[lvl] : 'Masterwork tier illuminated in your chamber.';
const pipsHtml = Array.from(
{ length: u.maxLevel },
(_, i) => `<span class="alcove-pip ${i < lvl ? 'lit' : ''}" aria-hidden="true"></span>`
).join('');
const badgeHtml = extractBonusBadges(!isMax ? nextDesc : activeDesc);
const demoHtml = u.id === 'sovereign_candelabra' ? renderMiniDemoHtml('sovereign_candelabra') : '';
return `
<article class="chamber-alcove ${isLit ? 'lit' : 'unlit'} ${canAfford ? 'affordable' : ''}" data-alcove-id="${u.id}">
<div class="alcove-art-frame">
<img src="${artSrc}" alt="${displayName}" loading="lazy" />
<div class="alcove-tier-pips">${pipsHtml}</div>
</div>
<div class="alcove-copy">
<div class="alcove-name-row">
<h3>${displayName}</h3>
<span class="alcove-status">${isMax ? 'Masterwork' : isLit ? `Tier ${lvl}/${u.maxLevel}` : 'Unlit'}</span>
</div>
${badgeHtml}
<p class="alcove-perk">${activeDesc}</p>
${!isMax ? `<div class="alcove-next-line">Next: ${nextDesc}</div>` : ''}
${
demoHtml
? `<details class="card-disclosure dark-disclosure"><summary>Preview Magic Candle</summary><div class="card-disclosure-body">${demoHtml}</div></details>`
: ''
}
<button
type="button"
class="alcove-buy-btn ${canAfford ? 'ready' : ''}"
data-chamber-upgrade="${u.id}"
${isMax || !canAfford ? 'disabled' : ''}
>
${
isMax
? `${iconSvg('check', 'ui-icon xs')} <span>Masterwork</span>`
: `${emberMedallionHtml('xs')} <span>${isLit ? 'Upgrade' : 'Kindle'} · ${nextCost} Embers</span>`
}
</button>
</div>
</article>
`;
}).join('');
const futureNote =
hiddenCount > 0
? `<div class="chamber-unfold-note">✦ ${hiddenCount} more Chamber item${hiddenCount === 1 ? '' : 's'} will unfold as more nights pass at Greyveil.</div>`
: '';
this.el.hubChamberGallery.innerHTML = `${cardsHtml}${futureNote}`;
this.el.hubChamberGallery.querySelectorAll('[data-chamber-upgrade]').forEach((btn) => {
btn.addEventListener('click', () => {
this.actions.onPurchaseChamberUpgrade?.(btn.dataset.chamberUpgrade);
});
});
}
renderChamberLivingProps(chamberLevels = {}, isIntroChamber = false) {
const host = this.el.chamberLivingProps;
if (!host) return;
const candLvl = Math.max(0, Math.min(4, Number(chamberLevels.sovereign_candelabra || 0)));
const brazLvl = Math.max(0, Math.min(3, Number(chamberLevels.hearth_brazier || 0)));
const tapLvl = Math.max(0, Math.min(3, Number(chamberLevels.wayfarer_tapestry || 0)));
const wardLvl = Math.max(0, Math.min(2, Number(chamberLevels.wardstone_alcove || 0)));
const winLvl = Math.max(0, Math.min(2, Number(chamberLevels.east_window || 0)));
const teleLvl = Math.max(0, Math.min(2, Number(chamberLevels.brass_telescope || 0)));
const booksLvl = Math.max(0, Math.min(2, Number(chamberLevels.leather_books || 0)));
const deskLvl = Math.max(0, Math.min(2, Number(chamberLevels.letters_desk || 0)));
const parts = [];
if (candLvl >= 1) {
const flameCount = candLvl === 1 ? 3 : candLvl === 2 ? 4 : 5;
const flames = [];
for (let i = 0; i < flameCount; i++) {
const isArcaneCenter = candLvl >= 4 && i === Math.floor(flameCount / 2);
const offsetY = Math.abs(i - (flameCount - 1) / 2) * 3;
flames.push(
`<span class="living-taper ${isArcaneCenter ? 'arcane' : ''}" style="--taper-dy:${offsetY}px;--flicker-delay:${(i * 0.27).toFixed(2)}s"><i></i></span>`
);
}
parts.push(`<div class="living-prop living-prop-candles tier-${candLvl}">${flames.join('')}</div>`);
}
if (!isIntroChamber) {
if (brazLvl >= 1) {
parts.push(`
<div class="living-prop living-prop-hearth tier-${brazLvl}">
<span class="hearth-core"></span>
<span class="hearth-tongue t1"></span>
<span class="hearth-tongue t2"></span>
${brazLvl >= 2 ? '<span class="hearth-tongue t3"></span>' : ''}
${brazLvl >= 3 ? '<span class="hearth-tongue t4"></span>' : ''}
</div>
`);
}
if (tapLvl >= 1) {
parts.push(`
<div class="living-prop living-prop-tapestry tier-${tapLvl}">
<span class="living-tapestry-rod"></span>
<div class="living-tapestry-cloth">
<img src="./assets/ornament-tapestry.webp" alt="" loading="lazy" />
</div>
</div>
`);
}
if (wardLvl >= 1) {
parts.push(`
<div class="living-prop living-prop-wardstone tier-${wardLvl}">
<span class="wardstone-aura"></span>
<span class="wardstone-core"></span>
${wardLvl >= 2 ? '<span class="wardstone-ring"></span>' : ''}
</div>
`);
}
if (winLvl >= 1 || teleLvl >= 1) {
const starTier = Math.max(winLvl, teleLvl);
parts.push(`
<div class="living-prop living-prop-window tier-${starTier} ${teleLvl >= 1 ? 'has-telescope' : ''}">
<span class="window-star s1"></span>
<span class="window-star s2"></span>
<span class="window-star s3"></span>
${starTier >= 2 ? '<span class="window-star s4"></span><span class="window-star s5"></span>' : ''}
${teleLvl >= 1 ? '<span class="window-brass-glint"></span>' : ''}
</div>
`);
}
if (booksLvl >= 1 || deskLvl >= 1) {
parts.push(`<div class="living-prop living-prop-study tier-${Math.min(3, booksLvl + deskLvl)}"></div>`);
}
}
const html = parts.join('');
if (host.dataset.lastHtml !== html) {
host.innerHTML = html;
host.dataset.lastHtml = html;
}
}
renderChamberRoomHotspots() {
const container = this.el.chamberRoomHotspots;
if (!container) return;
const meta = this.metaStats || {};
const chamberLevels = meta.chamberLevels || {};
const embers = Number(meta.hearthEmbers || 0);
const visibleUpgrades = this.getVisibleChamberUpgrades();
const PLACEMENTS = {
sovereign_candelabra: { left: 23, top: 27, short: 'Candelabra' },
hearth_brazier: { left: 20, top: 56, short: 'Hearth' },
wayfarer_tapestry: { left: 44, top: 23, short: 'Tapestry' },
chronomancer_hourglass: { left: 74, top: 53, short: 'Sandglass' },
brass_telescope: { left: 84, top: 24, short: 'Telescope' },
apothecary_shelf: { left: 8, top: 38, short: 'Herb Shelf' },
minstrels_lute_stand: { left: 92, top: 48, short: 'Instrument' },
map_table: { left: 10, top: 68, short: 'Map Table' },
leather_books: { left: 9, top: 20, short: 'Books' },
letters_desk: { left: 89, top: 68, short: 'Letters Desk' },
east_window: { left: 81, top: 39, short: 'East Window' },
wardstone_alcove: { left: 60, top: 26, short: 'Ward-Stone' },
};
const clearedSet = new Set(Array.isArray(meta.chaptersCleared) ? meta.chaptersCleared : []);
const isIntroChamber =
Boolean(this.introActive) ||
(clearedSet.size === 0 && (meta.bestSingleRoundScore || 0) === 0 && !this.options.unlockAllModes);
const hideAllHotspotsDuringIntroBeat1 = Boolean(this.introActive && this.tutorialStep === 0);
const ROOM_LANDMARK_IDS = new Set([
'sovereign_candelabra',
'hearth_brazier',
'wayfarer_tapestry',
'chronomancer_hourglass',
'east_window',
'wardstone_alcove',
]);
const roomItems = hideAllHotspotsDuringIntroBeat1
? []
: isIntroChamber
? visibleUpgrades.filter((u) => u.id === 'sovereign_candelabra')
: visibleUpgrades.filter((u) => ROOM_LANDMARK_IDS.has(u.id));
container.innerHTML = roomItems.map((u) => {
const pos = PLACEMENTS[u.id] || { left: 50, top: 42, short: u.name };
const lvl = Math.max(0, Math.min(u.maxLevel, Number(chamberLevels[u.id] || 0)));
const isLit = lvl > 0;
const isMax = lvl >= u.maxLevel;
const nextCost = isMax ? 0 : u.costs[lvl];
const canAfford = !isMax && embers >= nextCost;
const romanTier = lvl === 4 ? 'IV' : lvl === 3 ? 'III' : lvl === 2 ? 'II' : lvl === 1 ? 'I' : '';
const artSrc = getChamberUpgradeArt(u, lvl);
const displayName = getChamberUpgradeTitle(u, lvl);
const subText = isIntroChamber
? '3 Redraw Candles'
: isMax
? 'Masterwork'
: canAfford
? `Upgrade · ${nextCost}`
: isLit
? `Tier ${romanTier} · ${nextCost}`
: `Kindle · ${nextCost}`;
const introSpotlight = Boolean(this.introActive && this.tutorialStep === 1 && u.id === 'sovereign_candelabra');
return `
<button
type="button"
class="room-hotspot ${isLit ? 'lit' : 'unlit'} ${isMax ? 'maxed' : ''} ${canAfford ? 'affordable' : ''} ${introSpotlight ? 'intro-candelabra-spotlight' : ''}"
style="left:${pos.left}%;top:${pos.top}%"
data-room-furnishing="${u.id}"
title="${displayName} — ${isLit ? u.tierDescriptions[lvl - 1] : u.subtitle}"
>
<span class="room-hotspot-halo" aria-hidden="true"></span>
<span class="room-hotspot-frame">
<img src="${artSrc}" alt="${displayName}" loading="lazy" />
${isLit ? `<span class="room-hotspot-tier">${romanTier}</span>` : ''}
</span>
<span class="room-hotspot-plaque">
<strong>${pos.short}</strong>
<small>${subText}</small>
</span>
</button>
`;
}).join('');
container.querySelectorAll('[data-room-furnishing]').forEach((btn) => {
btn.addEventListener('click', () => {
this.openChamberDialog(btn.dataset.roomFurnishing);
});
});
}
renderMorwenLetterHtml(letter) {
if (!letter) return '';
if (Array.isArray(letter.paragraphs) && letter.paragraphs.length > 0) {
const sal = letter.salutation
? `<p class="handwritten-salutation">${letter.salutation}</p>`
: '';
const paras = letter.paragraphs
.map((p) => `<p class="handwritten-para">${p}</p>`)
.join('');
const sig = letter.signoff
? `<p class="handwritten-signoff">${letter.signoff}</p>`
: '';
const ps = letter.postscript
? `<p class="handwritten-postscript">${letter.postscript}</p>`
: '';
return `<div class="handwritten-note">${sal}${paras}${sig}${ps}</div>`;
}
return `<div class="handwritten-note"><p class="handwritten-para">${letter.body || ''}</p></div>`;
}
renderLettersDialog() {
if (!this.el.lettersList) return;
const meta = this.metaStats || {};
const unlockedSet = new Set(Array.isArray(meta.unlockedLetters) ? meta.unlockedLetters : []);
const openedCount = MORWEN_LETTERS.filter((l) => unlockedSet.has(l.id)).length;
if (this.el.lettersCountBadge) {
this.el.lettersCountBadge.textContent = `${openedCount} / ${MORWEN_LETTERS.length} Opened`;
}
this.el.lettersList.innerHTML = MORWEN_LETTERS.map((letter, idx) => {
const unlocked = unlockedSet.has(letter.id);
if (!unlocked) {
return `
<article class="morwen-letter-entry locked">
<div class="morwen-letter-head">
<span class="morwen-letter-num">Letter ${ROMAN[idx] || idx + 1}</span>
<span class="morwen-letter-status">Sealed</span>
</div>
<h2 class="morwen-letter-title">Wax Seal Unbroken</h2>
<p class="morwen-letter-locked-note">${letter.lockedHint}</p>
</article>
`;
}
const voiceClipId = `letter_${letter.id}`;
const listenBtn = this.renderVoiceBtnHtml(voiceClipId, 'Listen');
return `
<article class="morwen-letter-entry unlocked">
<div class="morwen-letter-head">
<span class="morwen-letter-num">Letter ${ROMAN[idx] || idx + 1}</span>
<span class="morwen-letter-status">${letter.triggerLabel}${listenBtn}</span>
</div>
<h2 class="morwen-letter-title">${letter.title}</h2>
<div class="morwen-letter-body">${this.renderMorwenLetterHtml(letter)}</div>
</article>
`;
}).join('');
}
openLettersDialog() {
if (!this.el.lettersDialog || typeof this.el.lettersDialog.showModal !== 'function') return;
this.hideTooltip();
this.renderLettersDialog();
if (!this.el.lettersDialog.open) {
this.el.lettersDialog.returnValue = '';
this.el.lettersDialog.showModal();
}
this.el.lettersDialog.scrollTop = 0;
}
renderGalleryDialog() {
if (!this.el.galleryGrid) return;
const meta = this.metaStats || {};
const unlockedFrames = getUnlockedGalleryFrameSet(meta);
const revealedCount = GALLERY_OF_QUEENS.filter((q) => unlockedFrames.has(q.n)).length;
if (this.el.galleryCountBadge) {
this.el.galleryCountBadge.textContent = `${revealedCount} / ${GALLERY_OF_QUEENS.length} Revealed`;
}
this.el.galleryGrid.innerHTML = GALLERY_OF_QUEENS.map((q) => {
const unlocked = unlockedFrames.has(q.n);
const isTwelfth = q.n === 12;
const roman = ROMAN[q.n - 1] || String(q.n);
if (isTwelfth && !unlocked) {
return `
<article class="queen-frame-card twelfth-empty">
<div class="queen-gilt-frame empty-frame">
<span class="queen-frame-numeral">${roman}</span>
<span class="queen-frame-empty-mark">Empty Frame</span>
</div>
<div class="queen-plaque">
<h2 class="queen-name">${q.name}</h2>
<p class="queen-plaque-line">${q.plaque}</p>
</div>
</article>
`;
}
if (!unlocked) {
return `
<article class="queen-frame-card locked">
<div class="queen-gilt-frame shrouded-frame">
<span class="queen-frame-numeral">${roman}</span>
<span class="queen-frame-empty-mark">Night ${q.n}</span>
</div>
<div class="queen-plaque">
<h2 class="queen-name">Warden ${roman}</h2>
<p class="queen-plaque-line">Hold Night ${q.n} to reveal.</p>
</div>
</article>
`;
}
const plaqueText = isTwelfth && q.plaqueAfterFinale ? q.plaqueAfterFinale : q.plaque;
const portraitHtml = q.portrait
? `<img class="queen-portrait-img" src="${q.portrait}" alt="${q.name}" />`
: `<div class="queen-gilt-placeholder"><span class="queen-frame-numeral">${roman}</span><span class="queen-frame-crest">${q.name[0]}</span></div>`;
return `
<article class="queen-frame-card unlocked${q.portrait ? ' has-portrait' : ''}">
<div class="queen-gilt-frame">
${portraitHtml}
</div>
<div class="queen-plaque">
<div class="queen-plaque-top">
<h2 class="queen-name">${q.name}</h2>
${q.held ? `<span class="queen-years">${q.held}</span>` : ''}
</div>
<p class="queen-plaque-line">${plaqueText}</p>
</div>
</article>
`;
}).join('');
}
openGalleryDialog() {
if (!this.el.galleryDialog || typeof this.el.galleryDialog.showModal !== 'function') return;
this.hideTooltip();
this.renderGalleryDialog();
if (!this.el.galleryDialog.open) {
this.el.galleryDialog.returnValue = '';
this.el.galleryDialog.showModal();
}
this.el.galleryDialog.scrollTop = 0;
}
showMorwenLetterCard(letter) {
if (!letter || !this.el.letterCardDialog || typeof this.el.letterCardDialog.showModal !== 'function') return;
if (this.el.letterCardDialog.open) return;
this._activeLetterCardId = letter.id;
if (this.el.letterCardEyebrow) {
this.el.letterCardEyebrow.textContent = 'A LETTER FROM QUEEN MORWEN';
}
if (this.el.letterCardTitle) {
this.el.letterCardTitle.textContent = letter.title;
}
if (this.el.letterCardBody) {
this.el.letterCardBody.innerHTML = this.renderMorwenLetterHtml(letter);
}
this.el.letterCardDialog.returnValue = '';
this.el.letterCardDialog.showModal();
const letterVoiceId = `letter_${letter.id}`;
const cardListenBtn = document.getElementById('btn-letter-card-listen');
if (cardListenBtn) {
const hasAudio = voicePlayer.hasClip(letterVoiceId);
cardListenBtn.classList.toggle('hidden', !hasAudio);
cardListenBtn.dataset.voiceId = letterVoiceId;
}
voicePlayer.play(letterVoiceId);
}
openChamberDialog(focusUpgradeId = null) {
if (!this.el.chamberDialog || typeof this.el.chamberDialog.showModal !== 'function') return;
this.hideTooltip();
this.renderChamberGallery();
if (!this.el.chamberDialog.open) {
this.el.chamberDialog.returnValue = '';
this.el.chamberDialog.showModal();
}
this.el.chamberDialog.scrollTop = 0;
if (focusUpgradeId && this.el.hubChamberGallery) {
this.el.hubChamberGallery.querySelectorAll('.chamber-alcove').forEach((el) => {
el.classList.toggle('focused-alcove', el.dataset.alcoveId === focusUpgradeId);
});
const target = this.el.hubChamberGallery.querySelector(`[data-alcove-id="${focusUpgradeId}"]`);
if (target && typeof target.scrollIntoView === 'function') {
target.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
} else if (this.el.hubChamberGallery) {
this.el.hubChamberGallery.scrollTop = 0;
}
}
getEquippedDeckId() {
const meta = this.metaStats || {};
const unlockAll = Boolean(this.options?.unlockAllModes);
const chosen = meta.selectedDeckId || 'wayfarer';
return isDeckUnlocked(chosen, meta, unlockAll) ? chosen : 'wayfarer';
}
renderDecksGallery() {
if (!this.el.hubDecksGallery) return;
const meta = this.metaStats || {};
const embers = Number(meta.hearthEmbers || 0);
const unlockAll = Boolean(this.options?.unlockAllModes);
const equippedId = this.getEquippedDeckId();
const suitLabels = {
classic: 'Classic Suits (♠ ♥ ♣ ♦)',
medieval: 'Houses of the Reach',
arcane: 'Ward-Stone Marks',
};
let unlockedCount = 0;
const cardsHtml = STARTER_DECK_LIST.map((deck) => {
const unlocked = isDeckUnlocked(deck.id, meta, unlockAll);
if (unlocked) unlockedCount += 1;
const isEquipped = unlocked && deck.id === equippedId;
const cost = Number(deck.emberCost || 0);
const canAfford = !unlocked && embers >= cost;
const clearedTier = meta.deckVictories?.[deck.id];
const clearedStake =
typeof clearedTier === 'number' ? ROYAL_STAKE_LIST.find((s) => s.tier === clearedTier) : null;
const suitLabel = suitLabels[deck.defaultSuitTheme] || suitLabels.classic;
const badgeHtml = extractBonusBadges(deck.description, {
drawCount: deck.drawCount,
candles: deck.candles,
rewinds: deck.rewinds,
startingGold: deck.startingGold,
});
let actionsHtml = '';
if (unlocked) {
actionsHtml = `
<div class="deck-card-actions">
<button
type="button"
class="deck-action-btn ${isEquipped ? 'equipped' : 'equip'}"
data-equip-deck="${deck.id}"
${isEquipped ? 'disabled' : ''}
>
${isEquipped ? `${iconSvg('check', 'ui-icon xs')} <span>Equipped</span>` : `<span>Equip Pack</span>`}
</button>
<button type="button" class="deck-deal-btn" data-deal-deck="${deck.id}">
<span>Deal Watch →</span>
</button>
</div>
`;
} else {
actionsHtml = `
<div class="deck-card-actions locked-actions">
<button
type="button"
class="alcove-buy-btn deck-unlock-btn ${canAfford ? 'ready' : ''}"
data-unlock-deck="${deck.id}"
${canAfford ? '' : 'disabled'}
>
${emberMedallionHtml('xs')}
<span>Unlock · ${cost} Embers</span>
</button>
<div class="deck-milestone-hint">or clear Night ${deck.unlockNight}</div>
</div>
`;
}
return `
<article class="deck-gallery-card ${unlocked ? 'unlocked' : 'locked'} ${isEquipped ? 'equipped' : ''} ${canAfford ? 'affordable' : ''}" data-deck-id="${deck.id}">
<div class="deck-card-art-col">
<div class="deck-card-art-frame" style="--deck-rim:${deck.cardBackRim || '#c99c4c'}">
<img src="${deck.cardBackAsset || './assets/card-back.webp'}" alt="${deck.name} card back" loading="lazy" />
${!unlocked ? `<span class="deck-lock-crest" aria-hidden="true">${iconSvg('lock', 'ui-icon sm')}</span>` : ''}
${isEquipped ? `<span class="deck-equipped-ribbon">Equipped</span>` : ''}
</div>
</div>
<div class="deck-card-copy">
<div class="deck-card-head">
<h3><span class="inline-ico">${iconSvg(deck.icon, 'ui-icon xs')}</span> ${deck.name}</h3>
<span class="deck-suit-tag">${suitLabel}</span>
</div>
<div class="deck-card-tagline">${deck.tagline}</div>
${badgeHtml}
<p class="deck-card-desc">${deck.description}</p>
${
clearedStake
? `<div class="deck-victory-stamp">${iconSvg('crown', 'ui-icon xs')} Cleared · ${clearedStake.name}</div>`
: ''
}
${actionsHtml}
</div>
</article>
`;
}).join('');
if (this.el.decksDlgEmbersVal) this.el.decksDlgEmbersVal.textContent = embers.toLocaleString();
if (this.el.decksUnlockedBadge) {
this.el.decksUnlockedBadge.textContent = `${unlockedCount} / ${STARTER_DECK_LIST.length} Unlocked`;
}
this.el.hubDecksGallery.innerHTML = cardsHtml;
this.el.hubDecksGallery.querySelectorAll('[data-unlock-deck]').forEach((btn) => {
btn.addEventListener('click', () => {
this.actions.onPurchaseDeckUnlock?.(btn.dataset.unlockDeck);
});
});
this.el.hubDecksGallery.querySelectorAll('[data-equip-deck]').forEach((btn) => {
btn.addEventListener('click', () => {
this.actions.onSelectDeck?.(btn.dataset.equipDeck);
});
});
this.el.hubDecksGallery.querySelectorAll('[data-deal-deck]').forEach((btn) => {
btn.addEventListener('click', () => {
const deckId = btn.dataset.dealDeck;
this.el.decksDialog?.close();
this.actions.onPlayWithDeck?.(deckId);
});
});
}
openDecksDialog() {
if (!this.el.decksDialog || typeof this.el.decksDialog.showModal !== 'function') return;
this.hideTooltip();
this.renderDecksGallery();
if (!this.el.decksDialog.open) {
this.el.decksDialog.returnValue = '';
this.el.decksDialog.showModal();
}
this.el.decksDialog.scrollTop = 0;
if (this.el.hubDecksGallery) this.el.hubDecksGallery.scrollTop = 0;
}
openJukebox() {
if (!this.el.jukeboxDialog || typeof this.el.jukeboxDialog.showModal !== 'function') return;
this.hideTooltip();
this.renderJukebox();
if (!this.el.jukeboxDialog.open) {
this.el.jukeboxDialog.returnValue = '';
this.el.jukeboxDialog.showModal();
}
this.el.jukeboxDialog.scrollTop = 0;
}
renderJukebox() {
if (!this.el.jukeboxDialog) return;
const tracks = this.musicState.tracks || [];
const favs = new Set(this.musicState.favorites || []);
const dislikes = new Set(this.musicState.dislikes || []);
const current = this.musicState.trackFilename || '';
const isPlaying = Boolean(this.musicState.playing);
const isEnabled = Boolean(this.musicState.enabled);
if (this.el.jukeboxCountBadge) {
const skipPart = dislikes.size > 0 ? ` · ${dislikes.size} SKIPPED` : '';
this.el.jukeboxCountBadge.textContent = `${tracks.length} BALLADS · ${favs.size} FAVORITES${skipPart}`;
}
if (this.el.jukeboxDisc) {
this.el.jukeboxDisc.classList.toggle('spinning', isPlaying);
}
if (this.el.jukeboxStatusPill) {
this.el.jukeboxStatusPill.className = `jukebox-status-pill ${isPlaying ? 'live' : !isEnabled ? 'muted' : 'paused'}`;
this.el.jukeboxStatusPill.textContent = isPlaying
? '● NOW PLAYING'
: !isEnabled
? 'MUTED'
: this.musicState.autoplayBlocked
? 'TAP PLAY TO START'
: 'PAUSED';
}
if (this.el.jukeboxNowTitle) {
this.el.jukeboxNowTitle.textContent = this.musicState.trackName || 'Select a ballad below';
}
if (this.el.btnJbNowHeart) {
const curFav = Boolean(current && favs.has(current));
this.el.btnJbNowHeart.disabled = !current;
this.el.btnJbNowHeart.classList.toggle('hearted', curFav);
this.el.btnJbNowHeart.setAttribute('aria-pressed', String(curFav));
this.el.btnJbNowHeart.setAttribute('aria-label', curFav ? 'Remove current ballad from favorites' : 'Favorite current ballad');
this.el.btnJbNowHeart.innerHTML = iconSvg(curFav ? 'heart' : 'heartEmpty', 'ui-icon xs');
}
if (this.el.btnJbNowDislike) {
const curDisliked = Boolean(current && dislikes.has(current));
this.el.btnJbNowDislike.disabled = !current;
this.el.btnJbNowDislike.classList.toggle('disliked', curDisliked);
this.el.btnJbNowDislike.setAttribute('aria-pressed', String(curDisliked));
this.el.btnJbNowDislike.setAttribute('aria-label', curDisliked ? 'Restore current ballad' : 'Dislike and skip current ballad');
this.el.btnJbNowDislike.innerHTML = iconSvg('dislike', 'ui-icon xs');
}
if (this.el.btnJbPlay) {
this.el.btnJbPlay.textContent = isPlaying ? 'Pause' : 'Play';
}
if (this.el.jukeboxErrorLine) {
if (this.musicState.lastError) {
this.el.jukeboxErrorLine.textContent = this.musicState.lastError;
this.el.jukeboxErrorLine.classList.remove('hidden');
} else {
this.el.jukeboxErrorLine.classList.add('hidden');
}
}
if (this.el.jukeboxFilters) {
this.el.jukeboxFilters.querySelectorAll('[data-jb-filter]').forEach((btn) => {
const isActive = btn.dataset.jbFilter === this.jukeboxFilter;
btn.classList.toggle('active', isActive);
btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
btn.setAttribute('tabindex', isActive ? '0' : '-1');
});
}
const filtered = tracks.filter((t) => {
if (this.jukeboxFilter === 'favorites') return favs.has(t);
if (this.jukeboxFilter === 'disliked') return dislikes.has(t);
const cat = getTrackCategory(t);
if (this.jukeboxFilter === 'gameplay') return cat === 'gameplay' || cat === 'theme';
if (this.jukeboxFilter === 'celebration') return cat === 'win' || cat === 'cascade';
return true;
});
if (this.el.jukeboxList) {
if (!filtered.length) {
this.el.jukeboxList.innerHTML =
this.jukeboxFilter === 'disliked'
? `<div class="upgrade-empty">No ballads skipped yet. Mark any song skipped and it will never play in rotation.</div>`
: `<div class="upgrade-empty">No ballads marked as Favorites yet — tap the heart beside any song to play it 3× more often.</div>`;
return;
}
this.el.jukeboxList.innerHTML = filtered
.map((file) => {
const title = formatTrackTitle(file);
const isActive = file === current;
const isFav = favs.has(file);
const isDisliked = dislikes.has(file);
const cat = getTrackCategory(file);
const catTag =
cat === 'cascade'
? '<span class="jb-tag cascade">Cascade</span>'
: cat === 'win'
? '<span class="jb-tag win">Victory</span>'
: cat === 'theme'
? '<span class="jb-tag theme">Theme</span>'
: '';
const skipTag = isDisliked ? '<span class="jb-tag skipped">Skipped</span>' : '';
const escaped = file.replace(/"/g, '&quot;');
return `
<div class="jb-row ${isActive ? 'active' : ''} ${isDisliked ? 'disliked-row' : ''}">
<button type="button" class="jb-play-row" data-jb-play="${escaped}">
<span class="jb-row-indicator">${isActive && isPlaying ? iconSvg('music', 'ui-icon xs') : iconSvg('play', 'ui-icon xs')}</span>
<span class="jb-row-title">${title}</span>
${skipTag}${catTag}
</button>
<div class="jb-row-actions">
<button
type="button"
class="jb-heart-btn ${isFav ? 'hearted' : ''}"
data-jb-heart="${escaped}"
aria-pressed="${isFav}"
aria-label="${isFav ? 'Remove from favorites' : 'Mark favorite ballad'}"
title="${isFav ? 'Favorited (3× shuffle weight)' : 'Favorite to play 3× more often'}"
>${iconSvg(isFav ? 'heart' : 'heartEmpty', 'ui-icon xs')}</button>
<button
type="button"
class="jb-dislike-btn ${isDisliked ? 'disliked' : ''}"
data-jb-dislike="${escaped}"
aria-pressed="${isDisliked}"
aria-label="${isDisliked ? 'Restore ballad to rotation' : 'Dislike and never play ballad'}"
title="${isDisliked ? 'Skipped (click to restore)' : 'Dislike — skip and never play'}"
>${iconSvg('dislike', 'ui-icon xs')}</button>
</div>
</div>
`;
})
.join('');
this.el.jukeboxList.querySelectorAll('[data-jb-play]').forEach((btn) => {
btn.addEventListener('click', () => {
this.actions.onSelectMusicTrack?.(btn.dataset.jbPlay);
});
});
this.el.jukeboxList.querySelectorAll('[data-jb-heart]').forEach((btn) => {
btn.addEventListener('click', (e) => {
e.stopPropagation();
this.actions.onToggleFavoriteTrack?.(btn.dataset.jbHeart);
});
});
this.el.jukeboxList.querySelectorAll('[data-jb-dislike]').forEach((btn) => {
btn.addEventListener('click', (e) => {
e.stopPropagation();
this.actions.onToggleDislikeTrack?.(btn.dataset.jbDislike);
});
});
}
}
openExpeditionsDialog() {
if (!this.el.expeditionsDialog || typeof this.el.expeditionsDialog.showModal !== 'function') return;
this.hideTooltip();
const meta = this.metaStats || {};
const dailySeed = getDailySeedCode();
const dailyCleared =
Array.isArray(meta.completedDailyDates) && meta.completedDailyDates.includes(dailySeed);
const dailyUnlocked = this.isExpeditionUnlocked('daily_chronicle');
const decksUnlocked = this.isExpeditionUnlocked('alternate_decks');
const stakesUnlocked = this.isExpeditionUnlocked('royal_stakes');
if (this.el.expeditionsBody) {
const unlockAll = Boolean(this.options?.unlockAllModes);
const todayUtc = new Date().toISOString().slice(0, 10);
const dailyEndlessEarned =
meta.dailyEndlessEmbers?.date === todayUtc ? Number(meta.dailyEndlessEmbers.earned || 0) : 0;
const roadmapHtml = SOLITAIRE_VARIANT_LIST.map((v) => {
const endlessOpen = isVariantEndlessUnlocked(v.id, meta, unlockAll);
const rec = meta.variantEndlessBest?.[v.id] || { bestDepth: 0, bestScore: 0, mastered: false };
const bossNight = VARIANT_ENDLESS_BOSS_ROUND[v.id] || v.act * 3;
return `
<div class="variant-roadmap-pill ${endlessOpen ? 'ready' : 'soon'}" style="--v-accent:${v.accent}">
<span class="vrp-act">Act ${ROMAN[v.act - 1] || v.act}${rec.mastered ? ' ★' : ''}</span>
<strong>${v.name}</strong>
<small>${endlessOpen ? (rec.bestDepth > 0 ? `Best Depth ${rec.bestDepth}` : 'Endless Open') : `Clear Night ${bossNight}`}</small>
</div>
`;
}).join('');
const endlessTablesHtml = SOLITAIRE_VARIANT_LIST.map((v) => {
const unlocked = isVariantEndlessUnlocked(v.id, meta, unlockAll);
const bossNight = VARIANT_ENDLESS_BOSS_ROUND[v.id] || v.act * 3;
const rec = meta.variantEndlessBest?.[v.id] || { bestDepth: 0, bestScore: 0, mastered: false };
return `
<div class="endless-table-tile ${unlocked ? 'unlocked' : 'locked'}" style="--v-accent:${v.accent}">
<div class="endless-tile-top">
<span class="endless-tile-act">Act ${ROMAN[v.act - 1] || v.act}</span>
${rec.mastered ? '<span class="endless-mastery-badge">★ Mastered</span>' : ''}
</div>
<strong>Endless ${v.name}</strong>
<div class="endless-tile-meta">
${
unlocked
? rec.bestDepth > 0
? `Best Depth ${rec.bestDepth} · Peak ${Number(rec.bestScore || 0).toLocaleString()}`
: `Depth ${VARIANT_ENDLESS_MASTERY_DEPTH} Mastery: +${VARIANT_ENDLESS_MASTERY_BONUS} Embers`
: `Clear Night ${bossNight} to unlock`
}
</div>
<button type="button" class="${unlocked ? 'wax-btn small' : 'brass-btn subtle'}" data-endless-mode="${v.id}" ${unlocked ? '' : 'disabled'}>
${unlocked ? 'Deal Endless →' : `${iconSvg('lock', 'ui-icon xs')} Locked`}
</button>
</div>
`;
}).join('');
this.el.expeditionsBody.innerHTML = `
<div class="variant-roadmap-bar" aria-label="6-Act Watch Campaign Lineup">
${roadmapHtml}
</div>
<section class="endless-tables-section" aria-label="Hearthside Endless Tables">
<div class="endless-section-head">
<div>
<h3>Hearthside Endless Tables</h3>
<p>Play your favorite solitaire endlessly after clearing its Act Boss Night. Grants +2 Embers per clear (capped at ${DAILY_ENDLESS_EMBER_CAP}/day) + a one-time +${VARIANT_ENDLESS_MASTERY_BONUS} Ember Mastery bonus at Depth ${VARIANT_ENDLESS_MASTERY_DEPTH}.</p>
</div>
<span class="endless-daily-cap-pill">${dailyEndlessEarned} / ${DAILY_ENDLESS_EMBER_CAP} Daily Embers</span>
</div>
<div class="endless-tables-grid">${endlessTablesHtml}</div>
</section>
<div class="expeditions-grid">
<div class="expedition-card unlocked featured-variant">
<div class="expedition-head">
<span class="expedition-ico">${iconSvg('sparkle')}</span>
<div>
<h3>Act II Showcase · Three Ridges</h3>
<div class="expedition-tag">The Turning Year · Instant Practice</div>
</div>
</div>
<p>Climb three overlapping ridges of cards! Tap any exposed card <strong>±1 rank</strong> from your Waste pile (K↔A wraps), build Streak chains, and clear each Ridge summit.</p>
<div class="exp-dual-actions">
<button type="button" class="wax-btn small" data-exp-action="tripeaks-play">Play Three Ridges →</button>
<button type="button" class="brass-btn" data-exp-action="tripeaks-guide">${iconSvg('guide', 'ui-icon xs')} Animated Guide</button>
</div>
</div>
<div class="expedition-card unlocked featured-pyramid">
<div class="expedition-head">
<span class="expedition-ico">${iconSvg('crown')}</span>
<div>
<h3>Act III Showcase · Pyramid</h3>
<div class="expedition-tag">The Reach's News · Instant Practice</div>
</div>
</div>
<p>All 28 Pyramid cards lie face-up! Pair any two exposed cards <strong>summing to 13</strong> (A=1, J=11, Q=12), dismiss Kings solo, and collapse full horizontal rows.</p>
<div class="exp-dual-actions">
<button type="button" class="wax-btn small" data-exp-action="pyramid-play">Play Pyramid →</button>
<button type="button" class="brass-btn" data-exp-action="pyramid-guide">${iconSvg('guide', 'ui-icon xs')} Animated Guide</button>
</div>
</div>
<div class="expedition-card unlocked featured-freecell">
<div class="expedition-head">
<span class="expedition-ico">${iconSvg('lantern')}</span>
<div>
<h3>Act IV Showcase · FreeCell</h3>
<div class="expedition-tag">The Quiet Years · Instant Practice</div>
</div>
</div>
<p>All 52 cards open across 8 columns with <strong>4 Iron Reserve Cells</strong>! Master Supermoves, open empty columns, and ascend all 4 suits cleanly.</p>
<div class="exp-dual-actions">
<button type="button" class="wax-btn small" data-exp-action="freecell-play">Play FreeCell →</button>
<button type="button" class="brass-btn" data-exp-action="freecell-guide">${iconSvg('guide', 'ui-icon xs')} Animated Guide</button>
</div>
</div>
<div class="expedition-card unlocked featured-spider">
<div class="expedition-head">
<span class="expedition-ico">${iconSvg('crown')}</span>
<div>
<h3>Act V Showcase · Spider</h3>
<div class="expedition-tag">The Wither's Edge · 52-Card 2-Color Spider</div>
</div>
</div>
<p>Build descending on any rank, drag <strong>same-color runs</strong> together, and complete <strong>13-card K→A ribbons</strong> into the 4 top vaults.</p>
<div class="exp-dual-actions">
<button type="button" class="wax-btn small" data-exp-action="spider-play">Play Spider →</button>
<button type="button" class="brass-btn" data-exp-action="spider-guide">${iconSvg('guide', 'ui-icon xs')} Animated Guide</button>
</div>
</div>
<div class="expedition-card unlocked featured-yukon">
<div class="expedition-head">
<span class="expedition-ico">${iconSvg('lantern')}</span>
<div>
<h3>Act VI Showcase · Yukon</h3>
<div class="expedition-tag">The Long Vigil · Lift ANY Face-Up Group</div>
</div>
</div>
<p>Zero draw pile — all 52 cards lie across 7 deep columns! Lift <strong>ANY face-up card</strong> carrying every card piled on top of it (even unsorted) to uncover buried Aces.</p>
<div class="exp-dual-actions">
<button type="button" class="wax-btn small" data-exp-action="yukon-play">Play Yukon →</button>
<button type="button" class="brass-btn" data-exp-action="yukon-guide">${iconSvg('guide', 'ui-icon xs')} Animated Guide</button>
</div>
</div>
<div class="expedition-card unlocked featured-anthology">
<div class="expedition-head">
<span class="expedition-ico">${iconSvg('powers')}</span>
<div>
<h3>Long Watch Gauntlet · Warden's Trials</h3>
<div class="expedition-tag">All 6 Solitaire Variants Shuffled · +20% Embers</div>
</div>
</div>
<p>Every night rotates across <strong>Klondike, Three Ridges, Pyramid, FreeCell, Spider &amp; Yukon</strong> with optional Warden's Trial modifiers for extra Hearth Embers.</p>
<div class="exp-dual-actions">
<button type="button" class="wax-btn small" data-exp-action="anthology-play">Deal Gauntlet →</button>
<button type="button" class="brass-btn" data-exp-action="trials-custom">Customize Trials</button>
</div>
</div>
<div class="expedition-card ${dailyUnlocked ? 'unlocked' : 'locked'}">
<div class="expedition-head">
<span class="expedition-ico">${iconSvg('sun')}</span>
<div>
<h3>${dailyCleared ? '✓ Daily Watch Cleared' : 'Daily Watch'}</h3>
<div class="expedition-tag">${dailyUnlocked ? `Today's Shared Seed · ${dailySeed}` : EXPEDITION_UNLOCK_RULES.daily_chronicle.requirementText}</div>
</div>
</div>
<p>Deal today's shared seed and test your read of the oak on the exact same shuffle as every other warden.</p>
<button type="button" class="${dailyUnlocked ? 'wax-btn small' : 'brass-btn subtle'}" data-exp-action="daily" ${dailyUnlocked ? '' : 'disabled'}>
${dailyUnlocked ? 'Deal Daily Watch →' : `${iconSvg('lock', 'ui-icon xs')} <span>Locked</span>`}
</button>
</div>
<div class="expedition-card ${decksUnlocked ? 'unlocked' : 'locked'}">
<div class="expedition-head">
<span class="expedition-ico">${iconSvg('deck')}</span>
<div>
<h3>Tower Decks &amp; Custom Seeds</h3>
<div class="expedition-tag">${decksUnlocked ? '6 Distinct Decks · Custom Seeds' : EXPEDITION_UNLOCK_RULES.alternate_decks.requirementText}</div>
</div>
</div>
<p>Branch beyond The Warden's Deck into Carter's Tally (Draw-3), Morwen's Pack, Watch-Glass Pack, Keeper's Pack &amp; The Fox's Pack.</p>
<button type="button" class="${decksUnlocked ? 'wax-btn small' : 'brass-btn subtle'}" data-exp-action="decks" ${decksUnlocked ? '' : 'disabled'}>
${decksUnlocked ? 'Choose Tower Deck →' : `${iconSvg('lock', 'ui-icon xs')} <span>Locked</span>`}
</button>
</div>
<div class="expedition-card ${stakesUnlocked ? 'unlocked' : 'locked'}">
<div class="expedition-head">
<span class="expedition-ico">${iconSvg('crown')}</span>
<div>
<h3>Watch Stakes</h3>
<div class="expedition-tag">${stakesUnlocked ? '4 Escalating Watch Stakes' : EXPEDITION_UNLOCK_RULES.royal_stakes.requirementText}</div>
</div>
</div>
<p>Take up Iron-Shod, Silver-Marked, or Ward-Sworn Watch stakes for steeper Ward Strength thresholds and harsher Wither Pressures.</p>
<button type="button" class="${stakesUnlocked ? 'wax-btn small' : 'brass-btn subtle'}" data-exp-action="stakes" ${stakesUnlocked ? '' : 'disabled'}>
${stakesUnlocked ? 'Select Watch Stake →' : `${iconSvg('lock', 'ui-icon xs')} <span>Locked</span>`}
</button>
</div>
</div>
`;
this.el.expeditionsBody.querySelector('[data-exp-action="tripeaks-play"]')?.addEventListener('click', () => {
this.el.expeditionsDialog.close();
this.openedOverlayFromHub = false;
this.closeHub();
this.overlayMode = null;
this.actions.onStartTriPeaksShowcase?.();
});
this.el.expeditionsBody.querySelector('[data-exp-action="tripeaks-guide"]')?.addEventListener('click', () => {
this.el.expeditionsDialog.close();
this.openVariantTutorial('tripeaks', 0);
});
this.el.expeditionsBody.querySelector('[data-exp-action="pyramid-play"]')?.addEventListener('click', () => {
this.el.expeditionsDialog.close();
this.openedOverlayFromHub = false;
this.closeHub();
this.overlayMode = null;
this.actions.onStartPyramidShowcase?.();
});
this.el.expeditionsBody.querySelector('[data-exp-action="pyramid-guide"]')?.addEventListener('click', () => {
this.el.expeditionsDialog.close();
this.openVariantTutorial('pyramid', 0);
});
this.el.expeditionsBody.querySelector('[data-exp-action="freecell-play"]')?.addEventListener('click', () => {
this.el.expeditionsDialog.close();
this.openedOverlayFromHub = false;
this.closeHub();
this.overlayMode = null;
this.actions.onStartFreeCellShowcase?.();
});
this.el.expeditionsBody.querySelector('[data-exp-action="freecell-guide"]')?.addEventListener('click', () => {
this.el.expeditionsDialog.close();
this.openVariantTutorial('freecell', 0);
});
this.el.expeditionsBody.querySelector('[data-exp-action="spider-play"]')?.addEventListener('click', () => {
this.el.expeditionsDialog.close();
this.openedOverlayFromHub = false;
this.closeHub();
this.overlayMode = null;
this.actions.onStartSpiderShowcase?.();
});
this.el.expeditionsBody.querySelector('[data-exp-action="spider-guide"]')?.addEventListener('click', () => {
this.el.expeditionsDialog.close();
this.openVariantTutorial('spider', 0);
});
this.el.expeditionsBody.querySelector('[data-exp-action="yukon-play"]')?.addEventListener('click', () => {
this.el.expeditionsDialog.close();
this.openedOverlayFromHub = false;
this.closeHub();
this.overlayMode = null;
this.actions.onStartYukonShowcase?.();
});
this.el.expeditionsBody.querySelector('[data-exp-action="yukon-guide"]')?.addEventListener('click', () => {
this.el.expeditionsDialog.close();
this.openVariantTutorial('yukon', 0);
});
this.el.expeditionsBody.querySelector('[data-exp-action="anthology-play"]')?.addEventListener('click', () => {
this.el.expeditionsDialog.close();
this.openedOverlayFromHub = false;
this.closeHub();
this.overlayMode = null;
this.actions.onStartRunWithDeck?.('wayfarer', null, 'oak', ['anthology_shuffle']);
});
this.el.expeditionsBody.querySelector('[data-exp-action="trials-custom"]')?.addEventListener('click', () => {
this.el.expeditionsDialog.close();
this.openedOverlayFromHub = true;
this.closeHub();
this.overlayMode = 'deck_select';
this.renderDeckSelectModal(true);
});
this.el.expeditionsBody.querySelector('[data-exp-action="daily"]')?.addEventListener('click', () => {
this.el.expeditionsDialog.close();
this.openedOverlayFromHub = false;
this.closeHub();
this.overlayMode = null;
this.actions.onStartRunWithDeck('wayfarer', dailySeed, 'oak');
});
this.el.expeditionsBody.querySelectorAll('[data-endless-mode]').forEach((btn) => {
btn.addEventListener('click', () => {
const mode = btn.dataset.endlessMode;
if (!mode) return;
this.el.expeditionsDialog.close();
this.openedOverlayFromHub = false;
this.closeHub();
this.overlayMode = null;
this.actions.onStartVariantEndless?.(mode);
});
});
this.el.expeditionsBody.querySelectorAll('[data-exp-action="decks"], [data-exp-action="stakes"]').forEach((btn) => {
btn.addEventListener('click', () => {
this.el.expeditionsDialog.close();
this.openedOverlayFromHub = true;
this.closeHub();
this.overlayMode = 'deck_select';
this.renderDeckSelectModal(true);
});
});
}
if (!this.el.expeditionsDialog.open) {
this.el.expeditionsDialog.returnValue = '';
this.el.expeditionsDialog.showModal();
}
this.el.expeditionsDialog.scrollTop = 0;
}
renderVoiceBtnHtml(clipId, label = 'Listen') {
if (!clipId || !voicePlayer.hasClip(clipId)) return '';
return `<button type="button" class="voice-replay-btn" data-voice-id="${clipId}" aria-label="${label}">${iconSvg('soundOn', 'ui-icon xs')}<span>${label}</span></button>`;
}
renderEryssVoiceHtml(text, variant = 'modal', voiceClipId = null) {
if (!text) return '';
const eryssSrc = getNarratorPortrait('Eryss');
const replayBtn = this.renderVoiceBtnHtml(voiceClipId, 'Listen');
return `
<div class="eryss-voice-row eryss-voice-${variant}">
<img class="eryss-voice-portrait" src="${eryssSrc}" alt="" aria-hidden="true" />
<div class="eryss-voice-copy">
<span class="eryss-voice-label">Eryss<span class="sr-only">: </span>${replayBtn}</span>
<em class="eryss-voice-line">${text}</em>
</div>
</div>
`;
}
dismissChapterLoreBanner() {
clearTimeout(this.chapterBannerTimer);
this._deferredBannerVoice = null;
if (!this.el.chapterLoreBanner?.classList.contains('hidden')) {
this.el.chapterLoreBanner?.classList.add('hidden');
voicePlayer.stop();
}
}
showChapterLoreBanner(encounter, attempts = 1, { deferVoice = false } = {}) {
if (this.options?.funMode || this.lastState?.funMode) return;
const el = this.el.chapterLoreBanner;
if (!el || !encounter) return;
const chNum = encounter.chapter || encounter.roundNumber || 1;
const actText = encounter.actName || `Act ${encounter.ante || 1}`;
const attemptBadge = attempts > 1 ? ` · Attempt ${attempts}` : '';
const narratorName = encounter.narrator || 'Ouldeon';
const portraitSrc = getNarratorPortrait(narratorName);
const eryssDusk = encounter.eryss?.dusk || '';
const introVoiceId = `ouldeon_n${chNum}_intro`;
const duskVoiceId = `eryss_n${chNum}_dusk`;
const introListenBtn = this.renderVoiceBtnHtml(introVoiceId, 'Listen');
const eryssHtml = this.renderEryssVoiceHtml(eryssDusk, 'banner', duskVoiceId);
const tipHtml = encounter.guidanceTip
? `<div class="chapter-lore-tip">✦ ${encounter.guidanceTip}</div>`
: '';
el.innerHTML = `
<div class="chapter-lore-header">
<div class="chapter-lore-top">
<span class="chapter-lore-act">${actText} · Night ${chNum}${attemptBadge}</span>
<button type="button" class="chapter-lore-close" aria-label="Dismiss">×</button>
</div>
<div class="chapter-lore-title">${encounter.title}</div>
</div>
<div class="chapter-lore-speaker-row">
<img class="chapter-lore-portrait" src="${portraitSrc}" alt="" aria-hidden="true" />
<div class="chapter-lore-copy">
<span class="chapter-lore-speaker-label">${narratorName}${introListenBtn}</span>
<p class="chapter-lore-quote"><span class="sr-only">${narratorName}: </span>“${encounter.loreIntro}”</p>
</div>
</div>
${eryssHtml}
${tipHtml}
<div class="chapter-lore-actions">
<button type="button" class="wax-btn chapter-lore-begin-btn">Begin Night →</button>
</div>
`;
el.classList.remove('hidden');
clearTimeout(this.chapterBannerTimer);
el.querySelector('.chapter-lore-close')?.addEventListener('click', () => {
this.dismissChapterLoreBanner();
});
el.querySelector('.chapter-lore-begin-btn')?.addEventListener('click', () => {
this.dismissChapterLoreBanner();
});
if (deferVoice) {
this._deferredBannerVoice = [introVoiceId, duskVoiceId];
} else {
this._deferredBannerVoice = null;
voicePlayer.playSequence([introVoiceId, duskVoiceId]);
}
}
renderFunHub() {
if (!this.el.funHubPanel || !this.el.funGamesGrid) return;
const FUN_GAMES = [
{
id: 'klondike',
name: 'Klondike',
tag: 'Classic Solitaire',
desc: 'Build red on black from King down to Ace, and sort each suit from Ace up to King.',
suits: '♠ ♥ ♣ ♦',
},
{
id: 'tripeaks',
name: 'Tri-Peaks',
tag: 'Three Peaks',
desc: 'Tap any open card that is one higher or one lower than the card on the pile.',
suits: '▲ ▲ ▲',
},
{
id: 'pyramid',
name: 'Pyramid',
tag: 'Add to 13',
desc: 'Match two uncovered cards that add up to 13. Kings clear all on their own!',
suits: 'K = 13',
},
{
id: 'freecell',
name: 'FreeCell',
tag: 'All Face-Up',
desc: 'Every card starts face-up! Use the four open spaces at the top to park cards while sorting.',
suits: '4 Open Cells',
},
{
id: 'spider',
name: 'Spider',
tag: 'Two-Color Columns',
desc: 'Stack cards downward and build full King-to-Ace runs of the same color to sweep them clear.',
suits: 'K → A',
},
{
id: 'yukon',
name: 'Yukon',
tag: 'Free-Lift Stacks',
desc: 'Just like Klondike, except you can pick up any face-up card along with everything resting on it.',
suits: 'Free Lift',
},
];
const state = this.lastState;
const hasFunInProgress = Boolean(
this.hasActiveRun && state?.funMode && state.phase === 'playing' && (state.movesMade || 0) > 0
);
if (this.el.funHubResume) {
this.el.funHubResume.classList.toggle('hidden', !hasFunInProgress);
if (hasFunInProgress) {
const gDef = FUN_GAMES.find((g) => g.id === state.gameMode) || FUN_GAMES[0];
if (this.el.funHubResumeTitle) this.el.funHubResumeTitle.textContent = gDef.name;
if (this.el.funHubResumeMeta) {
this.el.funHubResumeMeta.textContent = `${state.movesMade} move${state.movesMade === 1 ? '' : 's'} played`;
}
}
}
this.el.funGamesGrid.innerHTML = FUN_GAMES.map(
(g) => `
<article class="fun-game-tile" data-fun-game="${g.id}">
<div class="fun-game-tile-top">
<div>
<div class="fun-game-tag">${g.tag}</div>
<h2 class="fun-game-name">${g.name}</h2>
</div>
<span class="fun-game-badge" aria-hidden="true">${g.suits}</span>
</div>
<p class="fun-game-desc">${g.desc}</p>
<div class="fun-game-actions">
<button type="button" class="wax-btn fun-play-btn" data-fun-play="${g.id}">Play ${g.name}</button>
<button type="button" class="brass-btn subtle fun-guide-btn" data-fun-guide="${g.id}">How to Play</button>
</div>
</article>
`
).join('');
this.el.funGamesGrid.querySelectorAll('[data-fun-play]').forEach((btn) => {
btn.addEventListener('click', () => {
const gameId = btn.dataset.funPlay || 'klondike';
this.closeHub();
this.actions.onStartFunGame?.(gameId);
});
});
this.el.funGamesGrid.querySelectorAll('[data-fun-guide]').forEach((btn) => {
btn.addEventListener('click', () => {
const gameId = btn.dataset.funGuide || 'klondike';
this.openVariantTutorial(gameId, 0);
});
});
}
openSaveTransferDialog(mode = 'import', prefillCode = '') {
if (!this.el.saveTransferDialog || typeof this.el.saveTransferDialog.showModal !== 'function') return;
this._saveTransferMode = mode;
this._pendingImportText = '';
const isExport = mode === 'export_code';
if (this.el.saveTransferEyebrow) {
this.el.saveTransferEyebrow.textContent = isExport ? 'EXPORT SAVE CODE' : 'TRANSFER SAVE';
}
if (this.el.saveTransferTitle) {
this.el.saveTransferTitle.textContent = isExport ? 'Your Complete Save Code' : 'Import Save From Another Device';
}
if (this.el.saveTransferSubtitle) {
this.el.saveTransferSubtitle.innerHTML = isExport
? 'Copy this code and send it to your other device (text, email, or notes), then paste it in <strong>Options → Import Save</strong>.'
: 'Pick a downloaded <code>.json</code> save file or paste a save code from another device.';
}
this.el.saveTransferImportControls?.classList.toggle('hidden', isExport);
if (this.el.saveFileName) this.el.saveFileName.textContent = 'No file selected';
if (this.el.saveImportFileInput) this.el.saveImportFileInput.value = '';
if (this.el.saveTransferTextarea) {
this.el.saveTransferTextarea.value = isExport ? prefillCode : '';
this.el.saveTransferTextarea.readOnly = isExport;
}
this.el.saveTransferError?.classList.add('hidden');
this.el.saveTransferPreview?.classList.add('hidden');
this.el.btnSaveTransferCopy?.classList.toggle('hidden', !isExport);
this.el.btnSaveTransferApply?.classList.toggle('hidden', isExport);
if (this.el.btnSaveTransferApply) this.el.btnSaveTransferApply.disabled = true;
if (!this.el.saveTransferDialog.open) {
this.el.saveTransferDialog.returnValue = '';
this.el.saveTransferDialog.showModal();
}
if (isExport && this.el.saveTransferTextarea) {
this.el.saveTransferTextarea.focus();
this.el.saveTransferTextarea.select();
}
}
validateImportInputAndRenderPreview(rawText) {
if (!this.el.saveTransferError || !this.el.saveTransferPreview || !this.el.btnSaveTransferApply) return;
const trimmed = String(rawText || '').trim();
if (!trimmed) {
this._pendingImportText = '';
this.el.saveTransferError.classList.add('hidden');
this.el.saveTransferPreview.classList.add('hidden');
this.el.btnSaveTransferApply.disabled = true;
return;
}
const check = parseAndValidateSaveBackup(trimmed);
if (!check.ok) {
this._pendingImportText = '';
this.el.saveTransferPreview.classList.add('hidden');
this.el.saveTransferError.textContent = check.error;
this.el.saveTransferError.classList.remove('hidden');
this.el.btnSaveTransferApply.disabled = true;
return;
}
this._pendingImportText = trimmed;
this.el.saveTransferError.classList.add('hidden');
const s = check.summary;
const dateText = s.exportedAt
? new Date(s.exportedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
: 'Unknown date';
const parts = [
`<strong>Backup ready to restore</strong> (v${s.appVersion} · ${dateText})`,
`Play Style: <strong>${s.playMode === 'fun' ? 'Fun Mode' : 'Standard Mode'}</strong>`,
`Progress: <strong>Night ${s.highestNightUnlocked}</strong> unlocked · <strong>${s.nightsCleared}/18</strong> cleared · <strong>${s.chamberLit}</strong> Chamber lit · <strong>${s.hearthEmbers}</strong> Embers`,
s.hasActiveRun ? `Includes active Standard game (Night ${s.activeRoundNumber || 1}).` : 'No active Standard card table saved.',
s.hasFunRun ? `Includes active Fun Mode game (${SOLITAIRE_VARIANTS[s.funGameMode]?.name || 'Solitaire'}).` : '',
].filter(Boolean);
this.el.saveTransferPreview.innerHTML = parts.map((p) => `<div>${p}</div>`).join('');
this.el.saveTransferPreview.classList.remove('hidden');
this.el.btnSaveTransferApply.disabled = false;
}
renderHub() {
if (!this.el.hubScreen) return;
const isFun = Boolean(this.options?.funMode);
this.el.hubScreen.classList.toggle('fun-hub-active', isFun);
this.el.funHubPanel?.classList.toggle('hidden', !isFun);
if (isFun) {
this.renderFunHub();
return;
}
const state = this.lastState;
const meta = this.metaStats || {
runsPlayed: 0,
runsWon: 0,
bestRound: 0,
highestChapterUnlocked: 1,
chaptersCleared: [],
bestSingleRoundScore: 0,
completedDailyDates: [],
unlockedDeeds: [],
};
const defaultChapterNum =
this.hasActiveRun && state?.encounter
? Math.min(CAMPAIGN_FINAL_ROUND, Math.max(1, state.roundNumber || 1))
: Math.min(CAMPAIGN_FINAL_ROUND, Math.max(1, Number(meta.highestChapterUnlocked || 1)));
const highestUnlocked = this.options.unlockAllModes
? CAMPAIGN_FINAL_ROUND
: Math.max(defaultChapterNum, Number(meta.highestChapterUnlocked || 1));
const activeChapterNum =
this.selectedHubChapter && this.selectedHubChapter >= 1 && this.selectedHubChapter <= CAMPAIGN_FINAL_ROUND
? this.selectedHubChapter
: defaultChapterNum;
const chapterDef = CAMPAIGN_CHAPTERS[activeChapterNum - 1] || CAMPAIGN_CHAPTERS[0];
const clearedSet = new Set(Array.isArray(meta.chaptersCleared) ? meta.chaptersCleared : []);
const isIntroChamber =
Boolean(this.introActive) ||
(clearedSet.size === 0 && (meta.bestSingleRoundScore || 0) === 0 && !this.options.unlockAllModes);
const isEarlyChamber = clearedSet.size === 0 && !this.options.unlockAllModes;
this.el.hubScreen.classList.toggle('intro-chamber', isIntroChamber);
this.el.hubScreen.classList.toggle('intro-dialogue-active', Boolean(this.introActive));
this.el.hubScreen.classList.toggle('early-chamber', isEarlyChamber);
this.el.btnHubJukeboxTop?.classList.toggle('hidden', isIntroChamber);
this.el.btnHubEmbers?.classList.toggle('hidden', isIntroChamber);
this.el.btnHubChamber?.classList.toggle('hidden', isIntroChamber);
this.el.btnHubJukebox?.classList.toggle('hidden', isIntroChamber);
this.el.hubChapterTrack?.classList.toggle('hidden', isIntroChamber);
if (this.el.hubChapterTrack) {
if (isEarlyChamber) {
const visibleChapters = CAMPAIGN_CHAPTERS.slice(0, 3);
this.el.hubChapterTrack.classList.remove('atlas-mode');
this.el.hubChapterTrack.innerHTML = visibleChapters.map((ch) => {
const isCleared = clearedSet.has(ch.chapter);
const isCurrent = ch.chapter === activeChapterNum;
const isBoss = ch.chapter % 3 === 0;
return `
<span
class="lantern-node ${isCleared ? 'cleared' : ''} ${isCurrent ? 'current' : ''} ${isBoss ? 'boss' : ''}"
title="Night ${ch.chapter}: ${ch.title}${isCleared ? ' (Cleared)' : isCurrent ? ' (Current)' : ''}"
>${isBoss ? '♛' : ch.chapter}</span>
`;
}).join('');
} else {
this.el.hubChapterTrack.classList.add('atlas-mode');
const activeAct = Math.floor((activeChapterNum - 1) / 3) + 1;
const actCardsHtml = SOLITAIRE_VARIANT_LIST.map((v) => {
const startCh = (v.act - 1) * 3 + 1;
const actChapters = [startCh, startCh + 1, startCh + 2];
const actUnlocked = this.options.unlockAllModes || startCh <= highestUnlocked;
const clearedCount = actChapters.filter((c) => clearedSet.has(c)).length;
const isSelectedAct = v.act === activeAct;
const pipsHtml = actChapters
.map((cNum) => {
const cCleared = clearedSet.has(cNum);
const cCurrent = cNum === activeChapterNum;
const cBoss = cNum % 3 === 0;
return `<span class="atlas-pip ${cCleared ? 'lit' : ''} ${cCurrent ? 'selected' : ''} ${cBoss ? 'boss' : ''}" title="Night ${cNum}">${cBoss ? '♛' : cNum}</span>`;
})
.join('');
return `
<button
type="button"
class="act-atlas-pill ${isSelectedAct ? 'active' : ''} ${clearedCount === 3 ? 'mastered' : ''} ${actUnlocked ? 'unlocked' : 'locked'}"
data-atlas-act="${v.act}"
data-atlas-start="${startCh}"
style="--act-accent:${v.accent}"
title="Act ${ROMAN[v.act - 1] || v.act}: ${v.name} (${clearedCount}/3 Nights held)"
>
<span class="atlas-pill-head">
<span class="atlas-act-num">ACT ${ROMAN[v.act - 1] || v.act}</span>
<span class="atlas-act-game">${v.name}</span>
</span>
<span class="atlas-pips">${pipsHtml}</span>
</button>
`;
}).join('');
this.el.hubChapterTrack.innerHTML = `<div class="act-atlas-strip">${actCardsHtml}</div>`;
this.el.hubChapterTrack.querySelectorAll('.act-atlas-pill').forEach((btn) => {
btn.addEventListener('click', () => {
const startCh = Number(btn.dataset.atlasStart) || 1;
const act = Number(btn.dataset.atlasAct) || 1;
const candidate = Math.min(startCh + 2, Math.max(startCh, Math.min(highestUnlocked, startCh + 2)));
const chosen = this.options.unlockAllModes ? startCh : Math.min(candidate, startCh + 2);
const currentAct = Math.floor((activeChapterNum - 1) / 3) + 1;
if (act === currentAct) {
const offset = (activeChapterNum - startCh + 1) % 3;
const nextCh = startCh + offset;
this.selectedHubChapter = nextCh <= highestUnlocked || this.options.unlockAllModes ? nextCh : startCh;
} else {
this.selectedHubChapter = startCh <= highestUnlocked || this.options.unlockAllModes ? chosen : startCh;
}
this.renderHub();
});
});
}
}
if (this.el.hubActBadge) this.el.hubActBadge.textContent = chapterDef.actName.toUpperCase();
if (this.el.hubChapterCount) {
this.el.hubChapterCount.textContent = isEarlyChamber
? `Night ${activeChapterNum} of Act I`
: `Night ${activeChapterNum} of ${CAMPAIGN_FINAL_ROUND}`;
}
if (this.el.hubChapterTitle) this.el.hubChapterTitle.textContent = chapterDef.title;
if (this.el.hubChapterLore) {
this.el.hubChapterLore.innerHTML = `“${chapterDef.loreIntro}” <em>— ${chapterDef.narrator}</em>`;
}
this.el.btnHubExpeditions?.classList.toggle('hidden', isEarlyChamber);
this.el.btnHubDeeds?.classList.toggle('hidden', isEarlyChamber);
const unlockedLettersCount = Array.isArray(meta.unlockedLetters) ? meta.unlockedLetters.length : 0;
const unlockedGalleryCount = getUnlockedGalleryFrameSet(meta).size;
this.el.btnHubLetters?.classList.toggle('hidden', isIntroChamber && unlockedLettersCount === 0);
this.el.btnHubGallery?.classList.toggle('hidden', isIntroChamber && unlockedGalleryCount === 0);
if (this.el.hubLettersSub) {
this.el.hubLettersSub.textContent = `${unlockedLettersCount}/${MORWEN_LETTERS.length} Opened`;
}
if (this.el.hubGallerySub) {
this.el.hubGallerySub.textContent = `${unlockedGalleryCount}/${GALLERY_OF_QUEENS.length} Queens`;
}
const hasRealProgress = Boolean(
this.hasActiveRun &&
state &&
state.encounter &&
((state.movesMade || 0) > 0 ||
(state.score || 0) > 0 ||
(state.roundNumber || 1) > 1 ||
state.phase !== 'playing')
);
const romanChapter = ROMAN[(activeChapterNum - 1) % ROMAN.length] || activeChapterNum;
const isBrowsingOtherChapter =
Boolean(this.selectedHubChapter) &&
(!hasRealProgress || this.selectedHubChapter !== (state?.roundNumber || 1));
if (isBrowsingOtherChapter) {
const selVariant = SOLITAIRE_VARIANTS[SOLITAIRE_VARIANT_LIST[Math.floor((activeChapterNum - 1) / 3)]?.id || 'klondike'];
this.el.hubResumeCard?.classList.toggle('hidden', !hasRealProgress);
if (this.el.hubPlayCtaTitle) {
this.el.hubPlayCtaTitle.textContent = `DEAL ${selVariant?.shortName || 'ACT'} · NIGHT ${romanChapter}`;
}
if (this.el.hubPlayCtaSub) {
this.el.hubPlayCtaSub.textContent = `${chapterDef.title} · Tap same Act pill to cycle Nights ${Math.floor((activeChapterNum - 1) / 3) * 3 + 1}–${Math.floor((activeChapterNum - 1) / 3) * 3 + 3}`;
}
} else if (hasRealProgress) {
const deckDef = STARTER_DECKS[state.starterDeckId] || STARTER_DECKS.wayfarer;
this.el.hubResumeCard?.classList.remove('hidden');
if (this.el.hubResumeEyebrow) {
this.el.hubResumeEyebrow.textContent =
state.phase === 'gameover'
? 'WARD SHORT'
: state.phase === 'shop'
? 'CARTERS AT THE GATE'
: state.phase === 'crossroads'
? 'CROSSROADS'
: 'ON THE OAK';
}
if (this.el.hubResumeTitle) {
this.el.hubResumeTitle.textContent = `Night ${state.roundNumber} · ${state.encounter.title}`;
}
if (this.el.hubResumeMeta) {
this.el.hubResumeMeta.textContent =
state.phase === 'gameover'
? `${state.relics.length} Keepsakes kept · Fresh shuffle ready`
: state.phase === 'shop'
? `${state.gold} half-marks · ${state.relics.length} Keepsakes`
: state.phase === 'crossroads'
? `Choose an Act Boon`
: `Ward ${state.score.toLocaleString()} / ${state.encounter.targetScore.toLocaleString()} · ${state.gold} half-marks`;
}
if (this.el.hubPlayCtaTitle) {
this.el.hubPlayCtaTitle.textContent =
state.phase === 'gameover'
? `RETRY NIGHT ${romanChapter}`
: state.phase === 'shop'
? `MEET THE CARTERS`
: state.phase === 'crossroads'
? `ENTER CROSSROADS`
: `RESUME NIGHT ${romanChapter}`;
}
if (this.el.hubPlayCtaSub) {
this.el.hubPlayCtaSub.textContent =
state.phase === 'gameover'
? `Fresh shuffle · Keeps Keepsakes & Chamber items`
: `${deckDef.name} · ${state.encounter.targetScore.toLocaleString()} Ward Strength`;
}
} else {
this.el.hubResumeCard?.classList.add('hidden');
if (this.el.hubPlayCtaTitle) {
this.el.hubPlayCtaTitle.textContent = `BEGIN NIGHT ${romanChapter}`;
}
if (this.el.hubPlayCtaSub) {
const target = state?.encounter?.targetScore || 2200;
const eqDeck = STARTER_DECKS[this.getEquippedDeckId()] || STARTER_DECKS.wayfarer;
this.el.hubPlayCtaSub.textContent = `${eqDeck.name} · ${target.toLocaleString()} Ward Strength`;
}
}
const deedsCount = Array.isArray(meta.unlockedDeeds) ? meta.unlockedDeeds.length : 0;
if (this.el.hubDeedsSub) {
this.el.hubDeedsSub.textContent = `${deedsCount}/${CHRONICLE_DEEDS.length} Deeds`;
}
const unlockAllModes = Boolean(this.options?.unlockAllModes);
const unlockedDecksCount = STARTER_DECK_LIST.filter((d) => isDeckUnlocked(d.id, meta, unlockAllModes)).length;
const canAffordDeck = STARTER_DECK_LIST.some(
(d) => !isDeckUnlocked(d.id, meta, unlockAllModes) && Number(meta.hearthEmbers || 0) >= Number(d.emberCost || 0)
);
if (this.el.hubDecksSub) {
this.el.hubDecksSub.textContent = canAffordDeck
? 'Pack Ready'
: `${unlockedDecksCount}/${STARTER_DECK_LIST.length} Packs`;
}
this.el.hubDecksDot?.classList.toggle('hidden', !canAffordDeck);
if (this.el.hubJukeboxSub) {
const favCount = (this.musicState.favorites || []).length;
const trackCount = (this.musicState.tracks || []).length || 28;
this.el.hubJukeboxSub.textContent = favCount > 0 ? `${trackCount} Songs · ${favCount} ♥` : `${trackCount} Songs`;
}
const unlockedModeCount = ['daily_chronicle', 'alternate_decks', 'royal_stakes'].filter((k) =>
this.isExpeditionUnlocked(k)
).length;
if (this.el.hubExpeditionsSub) {
this.el.hubExpeditionsSub.textContent =
unlockedModeCount === 0 ? '6 Acts + Trials' : `6 Acts · ${unlockedModeCount}/3`;
}
if (this.el.hubStatsStrip) {
this.el.hubStatsStrip.classList.toggle('hidden', isEarlyChamber);
this.el.hubStatsStrip.innerHTML = `
<span><strong>Nights Held:</strong> ${clearedSet.size}/18</span>
<span><strong>Furthest Night:</strong> ${meta.bestRound || 1}</span>
<span><strong>Peak Ward:</strong> ${(meta.bestSingleRoundScore || 0).toLocaleString()}</span>
`;
}
const chamberLevels = meta.chamberLevels || {};
const embers = Number(meta.hearthEmbers || 0);
const rank = getChamberRankInfo(chamberLevels);
const warmth = Math.min(1, rank.totalLevels / Math.max(1, rank.maxTotal));
const canAffordAny = this.getVisibleChamberUpgrades().some((u) => {
const lvl = Number(chamberLevels[u.id] || 0);
return lvl < u.maxLevel && embers >= u.costs[lvl];
});
this.el.hubScreen.style.setProperty('--chamber-warmth', warmth.toFixed(2));
const candLvl = Number(chamberLevels.sovereign_candelabra || 0);
const brazLvl = Number(chamberLevels.hearth_brazier || 0);
const tapLvl = Number(chamberLevels.wayfarer_tapestry || 0);
const hrLvl = Number(chamberLevels.chronomancer_hourglass || 0);
const apoLvl = Number(chamberLevels.apothecary_shelf || 0);
const luteLvl = Number(chamberLevels.minstrels_lute_stand || 0);
const wardLvl = Number(chamberLevels.wardstone_alcove || 0);
const winLvl = Number(chamberLevels.east_window || 0);
const teleLvl = Number(chamberLevels.brass_telescope || 0);
this.el.hubScreen.style.setProperty('--tier-candelabra', String(candLvl));
this.el.hubScreen.style.setProperty('--tier-brazier', String(brazLvl));
this.el.hubScreen.style.setProperty('--tier-tapestry', String(tapLvl));
this.el.hubScreen.style.setProperty('--tier-hourglass', String(hrLvl));
this.el.hubScreen.style.setProperty('--tier-apothecary', String(apoLvl));
this.el.hubScreen.style.setProperty('--tier-lute', String(luteLvl));
this.el.hubScreen.style.setProperty('--tier-wardstone', String(wardLvl));
this.el.hubScreen.style.setProperty('--tier-window', String(winLvl));
this.el.hubScreen.style.setProperty('--tier-telescope', String(teleLvl));
this.el.hubScreen.dataset.candelabraLvl = String(candLvl);
this.el.hubScreen.dataset.brazierLvl = String(brazLvl);
this.el.hubScreen.dataset.tapestryLvl = String(tapLvl);
this.el.hubScreen.dataset.hourglassLvl = String(hrLvl);
this.el.hubScreen.dataset.apothecaryLvl = String(apoLvl);
this.el.hubScreen.dataset.luteLvl = String(luteLvl);
this.el.hubScreen.dataset.wardstoneLvl = String(wardLvl);
this.el.hubScreen.dataset.windowLvl = String(winLvl);
this.el.hubScreen.dataset.telescopeLvl = String(teleLvl);
this.renderChamberLivingProps(chamberLevels, isIntroChamber);
if (this.el.chamberRankTitle) {
const bestStakeTier = Object.values(meta.deckVictories || {}).reduce(
(best, t) => (typeof t === 'number' && t > best ? t : best),
-1
);
const stakeSealLabels = { 1: 'IRON SEAL', 2: 'ASH SEAL', 3: "WITHER'S SEAL" };
const sealLabel = stakeSealLabels[bestStakeTier];
this.el.chamberRankTitle.innerHTML = sealLabel
? `${rank.title.toUpperCase()} <span class="stake-mastery-seal" title="Cleared Night 18 at ${sealLabel}">${sealLabel}</span>`
: rank.title.toUpperCase();
}
if (this.el.hubEmbersValue) this.el.hubEmbersValue.textContent = embers.toLocaleString();
if (this.el.hubChamberTabSub) {
this.el.hubChamberTabSub.textContent = canAffordAny
? `Upgrade Ready!`
: `${rank.totalLevels}/${rank.maxTotal} Lit`;
}
this.el.hubEmberDot?.classList.toggle('hidden', !canAffordAny);
this.el.hubChamberDot?.classList.toggle('hidden', !canAffordAny);
if (this.el.chamberRoomHint) {
this.el.chamberRoomHint.classList.toggle('hidden', !canAffordAny);
this.el.chamberRoomHint.textContent = canAffordAny
? '✦ Hearth Embers ready — tap a glowing heirloom in your Chamber to upgrade'
: '';
}
this.renderChamberRoomHotspots();
this.renderChamberGallery();
if (this.el.decksDialog?.open) this.renderDecksGallery();
this.updateHubMusicLabel();
}
updateHubMusicLabel() {
if (!this.el.hubMusicNow) return;
if (!this.musicState.enabled) {
this.el.hubMusicNow.textContent = 'Music Off';
} else if (this.musicState.trackName) {
this.el.hubMusicNow.textContent = this.musicState.trackName;
} else {
this.el.hubMusicNow.textContent = 'Lute & Hearth';
}
this.el.btnHubJukeboxTop?.classList.toggle('is-playing', Boolean(this.musicState.playing));
}
setMetaStats(stats) {
this.metaStats = stats;
if (this.hubOpen) this.renderHub();
if (this.el.chamberDialog?.open) this.renderChamberGallery();
if (this.el.decksDialog?.open) this.renderDecksGallery();
if (this.el.lettersDialog?.open) this.renderLettersDialog();
if (this.el.galleryDialog?.open) this.renderGalleryDialog();
}
setMusicState(musicState) {
this.musicState = { ...this.musicState, ...musicState };
if (this.el.btnMusic) {
const on = Boolean(this.musicState.enabled);
this.el.btnMusic.setAttribute('aria-pressed', String(on));
this.el.btnMusic.classList.toggle('audio-off', !on);
}
this.updateHubMusicLabel();
this.syncOptionsDialogValues();
if (this.el.jukeboxDialog?.open) {
this.renderJukebox();
}
if (this.hubOpen && this.el.hubJukeboxSub) {
const favCount = (this.musicState.favorites || []).length;
const trackCount = (this.musicState.tracks || []).length || 28;
this.el.hubJukeboxSub.textContent = favCount > 0 ? `${trackCount} Songs · ${favCount} ♥` : `${trackCount} Songs`;
}
}
setSfxMuted(muted) {
this.sfxMuted = Boolean(muted);
if (this.el.btnMute) {
this.el.btnMute.innerHTML = `<span class="btn-ico">${iconSvg(this.sfxMuted ? 'soundOff' : 'soundOn')}</span>`;
this.el.btnMute.setAttribute('aria-pressed', String(this.sfxMuted));
this.el.btnMute.classList.toggle('audio-off', this.sfxMuted);
}
this.syncOptionsDialogValues();
}
bindControls() {
this.el.btnHint.addEventListener('click', () => {
this.hideTooltip();
this.actions.onHint?.();
});
this.el.btnHint.addEventListener('mouseenter', () => {
const mode = this.lastState?.gameMode || 'klondike';
const vName = SOLITAIRE_VARIANTS[mode]?.name || 'Klondike';
this.showTooltip(
this.el.btnHint,
`Tactical Hint (H) · ${vName} Guide`,
'Free Aid',
`Highlights the highest-priority legal move and reveals a one-tap ${vName} Rules Guide button.`
);
});
this.el.btnHint.addEventListener('mouseleave', () => this.hideTooltip());
this.el.btnFunUndo?.addEventListener('click', () => {
if (this.el.btnFunUndo.disabled) return;
this.actions.onRewind();
});
this.el.btnRewind.addEventListener('click', () => {
this.hideTooltip();
this.hideFoulCallout();
this.actions.onRewind();
});
this.el.btnRewind.addEventListener('mouseenter', () => {
if (this.lastState?.funMode) {
this.showTooltip(
this.el.btnRewind,
'Undo (Unlimited)',
'Fun Mode',
'Step back as many moves as you like — free and unlimited in Fun Mode.'
);
return;
}
const left = this.lastState?.rewindsLeft ?? 0;
const max = this.lastState?.maxRewinds ?? 1;
this.showTooltip(
this.el.btnRewind,
`Rewind (${left}/${max})`,
'Special Move',
'Undoes your last move or draw. Rewinds are limited each night — replenish with Turn of the Glass or the Window-Sill Sandglass.'
);
});
this.el.btnRewind.addEventListener('mouseleave', () => this.hideTooltip());
this.el.btnFunNewDeal?.addEventListener('click', () => {
this.hideTooltip();
const s = this.lastState;
if (s && s.phase === 'playing' && (s.movesMade || 0) > 0 && this.el.confirmDialog && typeof this.el.confirmDialog.showModal === 'function') {
this._confirmMode = 'fun_new_deal';
if (this.el.confirmDialogTitle) this.el.confirmDialogTitle.textContent = 'Start a New Deal?';
if (this.el.confirmDialogBody) {
const gName = SOLITAIRE_VARIANTS[s.gameMode || 'klondike']?.name || 'Solitaire';
this.el.confirmDialogBody.textContent = `Deal a fresh ${gName} game right now? Your current hand will be replaced.`;
}
if (this.el.confirmDialogCancel) this.el.confirmDialogCancel.textContent = 'Keep Playing';
if (this.el.confirmDialogOk) this.el.confirmDialogOk.textContent = 'Deal New Game';
this.el.confirmDialog.returnValue = '';
this.el.confirmDialog.showModal();
return;
}
this.actions.onFunNewDeal?.();
});
this.el.btnFunRules?.addEventListener('click', () => {
this.hideTooltip();
this.openVariantTutorial(this.lastState?.gameMode || 'klondike', 0);
});
this.el.btnFunResumePlay?.addEventListener('click', () => {
this.closeHub();
this.actions.onResumeFunGame?.();
});
this.el.btnFunSwitchStandard?.addEventListener('click', () => {
this.actions.onSwitchPlayMode?.(false);
});
this.el.btnFunHubOptions?.addEventListener('click', () => {
this.openOptions();
});
this.el.optModeStandard?.addEventListener('click', () => {
if (this.options.funMode) {
this.el.optionsDialog?.close();
this.actions.onSwitchPlayMode?.(false);
}
});
this.el.optModeFun?.addEventListener('click', () => {
if (!this.options.funMode) {
this.el.optionsDialog?.close();
this.actions.onSwitchPlayMode?.(true);
}
});
this.el.optExportFile?.addEventListener('click', () => {
this.actions.onExportSaveFile?.();
});
this.el.optExportCode?.addEventListener('click', () => {
this.actions.onExportSaveCode?.();
});
this.el.optOpenImport?.addEventListener('click', () => {
this.el.optionsDialog?.close();
this.openSaveTransferDialog('import');
});
this.el.btnSaveChooseFile?.addEventListener('click', () => {
this.el.saveImportFileInput?.click();
});
this.el.saveImportFileInput?.addEventListener('change', async (e) => {
const file = e.target?.files?.[0];
if (!file) return;
if (this.el.saveFileName) this.el.saveFileName.textContent = file.name;
try {
const text = await file.text();
if (this.el.saveTransferTextarea) this.el.saveTransferTextarea.value = text;
this.validateImportInputAndRenderPreview(text);
} catch {
if (this.el.saveTransferError) {
this.el.saveTransferError.textContent = 'Could not read the selected file.';
this.el.saveTransferError.classList.remove('hidden');
}
}
});
this.el.saveTransferTextarea?.addEventListener('input', () => {
if (this._saveTransferMode === 'import') {
this.validateImportInputAndRenderPreview(this.el.saveTransferTextarea.value);
}
});
this.el.btnSaveTransferCancel?.addEventListener('click', () => {
this.el.saveTransferDialog?.close();
});
this.el.btnSaveTransferCopy?.addEventListener('click', async () => {
const code = this.el.saveTransferTextarea?.value || '';
if (!code) return;
let copied = false;
try {
if (navigator.clipboard?.writeText) {
await navigator.clipboard.writeText(code);
copied = true;
}
} catch {
copied = false;
}
if (!copied && this.el.saveTransferTextarea) {
this.el.saveTransferTextarea.focus();
this.el.saveTransferTextarea.select();
try {
copied = document.execCommand('copy');
} catch {
copied = false;
}
}
this.showToast(
copied
? 'Save code copied to clipboard! Paste it on your other device.'
: 'Select and copy the text in the box above.',
3200
);
});
this.el.btnSaveTransferApply?.addEventListener('click', async () => {
if (!this._pendingImportText) return;
this.el.btnSaveTransferApply.disabled = true;
this.el.btnSaveTransferApply.textContent = 'Restoring…';
const ok = await this.actions.onImportSaveBackup?.(this._pendingImportText);
if (!ok) {
this.el.btnSaveTransferApply.disabled = false;
this.el.btnSaveTransferApply.textContent = 'Restore Save & Reload';
}
});
this.el.btnMissedLog?.addEventListener('click', () => {
this.hideTooltip();
if (this.lastState) this.openMissedLog(this.lastState);
});
this.el.btnMidEvent?.addEventListener('click', () => {
this.hideTooltip();
this.dismissVisitorArrivalToast(true);
if (this.lastState) this.openMidEventDialog(this.lastState);
});
this.el.btnSlipDraw?.addEventListener('click', () => {
this.hideTooltip();
this.actions.onSlipDrawOne?.();
});
if (this.el.midEventDialog) {
const midDlg = this.el.midEventDialog;
midDlg.addEventListener('close', () => {
midDlg.returnValue = '';
this._showingVisitorReply = false;
this._activeVisitorDef = null;
voicePlayer.stop();
});
}
this.el.midEventDeclineBtn?.addEventListener('click', () => {
const def = this._activeVisitorDef;
if (def?.eryssReply) {
this._showingVisitorReply = true;
this.actions.onResolveMidEvent?.('decline');
this.showVisitorEryssReply(def);
} else {
this.el.midEventDialog?.close();
this.actions.onResolveMidEvent?.('decline');
}
});
window.addEventListener('pointerdown', () => this.hideTooltip(), { capture: true, passive: true });
window.addEventListener('blur', () => this.hideTooltip());
window.addEventListener('scroll', () => this.hideTooltip(), { capture: true, passive: true });
window.addEventListener(
'pointermove',
(e) => {
if (!this.tooltipAnchor) return;
if (!this.tooltipAnchor.isConnected) {
this.hideTooltip();
return;
}
const r = this.tooltipAnchor.getBoundingClientRect();
if (
r.width === 0 ||
r.height === 0 ||
e.clientX < r.left - 8 ||
e.clientX > r.right + 8 ||
e.clientY < r.top - 8 ||
e.clientY > r.bottom + 8
) {
this.hideTooltip();
}
},
{ passive: true }
);
this.el.btnUpgrades?.addEventListener('click', () => {
if (!this.lastState) return;
this.openUpgradesInspector(this.lastState);
});
this.el.relicShelf?.addEventListener('click', (e) => {
if (e.target.closest('.relic-chip')) return;
if (!this.lastState) return;
this.openUpgradesInspector(this.lastState);
});
this.el.btnDeck.addEventListener('click', () => {
if (!this.lastState) return;
this.overlayMode = 'deck_viewer';
this.renderDeckViewerModal(this.lastState);
});
this.el.btnJukebox?.addEventListener('click', () => {
this.hideTooltip();
this.openJukebox();
});
this.el.btnMusic.addEventListener('click', (e) => {
if (e.shiftKey) {
this.actions.onNextMusicTrack?.();
return;
}
this.actions.onToggleMusic?.();
});
this.el.btnMute.addEventListener('click', () => {
const muted = this.actions.onToggleMute();
this.setSfxMuted(muted);
});
this.el.btnOptions.addEventListener('click', () => this.openOptions());
this.el.btnOptions.addEventListener('mouseenter', () => {
this.showTooltip(
this.el.btnOptions,
'Options (O)',
'Preferences',
'Adjust Music & Sound FX volumes, pick soundtrack tracks, or customize controls.'
);
});
this.el.btnOptions.addEventListener('mouseleave', () => this.hideTooltip());
this.el.btnHub.addEventListener('click', () => {
this.hideTooltip();
this.openHub();
});
this.el.btnHub.addEventListener('mouseenter', () => {
this.showTooltip(
this.el.btnHub,
"Warden's Chamber",
'Return Anytime',
"Step back to Eryss's tower room to spend Embers, read Morwen's Letters, or visit the Gallery. Your current Night stays saved."
);
});
this.el.btnHub.addEventListener('mouseleave', () => this.hideTooltip());
const bindInfoTip = (el, title, subtitle, desc) => {
if (!el) return;
el.addEventListener('mouseenter', () => this.showTooltip(el, title, subtitle, desc));
el.addEventListener('focus', () => this.showTooltip(el, title, subtitle, desc));
el.addEventListener('mouseleave', () => this.hideTooltip());
el.addEventListener('blur', () => this.hideTooltip());
};
bindInfoTip(
this.el.ledgerPanel,
'Ward Strength',
'Nightly Threshold',
'Points earned from plays toward tonight’s mark. Reach Ward Strength to bank Embers & half-marks; clear the full board to advance.'
);
bindInfoTip(
this.el.multPill,
'Ward Multiplier',
'Streak Bonus',
'Multiplies points scored by every play. Back-to-back scoring moves build your streak; drawing from stock trims the streak bonus.'
);
bindInfoTip(
this.el.goldPill,
'Silver Half-Marks',
'Carter Currency',
'Silver coin spent with the Carters at the Gate between Nights to acquire Keepsakes, Letters, and permanent card marks.'
);
bindInfoTip(
this.el.saveIndicator,
'Auto-Saved',
'Local Progress',
'Your current Night, cards on the oak, and Chamber progress are saved automatically after every move.'
);
bindInfoTip(
this.el.btnMusic,
'Background Music',
'Soundtrack',
'Toggle Greyveil soundtrack. Shift+Click to skip to the next ballad, or open the Songbook in Options.'
);
bindInfoTip(
this.el.btnMute,
'Sound Effects',
'Card & Bell Foley',
'Toggle tactile card snaps, chimes, and hearth foley. Character Voice-Overs have their own toggle in Options.'
);
this.el.btnHubPlayCampaign?.addEventListener('click', () => {
const activeRunCh = this.hasActiveRun && this.lastState?.encounter ? this.lastState.roundNumber || 1 : null;
if (this.selectedHubChapter && this.selectedHubChapter !== activeRunCh) {
const ch = this.selectedHubChapter;
this.selectedHubChapter = null;
this.openedOverlayFromHub = false;
this.closeHub();
this.overlayMode = null;
this.actions.onStartSelectedChapter?.(ch);
return;
}
this.selectedHubChapter = null;
this.actions.onStartCampaign?.();
});
this.el.btnHubRestartCampaign?.addEventListener('click', () => {
this.openedOverlayFromHub = false;
this.closeHub();
this.overlayMode = null;
this.actions.onStartRunWithDeck?.(this.getEquippedDeckId(), null, 'oak');
});
this.el.btnHubEmbers?.addEventListener('click', () => this.openChamberDialog());
document.querySelectorAll('#link-hub-library, .splash-library-link, .library-return-btn').forEach((link) => {
link.addEventListener('click', () => {
if (this.metaStats) syncWellonLibraryChronicle(this.metaStats);
});
});
this.el.btnHubChamber?.addEventListener('click', () => this.openChamberDialog());
this.el.btnHubDecks?.addEventListener('click', () => this.openDecksDialog());
this.el.btnHubLetters?.addEventListener('click', () => this.openLettersDialog());
this.el.btnHubGallery?.addEventListener('click', () => this.openGalleryDialog());
this.el.btnHubExpeditions?.addEventListener('click', () => this.openExpeditionsDialog());
this.el.letterCardDialog?.addEventListener('close', () => {
const id = this._activeLetterCardId;
this._activeLetterCardId = null;
if (id) this.actions.onMarkLetterSeen?.(id);
});
this.el.btnHubJukeboxTop?.addEventListener('click', () => this.openJukebox());
this.el.btnHubJukebox?.addEventListener('click', () => this.openJukebox());
this.el.btnHubDeeds?.addEventListener('click', () => {
this.openedOverlayFromHub = true;
this.closeHub();
this.chronicleTab = 'deeds';
this.overlayMode = 'deck_viewer';
if (this.lastState) {
this.renderDeckViewerModal(this.lastState);
} else {
this.renderDeedsOnlyFallback();
}
});
this.el.btnHubOptions?.addEventListener('click', () => this.openOptions());
this.el.btnJbNowHeart?.addEventListener('click', () => {
const cur = this.musicState.trackFilename;
if (cur) this.actions.onToggleFavoriteTrack?.(cur);
});
this.el.btnJbNowDislike?.addEventListener('click', () => {
const cur = this.musicState.trackFilename;
if (cur) this.actions.onToggleDislikeTrack?.(cur);
});
this.el.btnJbPrev?.addEventListener('click', () => this.actions.onPrevMusicTrack?.());
this.el.btnJbNext?.addEventListener('click', () => this.actions.onNextMusicTrack?.());
this.el.btnJbPlay?.addEventListener('click', () => {
if (!this.musicState.enabled || !this.musicState.playing) {
if (!this.musicState.enabled) {
this.actions.onToggleMusic?.();
} else if (this.musicState.trackFilename) {
this.actions.onSelectMusicTrack?.(this.musicState.trackFilename);
} else {
this.actions.onNextMusicTrack?.();
}
} else {
this.actions.onToggleMusic?.();
}
});
const jbTabs = Array.from(this.el.jukeboxFilters?.querySelectorAll('[data-jb-filter]') || []);
jbTabs.forEach((btn, idx) => {
btn.addEventListener('click', () => {
this.jukeboxFilter = btn.dataset.jbFilter || 'all';
this.renderJukebox();
});
btn.addEventListener('keydown', (e) => {
if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
e.preventDefault();
const dir = e.key === 'ArrowRight' ? 1 : -1;
const nextBtn = jbTabs[(idx + dir + jbTabs.length) % jbTabs.length];
if (!nextBtn) return;
this.jukeboxFilter = nextBtn.dataset.jbFilter || 'all';
this.renderJukebox();
nextBtn.focus();
});
});
this.el.modalBackdrop?.addEventListener('keydown', (e) => {
if (e.key !== 'Tab' || this.el.modalBackdrop.classList.contains('hidden')) return;
const focusable = Array.from(
this.el.modalCard?.querySelectorAll(
'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
) || []
).filter((el) => el.offsetParent !== null);
if (!focusable.length) {
e.preventDefault();
this.el.modalCard?.focus();
return;
}
const first = focusable[0];
const last = focusable[focusable.length - 1];
if (e.shiftKey && (document.activeElement === first || document.activeElement === this.el.modalCard)) {
e.preventDefault();
last.focus();
} else if (!e.shiftKey && document.activeElement === last) {
e.preventDefault();
first.focus();
}
});
this.el.btnIntroSkip?.addEventListener('click', () => {
voicePlayer.stop();
if (this.introMode === 'epilogue') {
this.closeEpilogue('continue');
} else {
this.actions.onPrologueAdvanceFromFirstPanel?.();
this.closePrologue(true);
}
});
this.el.btnIntroPrev?.addEventListener('click', () => {
if (this.tutorialStep > 0) {
voicePlayer.stop();
this.tutorialStep -= 1;
this.renderTutorialStep();
this.renderChamberRoomHotspots();
}
});
this.el.btnIntroSecondary?.addEventListener('click', () => {
voicePlayer.stop();
if (this.introMode === 'epilogue') {
this.closeEpilogue('chamber');
}
});
this.el.btnIntroNext?.addEventListener('click', () => {
voicePlayer.stop();
if (this.introMode === 'epilogue') {
if (this.tutorialStep < EPILOGUE_STEPS.length - 1) {
this.tutorialStep += 1;
this.renderTutorialStep();
} else {
this.closeEpilogue('continue');
}
return;
}
if (this.tutorialStep === 3) {
this.actions.onPrologueClaimCandelabra?.();
}
if (this.tutorialStep < 4) {
const wasFirstPanel = this.tutorialStep === 0;
this.tutorialStep += 1;
this.renderTutorialStep();
this.renderChamberRoomHotspots();
if (wasFirstPanel) {
this.actions.onPrologueAdvanceFromFirstPanel?.();
}
} else {
this.actions.onPrologueAdvanceFromFirstPanel?.();
this.closePrologue(true);
}
});
this.el.btnTourListen?.addEventListener('click', (e) => {
e.stopPropagation();
const vid = this.el.btnTourListen?.dataset?.voiceId;
if (!vid) return;
if (voicePlayer.currentId === vid && voicePlayer.isPlaying()) {
voicePlayer.stop();
} else {
voicePlayer.play(vid, { force: true });
}
});
this.el.btnTourSkip?.addEventListener('click', () => this.closeChamberTour(true));
this.el.btnTourPrev?.addEventListener('click', () => {
voicePlayer.stop();
if (this.chamberTourStep > 0) {
this.chamberTourStep -= 1;
this.renderChamberTourStep();
}
});
this.el.btnTourNext?.addEventListener('click', () => {
voicePlayer.stop();
if (this.chamberTourStep < 3) {
this.chamberTourStep += 1;
this.renderChamberTourStep();
} else {
this.closeChamberTour(true);
}
});
this.el.optMusicEnabled?.addEventListener('change', () => {
if (this.el.optMusicEnabled.checked !== this.musicState.enabled) {
this.actions.onToggleMusic?.();
}
});
this.el.optMusicVolume?.addEventListener('input', () => {
const pct = Number(this.el.optMusicVolume.value);
if (this.el.optMusicVolLabel) this.el.optMusicVolLabel.textContent = `${pct}%`;
this.actions.onChangeOptions?.({ musicVolume: pct / 100 });
});
this.el.optTrackSelect?.addEventListener('change', () => {
this.actions.onSelectMusicTrack?.(this.el.optTrackSelect.value);
});
this.el.optTrackNext?.addEventListener('click', () => {
this.actions.onNextMusicTrack?.();
});
this.el.optOpenJukebox?.addEventListener('click', () => {
this.el.optionsDialog?.close();
this.openJukebox();
});
this.el.optSfxEnabled?.addEventListener('change', () => {
const wantMuted = !this.el.optSfxEnabled.checked;
if (wantMuted !== this.sfxMuted) {
const muted = this.actions.onToggleMute();
this.setSfxMuted(muted);
}
});
this.el.optSfxVolume?.addEventListener('input', () => {
const pct = Number(this.el.optSfxVolume.value);
if (this.el.optSfxVolLabel) this.el.optSfxVolLabel.textContent = `${pct}%`;
this.actions.onChangeOptions?.({ sfxVolume: pct / 100 });
});
this.el.optSfxTest?.addEventListener('click', () => {
this.actions.onTestSfx?.();
});
this.el.optVoiceEnabled?.addEventListener('change', () => {
this.actions.onChangeOptions?.({ voiceEnabled: this.el.optVoiceEnabled.checked });
});
this.el.optVoiceVolume?.addEventListener('input', () => {
const pct = Number(this.el.optVoiceVolume.value);
if (this.el.optVoiceVolLabel) this.el.optVoiceVolLabel.textContent = `${pct}%`;
this.actions.onChangeOptions?.({ voiceVolume: pct / 100 });
});
document.addEventListener('click', (e) => {
const btn = e.target?.closest?.('[data-voice-id]');
if (!btn) return;
const vid = btn.dataset.voiceId;
if (vid && voicePlayer.hasClip(vid)) {
voicePlayer.play(vid, { force: true });
}
});
this.el.letterCardDialog?.addEventListener('close', () => {
voicePlayer.stop();
if (this._deferredBannerVoice && !this.el.chapterLoreBanner?.classList.contains('hidden')) {
const seq = this._deferredBannerVoice;
this._deferredBannerVoice = null;
voicePlayer.playSequence(seq);
} else {
this._deferredBannerVoice = null;
}
});
this.el.btnPouchDrawerToggle?.addEventListener('click', () => {
this.setPouchDrawerOpen(!this._pouchDrawerOpen);
});
this.el.btnPouchDrawerClose?.addEventListener('click', () => {
this.setPouchDrawerOpen(false);
});
document.addEventListener(
'pointerdown',
(e) => {
if (!this._pouchDrawerOpen || !this.isSmallPouchViewport()) return;
const wrap = this.el.scrollPouchWrap;
if (wrap && !wrap.contains(e.target)) {
this.setPouchDrawerOpen(false);
}
},
{ capture: true, passive: true }
);
document.addEventListener('keydown', (e) => {
if (e.key === 'Escape' && this._pouchDrawerOpen && this.isSmallPouchViewport()) {
this.setPouchDrawerOpen(false);
}
});
this.el.lettersDialog?.addEventListener('close', () => {
voicePlayer.stop();
});
this.el.optAmbience?.addEventListener('change', () => {
this.actions.onChangeOptions?.({ ambienceEnabled: this.el.optAmbience.checked });
});
this.el.optHaptics?.addEventListener('change', () => {
this.actions.onChangeOptions?.({ hapticsEnabled: this.el.optHaptics.checked });
});
installFullscreen(() => {
this.syncFullscreenOption();
scheduleTopRailFit();
});
this.el.optFullscreen?.addEventListener('change', () => {
setFullscreenPreference(this.el.optFullscreen.checked).finally(() => this.syncFullscreenOption());
});
installTopRailFit();
this.el.bountyPill?.addEventListener('click', () => {
const full = this.el.bountyPill.title || this.el.bountyPill.textContent.trim();
if (full) this.showToast(full, 3600);
});
this.el.optSmartTap?.addEventListener('change', () => {
this.actions.onChangeOptions?.({ singleTapSmartMove: this.el.optSmartTap.checked });
});
this.el.optMistakeCoach?.addEventListener('change', () => {
this.actions.onChangeOptions?.({ earlyMistakeCoach: this.el.optMistakeCoach.checked });
});
const bindGuidedToggle = (el, key) => {
el?.addEventListener('change', () => {
const nextGuided = { ...(this.options.guidedModes || {}), [key]: el.checked };
this.actions.onChangeOptions?.({ guidedModes: nextGuided });
});
};
bindGuidedToggle(this.el.optGuidedKlondike, 'klondike');
bindGuidedToggle(this.el.optGuidedTripeaks, 'tripeaks');
bindGuidedToggle(this.el.optGuidedPyramid, 'pyramid');
bindGuidedToggle(this.el.optGuidedFreecell, 'freecell');
bindGuidedToggle(this.el.optGuidedSpider, 'spider');
bindGuidedToggle(this.el.optGuidedYukon, 'yukon');
this.el.optSuitTheme?.addEventListener('change', () => {
this.actions.onChangeOptions?.({ suitTheme: this.el.optSuitTheme.value });
});
this.el.optAnimSpeed?.addEventListener('change', () => {
this.actions.onChangeOptions?.({ animationSpeed: this.el.optAnimSpeed.value });
});
this.el.optUnlockAll?.addEventListener('change', () => {
this.actions.onChangeOptions?.({ unlockAllModes: this.el.optUnlockAll.checked });
if (this.hubOpen) this.renderHub();
});
this.el.optReplayTutorial?.addEventListener('click', () => {
this.el.optionsDialog?.close();
this.introMode = 'prologue';
this.openHub(true);
this.tutorialLaunchFirstDeal = false;
this.renderTutorialStep();
});
this.el.optReplayEpilogue?.addEventListener('click', () => {
if (!isEpilogueUnlocked(this.metaStats)) return;
this.el.optionsDialog?.close();
this.openEpilogue({ afterFinale: false });
});
this.el.optReplayTour?.addEventListener('click', () => {
this.el.optionsDialog?.close();
this.openHub();
this.openChamberTour(0);
});
this.el.optTripeaksGuide?.addEventListener('click', () => {
this.el.optionsDialog?.close();
this.openVariantTutorial('tripeaks', 0);
});
this.el.optPlayTripeaks?.addEventListener('click', () => {
this.el.optionsDialog?.close();
this.openedOverlayFromHub = false;
this.closeHub();
this.overlayMode = null;
this.actions.onStartTriPeaksShowcase?.();
});
this.el.optPyramidGuide?.addEventListener('click', () => {
this.el.optionsDialog?.close();
this.openVariantTutorial('pyramid', 0);
});
this.el.optPlayPyramid?.addEventListener('click', () => {
this.el.optionsDialog?.close();
this.openedOverlayFromHub = false;
this.closeHub();
this.overlayMode = null;
this.actions.onStartPyramidShowcase?.();
});
this.el.optFreecellGuide?.addEventListener('click', () => {
this.el.optionsDialog?.close();
this.openVariantTutorial('freecell', 0);
});
this.el.optPlayFreecell?.addEventListener('click', () => {
this.el.optionsDialog?.close();
this.openedOverlayFromHub = false;
this.closeHub();
this.overlayMode = null;
this.actions.onStartFreeCellShowcase?.();
});
this.el.optSpiderGuide?.addEventListener('click', () => {
this.el.optionsDialog?.close();
this.openVariantTutorial('spider', 0);
});
this.el.optPlaySpider?.addEventListener('click', () => {
this.el.optionsDialog?.close();
this.openedOverlayFromHub = false;
this.closeHub();
this.overlayMode = null;
this.actions.onStartSpiderShowcase?.();
});
this.el.optYukonGuide?.addEventListener('click', () => {
this.el.optionsDialog?.close();
this.openVariantTutorial('yukon', 0);
});
this.el.optPlayYukon?.addEventListener('click', () => {
this.el.optionsDialog?.close();
this.openedOverlayFromHub = false;
this.closeHub();
this.overlayMode = null;
this.actions.onStartYukonShowcase?.();
});
this.el.variantTag?.addEventListener('click', () => {
const mode = this.lastState?.gameMode || 'klondike';
if (mode === 'tripeaks' || mode === 'pyramid' || mode === 'freecell' || mode === 'spider' || mode === 'yukon') {
this.openVariantTutorial(mode, 0);
}
});
this.el.btnVtutSkip?.addEventListener('click', () => {
this.closeVariantTutorial(true);
});
this.el.btnVtutPrev?.addEventListener('click', () => {
if (this.variantTutorialStep > 0) {
this.variantTutorialStep -= 1;
this.renderVariantTutorialStep();
}
});
this.el.btnVtutNext?.addEventListener('click', () => {
if (this.variantTutorialStep < 2 && !this.isFunGuide()) {
this.variantTutorialStep += 1;
this.renderVariantTutorialStep();
} else {
this.closeVariantTutorial(true);
}
});
this.el.variantTutorialDialog?.addEventListener('close', () => {
this.actions.onVariantTutorialFinished?.(this.variantTutorialId);
});
this.el.optResetRun?.addEventListener('click', () => {
if (!this._resetRunArmed) {
this._resetRunArmed = true;
this.el.optResetRun.textContent = 'Confirm Clear?';
clearTimeout(this._resetRunTimer);
this._resetRunTimer = setTimeout(() => {
this._resetRunArmed = false;
this.el.optResetRun.textContent = 'Clear Saved Run';
}, 3500);
return;
}
this._resetRunArmed = false;
this.el.optResetRun.textContent = 'Cleared!';
this.actions.onClearSavedRun?.();
});
this.el.optResetMeta?.addEventListener('click', () => {
if (!this._resetMetaArmed) {
this._resetMetaArmed = true;
this.el.optResetMeta.textContent = 'Confirm Reset?';
clearTimeout(this._resetMetaTimer);
this._resetMetaTimer = setTimeout(() => {
this._resetMetaArmed = false;
this.el.optResetMeta.textContent = 'Reset Stats';
}, 3500);
return;
}
this._resetMetaArmed = false;
this.el.optResetMeta.textContent = 'Stats Reset!';
this.actions.onResetMetaStats?.();
});
this.el.optFactoryReset?.addEventListener('click', () => {
if (!this._factoryResetArmed) {
this._factoryResetArmed = true;
this.el.optFactoryReset.textContent = 'Click Again to Restart!';
this.el.optFactoryReset.classList.add('confirm-armed');
clearTimeout(this._factoryResetTimer);
this._factoryResetTimer = setTimeout(() => {
this._factoryResetArmed = false;
this.el.optFactoryReset.textContent = 'Start Over';
this.el.optFactoryReset.classList.remove('confirm-armed');
}, 5000);
return;
}
this._factoryResetArmed = false;
clearTimeout(this._factoryResetTimer);
this.el.optFactoryReset.textContent = 'Restarting…';
this.el.optFactoryReset.disabled = true;
this.el.optionsDialog?.close();
this.actions.onFactoryReset?.();
});
this.el.btnReplayPrev?.addEventListener('click', () => {
if (!this.replayMistakes.length) return;
this.selectReplayIndex((this.replayIndex - 1 + this.replayMistakes.length) % this.replayMistakes.length);
});
this.el.btnReplayNext?.addEventListener('click', () => {
if (!this.replayMistakes.length) return;
this.selectReplayIndex((this.replayIndex + 1) % this.replayMistakes.length);
});
this.el.btnReplayPlay?.addEventListener('click', () => {
if (!this.replayTheater) return;
const next = !this.replayTheater.playing;
this.replayTheater.setPlaying(next);
this.el.btnReplayPlay.textContent = next ? '⏸ Pause' : '▶ Play';
});
this.el.btnReplaySpeed?.addEventListener('click', () => {
const speeds = [1.0, 1.5, 0.75];
this.replaySpeedIdx = (this.replaySpeedIdx + 1) % speeds.length;
const sp = speeds[this.replaySpeedIdx];
this.replayTheater?.setSpeed(sp);
this.el.btnReplaySpeed.textContent = `${sp.toFixed(sp === 0.75 ? 2 : 1)}×`;
});
this.el.btnReplayRetrySeed?.addEventListener('click', () => {
const st = this.lastState;
this.el.replayDialog?.close();
if (st) {
this.actions.onStartRunWithDeck?.(st.starterDeckId || 'wayfarer', st.seedCode, st.stakeId || 'oak');
}
});
this.el.btnReplayClose?.addEventListener('click', () => {
this.el.replayDialog?.close();
});
this.el.replayDialog?.addEventListener('close', () => {
this.replayTheater?.stop();
});
if (!('closedBy' in HTMLDialogElement.prototype)) {
[
this.el.confirmDialog,
this.el.wardHoldsDialog,
this.el.optionsDialog,
this.el.variantTutorialDialog,
this.el.missedLogDialog,
this.el.midEventDialog,
this.el.jukeboxDialog,
this.el.chamberDialog,
this.el.decksDialog,
this.el.lettersDialog,
this.el.galleryDialog,
this.el.letterCardDialog,
this.el.expeditionsDialog,
this.el.upgradesDialog,
this.el.replayDialog,
this.el.saveTransferDialog,
]
.filter(Boolean)
.forEach((dialog) => {
const isOutside = (e) => {
const r = dialog.getBoundingClientRect();
return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
};
let pressedOutside = false;
dialog.addEventListener('pointerdown', (e) => {
pressedOutside = isOutside(e);
});
dialog.addEventListener('pointerup', (e) => {
if (pressedOutside && isOutside(e)) dialog.close();
});
});
}
this.el.btnCancelScroll.addEventListener('click', () => this.actions.onCancelScroll());
this.el.btnTallyStalled.addEventListener('click', () => {
if (this.lastState?.funMode) {
this.actions.onFunNewDeal?.();
} else {
this.actions.onTallyRound();
}
});
this.el.btnClaimVictory.addEventListener('click', () => {
if (!this.lastState || this.lastState.phase !== 'playing') return;
if (this.lastState.boardCleared) {
this.actions.onTallyRound();
return;
}
if (this.el.confirmDialog && typeof this.el.confirmDialog.showModal === 'function') {
const s = this.lastState;
this._confirmMode = 'tally';
if (this.el.confirmDialogTitle) this.el.confirmDialogTitle.textContent = 'Leave With Your Spoils?';
this.el.confirmDialogBody.textContent = `Are you sure you want to leave Night ${s.roundNumber} with your banked spoils (${s.score.toLocaleString()} / ${s.encounter.targetScore.toLocaleString()} Ward Strength)? You will keep your half-marks and Hearth Embers to upgrade with the Carters and Chamber, then re-deal Night ${s.roundNumber}. Clear every card to win the Night and move on.`;
if (this.el.confirmDialogCancel) this.el.confirmDialogCancel.textContent = 'Keep Playing';
if (this.el.confirmDialogOk) this.el.confirmDialogOk.textContent = 'Bank Spoils & Leave';
this.el.confirmDialog.returnValue = '';
this.el.confirmDialog.showModal();
} else {
this.actions.onTallyRound();
}
});
this.el.btnAutoComplete.addEventListener('click', () => this.actions.onAutoComplete());
this.el.btnEndDeal.addEventListener('click', () => {
if (!this.lastState || this.lastState.phase !== 'playing') return;
if (this.lastState.score >= this.lastState.encounter.targetScore) {
this.el.btnClaimVictory.click();
return;
}
if (this.el.confirmDialog && typeof this.el.confirmDialog.showModal === 'function') {
this._confirmMode = 'tally';
if (this.el.confirmDialogTitle) this.el.confirmDialogTitle.textContent = 'End This Vigil Early?';
this.el.confirmDialogBody.textContent = `You have ${this.lastState.score.toLocaleString()} of ${this.lastState.encounter.targetScore.toLocaleString()} Ward Strength. Ending before the ward holds means claiming no half-marks or embers and facing this night again.`;
if (this.el.confirmDialogCancel) this.el.confirmDialogCancel.textContent = 'Keep Watch';
if (this.el.confirmDialogOk) this.el.confirmDialogOk.textContent = 'End Vigil & Tally';
this.el.confirmDialog.returnValue = '';
this.el.confirmDialog.showModal();
} else {
this.actions.onTallyRound();
}
});
if (this.el.wardHoldsDialog) {
this.el.wardHoldsDialog.addEventListener('close', () => {
if (this.el.wardHoldsDontShow?.checked) {
try {
localStorage.setItem('solutide_hide_ward_holds_notice_v1', '1');
} catch {
}
}
});
}
if (this.el.casketPickerSkip) {
this.el.casketPickerSkip.addEventListener('click', () => {
this.el.casketPickerDialog?.close();
this.actions.onResolveCasket(null);
});
}
if (this.el.confirmDialog) {
const dialog = this.el.confirmDialog;
dialog.addEventListener('close', () => {
const result = dialog.returnValue;
const mode = this._confirmMode || 'tally';
this._confirmMode = 'tally';
dialog.returnValue = '';
if (result === 'confirm') {
if (mode === 'fun_new_deal') {
this.actions.onFunNewDeal?.();
} else {
this.actions.onTallyRound();
}
}
});
}
window.addEventListener('keydown', (e) => {
const interactiveSel = 'button, a, input, textarea, select, [role="button"]';
const focusedEl = e.target?.closest?.(interactiveSel) || document.activeElement?.closest?.(interactiveSel);
if (focusedEl && e.key !== 'Escape') {
return;
}
if (
this.el.confirmDialog?.open ||
this.el.wardHoldsDialog?.open ||
this.el.casketPickerDialog?.open ||
this.el.optionsDialog?.open ||
this.el.variantTutorialDialog?.open ||
this.el.missedLogDialog?.open ||
this.el.midEventDialog?.open ||
this.el.jukeboxDialog?.open ||
this.el.chamberDialog?.open ||
this.el.decksDialog?.open ||
this.el.lettersDialog?.open ||
this.el.galleryDialog?.open ||
this.el.letterCardDialog?.open ||
this.el.expeditionsDialog?.open ||
this.el.upgradesDialog?.open ||
this.el.replayDialog?.open
) {
return;
}
const splashEl = document.getElementById('splash-screen');
if (splashEl && !splashEl.classList.contains('fade-out')) {
return;
}
if (!e.metaKey && !e.ctrlKey && !e.altKey && (e.key === 'o' || e.key === 'O')) {
this.openOptions();
return;
}
if (this.hubOpen) {
return;
}
const canPlayHotkeys = !this.overlayMode && this.lastState?.phase === 'playing' && !e.metaKey && !e.ctrlKey && !e.altKey;
if (canPlayHotkeys && (e.key === 'z' || e.key === 'Z')) {
this.actions.onRewind();
} else if (canPlayHotkeys && (e.key === 'u' || e.key === 'U')) {
if (this.lastState) this.openUpgradesInspector(this.lastState);
} else if (canPlayHotkeys && (e.key === 'h' || e.key === 'H')) {
this.actions.onHint?.();
} else if (canPlayHotkeys && (e.key === 'e' || e.key === 'E')) {
if (this.lastState?.pendingMidEvent) {
this.openMidEventDialog(this.lastState);
}
} else if (canPlayHotkeys && (e.key === 'm' || e.key === 'M')) {
this.actions.onToggleMusic?.();
} else if (canPlayHotkeys && (e.key === 'j' || e.key === 'J')) {
this.openJukebox();
} else if (canPlayHotkeys && (e.key === ' ' || e.key === 'd' || e.key === 'D')) {
e.preventDefault();
this.actions.onDrawStock?.();
} else if (canPlayHotkeys && (e.key === '1' || e.key === '2' || e.key === '3')) {
this.actions.onScrollClick(Number(e.key) - 1);
} else if (canPlayHotkeys && (e.key === 'a' || e.key === 'A')) {
if (canAutoComplete(this.lastState)) {
this.actions.onAutoComplete();
}
} else if (e.key === 'Escape') {
if (this.overlayMode) {
this.closeOverlay();
} else {
this.actions.onCancelScroll();
}
}
});
}
announce(message) {
if (!this.el.a11yAnnouncer || !message) return;
this.el.a11yAnnouncer.textContent = '';
requestAnimationFrame(() => {
if (this.el.a11yAnnouncer) {
this.el.a11yAnnouncer.textContent = message;
}
});
}
openCustomModalFocus() {
if (!this.el.modalBackdrop || !this.el.modalCard) return;
const wasHidden = this.el.modalBackdrop.classList.contains('hidden');
if (wasHidden && document.activeElement && !this.el.modalBackdrop.contains(document.activeElement)) {
this._modalReturnFocus = document.activeElement;
}
this.el.modalBackdrop.classList.remove('hidden');
const heading = this.el.modalCard.querySelector('h2, h1');
if (heading) {
if (!heading.id) heading.id = 'modal-dialog-heading';
this.el.modalCard.setAttribute('aria-labelledby', heading.id);
}
if (wasHidden || !this.el.modalCard.contains(document.activeElement)) {
const firstBtn = this.el.modalCard.querySelector(
'button:not([disabled]), [href], input:not([disabled]), select:not([disabled])'
);
(firstBtn || this.el.modalCard).focus?.({ preventScroll: true });
}
}
restoreCustomModalFocus() {
const prev = this._modalReturnFocus;
this._modalReturnFocus = null;
if (prev && prev.isConnected && typeof prev.focus === 'function') {
prev.focus({ preventScroll: true });
}
}
closeOverlay() {
this.overlayMode = null;
if (this.openedOverlayFromHub) {
this.openedOverlayFromHub = false;
this.el.modalBackdrop?.classList.add('hidden');
this.openHub();
this.restoreCustomModalFocus();
return;
}
if (this.lastState) {
this.render(this.lastState, [], this.armedScrollSlot);
} else {
this.el.modalBackdrop.classList.add('hidden');
}
if (this.el.modalBackdrop?.classList.contains('hidden')) {
this.restoreCustomModalFocus();
}
}
renderDeedsOnlyFallback() {
const unlockedDeeds = new Set(this.metaStats?.unlockedDeeds || []);
const deedsHtml = CHRONICLE_DEEDS.map((d) => {
const isUnlocked = unlockedDeeds.has(d.id);
return `
<div class="deed-card ${isUnlocked ? 'unlocked' : ''}">
<div class="deed-seal">${isUnlocked ? iconSvg(d.icon, 'ui-icon') : '·'}</div>
<div>
<h4>${d.name}</h4>
<p>${d.description}</p>
</div>
</div>
`;
}).join('');
this.el.modalBackdrop.classList.remove('hidden');
this.el.modalCard.innerHTML = `
<div class="modal-header">
<div class="modal-eyebrow">SOLITARY WARDEN · ${APP_VERSION_LABEL}</div>
<h2>Warden's Deeds</h2>
<div class="modal-subtitle">${unlockedDeeds.size} of ${CHRONICLE_DEEDS.length} Lifetime Deeds recorded</div>
</div>
<div class="deeds-grid">${deedsHtml}</div>
<div class="modal-actions">
<button id="modal-close-deeds" class="wax-btn">Return to Chamber</button>
</div>
`;
document.getElementById('modal-close-deeds')?.addEventListener('click', () => this.closeOverlay());
}
flashSaved() {
this.el.saveIndicator.classList.add('flashing');
clearTimeout(this._saveFlashTimer);
this._saveFlashTimer = setTimeout(() => {
this.el.saveIndicator.classList.remove('flashing');
}, 500);
}
showToast(message, durationMs = 2600, opts = null) {
const el = this.el.toastBanner;
if (!el) return;
el.innerHTML = '';
if (opts && opts.actionLabel && typeof opts.onAction === 'function') {
el.classList.add('has-action');
const msgSpan = document.createElement('span');
msgSpan.className = 'toast-msg';
msgSpan.textContent = message;
const btn = document.createElement('button');
btn.type = 'button';
btn.className = 'toast-action-btn';
btn.textContent = opts.actionLabel;
btn.addEventListener('click', (e) => {
e.stopPropagation();
clearTimeout(this.toastTimer);
el.classList.add('hidden');
el.classList.remove('has-action');
opts.onAction();
});
el.append(msgSpan, btn);
} else {
el.classList.remove('has-action');
el.textContent = message;
}
el.classList.remove('hidden');
clearTimeout(this.toastTimer);
this.toastTimer = setTimeout(() => {
el.classList.add('hidden');
el.classList.remove('has-action');
}, durationMs);
}
triggerChamberUpgradeBurst() {
const burst = this.el.chamberUpgradeBurst;
if (!burst) return;
burst.classList.remove('flash');
void burst.offsetWidth;
burst.classList.add('flash');
clearTimeout(this._chamberBurstTimer);
this._chamberBurstTimer = setTimeout(() => {
burst.classList.remove('flash');
}, 1350);
}
showVisitorArrivalToast(pendingDef) {
const toast = this.el.visitorArrivalToast;
if (!toast || !pendingDef) return;
clearTimeout(this._visitorToastTimer);
clearTimeout(this._visitorCollapseTimer);
toast.classList.remove('hidden', 'collapsing');
toast.style.setProperty('--visitor-accent', pendingDef.accent || '#e4b653');
const avatarHtml = pendingDef.portrait
? `<span class="visitor-toast-avatar"><img src="${pendingDef.portrait}" alt="${pendingDef.name}" /></span>`
: `<span class="visitor-toast-avatar">${iconSvg(pendingDef.icon || 'powers', 'ui-icon')}</span>`;
const pitch = pendingDef.subtitle || pendingDef.prompt || 'Someone calls up to the east window with an offer.';
toast.innerHTML = `
${avatarHtml}
<div class="visitor-toast-copy">
<div class="visitor-toast-eyebrow">A CALLER AT THE WINDOW</div>
<div class="visitor-toast-title">${pendingDef.name}</div>
<div class="visitor-toast-pitch">${pitch}</div>
</div>
<div class="visitor-toast-actions">
<button type="button" class="wax-btn small" data-visitor-hear="1">Hear Caller</button>
<button type="button" class="visitor-toast-later" data-visitor-later="1">Later ↓</button>
</div>
`;
toast.querySelector('[data-visitor-hear]')?.addEventListener('click', () => {
this.dismissVisitorArrivalToast(true);
if (this.lastState) this.openMidEventDialog(this.lastState);
});
toast.querySelector('[data-visitor-later]')?.addEventListener('click', () => {
this.dismissVisitorArrivalToast(false);
});
this._visitorToastTimer = setTimeout(() => {
this.dismissVisitorArrivalToast(false);
}, 5500);
}
dismissVisitorArrivalToast(immediate = false) {
const toast = this.el.visitorArrivalToast;
clearTimeout(this._visitorToastTimer);
clearTimeout(this._visitorCollapseTimer);
if (!toast || toast.classList.contains('hidden')) return;
if (immediate) {
toast.classList.add('hidden');
toast.classList.remove('collapsing');
return;
}
toast.classList.add('collapsing');
this._visitorCollapseTimer = setTimeout(() => {
toast.classList.add('hidden');
toast.classList.remove('collapsing');
if (this.el.btnMidEvent && !this.el.btnMidEvent.classList.contains('hidden')) {
this.el.btnMidEvent.classList.remove('arrival-docked');
void this.el.btnMidEvent.offsetWidth;
this.el.btnMidEvent.classList.add('arrival-docked');
}
}, 520);
}
resetOnboardingFlags() {
this._openingWhisperShown = false;
this._candleWhisperShown = false;
clearTimeout(this._whisperTimer);
this._whisperTimer = null;
clearTimeout(this.chapterBannerTimer);
this.el.firstDealWhisper?.classList.add('hidden');
this.el.chapterLoreBanner?.classList.add('hidden');
this.hideFoulCallout();
this.hideTooltip();
}
openVariantTutorial(variantId = 'tripeaks', startStep = 0) {
if (!this.el.variantTutorialDialog || typeof this.el.variantTutorialDialog.showModal !== 'function') return;
this.hideTooltip();
this.hideFoulCallout();
this.variantTutorialId = variantId;
this.variantTutorialStep = Math.max(0, Math.min(2, startStep));
this.renderVariantTutorialStep();
if (!this.el.variantTutorialDialog.open) {
this.el.variantTutorialDialog.returnValue = '';
this.el.variantTutorialDialog.showModal();
}
}
closeVariantTutorial(markSeen = true) {
if (this.el.variantTutorialDialog?.open) {
this.el.variantTutorialDialog.close();
}
if (markSeen) {
this.actions.onVariantTutorialFinished?.(this.variantTutorialId);
}
}
setGuidedGraduationNotice(notice) {
this.guidedGraduatedNotice = notice || null;
}
renderGuidedGraduationHtml() {
const n = this.guidedGraduatedNotice;
if (!n) return '';
const portraitSrc = getNarratorPortrait(n.narrator || 'Ouldeon');
return `
<div class="guided-graduation-card">
<img class="guided-grad-portrait" src="${portraitSrc}" alt="${n.narrator}" />
<div class="guided-grad-copy">
<div class="guided-grad-eyebrow">GUIDED MODE GRADUATED · ${n.variantName.toUpperCase()}</div>
<p><strong>${n.narrator}:</strong> “Steady hands on your first ${n.variantName} watch. I am turning <strong>Guided Mode</strong> off now so you can read the oak yourself — you can turn it back on anytime in <strong>Options</strong>.”</p>
</div>
</div>
`;
}
renderVariantTutorialStep() {
const isKlondike = this.variantTutorialId === 'klondike';
const isPyramid = this.variantTutorialId === 'pyramid';
const isFreeCell = this.variantTutorialId === 'freecell';
const isSpider = this.variantTutorialId === 'spider';
const isYukon = this.variantTutorialId === 'yukon';
const klondikeSteps = [
{
portrait: './assets/portrait-ouldeon.webp',
eyebrow: 'ACT I · KLONDIKE SOLITAIRE · STEP 1 OF 3',
title: 'Stack Descending Columns & Ascend Suits',
subtitle: 'Build columns downward in alternating colors (Crimson on Slate, Slate on Crimson) to flip buried cards and send Aces through Kings up to the four Foundations.',
ctaLabel: 'Next: Candles & Ward Strength →',
stageHtml: `
<div class="vtut-diorama vtut-diorama-chain" aria-label="Klondike alternating column and foundation rules">
<div class="vtut-spider-vault-ribbon">
<span class="vtut-card face dark">9♠</span>
<span class="vtut-card face red">8♥</span>
<span class="vtut-card face dark">7♣</span>
<span class="vtut-wrap-arrow" aria-hidden="true">→</span>
<span class="vtut-slot found-slot sp-vault-glow">A → K</span>
</div>
<p class="vtut-caption">
Drag runs between columns, tap any ready card to ascend it to its Foundation, and place Kings onto empty columns.
</p>
</div>
`,
},
{
portrait: './assets/portrait-ouldeon.webp',
eyebrow: 'ACT I · KLONDIKE SOLITAIRE · STEP 2 OF 3',
title: 'Vigil Candles, Ward Strength & Full Clears',
subtitle: 'Each lit candle beside the deck grants one full stock redraw. Every reveal, column clear, and Foundation card builds Ward Strength and Streak Multiplier.',
ctaLabel: 'Next: Rule-Benders →',
stageHtml: `
<div class="vtut-diorama vtut-diorama-powers" aria-label="Vigil Candles and Ward Strength overview">
<div class="vtut-power-trio">
<div class="vtut-power-tile">
<span class="vtut-power-badge candle">${iconSvg('candle', 'ui-icon xs')} VIGIL CANDLES</span>
<strong>Stock Redraws</strong>
<p>Tap an empty Stock to spend one candle and turn Waste back over. Upgrade your Candelabra in the Chamber for more.</p>
</div>
<div class="vtut-power-tile">
<span class="vtut-power-badge wild">✦ WARD STRENGTH</span>
<strong>Bank Spoils Early</strong>
<p>Cross the Ward Strength threshold to keep your half-marks and Embers for Carters & Chamber upgrades, even if a hand stalls.</p>
</div>
<div class="vtut-power-tile">
<span class="vtut-power-badge bridge">♛ FULL CLEAR</span>
<strong>Advance to Dawn</strong>
<p>Clear all 52 cards (or hit Clean Clear once every buried card flips) to win the Night and advance the watch.</p>
</div>
</div>
</div>
`,
},
{
portrait: './assets/portrait-ouldeon.webp',
eyebrow: 'ACT I · KLONDIKE SOLITAIRE · STEP 3 OF 3',
title: 'Bend the Rules with Keepsakes & Ink',
subtitle: 'This is not ordinary solitaire. Keepsakes, Letters, and Card Inks let you break classic Klondike limits.',
ctaLabel: 'Return to Table ✦',
stageHtml: `
<div class="vtut-diorama vtut-diorama-powers" aria-label="Klondike rule-benders">
<div class="vtut-power-trio">
<div class="vtut-power-tile">
<span class="vtut-power-badge wild">◐ SMUDGED · ⚓ CORNERSTONE</span>
<strong>Wild & Anchors</strong>
<p>Smudged Ink matches any color; Cornerstone cards sit anywhere on top, bottom, or an empty column.</p>
</div>
<div class="vtut-power-tile">
<span class="vtut-power-badge bridge">⇅ TWO-WAY · ⌒ SKIP 1</span>
<strong>Skip & Reverse</strong>
<p>Two-Way Ink builds up or down by one rank, and Bridge of Two skips a missing rank.</p>
</div>
<div class="vtut-power-tile">
<span class="vtut-power-badge candle">♛ RESERVE PARK</span>
<strong>Hold Blockers</strong>
<p>Unlock Brass PARK slots at the Carters to park a blocking card temporarily while you dig deeper.</p>
</div>
</div>
<p class="vtut-caption">
<strong>Ouldeon’s Note:</strong> Favor moves that flip face-down cards early. Empty columns and streaks build your multiplier fastest.
</p>
</div>
`,
},
];
const yukonSteps = [
{
portrait: './assets/portrait-ouldeon.webp',
eyebrow: 'ACT VI · YUKON SOLITAIRE · STEP 1 OF 3',
title: 'The Unbound Group Lift',
subtitle: 'All 52 cards start across 7 deep columns with no draw pile. Lift any face-up card and carry every card stacked below it together.',
ctaLabel: 'Next: Uncover Buried Aces →',
stageHtml: `
<div class="vtut-diorama vtut-diorama-yukon" aria-label="Animated Yukon Unbound Group Lift demonstration">
<div class="vtut-spider-cols">
<div class="vtut-spider-col">
<span class="vtut-card face dark">8♠</span>
<span class="vtut-card face red yk-land1">7♥</span>
<span class="vtut-card face red yk-land2">Q♦</span>
<span class="vtut-card face dark yk-land3">3♣</span>
</div>
<div class="vtut-spider-arrow" aria-hidden="true">⇄</div>
<div class="vtut-spider-col">
<span class="vtut-card back"></span>
<span class="vtut-card face red yk-lift1">7♥</span>
<span class="vtut-card face red yk-lift2">Q♦</span>
<span class="vtut-card face dark yk-lift3">3♣</span>
</div>
</div>
<p class="vtut-caption">
Watch <strong>7♥</strong> lift straight onto <strong>8♠</strong> while carrying the unordered <strong>Q♦ + 3♣</strong> below it and flipping the hidden card underneath.
</p>
</div>
`,
},
{
portrait: './assets/portrait-ouldeon.webp',
eyebrow: 'ACT VI · YUKON SOLITAIRE · STEP 2 OF 3',
title: 'Ascend A to K & Seat Kings Early',
subtitle: 'Only the landing card must match alternating color and one rank lower, or a King into an empty column. Ascend single exposed cards A to K into the four Suit Foundations.',
ctaLabel: 'Next: Vault Powers & Sanctuary →',
stageHtml: `
<div class="vtut-diorama vtut-diorama-crown" aria-label="Yukon empty column King lift and Foundation ascend">
<div class="vtut-dual-panel">
<div class="vtut-panel-box">
<div class="vtut-panel-tag">KING GROUP → EMPTY COL</div>
<div class="vtut-wrap-track">
<span class="vtut-card face dark">K♠</span>
<span class="vtut-card face dark">5♣</span>
<span class="vtut-wrap-arrow" aria-hidden="true">→</span>
<span class="vtut-slot">K</span>
</div>
<p class="vtut-mini-note">Lift a buried <strong>King</strong> with its unordered tail and seat it straight into an empty column.</p>
</div>
<div class="vtut-panel-box gold-box">
<div class="vtut-panel-tag">ASCEND LOW CARDS FIRST</div>
<div class="vtut-wrap-track">
<span class="vtut-card face red">A♥</span>
<span class="vtut-card face red">2♥</span>
<span class="vtut-wrap-arrow" aria-hidden="true">→</span>
<span class="vtut-slot found-slot">♥</span>
</div>
<p class="vtut-mini-note">Avoid burying a playable Ace or 2 beneath a heavy group lift. Send low cards up to the Foundations first.</p>
</div>
</div>
<p class="vtut-caption">
Once all 21 hidden cards are face-up and columns line up cleanly, use <strong>Cascade</strong> to finish the table.
</p>
</div>
`,
},
{
portrait: './assets/portrait-ouldeon.webp',
eyebrow: 'ACT VI · YUKON SOLITAIRE · STEP 3 OF 3',
title: 'Vigil Respite & Act VI Rule-Benders',
subtitle: 'Every Keepsake and your lit Candelabra strengthens bold group lifts during the Long Night.',
ctaLabel: 'Begin Act VI ✦',
stageHtml: `
<div class="vtut-diorama vtut-diorama-powers" aria-label="Yukon Vault Sanctuary and Relic synergies">
<div class="vtut-power-trio">
<div class="vtut-power-tile">
<span class="vtut-power-badge wild">${iconSvg('horn', 'ui-icon xs')} HERALD · THRONE</span>
<strong>Group Lift Surge</strong>
<p>Herald’s Trumpet boosts multi-card lifts, and Empty Throne lets any group start an empty column.</p>
</div>
<div class="vtut-power-tile">
<span class="vtut-power-badge bridge">∞ OUROBOROS · ⌒ BRIDGE</span>
<strong>Unbound Cascades</strong>
<p>Wrap K to A, bridge two ranks, tuck Cornerstones, or park blockers in Brass PARK slots to rescue buried Aces.</p>
</div>
<div class="vtut-power-tile">
<span class="vtut-power-badge candle">${iconSvg('candle', 'ui-icon xs')} VAULT SANCTUARY</span>
<strong>Reveal a Buried Card</strong>
<p>Tap your lit Candelabra to spend one flame for a Rewind, higher multiplier, and one revealed hidden card.</p>
</div>
</div>
<p class="vtut-caption">
<strong>Ouldeon’s Note:</strong> Guided Mode starts <strong>ON</strong> for your first Yukon night. Watch for subtle highlights showing group lifts that uncover hidden cards.
</p>
</div>
`,
},
];
const spiderSteps = [
{
portrait: './assets/portrait-ouldeon.webp',
eyebrow: 'ACT V · 52-CARD SPIDER · STEP 1 OF 3',
title: 'Stack Any Color · Drag Same-Color Silk Runs',
subtitle: 'Place any card one rank lower onto any column. Matching Crimson (♥/♦) or Slate (♠/♣) cards bind together so you can drag the whole run at once.',
ctaLabel: 'Next: 13-Card Silk Vaults →',
stageHtml: `
<div class="vtut-diorama vtut-diorama-spider" aria-label="Animated Spider same-color silk stack demonstration">
<div class="vtut-spider-cols">
<div class="vtut-spider-col">
<span class="vtut-card face red silk-linked">9♥</span>
<span class="vtut-card face red silk-linked sp-join-land">8♦</span>
<span class="vtut-card face red silk-linked sp-join-land2">7♥</span>
</div>
<div class="vtut-spider-arrow" aria-hidden="true">⇄</div>
<div class="vtut-spider-col">
<span class="vtut-card face dark">10♠</span>
<span class="vtut-card face red sp-lift-origin">8♦</span>
<span class="vtut-card face red sp-lift-origin2">7♥</span>
</div>
</div>
<p class="vtut-caption">
Watch <strong>8♦ + 7♥</strong> lift together as a bound Crimson run off <strong>10♠</strong> and join <strong>9♥</strong>. Lit rims show which cards move together.
</p>
</div>
`,
},
{
portrait: './assets/portrait-ouldeon.webp',
eyebrow: 'ACT V · 52-CARD SPIDER · STEP 2 OF 3',
title: 'Weave Complete K to A Silk Vaults',
subtitle: 'A 52-card deck holds two Crimson (♥/♦) and two Slate (♠/♣) K to A sets. Complete any 13-card same-color ribbon to sweep it into a Vault.',
ctaLabel: 'Next: Waves & Loom Powers →',
stageHtml: `
<div class="vtut-diorama vtut-diorama-crown" aria-label="Animated 13-card K to A Spider Silk Vault clear">
<div class="vtut-spider-vault-ribbon">
<span class="vtut-card face red">K♥</span>
<span class="vtut-card face red">Q♦</span>
<span class="vtut-card face red">J♥</span>
<span class="vtut-wrap-arrow" aria-hidden="true">···</span>
<span class="vtut-card face red">2♦</span>
<span class="vtut-card face red">A♥</span>
<span class="vtut-wrap-arrow" aria-hidden="true">→</span>
<span class="vtut-slot found-slot sp-vault-glow">♛ VAULT</span>
</div>
<div class="vtut-crown-pop">+420 Base · +0.60× Mult · +4 hm</div>
<p class="vtut-caption">
Reach the Ward Strength mark to bank half-marks and Embers, and complete all 4 top vaults (2 Crimson and 2 Slate) to win the Night and move on.
</p>
</div>
`,
},
{
portrait: './assets/portrait-ouldeon.webp',
eyebrow: 'ACT V · 52-CARD SPIDER · STEP 3 OF 3',
title: 'Stock Waves, Empty Columns & Vigil Respite',
subtitle: 'Four Stock Waves deal one card onto every column (7, 7, 7, 3). Guard your empty columns to untangle knots and bend Spider rules with your Keepsakes.',
ctaLabel: 'Begin Act V ✦',
stageHtml: `
<div class="vtut-diorama vtut-diorama-powers" aria-label="Spider rule-benders, Stock Waves, and Loom Sanctuary">
<div class="vtut-power-trio">
<div class="vtut-power-tile">
<span class="vtut-power-badge wild">❖ JESTER · ◐ SMUDGED</span>
<strong>Unbind the Colors</strong>
<p>Smudged Ink and Any-Color columns let you drag mixed-color stacks and complete mixed K to A Vaults.</p>
</div>
<div class="vtut-power-tile">
<span class="vtut-power-badge bridge">♛ EMPTY COLUMN · PARK</span>
<strong>Untangle Deep Knots</strong>
<p>Clear an empty column or use Brass PARK slots to lift off-color blockers off your long silk ribbons.</p>
</div>
<div class="vtut-power-tile">
<span class="vtut-power-badge candle">${iconSvg('candle', 'ui-icon xs')} LOOM SANCTUARY</span>
<strong>Stock Empty? Tap Candles</strong>
<p>Once all 4 Stock Waves are dealt, spend a Candle for a Rewind, higher multiplier, and a revealed buried card.</p>
</div>
</div>
<p class="vtut-caption">
<strong>Ouldeon’s Note:</strong> Guided Mode starts <strong>ON</strong> for your first Spider night. Unite matching-color runs and uncover hidden cards before dealing a fresh Stock Wave.
</p>
</div>
`,
},
];
const freecellSteps = [
{
portrait: './assets/portrait-ouldeon.webp',
eyebrow: 'ACT IV · FREECELL SOLITAIRE · STEP 1 OF 3',
title: 'All 52 Cards Open · 4 Brass Cells',
subtitle: 'No hidden cards and no draw pile. Every card lies open across 8 columns, with 4 temporary Brass Reserve Cells above.',
ctaLabel: 'Next: Supermoves →',
stageHtml: `
<div class="vtut-diorama vtut-diorama-fc" aria-label="Animated FreeCell Reserve Cell and Ace Ascend demonstration">
<div class="vtut-fc-top">
<div class="vtut-fc-cells">
<span class="vtut-slot fc-cell-target">CELL 1<span class="vtut-card face dark fc-park-card">9♠</span></span>
<span class="vtut-slot">CELL 2</span>
<span class="vtut-slot">CELL 3</span>
<span class="vtut-slot">CELL 4</span>
</div>
<div class="vtut-fc-founds">
<span class="vtut-slot found-slot">♥<span class="vtut-card face red fc-ace-card">A♥</span></span>
<span class="vtut-slot found-slot">♠</span>
</div>
</div>
<div class="vtut-fc-col-demo">
<span class="vtut-card face red fc-ace-origin">A♥</span>
<span class="vtut-card face dark fc-blocker-origin">9♠</span>
</div>
<p class="vtut-caption">
Watch <strong>9♠</strong> tuck into <strong>CELL 1</strong> to uncover <strong>A♥</strong>, which ascends to its Foundation. Guard your empty cells carefully.
</p>
</div>
`,
},
{
portrait: './assets/portrait-ouldeon.webp',
eyebrow: 'ACT IV · FREECELL SOLITAIRE · STEP 2 OF 3',
title: 'Supermoves & Empty Columns',
subtitle: 'Unlike Klondike, any card can start an empty column. Open Reserve Cells and empty columns multiply how many cards you can drag at once.',
ctaLabel: 'Next: Act IV Rule-Benders →',
stageHtml: `
<div class="vtut-diorama vtut-diorama-crown" aria-label="FreeCell Supermove capacity formula">
<div class="vtut-dual-panel">
<div class="vtut-panel-box">
<div class="vtut-panel-tag">SUPERMOVE FORMULA</div>
<div class="vtut-wrap-track">
<span class="vtut-crown-pop">(1 + Empty Cells) × 2^Empty Cols</span>
</div>
<p class="vtut-mini-note">4 empty cells move <strong>5 cards</strong> at once. Clear one empty column and that doubles to <strong>10 cards</strong>.</p>
</div>
<div class="vtut-panel-box gold-box">
<div class="vtut-panel-tag">ANY CARD → EMPTY COL</div>
<div class="vtut-wrap-track">
<span class="vtut-card face dark">8♣</span>
<span class="vtut-card face red">7♥</span>
<span class="vtut-wrap-arrow" aria-hidden="true">→</span>
<span class="vtut-slot">ANY</span>
</div>
<p class="vtut-mini-note">No King is required to start an empty column. Move any ordered sequence into open space.</p>
</div>
</div>
<p class="vtut-caption">
Check the <strong>SUPERMOVE MAX</strong> readout beneath your Reserve Cells to see your multi-card reach at any point.
</p>
</div>
`,
},
{
portrait: './assets/portrait-ouldeon.webp',
eyebrow: 'ACT IV · FREECELL SOLITAIRE · STEP 3 OF 3',
title: 'Act IV Powers & Candelabra Respite',
subtitle: 'Every Keepsake, Letter, and your Candelabra holds steady through the Heart of the Ward.',
ctaLabel: 'Begin Act IV ✦',
stageHtml: `
<div class="vtut-diorama vtut-diorama-powers" aria-label="FreeCell rule-benders and Candelabra Sanctuary">
<div class="vtut-power-trio">
<div class="vtut-power-tile">
<span class="vtut-power-badge wild">♛ EMPTY THRONE · PARK</span>
<strong>Supermove &amp; Surge</strong>
<p>Empty Throne adds virtual FreeCells to Supermoves; Smuggler Keepsakes pay extra points on Reserve plays.</p>
</div>
<div class="vtut-power-tile">
<span class="vtut-power-badge bridge">∞ OUROBOROS · ⌒ BRIDGE</span>
<strong>Bend FreeCell Law</strong>
<p>Wrap K to A, skip ranks with Two-Step Span, and tuck Cornerstone cards anywhere across all 8 columns.</p>
</div>
<div class="vtut-power-tile">
<span class="vtut-power-badge candle">${iconSvg('candle', 'ui-icon xs')} CANDELABRA SANCTUARY</span>
<strong>Tap Flames or Save Coin</strong>
<p>Tap your lit Candles to gain a Rewind and higher multiplier, or keep them lit for extra half-marks at dawn.</p>
</div>
</div>
<p class="vtut-caption">
<strong>Ouldeon’s Note:</strong> Guided Mode starts <strong>ON</strong> for your first FreeCell night. Ascend Aces and 2s early and keep at least one Reserve Cell open.
</p>
</div>
`,
},
];
const pyramidSteps = [
{
portrait: './assets/portrait-ouldeon.webp',
eyebrow: 'ACT III · PYRAMID SOLITAIRE · STEP 1 OF 3',
title: 'Pair Exposed Stones to 13',
subtitle: 'All 28 Pyramid cards start face-up. Pair any two exposed cards summing to 13, and tap Kings solo to clear them.',
ctaLabel: 'Next: Waste Pairs & Rows →',
stageHtml: `
<div class="vtut-diorama vtut-diorama-pyr" aria-label="Animated Pyramid Sum-13 pair and solo King clear">
<div class="vtut-pyr-mini">
<div class="vtut-pyr-row pr0"><span class="vtut-card face dark">Q♠</span></div>
<div class="vtut-pyr-row pr1">
<span class="vtut-card face red">6♥</span>
<span class="vtut-card face dark">7♣</span>
</div>
<div class="vtut-pyr-row pr2">
<span class="vtut-card face red pyr-pair-a">9♥</span>
<span class="vtut-card face dark pyr-pair-b">4♠</span>
<span class="vtut-card face red pyr-solo-k">K♦</span>
</div>
</div>
<div class="vtut-pyr-math-strip">
<span class="pyr-eq eq1"><strong>9♥ + 4♠ = 13</strong> · Pair Cleared</span>
<span class="pyr-eq eq2"><strong>♛ K♦ = 13</strong> · Solo Clear</span>
</div>
<p class="vtut-caption">
<strong>A=1 · J=11 · Q=12 · K=13.</strong> Tap one card then its partner, or drag them together. With Guided Mode on, open pairs glow gently for your first hand.
</p>
</div>
`,
},
{
portrait: './assets/portrait-ouldeon.webp',
eyebrow: 'ACT III · PYRAMID SOLITAIRE · STEP 2 OF 3',
title: 'Pair with Waste & Collapse Tiers',
subtitle: 'Draw from Stock to pair your Waste card against the Pyramid. Clearing a full horizontal row awards a Row Clear bonus.',
ctaLabel: 'Next: Pyramid Rule-Benders →',
stageHtml: `
<div class="vtut-diorama vtut-diorama-crown" aria-label="Pyramid Waste pairing and Row Clear bonus">
<div class="vtut-dual-panel">
<div class="vtut-panel-box">
<div class="vtut-panel-tag">WASTE + PYRAMID PAIR</div>
<div class="vtut-wrap-track">
<span class="vtut-card face dark wrap-c1">8♣</span>
<span class="vtut-wrap-arc" aria-hidden="true">+</span>
<span class="vtut-card face red wrap-c2">5♦</span>
<span class="vtut-wrap-arrow" aria-hidden="true">=</span>
<span class="vtut-crown-pop">13 ✦</span>
</div>
<p class="vtut-mini-note">Your top Waste card and PARK trays can pair with any exposed Pyramid stone.</p>
</div>
<div class="vtut-panel-box gold-box">
<div class="vtut-panel-tag">ROW &amp; APEX CLEAR</div>
<div class="vtut-crown-burst">
<span class="vtut-crown-halo" aria-hidden="true"></span>
<span class="vtut-card face red crown-card">A♥</span>
<span class="vtut-crown-pop">✦ +95 Base · +0.20× · +1 hm</span>
</div>
<p class="vtut-mini-note">Empty any full horizontal tier for Row Clear points, or clear the Apex for a Full Clear bonus.</p>
</div>
</div>
<p class="vtut-caption">
Fill your <strong>Ward Strength</strong> channel to bank half-marks and Hearth Embers for upgrades, and clear all 28 Pyramid stones to win the night and advance.
</p>
</div>
`,
},
{
portrait: './assets/portrait-ouldeon.webp',
eyebrow: 'ACT III · PYRAMID SOLITAIRE · STEP 3 OF 3',
title: 'Pyramid Rule-Benders & Adapted Keepsakes',
subtitle: 'Every Keepsake, Card Ink, and Letter you carry adapts cleanly into Pyramid so nothing goes to waste.',
ctaLabel: 'Begin Act III ✦',
stageHtml: `
<div class="vtut-diorama vtut-diorama-powers" aria-label="Pyramid rule-benders">
<div class="vtut-power-trio">
<div class="vtut-power-tile">
<span class="vtut-power-badge wild">◐ SMUDGED · ⚓ CORNERSTONE</span>
<strong>Pair Any / Solo Clear</strong>
<p>Smudged Ink pairs with any card; Cornerstone clears solo with one tap just like a King.</p>
</div>
<div class="vtut-power-tile">
<span class="vtut-power-badge bridge">⇅ TWO-WAY · ⌒ SPAN</span>
<strong>Sum 12, 13, or 14</strong>
<p>Two-Way Ink cards and Two-Step Span widen legal pairs by one around 13, such as 5+7 or 6+8.</p>
</div>
<div class="vtut-power-tile">
<span class="vtut-power-badge candle">♛ ADAPTED KEEPSAKES</span>
<strong>Zero Dead Powers</strong>
<p>Empty Throne clears Queens solo, Dawn Watch Dispatch clears any stone, and Jester Keepsakes reward same-color pairs.</p>
</div>
</div>
<p class="vtut-caption">
<strong>Ouldeon’s Note:</strong> Guided Mode starts <strong>ON</strong> for your first Pyramid night so you can spot Sum-13 pairs at a glance.
</p>
</div>
`,
},
];
const tripeaksSteps = [
{
portrait: './assets/portrait-ouldeon.webp',
eyebrow: 'ACT II · THREE RIDGES (TRI-PEAKS) · STEP 1 OF 3',
title: 'Climb the Three Ridges',
subtitle: 'Act II plays as Tri-Peaks. Clear the three ridges by tapping any exposed card one rank higher or lower than your Waste card; suit and color do not matter.',
ctaLabel: 'Next: Wrap & Crowns →',
stageHtml: `
<div class="vtut-diorama vtut-diorama-chain" aria-label="Animated Tri-Peaks chain demonstration">
<div class="vtut-peaks-mini">
<div class="vtut-mini-row r0">
<span class="vtut-card back crown-slot">♛</span>
<span class="vtut-card back crown-slot">♛</span>
<span class="vtut-card back crown-slot">♛</span>
</div>
<div class="vtut-mini-row r1">
<span class="vtut-card back"></span>
<span class="vtut-card face dark anim-reveal-card">10♠</span>
<span class="vtut-card back"></span>
<span class="vtut-card back"></span>
</div>
<div class="vtut-mini-row r2">
<span class="vtut-card face dark">4♣</span>
<span class="vtut-card face red anim-step-1">8♥</span>
<span class="vtut-card face dark anim-step-2">9♣</span>
<span class="vtut-card face red anim-step-3">8♦</span>
<span class="vtut-card face dark">J♠</span>
</div>
</div>
<div class="vtut-dock-mini">
<div class="vtut-stock-mini"><span>23</span></div>
<div class="vtut-waste-stage">
<span class="vtut-card face dark base-waste">7♠</span>
<span class="vtut-card face red ghost-fly g1">8♥</span>
<span class="vtut-card face dark ghost-fly g2">9♣</span>
<span class="vtut-card face red ghost-fly g3">8♦</span>
</div>
<div class="vtut-streak-meter">
<span class="vtut-streak-lbl">CHAIN STREAK</span>
<div class="vtut-streak-vals">
<span class="sv s1">×1.15</span>
<span class="sv s2">×1.30</span>
<span class="sv s3">×1.45 STREAK</span>
</div>
</div>
</div>
<p class="vtut-caption">
Watch <strong>8♥ → 9♣ → 8♦</strong> chain straight onto <strong>7♠</strong>. Each uninterrupted link lifts your Streak Multiplier and flips buried cards above.
</p>
</div>
`,
},
{
portrait: './assets/portrait-ouldeon.webp',
eyebrow: 'ACT II · THREE RIDGES (TRI-PEAKS) · STEP 2 OF 3',
title: 'Wrap K to A & Clear Ridge Summits',
subtitle: 'Kings and Aces connect cleanly in Three Ridges, and clearing each Ridge summit brings a surge of Ward Strength.',
ctaLabel: 'Next: Rule-Benders →',
stageHtml: `
<div class="vtut-diorama vtut-diorama-crown" aria-label="Animated K to A wrap and Summit Crown bonus">
<div class="vtut-dual-panel">
<div class="vtut-panel-box">
<div class="vtut-panel-tag">INFINITE WRAP · K ↔ A</div>
<div class="vtut-wrap-track">
<span class="vtut-card face red wrap-c1">K♦</span>
<span class="vtut-wrap-arc" aria-hidden="true">∞</span>
<span class="vtut-card face dark wrap-c2">A♠</span>
<span class="vtut-wrap-arrow" aria-hidden="true">→</span>
<span class="vtut-card face red wrap-c3">2♥</span>
</div>
<p class="vtut-mini-note">Kings play on Aces, and Aces play on Kings. Both directions are always legal.</p>
</div>
<div class="vtut-panel-box gold-box">
<div class="vtut-panel-tag">SUMMIT CROWN BONUS</div>
<div class="vtut-crown-burst">
<span class="vtut-crown-halo" aria-hidden="true"></span>
<span class="vtut-card face red crown-card">Q♥</span>
<span class="vtut-crown-pop">♛ +180 · +2 hm · +0.35×</span>
</div>
<p class="vtut-mini-note">Clear any of the 3 top Ridge cards for a Summit bonus and stronger multiplier.</p>
</div>
</div>
<p class="vtut-caption">
Reach the <strong>Ward Strength</strong> mark to bank half-marks and Embers, and clear all <strong>28 Ridge cards</strong> to win the Night and move on.
</p>
</div>
`,
},
{
portrait: './assets/portrait-ouldeon.webp',
eyebrow: 'ACT II · THREE RIDGES (TRI-PEAKS) · STEP 3 OF 3',
title: 'Rule-Benders & Vigil Candle Redraws',
subtitle: 'Every Keepsake, Card Ink, and Chamber item you earned in Act I carries right into Three Ridges.',
ctaLabel: 'Deal the Three Ridges ✦',
stageHtml: `
<div class="vtut-diorama vtut-diorama-powers" aria-label="Tri-Peaks rule-benders and Candelabra redraws">
<div class="vtut-power-trio">
<div class="vtut-power-tile">
<span class="vtut-power-badge wild">◐ SMUDGED · ⚓ CORNERSTONE</span>
<strong>Play on Any Rank</strong>
<p>Smudged Ink and Cornerstone cards keep any chain alive no matter what card sits in Waste.</p>
</div>
<div class="vtut-power-tile">
<span class="vtut-power-badge bridge">⇅ TWO-WAY · ⌒ SKIP 1</span>
<strong>Leap Two Ranks</strong>
<p>Two-Way Ink cards and Two-Step Span jump two ranks up or down, including Q to A and K to 2.</p>
</div>
<div class="vtut-power-tile">
<span class="vtut-power-badge candle">${iconSvg('candle', 'ui-icon xs')} CANDELABRA REDRAW</span>
<strong>Keep Active Card</strong>
<p>When Stock runs dry, spend one Candle to recycle buried Waste back into Stock without losing your active card.</p>
</div>
</div>
<p class="vtut-caption">
<strong>Ouldeon’s Note:</strong> Do not draw from Stock while an exposed Ridge chain is open. Look for cards that uncover buried slopes or claim a Summit.
</p>
</div>
`,
},
];
const steps = isKlondike
? klondikeSteps
: isYukon
? yukonSteps
: isSpider
? spiderSteps
: isFreeCell
? freecellSteps
: isPyramid
? pyramidSteps
: tripeaksSteps;
const funGuide = this.isFunGuide();
if (funGuide) this.variantTutorialStep = 0;
const shownSteps = funGuide
? [
{
...steps[0],
eyebrow: steps[0].eyebrow.replace(/^ACT [IVX]+ · /, 'HOW TO PLAY · ').replace(/ · STEP \d OF \d$/, ''),
subtitle: steps[0].subtitle.replace(/^Act [IVX]+ plays as [^.]+\.\s*/, ''),
ctaLabel: 'Play ✦',
},
]
: steps;
const step = shownSteps[this.variantTutorialStep] || shownSteps[0];
if (this.el.vtutPortrait) this.el.vtutPortrait.src = step.portrait || './assets/portrait-ouldeon.webp';
if (this.el.vtutEyebrow) this.el.vtutEyebrow.textContent = step.eyebrow;
if (this.el.vtutTitle) this.el.vtutTitle.textContent = step.title;
if (this.el.vtutSubtitle) this.el.vtutSubtitle.textContent = step.subtitle;
if (this.el.vtutStage) this.el.vtutStage.innerHTML = step.stageHtml;
if (this.el.vtutDots) {
this.el.vtutDots.innerHTML = shownSteps
.map((_, i) => `<span class="tutorial-dot ${i === this.variantTutorialStep ? 'active' : ''}"></span>`)
.join('');
}
if (this.el.btnVtutPrev) {
this.el.btnVtutPrev.style.visibility = this.variantTutorialStep === 0 ? 'hidden' : 'visible';
}
if (this.el.btnVtutNext) {
this.el.btnVtutNext.textContent = step.ctaLabel;
}
}
openTutorial(startStep = 0, launchFirstDealAfter = false) {
this.hideTooltip();
this.hideFoulCallout();
this.introMode = 'prologue';
this.tutorialStep = Math.max(0, Math.min(4, startStep));
this.tutorialLaunchFirstDeal = Boolean(launchFirstDealAfter);
this.introActive = true;
this.hubOpen = true;
this.el.hubScreen?.classList.remove('hidden');
this.el.chamberIntroStage?.classList.remove('hidden');
this.renderHub();
this.renderTutorialStep();
}
openEpilogue({ afterFinale = false, state = null } = {}) {
this.hideTooltip();
this.hideFoulCallout();
this.el.modalBackdrop?.classList.add('hidden');
this.introMode = 'epilogue';
this._epilogueAfterFinale = Boolean(afterFinale);
this._epiloguePendingState = state || null;
this.tutorialStep = 0;
this.introActive = true;
this.hubOpen = true;
this.el.hubScreen?.classList.remove('hidden');
this.el.chamberIntroStage?.classList.remove('hidden');
this.el.chamberIntroStage?.setAttribute('aria-label', 'Solitary Warden — Epilogue');
this.renderHub();
this.renderTutorialStep();
}
closeEpilogue(choice = 'continue') {
const afterFinale = Boolean(this._epilogueAfterFinale);
const pendingState = this._epiloguePendingState;
this._epilogueAfterFinale = false;
this._epiloguePendingState = null;
this.introMode = 'prologue';
this.introActive = false;
this.el.chamberIntroStage?.classList.add('hidden');
this.el.btnIntroSecondary?.classList.add('hidden');
this.el.hubScreen?.classList.remove('intro-dialogue-active');
voicePlayer.stop();
if (choice === 'chamber') {
this.openHub();
return;
}
if (afterFinale && pendingState) {
this.hubOpen = false;
this.el.hubScreen?.classList.add('hidden');
this.renderVictoryModal(pendingState);
return;
}
if (this.hubOpen) {
this.renderHub();
}
}
closePrologue(finish = true) {
this.introMode = 'prologue';
this.introActive = false;
this.el.chamberIntroStage?.classList.add('hidden');
this.el.btnIntroSecondary?.classList.add('hidden');
this.el.hubScreen?.classList.remove('intro-dialogue-active');
voicePlayer.stop();
voicePlayer.stop();
const launchAfter = this.tutorialLaunchFirstDeal;
this.tutorialLaunchFirstDeal = false;
if (finish) {
this.actions.onTutorialFinished?.(launchAfter);
if (!launchAfter && this.hubOpen) {
this.renderHub();
}
}
}
renderEpilogueStep() {
const idx = Math.max(0, Math.min(EPILOGUE_STEPS.length - 1, this.tutorialStep));
const step = EPILOGUE_STEPS[idx];
const isLast = idx === EPILOGUE_STEPS.length - 1;
const portraitSrc =
step.portrait === 'eryss' ? getNarratorPortrait('Eryss') : getNarratorPortrait('Ouldeon');
const isEryss = step.speaker === 'Eryss';
const textHtml = isEryss
? `<p class="intro-quote epilogue-eryss-quote"><span class="sr-only">Eryss: </span><em>${step.text}</em></p>`
: `<p class="intro-quote"><span class="sr-only">Ouldeon: </span>“${step.text}”</p>`;
const epilogueVoiceId = `epilogue_${idx + 1}`;
const replayBtn = this.renderVoiceBtnHtml(epilogueVoiceId, 'Listen');
if (this.el.introEyebrow) this.el.introEyebrow.textContent = step.eyebrow;
if (this.el.introBody) {
this.el.introBody.innerHTML = `
<div class="intro-dialogue-row">
<div class="intro-aldric-medallion">
<img src="${portraitSrc}" alt="" aria-hidden="true" />
</div>
<div class="intro-dialogue-copy">
<h2 class="intro-heading">${step.heading} ${replayBtn}</h2>
${textHtml}
</div>
</div>
`;
}
this.el.chamberIntroStage?.classList.add('has-hero-medallion');
if (voicePlayer.hasClip(epilogueVoiceId)) {
voicePlayer.play(epilogueVoiceId);
} else {
voicePlayer.stop();
}
if (this.el.introDots) {
this.el.introDots.innerHTML = EPILOGUE_STEPS.map(
(_, i) => `<span class="tutorial-dot ${i === idx ? 'active' : ''}"></span>`
).join('');
}
if (this.el.btnIntroSkip) {
this.el.btnIntroSkip.textContent = this._epilogueAfterFinale ? 'Skip →' : 'Close ×';
}
if (this.el.btnIntroPrev) {
this.el.btnIntroPrev.style.visibility = idx === 0 ? 'hidden' : 'visible';
}
if (this.el.btnIntroSecondary) {
if (isLast && step.secondaryLabel) {
this.el.btnIntroSecondary.textContent = step.secondaryLabel;
this.el.btnIntroSecondary.classList.remove('hidden');
} else {
this.el.btnIntroSecondary.classList.add('hidden');
}
}
if (this.el.btnIntroNext) {
this.el.btnIntroNext.textContent = isLast
? this._epilogueAfterFinale
? step.ctaLabel || 'Keep the Watch →'
: 'Close'
: 'Continue →';
}
}
renderTutorialStep() {
if (this.introMode === 'epilogue') {
this.renderEpilogueStep();
return;
}
this.el.btnIntroSecondary?.classList.add('hidden');
const steps = [
{
eyebrow: 'OULDEON · AN OAK HOLLOW · I',
ctaLabel: 'Continue →',
stageHtml: `
<div class="intro-dialogue-row">
<div class="intro-aldric-medallion">
<img src="./assets/portrait-ouldeon.webp" alt="Ouldeon seated in an oak hollow" />
</div>
<div class="intro-dialogue-copy">
<h2 class="intro-heading">Good Evening</h2>
<p class="intro-quote">“Good evening. I would tell you what this story is about, but I do not trust you with it yet. Earn it.”</p>
</div>
</div>
`,
},
{
eyebrow: 'OULDEON · GREYVEIL CASTLE · II',
ctaLabel: 'Continue →',
stageHtml: `
<div class="intro-dialogue-row">
<div class="intro-aldric-medallion">
<img src="./assets/portrait-eryss.webp" alt="Eryss, Warden of Greyveil" />
</div>
<div class="intro-dialogue-copy">
<h2 class="intro-heading">The Warden of Greyveil</h2>
<p class="intro-quote">“There is a castle. There is a woman who cannot leave it. This is not a tragedy. It is a job.”</p>
</div>
</div>
`,
},
{
eyebrow: 'OULDEON · THE EASTERN HORIZON · III',
ctaLabel: 'Continue →',
stageHtml: `
<div class="intro-dialogue-row">
<div class="intro-aldric-medallion">
<img src="./assets/portrait-ouldeon.webp" alt="Ouldeon" />
</div>
<div class="intro-dialogue-copy">
<h2 class="intro-heading">The Grey from the East</h2>
<p class="intro-quote">“The grey is coming from the east. It has been coming for some time. It is patient. So, I am told, is she.”</p>
</div>
</div>
`,
},
{
eyebrow: 'OULDEON · THE VIGIL CANDLES · IV',
ctaLabel: 'Continue →',
stageHtml: `
<div class="intro-dialogue-row intro-gift-layout">
<div class="intro-aldric-medallion small">
<img src="./assets/portrait-ouldeon.webp" alt="Ouldeon" />
</div>
<div class="intro-candelabra-gift">
<img src="./assets/ornament-candelabra.webp" alt="The Warden's Candelabra" />
<div class="pro-flame-trio" aria-label="Three lit vigil candles">
<span class="pro-candle-dot"><i></i></span>
<span class="pro-candle-dot"><i></i></span>
<span class="pro-candle-dot"><i></i></span>
</div>
</div>
<div class="intro-dialogue-copy">
<h2 class="intro-heading">Three Vigil Candles</h2>
<p class="intro-quote">“She has been handed something heavy tonight. Watch what she does with her hands.” Each <strong>lit Vigil Candle</strong> beside the deck buys <strong>one redraw</strong> through the stock.</p>
</div>
</div>
`,
},
{
eyebrow: 'OULDEON · FIRST WATCH · V',
ctaLabel: this.tutorialLaunchFirstDeal ? 'Sit Down. Deal. →' : 'Return to Chamber →',
stageHtml: `
<div class="intro-primer-layout">
<div class="pro-goal-visual compact">
<div class="tut-mini-cards-row">
<div class="tut-mini-card red"><span>A♥</span><small>+45</small></div>
<div class="tut-mini-arrow">→</div>
<div class="tut-mini-card dark"><span>7♠</span><small>Flip +35</small></div>
<div class="tut-mini-arrow">→</div>
<div class="tut-mini-card gold"><span>K♦</span><small>×1.5 Mult</small></div>
</div>
<div class="tut-demo-meter">
<div class="tut-demo-meter-head">
<span>WARD STRENGTH</span>
<strong>2,200 / 2,200 · THE WARD HOLDS</strong>
</div>
<div class="tut-demo-meter-track"><div class="tut-demo-meter-fill ward-stone-fill"></div></div>
</div>
</div>
<p class="intro-primer-caption">
<strong>“Sit down. Deal.”</strong> Reach <strong>Ward Strength</strong> to bank your Embers and half-marks for upgrades; clear the full board to win the night and advance.
</p>
</div>
`,
},
];
const step = steps[this.tutorialStep] || steps[0];
const prologueVoiceId = `prologue_${this.tutorialStep + 1}`;
const replayHtml = this.renderVoiceBtnHtml(prologueVoiceId, 'Listen');
if (this.el.introEyebrow) this.el.introEyebrow.textContent = step.eyebrow;
if (this.el.introBody) {
this.el.introBody.innerHTML = `${step.stageHtml}${replayHtml ? `<div class="intro-voice-row">${replayHtml}</div>` : ''}`;
const hasMedallion = Boolean(this.el.introBody.querySelector('.intro-aldric-medallion'));
this.el.chamberIntroStage?.classList.toggle('has-hero-medallion', hasMedallion);
}
const splashEl = document.getElementById('splash-screen');
const splashStillCovering = splashEl && !splashEl.classList.contains('fade-out');
voicePlayer.stop();
if (!splashStillCovering && voicePlayer.hasClip(prologueVoiceId)) {
voicePlayer.play(prologueVoiceId);
}
if (this.el.introDots) {
this.el.introDots.innerHTML = steps
.map((_, i) => `<span class="tutorial-dot ${i === this.tutorialStep ? 'active' : ''}"></span>`)
.join('');
}
if (this.el.btnIntroSkip) {
this.el.btnIntroSkip.textContent = this.tutorialLaunchFirstDeal
? 'Skip →'
: 'Close ×';
}
if (this.el.btnIntroPrev) {
this.el.btnIntroPrev.style.visibility = this.tutorialStep === 0 ? 'hidden' : 'visible';
}
if (this.el.btnIntroNext) {
this.el.btnIntroNext.textContent = step.ctaLabel;
}
}
showAldricWhisper(html, durationMs = 6800) {
if (!this.el.firstDealWhisper) return;
this.el.firstDealWhisper.innerHTML = `
<img class="whisper-avatar" src="./assets/portrait-ouldeon.webp" alt="Ouldeon" />
<span>${html}</span>
`;
this.el.firstDealWhisper.classList.remove('hidden');
clearTimeout(this._whisperTimer);
this._whisperTimer = setTimeout(() => {
this.el.firstDealWhisper?.classList.add('hidden');
}, durationMs);
}
onStockRecycledInDeal(state, candlesLeft) {
if (state.roundNumber === 1 && (this.metaStats?.totalRoundsWon || 0) === 0 && !this._candleWhisperShown) {
this._candleWhisperShown = true;
this.showAldricWhisper(
`<strong>Ouldeon:</strong> One Vigil Candle spent (<strong>${candlesLeft} left</strong>). Waste them if you like. She can forge more in the Chamber later.`,
6200
);
}
}
onSpoilsGoalReachedInDeal(state) {
if (!state || state.funMode || state.boardCleared) return;
let hiddenForever = false;
try {
hiddenForever = localStorage.getItem('solutide_hide_ward_holds_notice_v1') === '1';
} catch {
hiddenForever = false;
}
const noticeKey = `${state.seedCode}:${state.roundNumber}:${state.chapterAttempts || 1}`;
if (!hiddenForever && this._lastWardHoldsNoticeKey !== noticeKey && this.el.wardHoldsDialog && typeof this.el.wardHoldsDialog.showModal === 'function') {
this._lastWardHoldsNoticeKey = noticeKey;
if (this.el.wardHoldsDialogBody) {
this.el.wardHoldsDialogBody.textContent = `You reached ${state.score.toLocaleString()} / ${state.encounter.targetScore.toLocaleString()} Ward Strength on Night ${state.roundNumber}.`;
}
if (this.el.wardHoldsDontShow) this.el.wardHoldsDontShow.checked = false;
if (!this.el.wardHoldsDialog.open) {
this.el.wardHoldsDialog.showModal();
}
return;
}
if (state.roundNumber === 1 && (this.metaStats?.totalRoundsWon || 0) === 0) {
this.showAldricWhisper(
`<strong>Ouldeon:</strong> The ward holds. Tap <strong>Ward Holds — Bank Spoils →</strong> to bank half-marks and Embers — or clear every card to win the Night and move on.`,
7200
);
}
}
getCardActiveAbilities(card, sourceMeta = null, state = this.lastState) {
if (!card) return [];
const abilities = [];
if (card.enchantment && ENCHANTMENTS[card.enchantment]) {
const e = ENCHANTMENTS[card.enchantment];
abilities.push({ tag: e.short, name: e.name, desc: e.description, kind: 'enchant' });
}
if (card.seal && WAX_SEALS[card.seal]) {
const s = WAX_SEALS[card.seal];
abilities.push({ tag: s.glyph, name: s.name, desc: s.description, kind: 'seal' });
}
if (state) {
if (hasRelic(state, 'ouroboros_signet') && (card.rank === 1 || card.rank === 13)) {
abilities.push({ tag: '∞', name: 'Ouroboros Ring', desc: 'Can wrap K ↔ A on tableau.', kind: 'relic' });
}
if (hasRelic(state, 'bridge_of_two')) {
abilities.push({ tag: '⌒', name: 'Two-Step Span', desc: 'Can also stack 2 ranks lower.', kind: 'relic' });
}
if (hasRelic(state, 'empty_throne') && card.rank !== 13) {
abilities.push({ tag: '♛', name: 'Empty Chair', desc: 'Can start any empty column.', kind: 'relic' });
} else if (hasRelic(state, 'kings_decree') && card.rank >= 11) {
abilities.push({
tag: '♛',
name: "King's Writ",
desc: card.rank === 13 ? 'Empty column gives +0.5× Mult.' : 'Can start any empty column.',
kind: 'relic',
});
}
if (hasRelic(state, 'sovereigns_signet') && card.rank === 1) {
abilities.push({ tag: iconSvg('crown', 'ui-icon xs'), name: "Morwen's Signet", desc: 'Ascending gives +0.4× Mult & +2 hm.', kind: 'relic' });
}
if (hasRelic(state, 'royal_menagerie') && card.rank >= 11) {
abilities.push({ tag: iconSvg('crown', 'ui-icon xs'), name: 'Courtly Banner', desc: 'Ascending gives +65 Base & +0.25× Mult.', kind: 'relic' });
}
if (sourceMeta?.zone === 'waste' && hasRelic(state, 'heralds_trumpet')) {
abilities.push({ tag: iconSvg('horn', 'ui-icon xs'), name: "Watchman's Horn", desc: 'Playing from Waste gives +35 Base & +0.2× Mult.', kind: 'relic' });
}
if (sourceMeta?.zone === 'freeCell' && hasRelic(state, 'smugglers_compass')) {
abilities.push({ tag: iconSvg('compass', 'ui-icon xs'), name: "Courier's Compass", desc: 'Playing from PARK gives +85 Pts & +0.3× Mult.', kind: 'relic' });
}
if (card.enchantment === 'wild' && hasRelic(state, 'prismatic_prism')) {
abilities.push({ tag: iconSvg('sparkle', 'ui-icon xs'), name: 'Smudge-Glass', desc: 'Linking on tableau gives +65 Base & +0.25× Mult.', kind: 'relic' });
}
if (card.enchantment && hasRelic(state, 'alchemists_alembic')) {
abilities.push({ tag: iconSvg('flask', 'ui-icon xs'), name: "Apothecary's Still", desc: 'Linking on tableau gives +50 Pts & +0.25× Mult.', kind: 'relic' });
}
}
return abilities;
}
renderCardInspector(card, sourceMeta = null, isSelected = false) {
if (!card) {
this.el.cardInspector.classList.add('hidden');
this.el.cardInspector.classList.remove('is-selected');
return;
}
const abilities = this.getCardActiveAbilities(card, sourceMeta, this.lastState);
if (!abilities.length) {
this.el.cardInspector.classList.add('hidden');
this.el.cardInspector.classList.remove('is-selected');
return;
}
const meta = getSuitDisplayMeta(card.suit, this.getActiveSuitTheme());
const pills = abilities
.map(
(a) =>
`<span class="inspector-ability-item ${a.kind}"><span class="ins-tag">${a.tag}</span><strong>${a.name}:</strong> ${a.desc}</span>`
)
.join('');
this.el.cardInspector.innerHTML = `
<span class="inspector-card-chip" style="color:${meta.ink}">${RANK_LABELS[card.rank]}${meta.symbol}</span>
<span class="inspector-abilities-list">${pills}</span>
`;
this.el.cardInspector.classList.toggle('is-selected', Boolean(isSelected));
this.el.cardInspector.classList.remove('hidden');
}
setSelectedCard(card, sourceMeta = null, autoFadeAfterRelease = false) {
clearTimeout(this.selectedCardTimer);
if (!card) {
this.selectedCardInfo = null;
this.renderCardInspector(null);
return;
}
this.selectedCardInfo = { card, sourceMeta };
this.renderCardInspector(card, sourceMeta, true);
if (autoFadeAfterRelease) {
this.selectedCardTimer = setTimeout(() => {
this.selectedCardInfo = null;
this.renderCardInspector(null);
}, 3800);
}
}
setHoveredCard(card) {
if (this.selectedCardInfo) return;
if (!card || (!card.enchantment && !card.seal)) {
this.renderCardInspector(null);
return;
}
this.renderCardInspector(card, null, false);
}
showTooltip(anchorEl, title, tag, desc) {
if (!anchorEl || !anchorEl.isConnected) return;
if (typeof window !== 'undefined' && window.matchMedia?.('(hover: none)').matches) return;
this.tooltipAnchor = anchorEl;
const tt = this.el.tooltip;
tt.innerHTML = `<div class="tt-tag">${tag}</div><h4>${title}</h4><p>${desc}</p>`;
tt.classList.remove('hidden');
const rect = anchorEl.getBoundingClientRect();
const ttRect = tt.getBoundingClientRect();
let left = rect.left + rect.width / 2 - ttRect.width / 2;
left = Math.max(10, Math.min(window.innerWidth - ttRect.width - 10, left));
let top = rect.bottom + 10;
if (top + ttRect.height > window.innerHeight - 10) {
top = rect.top - ttRect.height - 10;
}
tt.style.left = `${left}px`;
tt.style.top = `${top}px`;
}
hideTooltip() {
this.tooltipAnchor = null;
this.el.tooltip.classList.add('hidden');
}
renderCardChipHtml(rank, suit, fallbackText = '', suitTheme = this.getActiveSuitTheme()) {
if (rank && suit) {
const meta = getSuitDisplayMeta(suit, suitTheme);
const isRed = meta.color === 'red';
return `<span class="mini-visual-card ${isRed ? 'red' : 'dark'}" style="color:${meta.ink}">${RANK_LABELS[rank] || rank}${meta.symbol}</span>`;
}
if (suit) {
const meta = getSuitDisplayMeta(suit, suitTheme);
return `<span class="mini-visual-slot" style="color:${meta.ink}">${meta.symbol}</span>`;
}
return `<span class="mini-visual-slot">${fallbackText || 'Col'}</span>`;
}
renderMistakeVisualChips(mistake, suitTheme = this.getActiveSuitTheme()) {
const bm = mistake?.bestMove || {};
const srcChip = this.renderCardChipHtml(bm.cardRank, bm.cardSuit, bm.cardLabel, suitTheme);
let dstChip = '';
if (bm.targetZone === 'foundation') {
const sym = bm.targetCardSuit ? getSuitDisplayMeta(bm.targetCardSuit, suitTheme).symbol : '♛';
const ink = bm.targetCardSuit ? getSuitDisplayMeta(bm.targetCardSuit, suitTheme).ink : '#4a2b0d';
dstChip = `<span class="mini-visual-slot foundation" style="color:${ink}">${sym} ♛</span>`;
} else if (bm.targetZone === 'discard') {
dstChip = `<span class="mini-visual-slot foundation">♛ 13</span>`;
} else if (bm.targetZone === 'waste') {
dstChip =
bm.targetCardRank && bm.targetCardSuit
? this.renderCardChipHtml(bm.targetCardRank, bm.targetCardSuit, 'Waste', suitTheme)
: `<span class="mini-visual-slot">Waste</span>`;
} else if (bm.targetZone === 'freeCell') {
dstChip = `<span class="mini-visual-slot">PARK</span>`;
} else if (bm.targetCardRank && bm.targetCardSuit) {
dstChip = this.renderCardChipHtml(bm.targetCardRank, bm.targetCardSuit, '', suitTheme);
} else {
dstChip = `<span class="mini-visual-slot">Col ${(bm.targetIndex ?? 0) + 1}</span>`;
}
const badge = bm.uncoversHidden
? `<span class="foul-tag-chip reveal">Flip</span>`
: bm.targetZone === 'foundation'
? `<span class="foul-tag-chip found">Ascend</span>`
: bm.ruleLabel
? `<span class="foul-tag-chip rule">${bm.ruleLabel}</span>`
: '';
return `<span class="foul-move-visual">${srcChip}<span class="foul-arrow" aria-hidden="true">→</span>${dstChip}${badge}</span>`;
}
showFoulCallout(mistake, canRewind = false, opts = {}) {
const box = this.el.foulCallout;
if (!box || !mistake) return;
const isFirstFoul = Boolean(opts?.isFirstFoul || mistake?.gentleIntro);
const suitTheme = this.getActiveSuitTheme();
const visual = this.renderMistakeVisualChips(mistake, suitTheme);
box.classList.toggle('first-foul-intro', isFirstFoul);
box.innerHTML = `
<span class="foul-horn-badge" aria-hidden="true">${iconSvg('horn')}</span>
${isFirstFoul ? '<span class="foul-intro-label">Playable card passed</span>' : ''}
${visual}
${
canRewind
? `<button type="button" class="foul-action-btn rewind" data-foul-rewind="1">${iconSvg('rewind', 'ui-icon xs')} Rewind</button>`
: ''
}
${
isFirstFoul
? `<button type="button" class="foul-action-btn opt-out" data-foul-disable="1" title="Turn off foul warnings">Turn off</button>`
: `<button type="button" class="foul-action-btn log" data-foul-log="1" title="View all missed plays">${iconSvg('replay', 'ui-icon xs')}</button>`
}
<button type="button" class="foul-close-btn" data-foul-dismiss="1" aria-label="Dismiss">×</button>
`;
box.classList.remove('hidden');
box.querySelector('[data-foul-rewind]')?.addEventListener('click', () => {
this.hideFoulCallout();
this.actions.onRewind?.();
});
box.querySelector('[data-foul-disable]')?.addEventListener('click', () => {
this.hideFoulCallout();
this.actions.onDisableFoulWarnings?.();
});
box.querySelector('[data-foul-log]')?.addEventListener('click', () => {
this.hideFoulCallout();
if (this.lastState) this.openMissedLog(this.lastState);
});
box.querySelector('[data-foul-dismiss]')?.addEventListener('click', () => {
this.hideFoulCallout();
});
clearTimeout(this.foulCalloutTimer);
this.foulCalloutTimer = setTimeout(() => {
this.hideFoulCallout();
}, isFirstFoul ? 7800 : 4400);
}
hideFoulCallout() {
clearTimeout(this.foulCalloutTimer);
this.el.foulCallout?.classList.add('hidden');
}
openMissedLog(state) {
if (!this.el.missedLogDialog || typeof this.el.missedLogDialog.showModal !== 'function') return;
this.hideTooltip();
this.hideFoulCallout();
const mistakes = Array.isArray(state?.roundMistakes) ? state.roundMistakes : [];
const suitTheme = this.getActiveSuitTheme(state);
if (mistakes.length === 0) {
this.el.missedLogBody.innerHTML = `<div class="upgrade-empty">No missed moves recorded in this deal yet — crisp play!</div>`;
} else {
const reversed = [...mistakes].map((m, origIdx) => ({ m, origIdx })).reverse();
const canRewindLatest =
state.phase === 'playing' && (state.rewindsLeft || 0) > 0 && (state.undoStack?.length || 0) > 0;
this.el.missedLogBody.innerHTML = reversed
.map(({ m, origIdx }, listIdx) => {
const isLatest = listIdx === 0 && m.moveNumber === state.movesMade;
return `
<div class="missed-log-row ${m.severity === 'critical' ? 'critical' : ''}">
<div class="missed-log-left">
<span class="missed-turn-pill">Turn ${m.moveNumber}</span>
${this.renderMistakeVisualChips(m, suitTheme)}
</div>
<div class="missed-log-actions">
${
isLatest && canRewindLatest
? `<button type="button" class="brass-btn" data-missed-rewind="1">${iconSvg('rewind', 'ui-icon xs')} Rewind</button>`
: ''
}
<button type="button" class="brass-btn subtle" data-missed-replay="${origIdx}">${iconSvg('replay', 'ui-icon xs')} Watch</button>
</div>
</div>
`;
})
.join('');
this.el.missedLogBody.querySelectorAll('[data-missed-rewind]').forEach((btn) => {
btn.addEventListener('click', () => {
this.el.missedLogDialog.close();
this.actions.onRewind?.();
});
});
this.el.missedLogBody.querySelectorAll('[data-missed-replay]').forEach((btn) => {
btn.addEventListener('click', () => {
const idx = Number(btn.dataset.missedReplay);
this.el.missedLogDialog.close();
this.openCouldIHaveWonReplay(state, idx);
});
});
}
if (!this.el.missedLogDialog.open) {
this.el.missedLogDialog.returnValue = '';
this.el.missedLogDialog.showModal();
}
}
showVisitorEryssReply(def) {
if (!this.el.midEventReply) return;
this.el.midEventChoices?.classList.add('hidden');
this.el.midEventFooter?.classList.add('hidden');
const replyVoiceId = def?.id ? `eryss_visitor_${def.id}` : null;
this.el.midEventReply.innerHTML = `
${this.renderEryssVoiceHtml(def.eryssReply, 'visitor', replyVoiceId)}
<div class="modal-actions mid-event-reply-actions">
<button type="button" id="mid-event-reply-done" class="wax-btn">Return to the Table</button>
</div>
`;
this.el.midEventReply.classList.remove('hidden');
const doneBtn = document.getElementById('mid-event-reply-done');
doneBtn?.addEventListener('click', () => {
this._showingVisitorReply = false;
voicePlayer.stop();
this.el.midEventDialog?.close();
});
doneBtn?.focus();
if (replyVoiceId && voicePlayer.hasClip(replyVoiceId)) {
voicePlayer.play(replyVoiceId);
}
}
openMidEventDialog(state) {
const pending = state?.pendingMidEvent;
const def = pending ? getMidEventForMode(pending.id, state.gameMode || 'klondike') : null;
if (!def || !this.el.midEventDialog || typeof this.el.midEventDialog.showModal !== 'function') {
return;
}
this.hideTooltip();
this.hideFoulCallout();
this._showingVisitorReply = false;
this._activeVisitorDef = def;
this.el.midEventChoices?.classList.remove('hidden');
this.el.midEventFooter?.classList.remove('hidden');
this.el.midEventReply?.classList.add('hidden');
if (this.el.midEventReply) this.el.midEventReply.innerHTML = '';
if (this.el.midEventIcon) {
if (def.portrait) {
this.el.midEventIcon.innerHTML = `<img class="mid-event-portrait" src="${def.portrait}" alt="${def.name}" />`;
this.el.midEventIcon.classList.add('has-portrait');
} else {
this.el.midEventIcon.innerHTML = iconSvg(def.icon || 'powers', 'ui-icon');
this.el.midEventIcon.classList.remove('has-portrait');
}
this.el.midEventIcon.style.borderColor = def.accent || '#d4a24c';
this.el.midEventIcon.style.color = def.accent || '#f5d285';
}
const callerVoiceId = def?.id ? `caller_${def.id}` : null;
const callerListenBtn = this.renderVoiceBtnHtml(callerVoiceId, 'Listen');
if (this.el.midEventEyebrow) this.el.midEventEyebrow.textContent = def.eyebrow || 'CALLER AT THE WINDOW';
if (this.el.midEventTitle) this.el.midEventTitle.innerHTML = `${def.name}${callerListenBtn}`;
if (this.el.midEventPrompt) this.el.midEventPrompt.textContent = def.prompt;
if (this.el.midEventChoices) {
this.el.midEventChoices.innerHTML = def.options
.map(
(opt, idx) => `
<button
type="button"
class="mid-event-choice-card"
data-mid-option="${opt.id}"
style="--visitor-accent:${def.accent || '#d4a24c'}"
${idx === 0 ? 'autofocus' : ''}
>
<div class="mid-event-choice-top">
<span class="mid-event-choice-title">${opt.title}</span>
<span class="mid-event-choice-badge">${opt.badge}</span>
</div>
<p class="mid-event-choice-desc">${opt.description}</p>
</button>
`
)
.join('');
this.el.midEventChoices.querySelectorAll('[data-mid-option]').forEach((btn) => {
btn.addEventListener('click', () => {
const optId = btn.dataset.midOption;
if (def.eryssReply) {
this._showingVisitorReply = true;
this.actions.onResolveMidEvent?.(optId);
this.showVisitorEryssReply(def);
} else {
this.el.midEventDialog.returnValue = 'chosen';
this.el.midEventDialog.close();
this.actions.onResolveMidEvent?.(optId);
}
});
});
}
if (!this.el.midEventDialog.open) {
this.el.midEventDialog.returnValue = '';
this.el.midEventDialog.showModal();
}
if (callerVoiceId && voicePlayer.hasClip(callerVoiceId)) {
voicePlayer.play(callerVoiceId);
}
}
animateScoreTo(targetScore) {
if (this.scoreAnimRaf) {
cancelAnimationFrame(this.scoreAnimRaf);
this.scoreAnimRaf = null;
}
const startScore = this.displayedScore;
if (targetScore === 0 || targetScore === startScore) {
this.displayedScore = targetScore;
this.el.scoreValue.textContent = targetScore.toLocaleString();
return;
}
if (targetScore > startScore) {
this.el.scoreValue.classList.remove('popping');
void this.el.scoreValue.offsetWidth;
this.el.scoreValue.classList.add('popping');
clearTimeout(this._scorePopTimer);
this._scorePopTimer = setTimeout(() => {
this.el.scoreValue.classList.remove('popping');
}, 220);
}
const duration = 240;
const startTime = performance.now();
const step = (now) => {
const t = Math.min(1, (now - startTime) / duration);
const eased = 1 - Math.pow(1 - t, 3);
const val = Math.round(startScore + (targetScore - startScore) * eased);
this.displayedScore = val;
this.el.scoreValue.textContent = val.toLocaleString();
if (t < 1) {
this.scoreAnimRaf = requestAnimationFrame(step);
} else {
this.displayedScore = targetScore;
this.el.scoreValue.textContent = targetScore.toLocaleString();
this.scoreAnimRaf = null;
}
};
this.scoreAnimRaf = requestAnimationFrame(step);
}
isFunGuide() {
return Boolean(
this.options?.funMode || (typeof document !== 'undefined' && document.body?.classList.contains('fun-mode'))
);
}
syncFullscreenOption() {
const offered = canUseFullscreen() && !isStandaloneApp();
this.el.optFullscreenRow?.classList.toggle('hidden', !offered);
if (offered && this.el.optFullscreen) {
this.el.optFullscreen.checked = isFullscreen() || prefersFullscreen();
}
}
render(state, events = [], armedScrollSlot = null) {
scheduleTopRailFit();
this.hideTooltip();
this.lastState = state;
this.armedScrollSlot = armedScrollSlot;
const enc = state.encounter;
const isFun = Boolean(state.funMode || this.options?.funMode);
if (typeof document !== 'undefined' && document.body) {
document.body.classList.toggle('fun-mode', isFun);
}
const roman = ROMAN[(enc.ante - 1) % ROMAN.length] || enc.ante;
const deckName = STARTER_DECKS[state.starterDeckId]?.name || "The Warden's Deck";
const stake = ROYAL_STAKES[state.stakeId] || ROYAL_STAKES.oak;
const activeVariantDef = SOLITAIRE_VARIANTS[state.gameMode || enc.gameMode || 'klondike'];
if (this.el.btnHubLabel) {
this.el.btnHubLabel.textContent = isFun ? 'Games' : 'Chamber';
}
if (this.el.btnHub) {
this.el.btnHub.setAttribute('aria-label', isFun ? 'Choose a Solitaire Game' : "Return to Warden's Chamber");
}
if (isFun) {
this.el.roundBadge.textContent = 'FUN MODE';
this.el.roundBadge.dataset.short = '';
this.el.encounterTitle.textContent = activeVariantDef?.name || 'Klondike';
this.el.encounterTitle.title = `${activeVariantDef?.name || 'Klondike'} · Relaxed Solitaire`;
if (this.el.funMovesPill) {
this.el.funMovesPill.textContent = `Moves: ${state.movesMade || 0}`;
this.el.funMovesPill.classList.remove('hidden');
}
this.el.btnFunNewDeal?.classList.remove('hidden');
this.el.btnFunRules?.classList.remove('hidden');
} else {
const roundLabel = state.endlessMode
? `THE WATCH GOES ON · ACT ${roman} · NIGHT ${enc.roundNumber}`
: `ACT ${roman} · NIGHT ${enc.roundNumber}/${CAMPAIGN_FINAL_ROUND}`;
this.el.roundBadge.textContent =
stake.tier > 0 ? `${roundLabel} · ${stake.short.toUpperCase()}` : roundLabel;
this.el.roundBadge.dataset.short = `N${enc.roundNumber}`;
this.el.encounterTitle.textContent = enc.title;
this.el.encounterTitle.title = `${deckName} · ${stake.name} · Seed ${state.seedCode}`;
this.el.funMovesPill?.classList.add('hidden');
this.el.btnFunNewDeal?.classList.add('hidden');
this.el.btnFunRules?.classList.add('hidden');
}
if (this.el.variantTag) {
const mode = state.gameMode || enc.gameMode || 'klondike';
const variantDef = SOLITAIRE_VARIANTS[mode];
const showVariant = !isFun && mode !== 'klondike' && Boolean(variantDef);
this.el.variantTag.classList.toggle('hidden', !showVariant);
if (showVariant) {
this.el.variantTag.innerHTML = `${iconSvg('guide', 'ui-icon xs')}<span>${variantDef.shortName}</span>`;
}
}
const vis = getNightSystemVisibility(state);
this.el.relicShelfWrap?.classList.toggle('hidden', isFun || !vis.showKeepsakes);
this.el.btnUpgrades?.classList.toggle('hidden', isFun || !vis.showKeepsakes);
this.el.scrollPouchWrap?.classList.toggle('hidden', isFun || !vis.showLetterPouch);
this.el.bossTag.classList.toggle('hidden', isFun || (!enc.isBoss && !enc.peril));
if (enc.isBoss) {
this.el.bossTag.textContent = "WITHER'S PRESSURE";
} else if (enc.peril) {
this.el.bossTag.textContent = 'WITHER PERIL';
}
if (enc.bossDecree) {
this.el.decreeLine.classList.remove('hidden');
const thawedNote =
enc.bossDecree.id === 'frost_tax' && state.frostThawed
? ' (Cleared)'
: enc.bossDecree.id === 'twin_lock' && state.parkUnlocked
? ' (Unlocked)'
: '';
this.el.decreeLine.textContent = `${enc.bossDecree.name}${thawedNote}: ${enc.bossDecree.description}`;
this.el.decreeLine.title = `${enc.bossDecree.name}: ${enc.bossDecree.description}`;
} else if (enc.peril) {
this.el.decreeLine.classList.remove('hidden');
const isFirstPeril = !this.metaStats?.seenWitherIntro;
const perilCopy = isFirstPeril
? `${WITHER_INTRO_TEXT} (${enc.peril.name}: ${enc.peril.description})`
: `${enc.peril.name}: ${enc.peril.description}`;
this.el.decreeLine.textContent = perilCopy;
this.el.decreeLine.title = perilCopy;
} else {
this.el.decreeLine.classList.add('hidden');
}
this.animateScoreTo(state.score);
this.el.targetValue.textContent = enc.targetScore.toLocaleString();
const pct = Math.min(100, Math.round((state.score / enc.targetScore) * 100));
const goalMet = state.score >= enc.targetScore;
if (this.el.ledgerLabel) {
this.el.ledgerLabel.textContent = goalMet ? 'WARD HELD' : 'WARD STRENGTH';
this.el.ledgerLabel.classList.toggle('met', goalMet);
}
this.el.tributeBarFill.style.width = `${pct}%`;
this.el.tributeBarFill.style.setProperty('--ward-pct', `${pct}%`);
this.el.tributeBarFill.classList.toggle('met', goalMet);
this.el.tributeBarFill.classList.toggle('near-tribute', state.phase === 'playing' && pct >= 85 && pct < 100);
const isFirstDealEaseIn =
!isFun &&
!this.hubOpen &&
state.phase === 'playing' &&
state.roundNumber === 1 &&
state.gameMode === 'klondike' &&
(state.roundsWon || 0) === 0 &&
(this.metaStats?.totalRoundsWon || 0) === 0 &&
(state.relics?.length || 0) === 0;
document.body.classList.toggle('ease-in-mode', isFirstDealEaseIn);
if (this.el.firstDealWhisper) {
if (isFirstDealEaseIn && (state.movesMade || 0) === 0 && !this._openingWhisperShown) {
this._openingWhisperShown = true;
this._candleWhisperShown = false;
this.showAldricWhisper(
`<strong>Ouldeon:</strong> Tap any face-up card to move it, or drag across the oak. Reach <strong>${enc.targetScore} Ward Strength</strong> to bank spoils, and clear the full table to advance.`,
7800
);
} else if (!isFirstDealEaseIn) {
clearTimeout(this._whisperTimer);
this._whisperTimer = null;
this.el.firstDealWhisper.classList.add('hidden');
}
}
this.el.multValue.textContent = `${state.mult.toFixed(2)}×`;
if (state.streak >= 2) {
this.el.streakBadge.classList.remove('hidden');
this.el.streakBadge.innerHTML = `${iconSvg('flame', 'ui-icon xs')}<span>${state.streak}</span>`;
} else {
this.el.streakBadge.classList.add('hidden');
}
if (events.some((e) => e.type === 'MULT_UP')) {
this.el.multPill.classList.remove('pulse');
void this.el.multPill.offsetWidth;
this.el.multPill.classList.add('pulse');
}
this.el.goldValue.textContent = String(state.gold);
const rewindsLeft = state.rewindsLeft ?? 0;
this.el.btnHint.disabled = state.phase !== 'playing';
if (this.el.btnRewindLabel) {
this.el.btnRewindLabel.textContent = isFun ? 'Undo' : 'Rewind';
}
if (this.el.rewindBadge) {
this.el.rewindBadge.classList.toggle('hidden', isFun);
this.el.rewindBadge.textContent = String(rewindsLeft);
this.el.rewindBadge.classList.toggle('empty', rewindsLeft <= 0);
}
this.el.btnRewind.disabled = isFun
? state.phase !== 'playing' || state.undoStack.length === 0
: state.phase !== 'playing' || state.undoStack.length === 0 || rewindsLeft <= 0;
const rewindIco = this.el.btnRewind.querySelector('.btn-ico');
const wantIcon = isFun ? 'undo' : 'rewind';
if (rewindIco && rewindIco.dataset.icon !== wantIcon) {
rewindIco.dataset.icon = wantIcon;
rewindIco.innerHTML = iconSvg(wantIcon, 'ui-icon');
}
this.el.btnRewind.setAttribute('aria-label', isFun ? 'Undo last move' : 'Rewind');
if (this.el.btnFunUndo) {
const showFunUndo = isFun && state.phase === 'playing';
this.el.btnFunUndo.classList.toggle('hidden', !showFunUndo);
this.el.btnFunUndo.disabled = !showFunUndo || state.undoStack.length === 0;
}
const maxRelics = getMaxRelics(state);
const activeSynergies = getActiveGuildSynergies(state);
this.el.relicCount.innerHTML = `${state.relics.length}/${maxRelics}`;
if (this.el.upgradesBadge) {
this.el.upgradesBadge.textContent = String(state.relics.length);
this.el.upgradesBadge.classList.toggle('is-zero', state.relics.length === 0);
}
if (activeSynergies.length) {
const synWrap = document.createElement('span');
synWrap.className = 'shelf-synergies';
activeSynergies.forEach((g) => {
const crest = document.createElement('span');
crest.className = 'synergy-mini-crest';
crest.innerHTML = iconSvg(g.icon, 'ui-icon xs');
crest.style.borderColor = g.color;
crest.addEventListener('mouseenter', () =>
this.showTooltip(crest, `${g.bonusName} (${g.name})`, 'Active House Bond (2+ Keepsakes)', g.description)
);
crest.addEventListener('mouseleave', () => this.hideTooltip());
synWrap.appendChild(crest);
});
this.el.relicCount.appendChild(synWrap);
}
this.el.relicShelf.innerHTML = '';
const triggeredRelics = new Set(events.filter((e) => e.type === 'RELIC_TRIGGER').map((e) => e.relicId));
for (let i = 0; i < maxRelics; i++) {
const relicId = state.relics[i];
const slot = document.createElement('div');
slot.className = 'relic-slot';
if (relicId && RELICS[relicId]) {
const def = RELICS[relicId];
const guild = def.guild ? RELIC_GUILDS[def.guild] : null;
slot.classList.add('filled');
if (triggeredRelics.has(relicId)) slot.classList.add('triggered');
slot.innerHTML = renderItemArtHtml(relicId, def.color, 'shelf-item-art');
slot.style.borderColor = def.color;
slot.style.cursor = 'pointer';
slot.addEventListener('mouseenter', () =>
this.showTooltip(
slot,
def.name,
guild ? `${def.rarity} · ${guild.name} · Click to inspect all` : `${def.rarity} Keepsake · Click to inspect all`,
getRelicDescriptionForMode(relicId, state.gameMode || 'klondike')
)
);
slot.addEventListener('mouseleave', () => this.hideTooltip());
slot.addEventListener('click', () => {
this.hideTooltip();
this.openUpgradesInspector(state);
});
} else {
slot.textContent = '·';
}
this.el.relicShelf.appendChild(slot);
}
this.renderRuleBendersBar(state);
const maxScrolls = getMaxScrolls(state);
const filledScrolls = (state.scrolls || []).filter((id) => Boolean(id && SCROLLS[id])).length;
if (this.el.pouchDrawerCount) {
this.el.pouchDrawerCount.textContent = String(filledScrolls);
this.el.pouchDrawerCount.classList.toggle('has-items', filledScrolls > 0);
}
if (this.el.scrollPouchWrap) {
this.el.scrollPouchWrap.classList.toggle('has-letters', filledScrolls > 0);
if (!this.el.scrollPouchWrap.classList.contains('pouch-open') && !this.el.scrollPouchWrap.classList.contains('pouch-collapsed')) {
this.el.scrollPouchWrap.classList.add('pouch-collapsed');
}
if (state.phase === 'playing' && vis.showLetterPouch && filledScrolls > this._lastPouchCount && this.isSmallPouchViewport()) {
this.setPouchDrawerOpen(true, { autoCollapseMs: 3000 });
}
this._lastPouchCount = filledScrolls;
}
if (armedScrollSlot && this._pouchDrawerOpen && this.isSmallPouchViewport()) {
this.setPouchDrawerOpen(false);
}
this.el.scrollPouch.innerHTML = '';
for (let i = 0; i < maxScrolls; i++) {
const scrollId = state.scrolls[i];
const slot = document.createElement('button');
slot.type = 'button';
slot.className = 'scroll-slot';
if (scrollId && SCROLLS[scrollId]) {
const def = SCROLLS[scrollId];
const shortTag = SCROLL_SHORT_LABELS[scrollId] || 'Scroll';
slot.classList.add('filled');
if (armedScrollSlot && armedScrollSlot.slotIndex === i) {
slot.classList.add('armed');
}
slot.innerHTML = `
${renderItemArtHtml(scrollId, def.color, 'pouch-item-art')}
<span class="pouch-slot-tag">${shortTag}</span>
`;
slot.addEventListener('mouseenter', () =>
this.showTooltip(
slot,
def.name,
'Letter Pouch Dispatch (Click to Use)',
getScrollDescriptionForMode(scrollId, state.gameMode || 'klondike')
)
);
slot.addEventListener('mouseleave', () => this.hideTooltip());
slot.addEventListener('click', () => {
this.hideTooltip();
this.actions.onScrollClick(i);
});
} else {
slot.disabled = true;
slot.innerHTML = `<span class="pouch-slot-empty" aria-hidden="true"></span>`;
}
this.el.scrollPouch.appendChild(slot);
}
const isPlaying = state.phase === 'playing';
if (isPlaying && armedScrollSlot) {
const sDef = SCROLLS[state.scrolls[armedScrollSlot.slotIndex]];
this.el.scrollTargetText.textContent =
sDef.needsTarget === 'facedown'
? state.gameMode === 'pyramid'
? `${sDef.name}: Click any exposed Pyramid card to clear it solo`
: state.gameMode === 'freecell'
? `${sDef.name}: Click any card to mark it in Gilded Ink (+60 Base)`
: `${sDef.name}: Click any face-down card to turn it face-up`
: sDef.needsTarget === 'column'
? state.gameMode === 'tripeaks'
? `${sDef.name}: Turns your active Waste card Smudged Ink`
: state.gameMode === 'pyramid'
? `${sDef.name}: Click any exposed card to mark it Smudged Ink (pairs with ANY card)`
: `${sDef.name}: Click any card in a column to make that column Any-Color`
: `${sDef.name}: Click any face-up card to ink it`;
this.el.scrollTargetBanner.classList.remove('hidden');
} else {
this.el.scrollTargetBanner.classList.add('hidden');
}
const tributeMet = !isFun && isPlaying && state.score >= enc.targetScore;
const autoReady = isPlaying && canAutoComplete(state);
this.el.btnAutoComplete.classList.toggle('hidden', !autoReady);
this.el.btnAutoComplete.textContent = isFun ? '✦ Finish Game!' : '✦ Clean Clear to Dawn';
if (autoReady && !this._cascadePreloadTriggeredForDeal) {
this._cascadePreloadTriggeredForDeal = `${state.seedCode}:${state.roundNumber}:${state.chapterAttempts || 1}`;
this.actions.onCascadeReady?.();
} else if (!autoReady) {
this._cascadePreloadTriggeredForDeal = null;
}
this.el.btnClaimVictory.classList.toggle('hidden', isFun || !tributeMet);
this.el.btnEndDeal.classList.toggle('hidden', isFun || !isPlaying || tributeMet);
const showStalemate = isPlaying && state.boardStalled && !tributeMet;
this.el.stalemateBanner.classList.toggle('hidden', !showStalemate);
if (showStalemate && isFun) {
const span = this.el.stalemateBanner.querySelector('span');
if (span) span.textContent = 'No more moves available — tap Undo to step back, or start a New Deal.';
if (this.el.btnTallyStalled) this.el.btnTallyStalled.textContent = 'New Deal';
} else if (showStalemate) {
const span = this.el.stalemateBanner.querySelector('span');
if (span) span.textContent = 'No productive moves remain — unseal a Letter or End Vigil';
if (this.el.btnTallyStalled) this.el.btnTallyStalled.textContent = 'Tally Ward';
}
const missedCount = Array.isArray(state.roundMistakes) ? state.roundMistakes.length : 0;
if (this.el.btnMissedLog) {
if (isPlaying && this.options?.earlyMistakeCoach !== false && missedCount > 0) {
this.el.btnMissedLog.classList.remove('hidden');
this.el.btnMissedLog.innerHTML = `${iconSvg('horn', 'ui-icon xs')} <span>Missed (${missedCount})</span>`;
} else {
this.el.btnMissedLog.classList.add('hidden');
}
}
if (this.el.btnMidEvent) {
const pendingDef =
isPlaying && state.pendingMidEvent
? getMidEventForMode(state.pendingMidEvent.id, state.gameMode || 'klondike')
: null;
if (pendingDef) {
this.el.btnMidEvent.classList.remove('hidden');
this.el.btnMidEvent.classList.toggle('has-portrait-medallion', Boolean(pendingDef.portrait));
this.el.btnMidEvent.style.setProperty('--visitor-accent', pendingDef.accent || '#d4a24c');
const avatarHtml = pendingDef.portrait
? `<span class="mid-event-avatar-ring" aria-hidden="true"><img src="${pendingDef.portrait}" alt="${pendingDef.name}" /></span>`
: `<span class="mid-event-pill-ico">${iconSvg(pendingDef.icon || 'powers', 'ui-icon xs')}</span>`;
this.el.btnMidEvent.innerHTML = `
${avatarHtml}
<span class="mid-event-pill-text"><strong>${pendingDef.name}</strong> · Hear Offer <em>(E)</em></span>
`;
const arrivalKey = `${state.roundNumber}:${state.pendingMidEvent.id}:${state.pendingMidEvent.triggeredAtMove || 0}`;
if (this._lastAnnouncedVisitorKey !== arrivalKey && !this.el.midEventDialog?.open) {
this._lastAnnouncedVisitorKey = arrivalKey;
this.showVisitorArrivalToast(pendingDef);
}
} else {
this.el.btnMidEvent.classList.add('hidden');
this.dismissVisitorArrivalToast(true);
if (this.el.midEventDialog?.open && !this._showingVisitorReply) {
this.el.midEventDialog.returnValue = '';
this.el.midEventDialog.close();
}
}
}
if (this.el.btnSlipDraw) {
const isKlondikeDraw3 =
isPlaying &&
(state.gameMode || 'klondike') === 'klondike' &&
(state.drawCount === 3 || STARTER_DECKS[state.starterDeckId]?.drawCount === 3);
if (isKlondikeDraw3) {
const charges = Math.max(0, Number(state.slipDrawsLeft ?? 0));
this.el.btnSlipDraw.classList.remove('hidden');
this.el.btnSlipDraw.disabled = charges <= 0 || (state.stock?.length || 0) === 0;
this.el.btnSlipDraw.innerHTML = `${iconSvg('deck', 'ui-icon xs')} <span>Slip 1</span> <span class="slip-count-badge">${charges}</span>`;
} else {
this.el.btnSlipDraw.classList.add('hidden');
}
}
if (Array.isArray(events) && events.some((ev) => ev.type === 'SCORE_GAINED' || ev.type === 'FOUNDATION_ASCEND' || ev.type === 'PEAK_CLEARED')) {
const lp = document.getElementById('ledger-panel');
if (lp) {
lp.classList.remove('ward-pulse');
void lp.offsetWidth;
lp.classList.add('ward-pulse');
}
}
if (this.el.midBuffPill) {
const buff = isPlaying ? state.activeMidBuff : null;
if (buff && buff.remainingMoves > 0) {
this.el.midBuffPill.classList.remove('hidden');
this.el.midBuffPill.classList.toggle('is-wager', buff.id === 'royal_wager');
if (buff.id === 'royal_wager') {
const verb = state.gameMode === 'tripeaks' ? 'Clear' : 'Ascend';
this.el.midBuffPill.innerHTML = `<strong>♛ WAGER</strong> <span>${verb} ${buff.progress}/${buff.target} (${buff.remainingMoves} moves left) → +${buff.rewardGold} hm</span>`;
} else if (buff.id === 'golden_fever') {
this.el.midBuffPill.innerHTML = `${iconSvg('flame', 'ui-icon xs')} <strong>HEARTHFIRE</strong> <span>2× Base Points · ${buff.remainingMoves} move${buff.remainingMoves === 1 ? '' : 's'} left</span>`;
} else {
this.el.midBuffPill.innerHTML = `${iconSvg('music', 'ui-icon xs')} <strong>STEADY HAND</strong> <span>+${buff.bonusPts} Base Pts · ${buff.remainingMoves} move${buff.remainingMoves === 1 ? '' : 's'} left</span>`;
}
} else {
this.el.midBuffPill.classList.add('hidden');
}
}
if (this.el.starOmenPill) {
const omen = isPlaying ? state.activeStarOmen : null;
if (omen && omen.remaining > 0) {
this.el.starOmenPill.classList.remove('hidden');
this.el.starOmenPill.title = omen.summary || omen.name;
this.el.starOmenPill.innerHTML = `<span class="star-omen-sigil" aria-hidden="true">✦</span> <strong>${omen.name}</strong> <span class="star-omen-left">${omen.remaining} left</span>`;
} else {
this.el.starOmenPill.classList.add('hidden');
}
}
if (isPlaying && vis.showWatchTasks && state.bounty) {
const b = state.bounty;
this.el.bountyPill.classList.remove('hidden');
this.el.bountyPill.classList.toggle('completed', b.completed);
if (b.completed) {
this.el.bountyPill.innerHTML = `<strong class="bounty-label">${iconSvg('check', 'ui-icon xs')} WATCH TASK MET</strong> <span class="bounty-text">${b.name}</span>`;
this.el.bountyPill.title = `Watch Task met: ${b.name}`;
} else {
this.el.bountyPill.innerHTML = `<strong class="bounty-label">${iconSvg('banner', 'ui-icon xs')} WATCH TASK</strong> <span class="bounty-text">${b.description} (${b.progress}/${b.target}) · +${b.rewardGold} hm</span>`;
this.el.bountyPill.title = `Watch Task: ${b.description} (${b.progress}/${b.target}) · +${b.rewardGold} hm`;
}
} else {
this.el.bountyPill.classList.add('hidden');
}
if (this.overlayMode === 'deck_select') {
this.renderDeckSelectModal(true);
} else if (this.overlayMode === 'deck_viewer') {
this.renderDeckViewerModal(state);
} else if (state.phase === 'victory_summary') {
if (this.holdVictoryModal) {
this.el.modalBackdrop.classList.add('hidden');
} else {
this.renderVictoryModal(state);
}
} else if (state.phase === 'crossroads') {
this.renderCrossroadsModal(state);
} else if (state.phase === 'gameover') {
this.renderGameOverModal(state);
} else if (state.phase === 'shop') {
this._lastModalVoiceKey = null;
this.renderShopModal(state);
} else {
this._lastModalVoiceKey = null;
this.el.modalBackdrop.classList.add('hidden');
}
}
renderDeckSelectModal(allowCancel = true) {
const meta = this.metaStats || {
runsPlayed: 0,
runsWon: 0,
bestRound: 0,
bestSingleRoundScore: 0,
completedDailyDates: [],
deckVictories: {},
};
this.el.modalBackdrop.classList.remove('hidden');
const currentDeck = this.lastState?.starterDeckId || 'wayfarer';
const activeStake = ROYAL_STAKES[this.selectedStakeId] || ROYAL_STAKES.oak;
const dailySeed = getDailySeedCode();
const dailyCleared = Array.isArray(meta.completedDailyDates) && meta.completedDailyDates.includes(dailySeed);
const stakePillsHtml = ROYAL_STAKE_LIST.map(
(s) => `
<button type="button" class="stake-pill-btn ${s.id === activeStake.id ? 'active' : ''}" data-pick-stake="${s.id}">
<span class="stake-pill-ico">${iconSvg(s.icon, 'ui-icon xs')}</span>
<span>${s.name}</span>
</button>
`
).join('');
const unlockAllDecks = Boolean(this.options?.unlockAllModes);
const embersAvail = Number(meta.hearthEmbers || 0);
const deckCardsHtml = STARTER_DECK_LIST.map((deck) => {
const unlocked = isDeckUnlocked(deck.id, meta, unlockAllDecks);
const cost = Number(deck.emberCost || 0);
const canAfford = !unlocked && embersAvail >= cost;
const clearedTier = meta.deckVictories?.[deck.id];
const clearedStake =
typeof clearedTier === 'number'
? ROYAL_STAKE_LIST.find((s) => s.tier === clearedTier)
: null;
return `
<div class="deck-choice-card ${deck.id === currentDeck ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-pick-deck="${deck.id}" data-deck-unlocked="${unlocked ? '1' : '0'}">
<div>
<div class="shop-item-head">
<img class="deck-back-thumb" src="${deck.cardBackAsset || './assets/card-back.webp'}" alt="${deck.name} card back" loading="lazy" />
<div>
<h4><span class="inline-ico">${iconSvg(deck.icon, 'ui-icon xs')}</span> ${deck.name}</h4>
<div class="item-sub">${deck.tagline}</div>
</div>
</div>
${renderScannableCopy(deck.id, deck.description, {
drawCount: deck.drawCount,
candles: deck.candles,
rewinds: deck.rewinds,
startingGold: deck.startingGold,
})}
${
clearedStake
? `<span class="deck-victory-stamp">${iconSvg('crown', 'ui-icon xs')} Cleared · ${clearedStake.name}</span>`
: ''
}
</div>
${
unlocked
? `<button class="buy-btn" type="button">Deal ${deck.name}</button>`
: `<button class="buy-btn ${canAfford ? '' : 'locked-deck-btn'}" type="button" data-modal-unlock-deck="${deck.id}">${
canAfford
? `Unlock · ${cost} Embers`
: `${iconSvg('lock', 'ui-icon xs')} ${cost} Embers · or Night ${deck.unlockNight}`
}</button>`
}
</div>
`;
}).join('');
if (!Array.isArray(this.selectedTrials)) {
this.selectedTrials = [...(this.lastState?.activeTrials || [])];
}
const trialBonusPct = getTrialsEmberBonusPct(this.selectedTrials);
const trialCardsHtml = ROYAL_TRIAL_LIST.map((t) => {
const active = this.selectedTrials.includes(t.id);
return `
<button
type="button"
class="trial-toggle-pill ${active ? 'active' : ''}"
data-toggle-trial="${t.id}"
style="--trial-accent:${t.accent}"
title="${t.description}"
>
<span class="trial-pill-top">
<span class="trial-pill-name">${iconSvg(t.icon, 'ui-icon xs')}<span>${t.name}</span></span>
<span class="trial-pill-ember">+${t.emberBonusPct}% Embers</span>
</span>
<span class="trial-pill-desc">${t.short}</span>
</button>
`;
}).join('');
this.el.modalCard.innerHTML = `
<div class="modal-header">
<div class="modal-eyebrow">SOLITARY WARDEN · 6 ACTS · 18 NIGHTS</div>
<h2>Choose Your Deck, Watch Stake &amp; Trials</h2>
<div class="modal-subtitle">Every pack reshapes your Vigil Candles, draw rhythm, and opening hand. Stack optional Warden's Trials for extra Hearth Embers.</div>
</div>
<div class="meta-strip">
<span><strong>Watches:</strong> ${meta.runsPlayed || 0}</span>
<span><strong>Long Vigils Held:</strong> ${meta.runsWon || 0}</span>
<span><strong>Furthest Night:</strong> ${meta.bestRound || '—'}</span>
<span><strong>Peak Ward:</strong> ${(meta.bestSingleRoundScore || 0).toLocaleString()}</span>
</div>
<div class="stake-selector-box">
<div class="shop-section-title" style="margin:0">WATCH STAKE (DIFFICULTY)</div>
<div class="stake-pills-row">${stakePillsHtml}</div>
<div id="stake-desc-line" class="stake-desc-line">${iconSvg(activeStake.icon, 'ui-icon xs')} <strong>${activeStake.name}:</strong> ${activeStake.description}</div>
</div>
<div class="trials-selector-box">
<div class="trials-head-row">
<span class="shop-section-title" style="margin:0">WARDEN'S TRIALS (OPTIONAL MODIFIERS)</span>
<span id="trials-bonus-badge" class="trials-bonus-badge ${trialBonusPct > 0 ? 'lit' : ''}">
${trialBonusPct > 0 ? `+${trialBonusPct}% Hearth Embers` : 'None Active'}
</span>
</div>
<div class="trials-grid">${trialCardsHtml}</div>
</div>
<div class="seed-controls-bar">
<div class="seed-input-group">
<label for="seed-code-input">SEED CODE</label>
<input id="seed-code-input" class="seed-input" type="text" maxlength="20" placeholder="Random (or type seed)" autocomplete="off" />
</div>
<button id="btn-daily-run" class="daily-btn" type="button">
${dailyCleared ? '✓ Daily Cleared' : '✦ Daily Watch'} · ${dailySeed}
</button>
</div>
<div class="deck-choice-grid">${deckCardsHtml}</div>
${
allowCancel
? `<div class="modal-actions"><button id="modal-cancel-deck" class="brass-btn">Return</button></div>`
: ''
}
`;
const seedInput = document.getElementById('seed-code-input');
const stakeDescEl = document.getElementById('stake-desc-line');
const trialsBadgeEl = document.getElementById('trials-bonus-badge');
this.el.modalCard.querySelectorAll('[data-toggle-trial]').forEach((btn) => {
btn.addEventListener('click', () => {
const tid = btn.dataset.toggleTrial;
if (this.selectedTrials.includes(tid)) {
this.selectedTrials = this.selectedTrials.filter((id) => id !== tid);
} else {
this.selectedTrials = [...this.selectedTrials, tid];
}
btn.classList.toggle('active', this.selectedTrials.includes(tid));
const pct = getTrialsEmberBonusPct(this.selectedTrials);
if (trialsBadgeEl) {
trialsBadgeEl.textContent = pct > 0 ? `+${pct}% Hearth Embers` : 'None Active';
trialsBadgeEl.classList.toggle('lit', pct > 0);
}
});
});
this.el.modalCard.querySelectorAll('[data-pick-stake]').forEach((btn) => {
btn.addEventListener('click', () => {
this.selectedStakeId = btn.dataset.pickStake;
const nextStake = ROYAL_STAKES[this.selectedStakeId] || ROYAL_STAKES.oak;
this.el.modalCard.querySelectorAll('[data-pick-stake]').forEach((b) => {
b.classList.toggle('active', b.dataset.pickStake === nextStake.id);
});
if (stakeDescEl) {
stakeDescEl.innerHTML = `${iconSvg(nextStake.icon, 'ui-icon xs')} <strong>${nextStake.name}:</strong> ${nextStake.description}`;
}
});
});
this.el.modalCard.querySelectorAll('[data-pick-deck]').forEach((cardEl) => {
cardEl.addEventListener('click', async () => {
const deckId = cardEl.dataset.pickDeck;
if (cardEl.dataset.deckUnlocked !== '1') {
await this.actions.onPurchaseDeckUnlock?.(deckId);
this.renderDeckSelectModal(allowCancel);
return;
}
const customSeed = normalizeSeedCode(seedInput?.value || '');
if (customSeed && isFutureDailySeedCode(customSeed)) {
this.showToast('Future Daily Deal seeds remain sealed until that UTC dawn.', 3600);
return;
}
this.openedOverlayFromHub = false;
this.overlayMode = null;
this.closeHub();
this.actions.onStartRunWithDeck(
deckId,
customSeed,
this.selectedStakeId,
[...this.selectedTrials]
);
});
});
const dailyBtn = document.getElementById('btn-daily-run');
if (dailyBtn) {
dailyBtn.addEventListener('click', () => {
this.openedOverlayFromHub = false;
this.overlayMode = null;
this.closeHub();
this.actions.onStartRunWithDeck('wayfarer', dailySeed, 'oak');
});
}
const cancelBtn = document.getElementById('modal-cancel-deck');
if (cancelBtn) {
cancelBtn.addEventListener('click', () => this.closeOverlay());
}
}
renderDeckViewerModal(state) {
this.el.modalBackdrop.classList.remove('hidden');
const deckDef = STARTER_DECKS[state.starterDeckId] || STARTER_DECKS.wayfarer;
const guildHtml = GUILD_UPGRADE_LIST.map((g) => {
const lvl = state.guildLevels?.[g.id] || 1;
const bonus = (lvl - 1) * g.bonusPerLevel;
return `
<div class="guild-pill-card">
<div><span class="inline-ico">${iconSvg(g.icon, 'ui-icon xs')}</span> <strong>${g.actionName}</strong></div>
<div style="margin-top:3px;color:#6c4c26">Level ${lvl} ${bonus > 0 ? `(+${bonus} Base Pts)` : '(Base)'}</div>
</div>
`;
}).join('');
const suitRowsHtml = SUITS.map((suit) => {
const meta = getSuitDisplayMeta(suit, this.getActiveSuitTheme(state));
const cards = state.masterDeck
.filter((c) => c.suit === suit)
.sort((a, b) => a.rank - b.rank);
const pips = cards
.map((c) => {
const cls = c.enchantment ? c.enchantment : '';
const tag =
c.enchantment === 'gilded'
? '★'
: c.enchantment === 'wild'
? '◐'
: c.enchantment === 'stained_glass'
? '×2'
: c.enchantment === 'pendulum'
? '⇅'
: c.enchantment === 'keystone'
? '⚓'
: '';
const sealDot = c.seal && WAX_SEALS[c.seal]
? `<span style="display:inline-block;width:7px;height:7px;border-radius:50%;margin-left:2px;background:${WAX_SEALS[c.seal].color};border:1px solid ${WAX_SEALS[c.seal].rim}"></span>`
: '';
const titleParts = [
`${RANK_LABELS[c.rank]}${meta.symbol}`,
c.enchantment ? ENCHANTMENTS[c.enchantment].name : '',
c.seal ? WAX_SEALS[c.seal].name : '',
].filter(Boolean);
return `<span class="mini-card-pip ${cls}" style="color:${meta.ink}" title="${titleParts.join(' · ')}">${RANK_LABELS[c.rank]}${tag}${sealDot}</span>`;
})
.join('');
return `
<div class="chronicle-suit-row">
<span class="chronicle-suit-label" style="color:${meta.ink}">${meta.symbol}</span>
${pips}
</div>
`;
}).join('');
const enchantedCount = state.masterDeck.filter((c) => c.enchantment).length;
const sealedCount = state.masterDeck.filter((c) => c.seal).length;
const unlockedDeeds = new Set(this.metaStats?.unlockedDeeds || []);
const discoveredRelics = new Set([
...(this.metaStats?.discoveredRelics || []),
...(state.relics || []),
]);
const activeTab = this.chronicleTab || 'deck';
const codexGuildsHtml = RELIC_GUILD_LIST.map(
(g) => `
<div class="codex-entry discovered">
<div class="codex-icon" style="border-color:${g.color}">${iconSvg(g.icon, 'ui-icon')}</div>
<div>
<h4>${g.name} · ${g.bonusName}</h4>
<div class="codex-meta">Active at 2+ Keepsakes</div>
<p>${g.description}</p>
</div>
</div>
`
).join('');
const codexRelicsHtml = RELIC_LIST.map((r) => {
const g = r.guild ? RELIC_GUILDS[r.guild] : null;
const seen = discoveredRelics.has(r.id);
return `
<div class="codex-entry ${seen ? 'discovered' : ''}">
<div class="codex-icon has-art" style="border-color:${r.color}">${renderItemArtHtml(r.id, r.color, 'codex-item-art')}</div>
<div>
<h4>${r.name}${seen ? ' ✓' : ''}</h4>
<div class="codex-meta">${r.rarity} · ${g ? g.name : 'Keepsake'} · ${r.cost} hm</div>
<p>${r.description}</p>
</div>
</div>
`;
}).join('');
const codexScrollsHtml = SCROLL_LIST.map(
(s) => `
<div class="codex-entry discovered">
<div class="codex-icon has-art" style="border-color:${s.color}">${renderItemArtHtml(s.id, s.color, 'codex-item-art')}</div>
<div>
<h4>${s.name}</h4>
<div class="codex-meta">Letter Pouch Dispatch · ${s.cost} hm</div>
<p>${s.description}</p>
</div>
</div>
`
).join('');
const codexDecreesHtml = BOSS_DECREES.map(
(d) => `
<div class="codex-entry discovered">
<div class="codex-icon" style="border-color:#8e1e23">♛</div>
<div>
<h4>${d.name}</h4>
<div class="codex-meta">Wither's Pressure Modifier</div>
<p>${d.description}</p>
</div>
</div>
`
).join('');
const codexPerilsHtml = TAVERN_PERILS.map(
(p) => `
<div class="codex-entry discovered">
<div class="codex-icon" style="border-color:#b85a28">${iconSvg('warning', 'ui-icon')}</div>
<div>
<h4>${p.name}</h4>
<div class="codex-meta">Mid-Act Wither Peril (Act II+)</div>
<p>${p.description}</p>
</div>
</div>
`
).join('');
const activeSynergies = getActiveGuildSynergies(state);
const activeSynHtml = activeSynergies.length
? `
<div class="shop-section-title">ACTIVE HOUSE BONDS</div>
<div class="synergy-strip">
${activeSynergies
.map(
(g) =>
`<span class="synergy-chip active" title="${g.description}">${iconSvg(g.icon, 'ui-icon xs')} ${g.bonusName} (${g.name})</span>`
)
.join('')}
</div>
`
: '';
const boonsTakenHtml =
state.boonsTaken && state.boonsTaken.length
? `
<div class="shop-section-title">ACTIVE ACT BOONS</div>
<div class="boons-taken-strip">
${state.boonsTaken
.map((bid) => {
const b = CROSSROADS_BOONS[bid];
return b ? `<span class="boon-badge-chip" title="${b.description}">${iconSvg(b.icon, 'ui-icon xs')} ${b.name}</span>` : '';
})
.join('')}
</div>
`
: '';
const deedsHtml = CHRONICLE_DEEDS.map((d) => {
const isUnlocked = unlockedDeeds.has(d.id);
return `
<div class="deed-card ${isUnlocked ? 'unlocked' : ''}">
<div class="deed-seal">${isUnlocked ? iconSvg(d.icon, 'ui-icon') : '·'}</div>
<div>
<h4>${d.name}</h4>
<p>${d.description}</p>
</div>
</div>
`;
}).join('');
this.el.modalCard.innerHTML = `
<div class="modal-header">
<div class="modal-eyebrow">
${deckDef.name.toUpperCase()} · SEED ${state.seedCode}
<button id="btn-copy-seed" class="copy-seed-btn" type="button">Copy Seed</button>
</div>
<h2>Warden's Ledger</h2>
<div class="modal-subtitle">52 Cards · ${enchantedCount} Inked · ${sealedCount} Wax-Sealed · Draw-${deckDef.drawCount}</div>
</div>
<div class="chronicle-tablist" role="tablist" aria-label="Ledger sections">
<button type="button" role="tab" id="tab-deck" data-tab="deck" aria-selected="${activeTab === 'deck'}" tabindex="${activeTab === 'deck' ? '0' : '-1'}">Deck &amp; Charters</button>
<button type="button" role="tab" id="tab-deeds" data-tab="deeds" aria-selected="${activeTab === 'deeds'}" tabindex="${activeTab === 'deeds' ? '0' : '-1'}">Deeds (${unlockedDeeds.size}/${CHRONICLE_DEEDS.length})</button>
<button type="button" role="tab" id="tab-codex" data-tab="codex" aria-selected="${activeTab === 'codex'}" tabindex="${activeTab === 'codex' ? '0' : '-1'}">Codex (${discoveredRelics.size}/${RELIC_LIST.length})</button>
<button type="button" role="tab" id="tab-controls" data-tab="controls" aria-selected="${activeTab === 'controls'}" tabindex="${activeTab === 'controls' ? '0' : '-1'}">Controls &amp; Rules</button>
</div>
<div role="tabpanel" id="panel-deck" aria-labelledby="tab-deck" ${activeTab === 'deck' ? 'tabindex="0"' : 'hidden'}>
<div class="chronicle-panel-inner">
${activeSynHtml}
${boonsTakenHtml}
<div class="shop-section-title">HOUSE LEDGER LEVELS</div>
<div class="guild-levels-grid">${guildHtml}</div>
<div class="shop-section-title">YOUR 52-CARD PACK (★ Gilded · ◐ Smudged · ×2 Glass · ⇅ Two-Way · ⚓ Cornerstone · Dot = Wax Seal)</div>
<div class="chronicle-suits">${suitRowsHtml}</div>
</div>
</div>
<div role="tabpanel" id="panel-deeds" aria-labelledby="tab-deeds" ${activeTab === 'deeds' ? 'tabindex="0"' : 'hidden'}>
<div class="chronicle-panel-inner">
<div class="shop-section-title">WARDEN'S DEEDS (${unlockedDeeds.size} OF ${CHRONICLE_DEEDS.length} RECORDED)</div>
<div class="deeds-grid">${deedsHtml}</div>
</div>
</div>
<div role="tabpanel" id="panel-codex" aria-labelledby="tab-codex" ${activeTab === 'codex' ? 'tabindex="0"' : 'hidden'}>
<div class="chronicle-panel-inner">
<div class="shop-section-title">5 HOUSES OF THE REACH (2+ KEEPSAKES)</div>
<div class="codex-grid">${codexGuildsHtml}</div>
<div class="shop-section-title">${RELIC_LIST.length} KEEPSAKES (${discoveredRelics.size}/${RELIC_LIST.length} FOUND)</div>
<div class="codex-grid">${codexRelicsHtml}</div>
<div class="shop-section-title">${SCROLL_LIST.length} LETTER POUCH DISPATCHES</div>
<div class="codex-grid">${codexScrollsHtml}</div>
<div class="shop-section-title">${TAVERN_PERILS.length} MID-ACT WITHER PERILS</div>
<div class="codex-grid">${codexPerilsHtml}</div>
<div class="shop-section-title">${BOSS_DECREES.length} WITHER'S PRESSURES</div>
<div class="codex-grid">${codexDecreesHtml}</div>
</div>
</div>
<div role="tabpanel" id="panel-controls" aria-labelledby="tab-controls" ${activeTab === 'controls' ? 'tabindex="0"' : 'hidden'}>
<div class="chronicle-panel-inner">
<div class="controls-grid">
<div class="control-card">
<h4>Tabletop Controls</h4>
<ul>
<li><strong>Single Tap / Click:</strong> Smart-moves a card or stack to its best legal spot.</li>
<li><strong>Drag &amp; Drop:</strong> Manually place any valid run or card onto glowing sockets.</li>
<li><strong>Stock Pile:</strong> Click to draw, or click ↻ REDRAW to burn 1 Vigil Candle.</li>
</ul>
</div>
<div class="control-card">
<h4>Keyboard Shortcuts</h4>
<ul>
<li><span class="kbd-chip">Space</span> / <span class="kbd-chip">D</span> Draw or Redraw Stock</li>
<li><span class="kbd-chip">H</span> Tactical Hint Beacon</li>
<li><span class="kbd-chip">Z</span> Rewind Last Move</li>
<li><span class="kbd-chip">1</span> <span class="kbd-chip">2</span> <span class="kbd-chip">3</span> Use Letters from Pouch</li>
<li><span class="kbd-chip">A</span> Cascade to Dawn (when unlocked)</li>
<li><span class="kbd-chip">M</span> Toggle Music (Shift+Click Music icon to skip track)</li>
<li><span class="kbd-chip">O</span> Open Options</li>
</ul>
</div>
<div class="control-card">
<h4>Watch Notes</h4>
<ul>
<li><strong>Streaks:</strong> Chaining reveals, links, and ascends without drawing builds Multiplier.</li>
<li><strong>Wither's Pressures:</strong> Holding Night 3, 6, 9… opens a permanent <em>Crossroads Boon</em>.</li>
<li><strong>Interest:</strong> Holding half-marks pays +1 hm per 5 hm purse at dawn.</li>
</ul>
</div>
</div>
</div>
</div>
<div class="modal-actions">
<button id="modal-close-deck" class="wax-btn">Return to Table</button>
</div>
`;
const tabButtons = Array.from(this.el.modalCard.querySelectorAll('[role="tab"]'));
const selectTab = (nextKey, focusTab = false) => {
this.chronicleTab = nextKey;
tabButtons.forEach((btn) => {
const isSelected = btn.dataset.tab === nextKey;
btn.setAttribute('aria-selected', String(isSelected));
btn.tabIndex = isSelected ? 0 : -1;
const panel = document.getElementById(`panel-${btn.dataset.tab}`);
if (panel) {
panel.hidden = !isSelected;
if (isSelected) panel.setAttribute('tabindex', '0');
else panel.removeAttribute('tabindex');
}
if (isSelected && focusTab) {
btn.focus();
btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
});
};
tabButtons.forEach((btn, idx) => {
btn.addEventListener('click', () => selectTab(btn.dataset.tab, false));
btn.addEventListener('keydown', (e) => {
if (e.key === 'ArrowRight') {
e.preventDefault();
selectTab(tabButtons[(idx + 1) % tabButtons.length].dataset.tab, true);
} else if (e.key === 'ArrowLeft') {
e.preventDefault();
selectTab(tabButtons[(idx - 1 + tabButtons.length) % tabButtons.length].dataset.tab, true);
} else if (e.key === 'Home') {
e.preventDefault();
selectTab(tabButtons[0].dataset.tab, true);
} else if (e.key === 'End') {
e.preventDefault();
selectTab(tabButtons[tabButtons.length - 1].dataset.tab, true);
}
});
});
const copyBtn = document.getElementById('btn-copy-seed');
if (copyBtn) {
copyBtn.addEventListener('click', async () => {
try {
await navigator.clipboard?.writeText(state.seedCode);
copyBtn.textContent = 'Copied!';
} catch {
copyBtn.textContent = state.seedCode;
}
});
}
document.getElementById('modal-close-deck').addEventListener('click', () => this.closeOverlay());
this.openCustomModalFocus();
}
renderVictoryModal(state) {
const s = state.lastRoundSummary;
if (state.funMode || s?.funMode) {
const gName = SOLITAIRE_VARIANTS[s?.gameMode || state.gameMode || 'klondike']?.name || 'Solitaire';
const moves = s?.movesMade ?? state.movesMade ?? 0;
this.el.modalBackdrop.classList.remove('hidden');
this.el.modalCard.innerHTML = `
<div class="modal-header fun-victory-header">
<div class="modal-eyebrow">FUN MODE · ${gName.toUpperCase()}</div>
<h2>You Won!</h2>
<div class="modal-subtitle">Lovely work — you cleared every card in <strong>${moves}</strong> move${moves === 1 ? '' : 's'}.</div>
</div>
<div class="modal-actions fun-victory-actions">
<button type="button" id="btn-fun-victory-again" class="wax-btn" autofocus>Play Another ${gName} Deal →</button>
<button type="button" id="btn-fun-victory-games" class="brass-btn">Choose Another Game</button>
</div>
`;
document.getElementById('btn-fun-victory-again')?.addEventListener('click', () => {
this.el.modalBackdrop.classList.add('hidden');
this.actions.onFunNewDeal?.();
});
document.getElementById('btn-fun-victory-games')?.addEventListener('click', () => {
this.el.modalBackdrop.classList.add('hidden');
this.openHub();
});
this.openCustomModalFocus();
return;
}
const isBoss = Boolean(s.isBoss ?? state.encounter?.isBoss);
const isGrandVictory = Boolean(s.grandVictory);
const stake = ROYAL_STAKES[s.stakeId || state.stakeId] || ROYAL_STAKES.oak;
const rs = s.roundStats || state.roundStats || { peakStreak: 0, reveals: 0, foundations: 0, columnsCleared: 0 };
const moves = s.movesMade ?? state.movesMade ?? 0;
const embersClaimed =
s.embersEarned ?? calculateRunEmbers(state, { ...s, won: true }).totalEmbers;
const isPracticeComplete = Boolean(s.practiceComplete);
if (isGrandVictory && !s.isPracticeRun) {
const epilogueKey = `${state.seedCode}:${s.roundNumber}:${state.roundsWon || 0}`;
if (this._epilogueShownKey !== epilogueKey) {
this._epilogueShownKey = epilogueKey;
this.openEpilogue({ afterFinale: true, state });
return;
}
}
const victoryKey = `V:${state.seedCode}:${s.roundNumber}:${state.roundsWon || 0}:${s.score}`;
let ouldeonQuip = state.encounter?.victoryLore || null;
if (!ouldeonQuip) {
if (this._lastOuldeonKey === victoryKey && this._lastOuldeonLine) {
ouldeonQuip = this._lastOuldeonLine;
} else {
const picked = pickOuldeonLine(OULDEON_VICTORY_LINES, this._recentOuldeonVictory || []);
this._recentOuldeonVictory = picked.recent;
this._lastOuldeonKey = victoryKey;
this._lastOuldeonLine = picked.line;
ouldeonQuip = picked.line;
}
}
const isWardHeldOnly = Boolean(s.wardHeldOnly || s.fullClear === false);
const isVariantEndless = Boolean(s.variantEndless || state.variantEndless);
const endlessVariantName =
SOLITAIRE_VARIANTS[s.variantEndlessMode || state.gameMode]?.name || 'Solitaire';
const justUnlockedEndless =
!isWardHeldOnly &&
!s.isPracticeRun &&
!isVariantEndless &&
s.roundNumber >= 3 &&
s.roundNumber <= 18 &&
s.roundNumber % 3 === 0;
const ouldeonWinPoolIdx = OULDEON_VICTORY_LINES.indexOf(ouldeonQuip);
const ouldeonVictoryVoiceId = state.encounter?.victoryLore
? `ouldeon_n${s.roundNumber}_victory`
: ouldeonWinPoolIdx >= 0
? `ouldeon_win_${ouldeonWinPoolIdx}`
: null;
const ouldeonVicListen = this.renderVoiceBtnHtml(ouldeonVictoryVoiceId, 'Listen');
this.el.modalBackdrop.classList.remove('hidden');
this.el.modalCard.innerHTML = `
<div class="modal-header">
<div class="modal-eyebrow">${
isVariantEndless
? `ENDLESS ${endlessVariantName.toUpperCase()} · DEPTH ${s.endlessDepth || state.endlessDepth || s.roundNumber}`
: `NIGHT ${s.roundNumber}${s.isPracticeRun ? ' · PRACTICE WATCH' : ''}`
} · ${
isWardHeldOnly ? 'THE WARD HOLDS · SPOILS BANKED' : 'DAWN WON · NIGHT CLEARED'
}${isGrandVictory ? ' · LONG VIGIL COMPLETE' : isPracticeComplete ? ' · ACT PRACTICE COMPLETE' : isBoss && !isWardHeldOnly ? ' · PRESSURE WITHSTOOD' : ''}${s.fullClear ? ' · FULL CLEAR' : ''}</div>
<h2>${s.title} — ${isWardHeldOnly ? 'Spoils Banked' : 'Dawn Breaks'}</h2>
<div class="modal-subtitle">Final Ward Strength: <strong>${s.score.toLocaleString()}</strong> (Mark ${s.targetScore.toLocaleString()})</div>
${
justUnlockedEndless
? `<div class="endless-unlock-banner">✦ <strong>Endless ${endlessVariantName}</strong> is now open in Side Vigils</div>`
: ''
}
<p class="modal-lore-quote"><span class="sr-only">Ouldeon: </span>“${ouldeonQuip}” <em aria-hidden="true">— Ouldeon</em>${ouldeonVicListen}</p>
${this.renderEryssVoiceHtml(state.encounter?.eryss?.dawn || '', 'modal', `eryss_n${s.roundNumber}_dawn`)}
</div>
${
isWardHeldOnly
? `
<div class="ward-banked-banner">
<strong>The ward held — resources kept, Night ${s.roundNumber} still stands.</strong>
<span>Your half-marks and Embers are banked to strengthen your deck and Chamber. Clear the full board on Night ${s.roundNumber} to advance to Night ${s.roundNumber + 1}.</span>
</div>
`
: isGrandVictory
? `
<div class="grand-victory-banner">
<strong>${iconSvg('crown', 'ui-icon sm')} THE LONG VIGIL · GREYVEIL STILL STANDS</strong>
<span>Eighteen nights kept. Rest in the Chamber, or keep the watch.</span>
</div>
`
: ''
}
${this.renderGuidedGraduationHtml()}
<div class="deal-highlights-strip">
<div class="deal-stat-box"><div class="deal-stat-val">${moves}</div><div class="deal-stat-lbl">MOVES</div></div>
<div class="deal-stat-box"><div class="deal-stat-val">${rs.peakStreak || 0}×</div><div class="deal-stat-lbl">PEAK STREAK</div></div>
<div class="deal-stat-box"><div class="deal-stat-val">${rs.reveals || 0}</div><div class="deal-stat-lbl">REVEALS</div></div>
<div class="deal-stat-box"><div class="deal-stat-val">${rs.foundations || 0}</div><div class="deal-stat-lbl">${state.gameMode === 'klondike' ? 'ASCENDED' : 'CLEARED'}</div></div>
</div>
<div class="ledger-rows">
<div class="ledger-row"><span>Night's Purse</span><strong>+${s.baseReward} hm</strong></div>
<div class="ledger-row"><span>Lit Vigil Candles (${state.candles} left${s.hearthSynergy ? ' · ×2 Hearth' : ''})</span><strong>+${s.candleBonus} hm</strong></div>
${s.clearBonusGold > 0 ? `<div class="ledger-row"><span>Full Deck Cascade Bonus</span><strong>+${s.clearBonusGold} hm</strong></div>` : ''}
<div class="ledger-row"><span>Purse Interest</span><strong>+${s.interest} hm</strong></div>
<div class="ledger-row"><span>Chamber Hearth Embers${
(() => {
const extras = [];
const sPct = ROYAL_STAKES[s.stakeId || state.stakeId]?.emberBonusPct || 0;
const tPct = getTrialsEmberBonusPct(state.activeTrials);
if (sPct > 0) extras.push(`+${sPct}% Stake`);
if (tPct > 0) extras.push(`+${tPct}% Trials`);
return extras.length ? ` · ${extras.join(' · ')}` : '';
})()
}</span><strong>+${embersClaimed} Embers</strong></div>
<div class="ledger-row total"><span>Purse Now ${state.gold} half-marks</span><strong>+${s.totalGoldEarned} hm · +${embersClaimed} Embers</strong></div>
</div>
<div class="modal-actions">
<button id="modal-share-chronicle" type="button" class="brass-btn chronicle-share-btn" title="Copy a spoiler-free Wellon Chronicle summary of this watch">
${iconSvg('scroll', 'ui-icon xs')}<span>Share Chronicle</span>
</button>
${
isWardHeldOnly
? `<button id="modal-retire-hub" class="brass-btn">${
this.chamberTourPending
? `${iconSvg('chamber', 'ui-icon xs')} Tour Your Chamber`
: 'Return to the Chamber'
}</button>`
: isGrandVictory || isPracticeComplete
? `<button id="modal-retire-hub" class="brass-btn">Return to the Chamber</button>`
: this.chamberTourPending && s.roundNumber === 1
? `<button id="modal-tour-chamber" class="brass-btn">${iconSvg('chamber', 'ui-icon xs')} Tour Your Chamber</button>`
: ''
}
${
isPracticeComplete
? ''
: `<button id="modal-open-next" class="wax-btn">
${
isWardHeldOnly
? `Meet the Carters & Re-Deal Night ${s.roundNumber} →`
: isGrandVictory
? 'Keep the Watch'
: isBoss
? 'Approach the Crossroads →'
: 'Meet the Carters at the Gate →'
}
</button>`
}
</div>
`;
document.getElementById('modal-share-chronicle')?.addEventListener('click', (e) => {
this.copyChronicleToClipboard(state, s, e.currentTarget);
});
document.getElementById('modal-retire-hub')?.addEventListener('click', () => {
voicePlayer.stop();
this.openHub();
});
document.getElementById('modal-tour-chamber')?.addEventListener('click', () => {
voicePlayer.stop();
this.openHub();
});
document.getElementById('modal-open-next')?.addEventListener('click', () => {
voicePlayer.stop();
if (isBoss && !isWardHeldOnly) {
this.actions.onOpenCrossroads();
} else {
this.actions.onOpenShop();
}
});
this.openCustomModalFocus();
const dawnVoiceId = `eryss_n${s.roundNumber}_dawn`;
if (this._lastModalVoiceKey !== victoryKey) {
this._lastModalVoiceKey = victoryKey;
voicePlayer.playSequence([ouldeonVictoryVoiceId, dawnVoiceId]);
}
}
renderCrossroadsModal(state) {
this._lastModalVoiceKey = null;
voicePlayer.stop();
const offers = state.crossroads?.offers || [];
const anteNum = state.encounter?.ante || Math.ceil(state.roundNumber / 3);
const roman = ROMAN[(anteNum - 1) % ROMAN.length] || anteNum;
this.el.modalBackdrop.classList.remove('hidden');
const cardsHtml = offers
.map((boonId) => {
const b = CROSSROADS_BOONS[boonId];
if (!b) return '';
return `
<div class="boon-card">
<div>
<div class="shop-item-head">
<div class="shop-medallion has-art" style="border-color:${b.color}">${renderItemArtHtml(b.id, b.color, 'shop-item-art')}</div>
<div>
<h4>${b.name}</h4>
<div class="item-sub">${b.tagline}</div>
</div>
</div>
${renderScannableCopy(b.id, b.description)}
</div>
<button class="wax-btn" type="button" data-choose-boon="${b.id}" style="width:100%">Claim ${b.name}</button>
</div>
`;
})
.join('');
this.el.modalCard.innerHTML = `
<div class="modal-header">
<div class="modal-eyebrow">ACT ${roman} HELD · THE REACH CROSSROADS</div>
<h2>Choose a Permanent Boon</h2>
<div class="modal-subtitle">Take one lasting advantage for the rest of this watch before the carters arrive at the gate.</div>
</div>
<div class="crossroads-grid">${cardsHtml}</div>
`;
this.el.modalCard.querySelectorAll('[data-choose-boon]').forEach((btn) => {
btn.addEventListener('click', () => {
this.actions.onChooseBoon(btn.dataset.chooseBoon);
});
});
this.openCustomModalFocus();
}
renderGameOverModal(state) {
const s = state.lastRoundSummary;
const meta = this.metaStats || {};
const rs = s.roundStats || state.roundStats || { peakStreak: 0, reveals: 0, foundations: 0, columnsCleared: 0 };
const moves = s.movesMade ?? state.movesMade ?? 0;
const mistakeCount = Array.isArray(state.roundMistakes) ? state.roundMistakes.length : 0;
const embersEarned = calculateRunEmbers(state, s);
const totalEmbersNow = Number(meta.hearthEmbers || 0);
const canAffordChamber = CHAMBER_UPGRADE_LIST.some((u) => {
const lvl = Number(meta.chamberLevels?.[u.id] || 0);
return lvl < u.maxLevel && totalEmbersNow >= u.costs[lvl];
});
this.el.modalBackdrop.classList.remove('hidden');
const nextAttemptNum = (state.chapterAttempts || 1) + 1;
const nextAttemptCandles = getCandlesForAttempt(state, nextAttemptNum);
const retryCandleLine = `Next attempt: ${nextAttemptCandles} candle${nextAttemptCandles === 1 ? '' : 's'}.`;
const defeatKey = `D:${state.seedCode}:${s.roundNumber}:${state.chapterAttempts || 1}:${s.score}`;
let defeatLore = state.encounter?.defeatLore || null;
if (!defeatLore) {
if (this._lastOuldeonKey === defeatKey && this._lastOuldeonLine) {
defeatLore = this._lastOuldeonLine;
} else {
const picked = pickOuldeonLine(OULDEON_DEFEAT_LINES, this._recentOuldeonDefeat || []);
this._recentOuldeonDefeat = picked.recent;
this._lastOuldeonKey = defeatKey;
this._lastOuldeonLine = picked.line;
defeatLore = picked.line;
}
}
const ouldeonLossIdx = OULDEON_DEFEAT_LINES.indexOf(defeatLore);
const ouldeonDefeatVoiceId = ouldeonLossIdx >= 0 ? `ouldeon_loss_${ouldeonLossIdx}` : null;
const ouldeonDefListen = this.renderVoiceBtnHtml(ouldeonDefeatVoiceId, 'Listen');
this.el.modalCard.innerHTML = `
<div class="modal-header">
<div class="modal-eyebrow">NIGHT ${s.roundNumber} · WARD FELL SHORT</div>
<h2>${s.title} — The Grey Presses</h2>
<div class="modal-subtitle">Ward Strength reached <strong>${s.score.toLocaleString()}</strong> of <strong>${s.targetScore.toLocaleString()}</strong> — falling short means <strong>no half-marks or embers</strong> claimed this night. ${retryCandleLine}</div>
<p class="modal-lore-quote"><span class="sr-only">Ouldeon: </span>“${defeatLore}” <em aria-hidden="true">— Ouldeon</em>${ouldeonDefListen}</p>
${this.renderEryssVoiceHtml(state.encounter?.eryss?.fallen || '', 'modal', `eryss_n${s.roundNumber}_fallen`)}
</div>
${this.renderGuidedGraduationHtml()}
<div class="embers-earned-banner missed-spoils-banner">
<div class="embers-banner-left">
<span class="embers-banner-ico">${iconSvg('ember')}</span>
<div>
<div class="embers-banner-title">No Coin or Embers Claimed</div>
<div class="embers-banner-sub">${
canAffordChamber
? `You still hold ${totalEmbersNow.toLocaleString()} saved Embers — tend the Chamber before dealing again.`
: `Night ${s.roundNumber} &amp; your ${state.relics.length} Keepsakes stay intact — reach ${s.targetScore.toLocaleString()} on the next deal to hold the ward.`
}</div>
</div>
</div>
<button id="modal-return-chamber" class="brass-btn chamber-return-btn" type="button">
${iconSvg('chamber', 'ui-icon xs')} ${canAffordChamber ? 'Tend Chamber →' : 'Visit Chamber'}
</button>
</div>
<div class="deal-highlights-strip">
<div class="deal-stat-box"><div class="deal-stat-val">${moves}</div><div class="deal-stat-lbl">MOVES</div></div>
<div class="deal-stat-box"><div class="deal-stat-val">${rs.peakStreak || 0}</div><div class="deal-stat-lbl">PEAK STREAK</div></div>
<div class="deal-stat-box"><div class="deal-stat-val">${rs.reveals || 0}</div><div class="deal-stat-lbl">REVEALS</div></div>
<div class="deal-stat-box"><div class="deal-stat-val">${rs.foundations || 0}</div><div class="deal-stat-lbl">ASCENDED</div></div>
</div>
<div class="ledger-rows">
<div class="ledger-row"><span>Watch Progress Preserved</span><strong>Night ${s.roundNumber} (${state.relics.length} Keepsakes kept)</strong></div>
<div class="ledger-row"><span>Earned This Night</span><strong>0 hm · 0 Embers</strong></div>
<div class="ledger-row"><span>Best Night / Peak Ward</span><strong>Night ${meta.bestRound || s.roundNumber} · ${(meta.bestSingleRoundScore || s.score).toLocaleString()}</strong></div>
</div>
<div class="modal-actions gameover-actions">
<button id="modal-share-chronicle" type="button" class="brass-btn chronicle-share-btn" title="Copy a spoiler-free Wellon Chronicle summary of this watch">
${iconSvg('scroll', 'ui-icon xs')}<span>Share Chronicle</span>
</button>
<button id="modal-could-i-win" class="brass-btn replay-cta-btn" type="button">
${iconSvg('replay', 'ui-icon xs')} Could I Have Held?${mistakeCount > 0 ? ` (${mistakeCount})` : ''}
</button>
<button id="modal-retry-chapter" class="wax-btn" type="button">↻ Deal Night ${s.roundNumber} Again</button>
</div>
`;
document.getElementById('modal-share-chronicle')?.addEventListener('click', (e) => {
this.copyChronicleToClipboard(state, s, e.currentTarget);
});
document.getElementById('modal-return-chamber')?.addEventListener('click', () => {
voicePlayer.stop();
this.openHub();
if (canAffordChamber) this.openChamberDialog();
});
document.getElementById('modal-could-i-win')?.addEventListener('click', () => {
voicePlayer.stop();
this.openCouldIHaveWonReplay(state);
});
document.getElementById('modal-retry-chapter')?.addEventListener('click', () => {
voicePlayer.stop();
this.actions.onRetryChapter?.();
});
this.openCustomModalFocus();
const fallenVoiceId = `eryss_n${s.roundNumber}_fallen`;
if (this._lastModalVoiceKey !== defeatKey) {
this._lastModalVoiceKey = defeatKey;
voicePlayer.playSequence([ouldeonDefeatVoiceId, fallenVoiceId]);
}
}
async copyChronicleToClipboard(state, summary, btnEl = null) {
const text = buildRunChronicleText(state, summary);
let copied = false;
try {
if (navigator?.clipboard?.writeText) {
await navigator.clipboard.writeText(text);
copied = true;
}
} catch {
copied = false;
}
if (!copied && typeof document !== 'undefined') {
try {
const ta = document.createElement('textarea');
ta.value = text;
ta.setAttribute('readonly', '');
ta.style.position = 'fixed';
ta.style.opacity = '0';
document.body.appendChild(ta);
ta.select();
copied = document.execCommand('copy');
document.body.removeChild(ta);
} catch {
copied = false;
}
}
if (copied) {
this.showToast('Chronicle copied to clipboard.', 2400);
if (btnEl) {
btnEl.classList.add('copied');
const span = btnEl.querySelector('span:last-child');
if (span) span.textContent = 'Copied ✓';
}
} else {
this.showToast('Could not access clipboard.', 2200);
}
}
renderRuleBendersBar(state) {
const bar = this.el.ruleBendersBar;
if (!bar) return;
if (!state || state.phase !== 'playing') {
bar.classList.add('hidden');
return;
}
const mode = state.gameMode || 'klondike';
const pills = [];
if (hasRelic(state, 'ouroboros_signet')) {
pills.push({
cls: 'rb-ouroboros',
icon: '∞',
text: mode === 'tripeaks' ? 'Same-Rank Echo' : mode === 'pyramid' ? 'A/K Sum ±1' : 'K ↔ A Wrap',
tip: getRelicDescriptionForMode('ouroboros_signet', mode),
});
}
if (hasRelic(state, 'bridge_of_two')) {
pills.push({
cls: 'rb-bridge',
icon: '⌒',
text: mode === 'tripeaks' ? 'Leap ±2' : mode === 'pyramid' ? 'Sum 12·13·14' : 'Skip 1 (-2)',
tip: getRelicDescriptionForMode('bridge_of_two', mode),
});
}
if (hasRelic(state, 'empty_throne')) {
pills.push({
cls: 'rb-throne',
icon: '♛',
text: mode === 'tripeaks' ? 'Crown +100' : mode === 'pyramid' ? 'Solo Queens' : 'Any → Empty',
tip: getRelicDescriptionForMode('empty_throne', mode),
});
} else if (hasRelic(state, 'kings_decree')) {
pills.push({
cls: 'rb-throne',
icon: '♛',
text: mode === 'tripeaks' ? 'Court +Mult' : mode === 'pyramid' ? 'Solo K +0.4×' : 'J·Q·K → Empty',
tip: getRelicDescriptionForMode('kings_decree', mode),
});
}
const anyCols = Array.from(getAnyColorColumns(state)).sort((a, b) => a - b);
const activeTrialsCount = Array.isArray(state.activeTrials) ? state.activeTrials.length : 0;
if (activeTrialsCount > 0) {
const pct = getTrialsEmberBonusPct(state.activeTrials);
const names = state.activeTrials.map((id) => ROYAL_TRIALS[id]?.name || id).join(', ');
pills.push({
cls: 'rb-throne',
icon: iconSvg('dice', 'ui-icon xs'),
text: `${activeTrialsCount} Trial${activeTrialsCount > 1 ? 's' : ''} (+${pct}% Embers)`,
tip: `Active Royal Trials: ${names}`,
});
}
if (anyCols.length > 0) {
const permCount = (state.permanentAnyColorCols || []).length;
const adaptedText =
mode === 'tripeaks'
? `Jester's Wild${permCount > 0 ? ` (+${permCount * 15} Base)` : ''}`
: mode === 'pyramid'
? `Same-Color Pair+${permCount > 0 ? ` · +${permCount * 15}` : ''}`
: anyCols.length === 7
? 'All Any-Color'
: `Any-Color Col ${anyCols.map((c) => c + 1).join(',')}`;
pills.push({
cls: 'rb-jester',
icon: '❖',
text: adaptedText,
tip: 'Same-color descending stacks are allowed in these tableau columns.',
});
}
const pendCount = (state.masterDeck || []).filter((c) => c.enchantment === 'pendulum').length;
if (pendCount > 0) {
pills.push({
cls: 'rb-pendulum',
icon: '⇅',
text: `${pendCount} Pendulum`,
tip: 'Pendulum cards allow building UP or DOWN ±1 rank (including K↔A wrap).',
});
}
const keyCount = (state.masterDeck || []).filter((c) => c.enchantment === 'keystone').length;
if (keyCount > 0) {
pills.push({
cls: 'rb-keystone',
icon: '⚓',
text: `${keyCount} Cornerstone`,
tip: 'Cornerstone cards can be placed on an empty column, at the exposed bottom of any stack, or dragged to tuck at the top (base) of any stack.',
});
}
if (pills.length === 0) {
bar.classList.add('hidden');
return;
}
bar.classList.remove('hidden');
bar.innerHTML = '';
for (const p of pills) {
const btn = document.createElement('button');
btn.type = 'button';
btn.className = `rb-pill ${p.cls}`;
btn.innerHTML = `<span class="rb-icon" aria-hidden="true">${p.icon}</span><span>${p.text}</span>`;
btn.addEventListener('mouseenter', () =>
this.showTooltip(btn, p.text, 'Active Rule-Bender · Click to Inspect All', p.tip)
);
btn.addEventListener('mouseleave', () => this.hideTooltip());
btn.addEventListener('click', () => {
this.hideTooltip();
this.openUpgradesInspector(state);
});
bar.appendChild(btn);
}
}
openUpgradesInspector(state) {
if (!this.el.upgradesDialog || typeof this.el.upgradesDialog.showModal !== 'function') return;
const deckDef = STARTER_DECKS[state.starterDeckId] || STARTER_DECKS.wayfarer;
const maxRelics = getMaxRelics(state);
const activeSynergies = getActiveGuildSynergies(state);
const upgradedCards = (state.masterDeck || []).filter((c) => c.enchantment || c.seal);
const anyCols = Array.from(getAnyColorColumns(state)).sort((a, b) => a - b);
const parkCap = getFreeCellCapacity(state);
if (this.el.upgradesDialogEyebrow) {
this.el.upgradesDialogEyebrow.textContent = `${deckDef.name.toUpperCase()} · NIGHT ${state.roundNumber} · ${state.relics.length}/${maxRelics} KEEPSAKES`;
}
if (this.el.upgradesDialogSubtitle) {
this.el.upgradesDialogSubtitle.textContent = `${state.relics.length} Keepsakes · ${activeSynergies.length} Active House Bonds · ${upgradedCards.length} Marked Deck Cards`;
}
const relicsHtml = state.relics.length
? state.relics
.map((rid) => {
const r = RELICS[rid];
if (!r) return '';
const g = r.guild ? RELIC_GUILDS[r.guild] : null;
return `
<div class="upgrade-card">
<div class="upgrade-card-icon has-art" style="border-color:${r.color}">${renderItemArtHtml(r.id, r.color, 'codex-item-art')}</div>
<div class="upgrade-card-content">
<div class="upgrade-card-head">
<h4>${r.name}</h4>
<span class="upgrade-tag">${r.rarity}${g ? ` · ${g.name}` : ''}</span>
</div>
<p>${getRelicDescriptionForMode(rid, state.gameMode || 'klondike')}</p>
</div>
</div>
`;
})
.join('')
: `<div class="upgrade-empty">No Keepsakes carried yet — trade with the Carters at the Gate between nights.</div>`;
const synergiesHtml = activeSynergies.length
? `
<div class="shop-section-title">ACTIVE HOUSE BONDS (2+ MATCHING KEEPSAKES)</div>
<div class="upgrades-grid">
${activeSynergies
.map(
(g) => `
<div class="upgrade-card synergy">
<div class="upgrade-card-icon" style="border-color:${g.color}">${iconSvg(g.icon, 'ui-icon')}</div>
<div class="upgrade-card-content">
<div class="upgrade-card-head">
<h4>${g.bonusName}</h4>
<span class="upgrade-tag">${g.name}</span>
</div>
<p>${g.description}</p>
</div>
</div>
`
)
.join('')}
</div>
`
: '';
const rulesList = [
{
icon: deckDef.icon,
title: `${deckDef.name} (Starter Deck)`,
tag: `Draw-${deckDef.drawCount}`,
desc: deckDef.description,
},
];
if (parkCap > 0) {
rulesList.push({
icon: '⌸',
title: `Brass PARK Reserve (${parkCap} Slot${parkCap > 1 ? 's' : ''})`,
tag: state.roundBonusParkSlots > 0 ? 'Rule-Bender · Borrowed Tray' : 'Rule-Bender',
desc: `Temporarily park up to ${parkCap} single card${parkCap > 1 ? 's' : ''} beside the Stock pile.`,
});
}
if (state.activeMidBuff && state.activeMidBuff.remainingMoves > 0) {
const b = state.activeMidBuff;
rulesList.push({
icon: b.id === 'royal_wager' ? 'crown' : b.id === 'golden_fever' ? 'flame' : 'music',
title: `${b.name} (Mid-Hand Event)`,
tag: `${b.remainingMoves} move${b.remainingMoves === 1 ? '' : 's'} left`,
desc:
b.id === 'royal_wager'
? `Ascend ${b.progress}/${b.target} cards to Foundations within ${b.remainingMoves} moves to win +${b.rewardGold} Gold & +${b.rewardPoints} Base Points.`
: b.id === 'golden_fever'
? 'Every scoring move earns 2× Base Points while Hearthfire Surge burns!'
: `Every card move scores +${b.bonusPts} bonus Base Points!`,
});
}
const activeVariant = SOLITAIRE_VARIANTS[state.gameMode || 'klondike'] || SOLITAIRE_VARIANTS.klondike;
const activeTrials = Array.isArray(state.activeTrials) ? state.activeTrials : [];
const trialEntries = activeTrials
.map((tid) => ROYAL_TRIALS[tid])
.filter(Boolean)
.map((tDef) => ({
icon: tDef.icon,
title: `Royal Trial: ${tDef.name}`,
tag: `+${tDef.emberBonusPct}% Embers`,
desc: tDef.description,
}));
rulesList.unshift(
{
icon: 'scroll',
title: `${activeVariant.actLabel} · ${activeVariant.name}`,
tag: 'Active Game Rules',
desc: activeVariant.shortRule,
},
{
icon: 'flame',
title: 'Streak Milestones (5× / 8× / 12×)',
tag: '+1g · +2g/+0.25× · +3g/+0.50×',
desc: 'Chain productive moves to earn instant Bonus Gold & Multiplier bursts on every deal!',
},
...trialEntries
);
if (anyCols.length > 0) {
rulesList.push({
icon: '❖',
title: `Any-Color Columns (${anyCols.map((c) => `Col ${c + 1}`).join(', ')})`,
tag: 'Rule-Bender',
desc: 'Cards in these columns may stack regardless of Red/Black color.',
});
}
for (const bid of state.boonsTaken || []) {
const b = CROSSROADS_BOONS[bid];
if (b) {
rulesList.push({ icon: b.icon, title: b.name, tag: 'Ante Boon', desc: b.description });
}
}
for (const g of GUILD_UPGRADE_LIST) {
const lvl = state.guildLevels?.[g.id] || 1;
if (lvl > 1) {
rulesList.push({
icon: g.icon,
title: `${g.name} (Lv.${lvl})`,
tag: `+${(lvl - 1) * g.bonusPerLevel} Base Pts`,
desc: g.description,
});
}
}
const rulesHtml = rulesList
.map(
(item) => `
<div class="upgrade-card">
<div class="upgrade-card-icon">${iconSvg(item.icon, 'ui-icon')}</div>
<div class="upgrade-card-content">
<div class="upgrade-card-head">
<h4>${item.title}</h4>
<span class="upgrade-tag">${item.tag}</span>
</div>
<p>${item.desc}</p>
</div>
</div>
`
)
.join('');
const cardsHtml = upgradedCards.length
? upgradedCards
.map((c) => {
const meta = getSuitDisplayMeta(c.suit, this.getActiveSuitTheme(state));
const enc = c.enchantment ? ENCHANTMENTS[c.enchantment] : null;
const seal = c.seal ? WAX_SEALS[c.seal] : null;
const details = [];
if (enc) details.push(`<strong>${enc.name} (${enc.short}):</strong> ${enc.description}`);
if (seal) details.push(`<strong>${seal.name}:</strong> ${seal.description}`);
return `
<div class="upgrade-card deck-card-upgrade">
<div class="upgrade-card-pip" style="color:${meta.ink};border-color:${enc?.badgeColor || seal?.color || '#b48234'}">
<span>${RANK_LABELS[c.rank]}${meta.symbol}</span>
${enc ? `<small>${enc.short}</small>` : ''}
</div>
<div class="upgrade-card-content">
<div class="upgrade-card-head">
<h4>${RANK_LABELS[c.rank]} of ${meta.label || c.suit}</h4>
<span class="upgrade-tag">${[enc?.name, seal?.name].filter(Boolean).join(' + ')}</span>
</div>
<p>${details.join(' ')}</p>
</div>
</div>
`;
})
.join('')
: `<div class="upgrade-empty">No cards inked or wax-sealed yet — use Letters, 3 hm Smudged Ink Vials, or the Wax &amp; Ink Box from the Carters.</div>`;
this.el.upgradesDialogBody.innerHTML = `
<div class="shop-section-title">CARRIED KEEPSAKES (${state.relics.length}/${maxRelics})</div>
<div class="upgrades-grid">${relicsHtml}</div>
${synergiesHtml}
<div class="shop-section-title">PACK RULES, BOONS &amp; HOUSE LEDGERS</div>
<div class="upgrades-grid">${rulesHtml}</div>
<div class="shop-section-title">MARKED CARDS IN YOUR PACK (${upgradedCards.length})</div>
<div class="upgrades-grid">${cardsHtml}</div>
`;
if (!this.el.upgradesDialog.open) {
this.el.upgradesDialog.returnValue = '';
this.el.upgradesDialog.showModal();
}
this.el.upgradesDialog.scrollTop = 0;
}
openCouldIHaveWonReplay(state, forcedIndex = null) {
if (!this.el.replayDialog || typeof this.el.replayDialog.showModal !== 'function') return;
this.hideTooltip();
const mistakes = Array.isArray(state.roundMistakes) ? state.roundMistakes : [];
const analysis = analyzeCouldHaveWon(mistakes, state);
this.replayMistakes = mistakes;
const initialIdx =
forcedIndex !== null && forcedIndex !== undefined ? forcedIndex : analysis.keyTurningPointIndex || 0;
this.replayIndex = Math.min(initialIdx, Math.max(0, mistakes.length - 1));
this.replaySpeedIdx = 0;
if (this.el.replayEyebrow) {
this.el.replayEyebrow.textContent = `ROUND ${state.roundNumber} · ${state.encounter?.title?.toUpperCase() || 'RECAP'} · SEED ${state.seedCode}`;
}
if (this.el.replayVerdictStamp) {
this.el.replayVerdictStamp.textContent = analysis.verdictBadge;
this.el.replayVerdictStamp.className = `replay-verdict-stamp verdict-${analysis.verdict}`;
}
if (this.el.replaySummaryStrip) {
this.el.replaySummaryStrip.innerHTML = `
<div class="replay-summary-headline">
<strong>${analysis.verdictHeadline}</strong>
<p>${analysis.verdictBody}</p>
</div>
<div class="replay-kpi-row">
<div class="replay-kpi"><span>Ward Strength</span><strong>${analysis.actualScore.toLocaleString()} / ${analysis.targetScore.toLocaleString()}</strong></div>
<div class="replay-kpi highlight"><span>Projected Peak</span><strong>${analysis.simulatedBestScore.toLocaleString()}</strong></div>
<div class="replay-kpi"><span>Missed Reveals</span><strong>${analysis.missedReveals}</strong></div>
<div class="replay-kpi"><span>Missed Foundations</span><strong>${analysis.missedFoundations}</strong></div>
</div>
`;
}
if (!this.el.replayDialog.open) {
this.el.replayDialog.returnValue = '';
this.el.replayDialog.showModal();
}
const stageShell = this.el.replayCanvas?.closest('.replay-stage-shell');
const transportEl = this.el.btnReplayPlay?.closest('.replay-transport');
if (mistakes.length === 0) {
if (stageShell) stageShell.classList.add('hidden');
if (transportEl) transportEl.classList.add('hidden');
if (this.el.replayFilmstrip) this.el.replayFilmstrip.innerHTML = '';
if (this.el.replayComparison) {
this.el.replayComparison.innerHTML = `
<div class="replay-clean-card">
<div class="replay-clean-icon">✦</div>
<div>
<h4>Steady Play — Zero Major Blunders</h4>
<p>Every Stock draw and tableau move avoided leaving obvious Aces, Foundations, or face-down reveals behind. Sometimes the oak deals a stubborn hand — retry this seed or try another pack.</p>
</div>
</div>
`;
}
return;
}
if (stageShell) stageShell.classList.remove('hidden');
if (transportEl) transportEl.classList.remove('hidden');
if (!this.replayTheater && this.el.replayCanvas) {
this.replayTheater = new ReplayTheater(this.el.replayCanvas, this.assets, {
onPhaseChange: (beat, progress) => {
if (this.el.replayProgressFill) {
this.el.replayProgressFill.style.width = `${Math.round(progress * 100)}%`;
}
if (this.el.replayPhasePill) {
if (beat === 'actual') {
this.el.replayPhasePill.textContent = 'WHAT YOU DID';
this.el.replayPhasePill.className = 'replay-phase-pill actual';
} else if (beat === 'rewind') {
this.el.replayPhasePill.textContent = '⏪ REWINDING…';
this.el.replayPhasePill.className = 'replay-phase-pill rewind';
} else {
this.el.replayPhasePill.textContent = '✦ WHAT YOU SHOULD HAVE DONE';
this.el.replayPhasePill.className = 'replay-phase-pill optimal';
}
}
},
onBeatSound: (beat) => {
this.actions.onReplaySound?.(beat);
},
});
}
this.renderReplayFilmstrip();
this.selectReplayIndex(this.replayIndex);
this.replayTheater?.setSpeed(1.0);
this.replayTheater?.setPlaying(true);
if (this.el.btnReplayPlay) this.el.btnReplayPlay.textContent = '⏸ Pause';
if (this.el.btnReplaySpeed) this.el.btnReplaySpeed.textContent = '1.0×';
this.replayTheater?.start();
}
renderReplayFilmstrip() {
if (!this.el.replayFilmstrip) return;
this.el.replayFilmstrip.innerHTML = this.replayMistakes
.map(
(m, idx) => `
<button type="button" class="filmstrip-chip ${idx === this.replayIndex ? 'active' : ''} ${m.severity === 'critical' ? 'critical' : ''}" data-replay-idx="${idx}">
<span class="film-turn">Turn ${m.moveNumber}</span>
<span class="film-title">${m.headline}</span>
</button>
`
)
.join('');
this.el.replayFilmstrip.querySelectorAll('[data-replay-idx]').forEach((btn) => {
btn.addEventListener('click', () => {
this.selectReplayIndex(Number(btn.dataset.replayIdx));
});
});
}
selectReplayIndex(idx) {
if (!this.replayMistakes.length) return;
this.replayIndex = Math.max(0, Math.min(this.replayMistakes.length - 1, idx));
const m = this.replayMistakes[this.replayIndex];
if (this.el.replayTurnCounter) {
this.el.replayTurnCounter.textContent = `Turning Point ${this.replayIndex + 1} of ${this.replayMistakes.length} · Turn ${m.moveNumber}`;
}
if (this.el.replayComparison) {
const ruleTag = m.bestMove?.ruleLabel ? ` <span class="replay-rule-tag">${m.bestMove.ruleLabel}</span>` : '';
this.el.replayComparison.innerHTML = `
<div class="replay-diff-box actual">
<div class="replay-diff-eyebrow">WHAT YOU DID (TURN ${m.moveNumber})</div>
<h4>${m.actualAction.label}</h4>
<p>${m.actualAction.detail}</p>
</div>
<div class="replay-diff-box optimal">
<div class="replay-diff-eyebrow">✦ OPTIMAL PLAY${ruleTag}</div>
<h4>${m.bestMove.label}</h4>
<p>${m.bestMove.reason}${m.bestMove.uncoversHidden ? ' — immediately flips a buried face-down card!' : '.'}</p>
</div>
`;
}
this.el.replayFilmstrip?.querySelectorAll('[data-replay-idx]').forEach((btn) => {
btn.classList.toggle('active', Number(btn.dataset.replayIdx) === this.replayIndex);
});
this.replayTheater?.loadMistake(m, this.getActiveSuitTheme(this.lastState));
}
renderShopModal(state) {
voicePlayer.stop();
const shop = state.shop;
this.el.modalBackdrop.classList.remove('hidden');
const maxRelics = getMaxRelics(state);
const maxScrolls = getMaxScrolls(state);
const guildCounts = getGuildRelicCounts(state);
const nextEncMode = getNextEncounterPreview(state)?.gameMode || state.gameMode || 'klondike';
const relicCardsHtml = shop.relicOffers
.map((offer, idx) => {
const def = RELICS[offer.id];
const guild = def.guild ? RELIC_GUILDS[def.guild] : null;
const ownedInGuild = guild ? guildCounts[guild.id] || 0 : 0;
const unlocksSynergy = guild && !offer.sold && ownedInGuild === guild.threshold - 1;
const cantAfford = state.gold < offer.cost || state.relics.length >= maxRelics;
return `
<div class="shop-item ${offer.sold ? 'sold' : ''}">
<div>
<div class="shop-item-head">
<div class="shop-medallion has-art" style="border-color:${def.color}">${renderItemArtHtml(def.id, def.color, 'shop-item-art')}</div>
<div>
<h4>${def.name}</h4>
<div class="item-sub">${def.rarity}${guild ? ` · ${guild.name}` : ' Keepsake'}</div>
</div>
</div>
${renderScannableCopy(offer.id, getRelicDescriptionForMode(offer.id, nextEncMode))}
${
unlocksSynergy
? `<span class="synergy-unlock-pill" title="${guild.description}">✦ UNLOCKS ${guild.bonusName.toUpperCase()}</span>`
: ''
}
</div>
<button class="buy-btn" data-buy="relic" data-idx="${idx}" ${offer.sold || cantAfford ? 'disabled' : ''}>
${offer.sold ? 'Taken' : state.relics.length >= maxRelics ? 'Shelf Full' : `Take · ${offer.cost} hm`}
</button>
</div>
`;
})
.join('');
const scrollCardsHtml = shop.scrollOffers
.map((offer, idx) => {
const def = SCROLLS[offer.id];
const cantAfford = state.gold < offer.cost || state.scrolls.length >= maxScrolls;
return `
<div class="shop-item ${offer.sold ? 'sold' : ''}">
<div>
<div class="shop-item-head">
<div class="shop-medallion scroll has-art" style="border-color:${def.color}">${renderItemArtHtml(def.id, def.color, 'shop-item-art')}</div>
<div>
<h4>${def.name}</h4>
<div class="item-sub">Letter Pouch Dispatch</div>
</div>
</div>
${renderScannableCopy(offer.id, getScrollDescriptionForMode(offer.id, nextEncMode))}
</div>
<button class="buy-btn" data-buy="scroll" data-idx="${idx}" ${offer.sold || cantAfford ? 'disabled' : ''}>
${offer.sold ? 'Taken' : state.scrolls.length >= maxScrolls ? 'Pouch Full' : `Buy · ${offer.cost} hm`}
</button>
</div>
`;
})
.join('');
let guildHtml = '';
if (shop.guildOffer) {
const go = shop.guildOffer;
const gDef = GUILD_UPGRADES[go.id];
const cantAfford = state.gold < go.cost;
guildHtml = `
<div class="shop-item ${go.sold ? 'sold' : ''}">
<div>
<div class="shop-item-head">
<div class="shop-medallion has-art" style="border-color:#e0b24c">${renderItemArtHtml(go.id, '#e0b24c', 'shop-item-art')}</div>
<div>
<h4>${gDef.name} (Lv.${go.nextLevel})</h4>
<div class="item-sub">Permanent House Charter</div>
</div>
</div>
${renderScannableCopy(go.id, gDef.description)}
</div>
<button class="buy-btn" data-buy="guild" data-idx="0" ${go.sold || cantAfford ? 'disabled' : ''}>
${go.sold ? 'Recorded' : `Upgrade · ${go.cost} hm`}
</button>
</div>
`;
}
let casketHtml = '';
if (shop.casketOffer) {
const co = shop.casketOffer;
const isSeal = co.upgradeKind === 'seal';
const uDef = isSeal ? WAX_SEALS[co.upgradeId] : ENCHANTMENTS[co.upgradeId];
const cantAfford = state.gold < co.cost || Boolean(shop.casketChoice);
casketHtml = `
<div class="shop-item ${co.sold ? 'sold' : ''}">
<div>
<div class="shop-item-head">
<div class="shop-medallion enchant has-art" style="border-color:${isSeal ? uDef.rim : '#e0b24c'}">${renderItemArtHtml('casket', isSeal ? uDef.color : '#e0b24c', 'shop-item-art')}</div>
<div>
<h4>Wax &amp; Ink Box</h4>
<div class="item-sub">${isSeal ? 'Wax Seal Kit' : 'Card Ink Kit'}</div>
</div>
</div>
${renderScannableCopy(co.upgradeId, `Draw 4 cards and mark 1 with ${uDef.name}: ${uDef.description}`)}
</div>
<button class="buy-btn" data-buy="casket" data-idx="0" ${co.sold || cantAfford ? 'disabled' : ''}>
${co.sold ? 'Opened' : `Open Box · ${co.cost} hm`}
</button>
</div>
`;
}
let wildInkHtml = '';
if (shop.wildInkOffer) {
const wi = shop.wildInkOffer;
const cantAfford = state.gold < wi.cost || Boolean(shop.casketChoice);
wildInkHtml = `
<div class="shop-item ${wi.sold ? 'sold' : ''}">
<div>
<div class="shop-item-head">
<div class="shop-medallion has-art" style="border-color:#e0b24c">${renderItemArtHtml('wild_ink_vial', '#c72b30', 'shop-item-art')}</div>
<div>
<h4>Smudged Ink Vial</h4>
<div class="item-sub">Quick Smudged-Ink Mark</div>
</div>
</div>
<p style="margin-top:8px">Draw 3 cards from your pack and permanently mark 1 with <strong>Smudged Ink</strong> (counts as both Red &amp; Black).</p>
</div>
<button class="buy-btn" data-buy="wild_ink" data-idx="0" ${wi.sold || cantAfford ? 'disabled' : ''}>
${wi.sold ? 'Marked' : `Mark Card · ${wi.cost} hm`}
</button>
</div>
`;
}
const casketPickerHtml = '';
this.syncCasketPickerModal(state);
const activeOrProgressGuilds = RELIC_GUILD_LIST.filter((g) => (guildCounts[g.id] || 0) > 0);
const guildSynergyStripHtml = activeOrProgressGuilds.length
? `
<div class="synergy-strip">
${activeOrProgressGuilds
.map((g) => {
const cnt = guildCounts[g.id] || 0;
const isAct = cnt >= g.threshold;
return `<span class="synergy-chip ${isAct ? 'active' : ''}" title="${g.description}">${iconSvg(g.icon, 'ui-icon xs')} ${g.name} ${cnt}/${g.threshold}${isAct ? ` · ${g.bonusName}` : ''}</span>`;
})
.join('')}
</div>
`
: '';
const ownedRelicsHtml = state.relics.length
? `
<div class="shop-section-title">YOUR KEEPSAKES (${state.relics.length}/${maxRelics})</div>
${guildSynergyStripHtml}
<div class="owned-relics-strip">
${state.relics
.map((rid, idx) => {
const d = RELICS[rid];
if (!d) return '';
const refund = Math.max(2, Math.floor(d.cost / 2));
return `
<div class="owned-relic-chip">
<span class="owned-relic-label">${renderItemGlyphSvg(d.id, 'owned-relic-svg')} <strong>${d.name}</strong></span>
<button class="sell-chip-btn" data-sell-relic="${idx}">Trade +${refund} hm</button>
</div>
`;
})
.join('')}
</div>
`
: '';
const isRetryStrengthen = Boolean(state.pendingRetrySameNight);
const nextEnc = isRetryStrengthen ? state.encounter : getNextEncounterPreview(state);
const nextRoman = ROMAN[(nextEnc.ante - 1) % ROMAN.length] || nextEnc.ante;
const antePipsHtml = [1, 2, 3]
.map((stage) => {
const cls =
stage < nextEnc.stageInAnte
? 'done'
: stage === nextEnc.stageInAnte
? stage === 3
? 'next boss'
: 'next'
: '';
return `<span class="ante-pip ${cls}">${stage === 3 ? '♛' : stage}</span>`;
})
.join('');
const forecastHtml = `
<div class="forecast-banner ${nextEnc.isBoss || nextEnc.peril ? 'is-boss' : ''}">
<div class="forecast-main">
<div class="forecast-eyebrow">
${isRetryStrengthen ? 'RE-DEAL STRONGER' : 'UPCOMING'} · ACT ${nextRoman} · NIGHT ${nextEnc.roundNumber}${
nextEnc.isBoss
? " · WITHER'S PRESSURE"
: nextEnc.peril
? ' · WITHER PERIL'
: ''
}
</div>
<div class="forecast-title">${nextEnc.title}</div>
${
nextEnc.bossDecree
? `<div class="forecast-decree"><strong>${nextEnc.bossDecree.name}:</strong> ${nextEnc.bossDecree.description}</div>`
: nextEnc.peril
? `<div class="forecast-decree">${iconSvg('warning', 'ui-icon xs')} ${
!this.metaStats?.seenWitherIntro
? `<span>${WITHER_INTRO_TEXT}</span> `
: ''
}<strong>${nextEnc.peril.name}:</strong> ${nextEnc.peril.description}</div>`
: `<div style="font-size:13px;color:#654b32">Standard watch · Purse +${nextEnc.rewardGold} half-marks</div>`
}
</div>
<div class="forecast-right">
<div class="ante-pips" title="Act ${nextRoman} Progress">${antePipsHtml}</div>
<div class="forecast-target">Ward Strength: ${nextEnc.targetScore.toLocaleString()}</div>
</div>
</div>
`;
this.el.modalCard.innerHTML = `
<div class="caravan-hero-banner">
<img src="./assets/caravan-shop-banner.webp" alt="Carters at the Gate" loading="lazy" />
<div class="caravan-hero-overlay">
<div class="modal-eyebrow">${isRetryStrengthen ? `STRENGTHEN FOR NIGHT ${state.roundNumber}` : 'BETWEEN NIGHTS'} · GREYVEIL CAUSEWAY</div>
<h2>Carters at the Gate</h2>
<div class="modal-subtitle">Trade half-marks for Keepsakes, Letters, House Charters, and card ink before ${isRetryStrengthen ? `re-dealing Night ${state.roundNumber}` : `Night ${state.roundNumber + 1}`}.</div>
</div>
</div>
${forecastHtml}
<div class="shop-top-bar">
<div><strong>Purse:</strong> <span style="color:#ffd86e">${state.gold} half-marks</span></div>
<button id="shop-reroll" class="brass-btn" ${state.gold < shop.rerollCost ? 'disabled' : ''}>
↻ Check Next Cart (${shop.rerollCost === 0 ? 'Free' : `${shop.rerollCost} hm`})
</button>
</div>
${ownedRelicsHtml}
${casketPickerHtml}
<div class="shop-section-title">KEEPSAKES</div>
<div class="shop-grid">${relicCardsHtml || '<div class="shop-item">All Keepsakes taken.</div>'}</div>
<div class="shop-section-title">LETTERS, SMUDGED INK, HOUSE CHARTERS &amp; WAX BOX</div>
<div class="shop-grid">
${scrollCardsHtml}
${wildInkHtml}
${guildHtml}
${casketHtml}
</div>
<div class="modal-actions" style="margin-top:22px">
<button id="shop-return-chamber" class="brass-btn" type="button">${
this.chamberTourPending
? `${iconSvg('chamber', 'ui-icon xs')} Tour Your Chamber`
: 'Return to Chamber'
}</button>
<button id="shop-next-round" class="wax-btn" ${shop.casketChoice ? 'disabled' : ''}>${isRetryStrengthen ? `Re-Deal Night ${state.roundNumber} Stronger →` : `Begin Night ${state.roundNumber + 1} →`}</button>
</div>
`;
this.el.modalCard.querySelectorAll('[data-buy]').forEach((btn) => {
btn.addEventListener('click', () => {
this.actions.onBuyShopItem(btn.dataset.buy, Number(btn.dataset.idx));
});
});
this.el.modalCard.querySelectorAll('[data-casket-pick]').forEach((btn) => {
btn.addEventListener('click', () => {
this.actions.onResolveCasket(btn.dataset.casketPick);
});
});
const skipBtn = document.getElementById('casket-skip');
if (skipBtn) {
skipBtn.addEventListener('click', () => this.actions.onResolveCasket(null));
}
this.el.modalCard.querySelectorAll('[data-sell-relic]').forEach((btn) => {
btn.addEventListener('click', () => {
this.actions.onSellRelic(Number(btn.dataset.sellRelic));
});
});
document.getElementById('shop-reroll').addEventListener('click', () => this.actions.onRerollShop());
document.getElementById('shop-return-chamber')?.addEventListener('click', () => {
voicePlayer.stop();
this.openHub();
});
document.getElementById('shop-next-round').addEventListener('click', () => this.actions.onNextRound());
this.openCustomModalFocus();
}
syncCasketPickerModal(state) {
const dlg = this.el.casketPickerDialog;
if (!dlg) return;
const ch = state?.phase === 'shop' ? state.shop?.casketChoice : null;
if (!ch) {
if (dlg.open) dlg.close();
return;
}
const isSeal = ch.upgradeKind === 'seal';
const uDef = isSeal ? WAX_SEALS[ch.upgradeId] : ENCHANTMENTS[ch.upgradeId];
if (this.el.casketPickerEyebrow) {
this.el.casketPickerEyebrow.textContent = ch.sourceName
? `${ch.sourceName.toUpperCase()} · CHOOSE A CARD`
: 'WAX & INK BOX · CHOOSE A CARD';
}
if (this.el.casketPickerTitle) {
this.el.casketPickerTitle.textContent = `Upgrade 1 Card with ${uDef?.name || 'Mark'}`;
}
if (this.el.casketPickerDesc) {
this.el.casketPickerDesc.textContent = uDef?.description || '';
}
if (this.el.casketPickerCards) {
const suitTheme = this.getActiveSuitTheme(state);
this.el.casketPickerCards.innerHTML = (ch.cardIds || [])
.map((cid) => {
const c = state.masterDeck.find((m) => m.id === cid);
if (!c) return '';
const meta = getSuitDisplayMeta(c.suit, suitTheme);
const tags = [
c.enchantment ? ENCHANTMENTS[c.enchantment]?.name : '',
c.seal ? WAX_SEALS[c.seal]?.name : '',
]
.filter(Boolean)
.join(' · ');
return `
<button type="button" class="casket-modal-card-tile" data-casket-modal-pick="${c.id}">
<span class="casket-tile-top" style="color:${meta.ink}">
<strong>${RANK_LABELS[c.rank]}</strong>
<span>${meta.symbol}</span>
</span>
<span class="casket-tile-center" style="color:${meta.ink}">${meta.symbol}</span>
<span class="casket-tile-tags">${tags || 'Unmarked Card'}</span>
<span class="casket-tile-cta">Mark Card</span>
</button>
`;
})
.join('');
this.el.casketPickerCards.querySelectorAll('[data-casket-modal-pick]').forEach((btn) => {
btn.addEventListener('click', () => {
const cardId = btn.dataset.casketModalPick;
if (dlg.open) dlg.close();
this.actions.onResolveCasket(cardId);
});
});
}
if (!dlg.open && typeof dlg.showModal === 'function') {
dlg.showModal();
}
}
}
