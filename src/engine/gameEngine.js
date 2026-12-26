import {
SUITS,
SUIT_META,
RANK_LABELS,
STARTER_DECKS,
ROYAL_STAKES,
ROYAL_TRIALS,
STREAK_MILESTONES,
getTrialsEmberBonusPct,
CAMPAIGN_FINAL_ROUND,
RELICS,
RELIC_LIST,
RELIC_GUILDS,
RELIC_GUILD_LIST,
SCROLLS,
SCROLL_LIST,
EARLY_RELIC_IDS,
EARLY_SCROLL_IDS,
WAX_SEALS,
WAX_SEAL_LIST,
TAVERN_BOUNTIES,
TRIPEAKS_BOUNTIES,
PYRAMID_BOUNTIES,
FREECELL_BOUNTIES,
SPIDER_BOUNTIES,
YUKON_BOUNTIES,
GUILD_UPGRADES,
GUILD_UPGRADE_LIST,
CROSSROADS_BOONS,
CROSSROADS_BOON_LIST,
CHAMBER_UPGRADES,
MID_HAND_EVENTS,
MID_HAND_EVENT_LIST,
STARLIGHT_OMENS,
SOLITAIRE_VARIANTS,
getEncounterConfig,
MAX_RELICS,
MAX_SCROLLS,
MAX_RELICS_CAP,
MAX_SCROLLS_CAP,
BASE_CANDLES,
BASE_REWINDS,
} from './constants.js?v=0.99.6';
import { hashString, shuffleInPlace, generateSeedCode, pickRandom, isDailySeedCode } from './rng.js?v=0.99.6';
import { pickCampaignSeed } from './campaignSeeds.js?v=0.99.6';
import {
TRIPEAKS_NODE_COUNT,
TRIPEAKS_PEAK_INDICES,
TRIPEAKS_NODES,
isPeakCardExposed,
getNewlyExposedParents,
getTriPeaksMatchRule,
getRemainingPeakCount,
findTriPeaksBestHint,
hasTriPeaksProductiveAction,
findTriPeaksAutoCompletePath,
} from './tripeaks.js?v=0.99.6';
import {
PYRAMID_NODE_COUNT,
PYRAMID_ROWS,
PYRAMID_NODES,
PYRAMID_ROW_INDICES,
isPyramidCardExposed,
getRemainingPyramidCount,
isPyramidRowEmpty,
getPyramidSoloRule,
getPyramidPairRule,
findAllPyramidLegalMoves,
findPyramidBestHint,
hasPyramidProductiveAction,
findPyramidAutoCompleteStep,
} from './pyramid.js?v=0.99.6';
import {
FREECELL_COLS,
FREECELL_RESERVE_SLOTS,
getFreeCellSupermoveLimit,
canFreeCellSupermove,
canAutoCompleteFreeCell,
findNextFreeCellAutoCompleteMove,
findFreeCellBestHint,
hasFreeCellProductiveAction,
} from './freecell.js?v=0.99.6';
import {
SPIDER_COLS,
getSpiderCardColor,
isSpiderSameColorPair,
getSpiderStepRule,
isSpiderDraggableStack,
findCompletedSpiderRun,
getSpiderStockWavesLeft,
getSpiderTailRunStart,
canAutoCompleteSpider,
findNextSpiderAutoCompleteMove,
findBestSpiderHintMove,
hasAnySpiderProductiveAction,
} from './spider.js?v=0.99.6';
import {
YUKON_COLS,
YUKON_DEAL_FACE_DOWN,
YUKON_DEAL_FACE_UP,
isYukonDraggableGroup,
canAutoCompleteYukon,
findNextYukonAutoCompleteMove,
findBestYukonHintMove,
hasAnyYukonProductiveAction,
} from './yukon.js?v=0.99.6';
export {
TRIPEAKS_NODE_COUNT,
TRIPEAKS_PEAK_INDICES,
TRIPEAKS_NODES,
isPeakCardExposed,
getTriPeaksMatchRule,
getRemainingPeakCount,
PYRAMID_NODE_COUNT,
PYRAMID_ROWS,
PYRAMID_NODES,
PYRAMID_ROW_INDICES,
isPyramidCardExposed,
getRemainingPyramidCount,
getPyramidSoloRule,
getPyramidPairRule,
findAllPyramidLegalMoves,
FREECELL_COLS,
FREECELL_RESERVE_SLOTS,
SPIDER_COLS,
getSpiderCardColor,
isSpiderSameColorPair,
getSpiderStepRule,
isSpiderDraggableStack,
findCompletedSpiderRun,
getSpiderStockWavesLeft,
getSpiderTailRunStart,
YUKON_COLS,
isYukonDraggableGroup,
};
export function isTriPeaksMode(state) {
return state?.gameMode === 'tripeaks';
}
export function isPyramidMode(state) {
return state?.gameMode === 'pyramid';
}
export function isFreeCellMode(state) {
return state?.gameMode === 'freecell';
}
export function isSpiderMode(state) {
return state?.gameMode === 'spider';
}
export function isYukonMode(state) {
return state?.gameMode === 'yukon';
}
export function getTableauColumnCount(state) {
return state?.gameMode === 'freecell' ? FREECELL_COLS : 7;
}
export function getSupermoveLimit(state, targetColIndex = null) {
return getFreeCellSupermoveLimit(state, targetColIndex, hasRelic);
}
function formatReadableCard(card) {
if (!card) return 'card';
const r = RANK_LABELS[card.rank] || String(card.rank);
const sym = SUIT_META[card.suit]?.symbol || '';
return `${r}${sym}`;
}
function clone(obj) {
if (obj && typeof obj === 'object' && Array.isArray(obj.undoStack) && obj.undoStack.length) {
const stack = obj.undoStack;
obj.undoStack = [];
try {
const copy = JSON.parse(JSON.stringify(obj));
copy.undoStack = stack.slice();
return copy;
} finally {
obj.undoStack = stack;
}
}
return JSON.parse(JSON.stringify(obj));
}
export function hasRelic(state, relicId) {
return state.relics.includes(relicId);
}
export function getMaxRelics(state) {
return state?.maxRelics ?? MAX_RELICS;
}
export function getMaxScrolls(state) {
return state?.maxScrolls ?? MAX_SCROLLS;
}
export function getFreeCellCapacity(state) {
if (!state) return 0;
if (state.gameMode === 'freecell') return FREECELL_RESERVE_SLOTS;
let cap = 0;
if (state.gameMode === 'spider') cap += 1;
if (hasRelic(state, 'smugglers_dish')) cap += 1;
if (hasRelic(state, 'smugglers_satchel')) cap += 1;
if ((state.chamberLevels?.wayfarer_tapestry || 0) >= 3) cap += 1;
if (
(state.chamberLevels?.east_window || 0) >= 2 &&
(state.gameMode === 'spider' || state.gameMode === 'yukon')
) {
cap += 1;
}
cap += state.bonusParkSlots || 0;
cap += state.roundBonusParkSlots || 0;
return Math.min(2, cap);
}
export function getFreeCells(state) {
const cap = getFreeCellCapacity(state);
if (cap <= 0) return [];
const raw = Array.isArray(state.freeCells)
? state.freeCells
: state.freeCell
? [state.freeCell]
: [];
const out = [];
for (let i = 0; i < cap; i++) {
out.push(raw[i] || null);
}
return out;
}
function setFreeCellSlot(state, index, card) {
const cap = Math.max(index + 1, getFreeCellCapacity(state));
const cells = Array.isArray(state.freeCells)
? [...state.freeCells]
: state.freeCell
? [state.freeCell]
: [];
while (cells.length < cap) cells.push(null);
cells[index] = card;
state.freeCells = cells;
state.freeCell = cells[0] || null;
}
export function isParkLocked(state) {
if (state?.encounter?.bossDecree?.id !== 'twin_lock') return false;
return !state.parkUnlocked;
}
export function isCol7Sealed(state) {
if (state?.encounter?.peril?.id !== 'sealed_col7') return false;
return state.foundations.every((f) => f.length === 0);
}
export function isSuitCursed(state, suit) {
if (state?.encounter?.peril?.id !== 'cursed_suit') return false;
if (state.encounter.peril.cursedSuit !== suit) return false;
const fIdx = SUITS.indexOf(suit);
return fIdx >= 0 && state.foundations[fIdx].length === 0;
}
export function getAnyColorColumns(state) {
const cols = new Set();
if (!state) return cols;
for (const c of state.permanentAnyColorCols || []) cols.add(c);
for (const c of state.roundAnyColorCols || []) cols.add(c);
if ((state.chamberLevels?.wardstone_alcove || 0) >= 2) {
cols.add(0);
}
if (hasRelic(state, 'jesters_ribbon')) {
cols.add(0);
cols.add(2);
cols.add(4);
cols.add(6);
}
if (hasRelic(state, 'fools_bells')) {
for (let i = 0; i < 7; i++) {
if (!cols.has(i)) {
cols.add(i);
break;
}
}
}
return cols;
}
export function isColumnAnyColor(state, colIndex) {
if (colIndex === null || colIndex === undefined) return false;
return getAnyColorColumns(state).has(colIndex);
}
export function getGuildRelicCounts(state) {
const counts = {};
for (const g of RELIC_GUILD_LIST) {
counts[g.id] = 0;
}
for (const rid of state?.relics || []) {
const guild = RELICS[rid]?.guild;
if (guild && counts[guild] !== undefined) {
counts[guild] += 1;
}
}
return counts;
}
export function getActiveGuildSynergies(state) {
const counts = getGuildRelicCounts(state);
return RELIC_GUILD_LIST.filter((g) => (counts[g.id] || 0) >= g.threshold);
}
export function hasGuildSynergy(state, guildId) {
const counts = getGuildRelicCounts(state);
const threshold = RELIC_GUILDS[guildId]?.threshold || 2;
return (counts[guildId] || 0) >= threshold;
}
export function getDrawCount(state) {
if (state?.gameMode === 'tripeaks' || state?.gameMode === 'pyramid') return 1;
if (state.encounter?.bossDecree?.id === 'crowns_toll') return 3;
const deckDef = STARTER_DECKS[state.starterDeckId] || STARTER_DECKS.wayfarer;
return deckDef.drawCount || 1;
}
export function createBaseDeck(deckDef, rng = null) {
const deck = [];
for (const suit of SUITS) {
for (let rank = 1; rank <= 13; rank++) {
let enchantment = null;
if (deckDef?.gildedCourtStart && (rank === 12 || rank === 13)) {
enchantment = 'gilded';
}
deck.push({
id: `${suit}_${rank}`,
suit,
rank,
enchantment,
seal: null,
});
}
}
if (deckDef?.alchemistSealsStart) {
const noblePool = deck.filter((c) => c.rank === 1 || c.rank >= 11);
if (rng) {
shuffleInPlace(noblePool, rng);
}
if (noblePool[0]) noblePool[0].seal = 'crimson';
if (noblePool[1]) noblePool[1].seal = 'amber';
}
if (deckDef?.startingWildCount) {
const wildPool = deck.filter((c) => !c.enchantment);
if (rng) {
shuffleInPlace(wildPool, rng);
}
for (let i = 0; i < deckDef.startingWildCount && i < wildPool.length; i++) {
wildPool[i].enchantment = 'wild';
}
}
if (deckDef?.startingKeystoneCount) {
const keyPool = deck.filter((c) => !c.enchantment);
if (rng) {
shuffleInPlace(keyPool, rng);
}
for (let i = 0; i < deckDef.startingKeystoneCount && i < keyPool.length; i++) {
keyPool[i].enchantment = 'keystone';
}
}
if (deckDef?.startingPendulumCount) {
const pendPool = deck.filter((c) => !c.enchantment);
if (rng) {
shuffleInPlace(pendPool, rng);
}
for (let i = 0; i < deckDef.startingPendulumCount && i < pendPool.length; i++) {
pendPool[i].enchantment = 'pendulum';
}
}
return deck;
}
export function hasTrial(state, trialId) {
return Array.isArray(state?.activeTrials) && state.activeTrials.includes(trialId);
}
export const VARIANT_ENDLESS_BOSS_ROUND = {
klondike: 3,
tripeaks: 6,
pyramid: 9,
freecell: 12,
spider: 15,
yukon: 18,
};
export const DAILY_ENDLESS_EMBER_CAP = 6;
export const VARIANT_ENDLESS_MASTERY_DEPTH = 3;
export const VARIANT_ENDLESS_MASTERY_BONUS = 12;
export function isVariantEndlessUnlocked(mode, metaStats = null, unlockAllModes = false) {
if (unlockAllModes) return true;
const bossRound = VARIANT_ENDLESS_BOSS_ROUND[mode];
if (!bossRound) return false;
const cleared = Array.isArray(metaStats?.chaptersCleared) ? metaStats.chaptersCleared : [];
if (cleared.includes(bossRound)) return true;
if (Number(metaStats?.highestChapterUnlocked || 1) > bossRound) return true;
if (bossRound === CAMPAIGN_FINAL_ROUND && Number(metaStats?.runsWon || 0) > 0) return true;
return false;
}
export function createNewRun(
deckId = 'wayfarer',
seedCode = generateSeedCode(),
stakeId = 'oak',
chamberLevels = {},
forcedGameMode = null,
startRound = 1,
activeTrials = [],
opts = {}
) {
const deckDef = STARTER_DECKS[deckId] || STARTER_DECKS.wayfarer;
const stake = ROYAL_STAKES[stakeId] || ROYAL_STAKES.oak;
const sanitizedTrials = Array.isArray(activeTrials)
? [...new Set(activeTrials.filter((id) => Boolean(ROYAL_TRIALS[id])))]
: [];
const trialSet = new Set(sanitizedTrials);
const runSeedHash = hashString(seedCode);
const rng = { seed: runSeedHash };
const chamber = {
hearth_brazier: Math.max(0, Math.min(3, Number(chamberLevels?.hearth_brazier || 0))),
wayfarer_tapestry: Math.max(0, Math.min(3, Number(chamberLevels?.wayfarer_tapestry || 0))),
chronomancer_hourglass: Math.max(0, Math.min(3, Number(chamberLevels?.chronomancer_hourglass || 0))),
apothecary_shelf: Math.max(0, Math.min(3, Number(chamberLevels?.apothecary_shelf || 0))),
sovereign_candelabra: Math.max(0, Math.min(4, Number(chamberLevels?.sovereign_candelabra || 0))),
minstrels_lute_stand: Math.max(0, Math.min(3, Number(chamberLevels?.minstrels_lute_stand || 0))),
brass_telescope: Math.max(0, Math.min(2, Number(chamberLevels?.brass_telescope || 0))),
map_table: Math.max(0, Math.min(2, Number(chamberLevels?.map_table || 0))),
leather_books: Math.max(0, Math.min(2, Number(chamberLevels?.leather_books || 0))),
letters_desk: Math.max(0, Math.min(2, Number(chamberLevels?.letters_desk || 0))),
east_window: Math.max(0, Math.min(2, Number(chamberLevels?.east_window || 0))),
wardstone_alcove: Math.max(0, Math.min(2, Number(chamberLevels?.wardstone_alcove || 0))),
};
const startGold = trialSet.has('iron_economy')
? 0
: Math.max(
0,
(deckDef.startingGold ?? 4) + (stake.startingGoldDelta || 0) + chamber.hearth_brazier
);
const masterDeck = createBaseDeck(deckDef, rng);
if (trialSet.has('midas_touch')) {
for (const card of masterDeck) {
if ((card.rank === 1 || card.rank === 13) && !card.enchantment) {
card.enchantment = 'gilded';
}
}
}
const startingRelics = [...(deckDef.startingRelics || [])];
if (trialSet.has('jesters_carnival')) {
if (!startingRelics.includes('jesters_ribbon')) {
startingRelics.push('jesters_ribbon');
}
const wildCandidates = masterDeck.filter((c) => !c.enchantment);
shuffleInPlace(wildCandidates, rng);
for (let i = 0; i < Math.min(2, wildCandidates.length); i++) {
wildCandidates[i].enchantment = 'wild';
}
}
const initialRoundNum = Math.max(1, Number(startRound) || 1);
const startingScrolls =
deckDef.id === 'wayfarer' && initialRoundNum === 1 ? [] : [...(deckDef.startingScrolls || [])];
const startingMaxScrolls = Math.min(MAX_SCROLLS_CAP, MAX_SCROLLS + (chamber.letters_desk >= 2 ? 1 : 0));
if (chamber.apothecary_shelf >= 1) {
const pool = masterDeck.filter((c) => !c.enchantment);
shuffleInPlace(pool, rng);
if (pool[0]) pool[0].enchantment = 'wild';
if (chamber.apothecary_shelf >= 2 && pool[1]) {
pool[1].enchantment = pickRandom(['pendulum', 'keystone'], rng) || 'pendulum';
}
if (chamber.apothecary_shelf >= 3) {
if (pool[2]) pool[2].enchantment = 'wild';
if (startingScrolls.length < startingMaxScrolls) {
const bonusScroll = pickRandom(EARLY_SCROLL_IDS, rng) || 'scroll_of_dawn';
startingScrolls.push(bonusScroll);
}
}
}
if (chamber.letters_desk >= 1 && startingScrolls.length < startingMaxScrolls) {
startingScrolls.push('scroll_of_dawn');
}
const chamberRewindBonus =
chamber.chronomancer_hourglass >= 3 ? 2 : chamber.chronomancer_hourglass >= 1 ? 1 : 0;
const funMode = Boolean(opts?.funMode);
const variantEndless = !funMode && Boolean(opts?.variantEndless && forcedGameMode);
const isPracticeRun = funMode || (Boolean(forcedGameMode) && !variantEndless);
const practiceEndRound = isPracticeRun ? Math.ceil(Math.max(1, Number(startRound) || 1) / 3) * 3 : null;
const effectiveChamber = funMode
? Object.fromEntries(Object.keys(chamber).map((k) => [k, 0]))
: chamber;
const effectiveMasterDeck = funMode ? createBaseDeck(STARTER_DECKS.wayfarer, rng) : masterDeck;
const effectiveRelics = funMode ? [] : startingRelics;
const effectiveScrolls = funMode ? [] : startingScrolls;
const state = {
version: 2,
funMode,
seedCode,
runSeedHash,
starterDeckId: funMode ? 'wayfarer' : deckDef.id,
stakeId: funMode ? 'oak' : stake.id,
activeTrials: funMode ? [] : sanitizedTrials,
forcedGameMode: forcedGameMode || null,
variantEndless,
variantEndlessMode: variantEndless ? forcedGameMode : null,
endlessDepth: 0,
isPracticeRun,
practiceEndRound,
useRandomDeals: Boolean(opts?.useRandomDeals),
grantedNight2Letter: funMode || initialRoundNum >= 2 || deckDef.id !== 'wayfarer' || variantEndless,
gameMode: forcedGameMode || 'klondike',
chamberLevels: effectiveChamber,
freeShopRerolls: funMode ? 0 : effectiveChamber.wayfarer_tapestry >= 2 ? 1 : 0,
campaignWon: false,
endlessMode: variantEndless,
rng,
phase: 'playing',
roundNumber: 1,
gold: funMode ? 0 : startGold,
totalScoreAllRounds: 0,
roundsWon: 0,
relics: effectiveRelics,
scrolls: effectiveScrolls,
maxRelics: MAX_RELICS,
maxScrolls: startingMaxScrolls,
bonusCandles: 0,
bonusRewinds: funMode ? 0 : chamberRewindBonus,
bonusParkSlots: 0,
roundBonusParkSlots: 0,
seenMidEvents: [],
pendingMidEvent: null,
activeMidBuff: null,
midEventTriggers: [],
midEventsTriggeredThisRound: 0,
midEventsDismissedThisRound: 0,
permanentAnyColorCols: funMode ? [] : [...(deckDef.startingAnyColorCols || [])],
interestCap: 5,
boonsTaken: [],
crossroads: null,
guildLevels: {
scouting: 1,
masonry: 1,
crown: 1,
vanguard: 1,
},
masterDeck: effectiveMasterDeck,
shop: null,
encounter: null,
score: 0,
mult: 1.0,
streak: 0,
candles: deckDef.candles ?? BASE_CANDLES,
maxCandles: deckDef.candles ?? BASE_CANDLES,
rewindsLeft: deckDef.rewinds ?? BASE_REWINDS,
maxRewinds: deckDef.rewinds ?? BASE_REWINDS,
stock: [],
waste: [],
freeCell: null,
freeCells: [],
roundAnyColorCols: [],
parkUnlocked: true,
foundations: [[], [], [], []],
tableau: [[], [], [], [], [], [], []],
peaks: [],
crownedPeaks: [false, false, false],
peaksCleared: 0,
pyramid: [],
clearedPyramidRows: [],
pyramidCleared: 0,
justDrewStock: false,
frostThawed: false,
wasteDrawsThisRound: 0,
movesMade: 0,
tributeReachedEmitted: false,
boardCleared: false,
boardStalled: false,
lastRoundSummary: null,
undoStack: [],
roundMistakes: [],
};
return dealRound(state, Math.max(1, Number(startRound) || 1));
}
const FUN_MODE_POOL_ROUND = {
klondike: 1,
tripeaks: 4,
pyramid: 7,
freecell: 10,
spider: 13,
yukon: 16,
};
export function createFunModeDeal(gameMode = 'klondike', seedCode = generateSeedCode()) {
const safeMode = FUN_MODE_POOL_ROUND[gameMode] ? gameMode : 'klondike';
const startRound = FUN_MODE_POOL_ROUND[safeMode];
return createNewRun('wayfarer', seedCode, 'oak', {}, safeMode, startRound, [], { funMode: true });
}
function makeRoundCard(masterCard, faceUp = false) {
return {
id: masterCard.id,
suit: masterCard.suit,
rank: masterCard.rank,
enchantment: masterCard.enchantment || null,
seal: masterCard.seal || null,
faceUp,
scoredReveal: false,
scoredFoundation: false,
scoredGilded: false,
scoredAlembic: false,
scoredCompass: false,
scoredAlchemistPact: false,
scoredParents: [],
};
}
export function getNextEncounterPreview(state) {
const encounterSeed = state.runSeedHash ?? hashString(state.seedCode || 'SOLUTIDE');
return getEncounterConfig(
(state.roundNumber || 1) + 1,
encounterSeed,
state.stakeId || 'oak',
state.forcedGameMode || null,
state.activeTrials || []
);
}
export const MAX_STREAK_MULT = 3.0;
function createEmptyScoredOnce() {
return {
clearedCols: [],
revealedCards: [],
foundationCards: [],
tableauLinks: [],
parkCards: [],
freeCellOutCards: [],
gildedCards: [],
alchemistPactCards: [],
alembicCards: [],
compassCards: [],
};
}
function ensureScoredOnce(state) {
if (!state.scoredOnce || typeof state.scoredOnce !== 'object') {
state.scoredOnce = createEmptyScoredOnce();
}
return state.scoredOnce;
}
function markScoredOnce(state, bucket, key) {
const rec = ensureScoredOnce(state);
if (!Array.isArray(rec[bucket])) rec[bucket] = [];
if (rec[bucket].includes(key)) return false;
rec[bucket].push(key);
return true;
}
export function getCandlesForAttempt(state, attemptNumber = 1) {
const deckDef = STARTER_DECKS[state?.starterDeckId] || STARTER_DECKS.wayfarer;
const stake = ROYAL_STAKES[state?.stakeId] || ROYAL_STAKES.oak;
const encounter = state?.encounter || { ante: 1 };
const candelabraLvl = Math.max(0, Math.min(4, Number(state?.chamberLevels?.sovereign_candelabra || 0)));
const candelabraCandleBonus = candelabraLvl >= 3 ? 2 : candelabraLvl >= 2 ? 1 : 0;
let candles =
(deckDef.candles ?? BASE_CANDLES) +
candelabraCandleBonus +
(state?.bonusCandles || 0) +
(hasRelic(state, 'chroniclers_quill') ? 1 : 0);
if (encounter.ante === 1 && (state?.chamberLevels?.chronomancer_hourglass || 0) >= 2) {
candles += 1;
}
if (encounter.ante >= 2 && stake.ante2CandleDelta) {
candles = Math.max(1, candles + stake.ante2CandleDelta);
}
if (encounter.bossDecree?.id === 'dimmed_wick' || encounter.peril?.id === 'short_wick') {
candles = Math.max(1, candles - 1);
}
if (hasTrial(state, 'glass_candelabra')) {
candles = 1;
}
if (encounter.gameMode === 'tripeaks') {
const triCandles = Math.max(0, candles - 3);
const retryPenalty = Math.max(0, (Number(attemptNumber) || 1) - 2);
return Math.max(0, triCandles - retryPenalty);
}
const retryPenalty = Math.max(0, (Number(attemptNumber) || 1) - 2);
return Math.max(1, candles - retryPenalty);
}
export function dealRound(prevState, roundNumber) {
const state = clone(prevState);
const deckDef = STARTER_DECKS[state.starterDeckId] || STARTER_DECKS.wayfarer;
const stake = ROYAL_STAKES[state.stakeId] || ROYAL_STAKES.oak;
const encounterSeed = state.runSeedHash ?? hashString(state.seedCode || 'SOLUTIDE');
state.runSeedHash = encounterSeed;
if (roundNumber > CAMPAIGN_FINAL_ROUND) {
state.endlessMode = true;
}
const encounter = getEncounterConfig(
roundNumber,
encounterSeed,
stake.id,
state.forcedGameMode || null,
state.activeTrials || []
);
if (state.funMode) {
encounter.peril = null;
encounter.bossDecree = null;
encounter.isBoss = false;
}
state.phase = 'playing';
state.roundNumber = roundNumber;
state.encounter = encounter;
state.gameMode = encounter.gameMode || 'klondike';
state.chapterAttempts =
prevState.roundNumber === roundNumber && prevState.chapterAttempts
? prevState.chapterAttempts
: 1;
state.chapterEntrySnapshot = {
roundNumber,
gold: state.gold,
relics: [...(state.relics || [])],
scrolls: [...(state.scrolls || [])],
masterDeck: clone(state.masterDeck || []),
guildLevels: clone(state.guildLevels || { scouting: 1, masonry: 1, crown: 1, vanguard: 1 }),
permanentAnyColorCols: [...(state.permanentAnyColorCols || [])],
bonusParkSlots: state.bonusParkSlots || 0,
bonusCandles: state.bonusCandles || 0,
bonusRewinds: state.bonusRewinds || 0,
boonsTaken: [...(state.boonsTaken || [])],
maxRelics: state.maxRelics ?? MAX_RELICS,
maxScrolls: state.maxScrolls ?? MAX_SCROLLS,
interestCap: state.interestCap ?? 5,
totalScoreAllRounds: state.totalScoreAllRounds || 0,
roundsWon: state.roundsWon || 0,
seenMidEvents: [...(state.seenMidEvents || [])],
};
const wardAlcoveLvl = Math.max(0, Math.min(2, Number(state.chamberLevels?.wardstone_alcove || 0)));
state.score =
wardAlcoveLvl > 0
? Math.round((encounter.targetScore * (wardAlcoveLvl >= 2 ? 0.1 : 0.05)) / 5) * 5
: 0;
const candelabraLvl = Math.max(0, Math.min(4, Number(state.chamberLevels?.sovereign_candelabra || 0)));
const candelabraMultBonus = candelabraLvl >= 2 ? (candelabraLvl - 1) * 0.1 : 0;
const mapTableLvl = Math.max(0, Math.min(2, Number(state.chamberLevels?.map_table || 0)));
const mapTableMultBonus = encounter.ante >= 2 && mapTableLvl > 0 ? mapTableLvl * 0.15 : 0;
const glassMultBonus = hasTrial(state, 'glass_candelabra') ? 0.5 : 0;
const deckMultBonus = Number(deckDef?.startingMultBonus || 0);
const startBaseMult =
Math.round(
((hasGuildSynergy(state, 'crown') ? 1.35 : 1.0) +
candelabraMultBonus +
mapTableMultBonus +
glassMultBonus +
deckMultBonus) *
100
) / 100;
state.baseMult = startBaseMult;
state.streakMult = 0;
state.mult = startBaseMult;
state.streak = 0;
state.streakMilestonesHit = [];
state.scoredOnce = createEmptyScoredOnce();
state.lastFoundationColor = null;
state.wayfarerPactGoldThisRound = 0;
state.roundStats = {
peakStreak: 0,
reveals: 0,
foundations: 0,
columnsCleared: 0,
};
const candles = state.funMode ? 99 : getCandlesForAttempt(state, state.chapterAttempts || 1);
state.maxCandles = candles;
state.candles = candles;
const magicCandleBonus = state.funMode
? 0
: (candelabraLvl >= 4 ? 2 : candelabraLvl >= 3 ? 1 : 0) +
(hasRelic(state, 'phoenix_taper') ? 1 : 0);
state.magicCandles = Math.min(candles, magicCandleBonus);
state.slipDrawsLeft = !state.funMode && state.gameMode === 'klondike' && getDrawCount(state) === 3 ? 2 : 0;
const booksRewindBonus =
encounter.ante >= 3 && (state.chamberLevels?.leather_books || 0) >= 2 ? 1 : 0;
const rewinds = state.funMode
? 999
: (deckDef.rewinds ?? BASE_REWINDS) +
(state.bonusRewinds || 0) +
booksRewindBonus +
(hasRelic(state, 'chronomancers_glass') ? 2 : 0) +
(hasTrial(state, 'chrono_rush') ? 3 : 0);
state.maxRewinds = rewinds;
state.rewindsLeft = rewinds;
state.crossroads = null;
state.roundBonusParkSlots = 0;
state.pendingMidEvent = null;
state.activeMidBuff = null;
state.midEventsTriggeredThisRound = 0;
state.midEventsDismissedThisRound = 0;
state.starOmenTriggerMove =
!state.funMode && roundNumber >= 2 ? 10 + Math.abs(((state.rng.seed >> 3) ^ (roundNumber * 23)) % 5) : null;
state.starOmenTriggered = false;
state.activeStarOmen = null;
const firstTrigger = 6 + (Math.abs((state.rng.seed ^ (roundNumber * 31)) % 3));
const secondTrigger = 16 + (Math.abs(((state.rng.seed >> 2) ^ (roundNumber * 17)) % 3));
state.midEventTriggers =
state.funMode || roundNumber < 2
? []
: encounter.ante >= 2 || encounter.isBoss
? [firstTrigger, secondTrigger]
: [firstTrigger];
if (
!state.funMode &&
roundNumber >= 2 &&
!state.grantedNight2Letter &&
state.starterDeckId === 'wayfarer' &&
(state.scrolls?.length || 0) < getMaxScrolls(state)
) {
state.scrolls = [...(state.scrolls || []), 'scroll_of_dawn'];
state.grantedNight2Letter = true;
}
state.freeCell = null;
state.freeCells = Array(getFreeCellCapacity(state)).fill(null);
state.roundAnyColorCols = [];
state.parkUnlocked = encounter.bossDecree?.id !== 'twin_lock';
state.foundations = [[], [], [], []];
state.tableau = [[], [], [], [], [], [], []];
state.peaks = [];
state.crownedPeaks = [false, false, false];
state.peaksCleared = 0;
state.pyramid = [];
state.clearedPyramidRows = [];
state.pyramidCleared = 0;
state.justDrewStock = false;
state.waste = [];
state.frostThawed = !(encounter.bossDecree && encounter.bossDecree.id === 'frost_tax');
state.wasteDrawsThisRound = 0;
state.movesMade = 0;
state.tributeReachedEmitted = false;
state.boardCleared = false;
state.boardStalled = false;
state.shop = null;
state.lastRoundSummary = null;
state.undoStack = [];
state.roundMistakes = [];
if (!state.funMode && roundNumber >= 4) {
const bountyPool =
state.gameMode === 'tripeaks'
? TRIPEAKS_BOUNTIES
: state.gameMode === 'pyramid'
? PYRAMID_BOUNTIES
: state.gameMode === 'freecell'
? FREECELL_BOUNTIES
: state.gameMode === 'spider'
? SPIDER_BOUNTIES
: state.gameMode === 'yukon'
? YUKON_BOUNTIES
: TAVERN_BOUNTIES;
const bountyDef = bountyPool[(roundNumber - 1 + Math.abs(state.rng.seed % bountyPool.length)) % bountyPool.length];
state.bounty = {
...bountyDef,
progress: 0,
completed: false,
};
} else {
state.bounty = null;
}
const deck = state.masterDeck.map((c) => makeRoundCard(c, false));
const funPoolRound = state.funMode ? FUN_MODE_POOL_ROUND[state.gameMode] || 1 : null;
const useCampaignPool =
!state.useRandomDeals &&
(state.funMode ||
(roundNumber >= 1 &&
roundNumber <= CAMPAIGN_FINAL_ROUND &&
!state.isPracticeRun &&
!state.variantEndless &&
!state.forcedGameMode &&
!isDailySeedCode(state.seedCode)));
if (useCampaignPool) {
const poolRound = funPoolRound || roundNumber;
const poolOffset = Math.max(0, (state.chapterAttempts || 1) - 1) + (state.strengthenPasses || 0);
const poolSeed = pickCampaignSeed(poolRound, state.seedCode, poolOffset);
if (poolSeed) {
state.campaignPoolSeed = poolSeed;
shuffleInPlace(deck, { seed: hashString(poolSeed) || 1 });
} else {
state.campaignPoolSeed = null;
shuffleInPlace(deck, state.rng);
}
} else {
state.campaignPoolSeed = null;
shuffleInPlace(deck, state.rng);
}
if (state.gameMode === 'tripeaks') {
state.peaks = [];
for (let i = 0; i < TRIPEAKS_NODE_COUNT; i++) {
const card = deck[i];
const isBaseRow = i >= 18;
card.faceUp = isBaseRow;
if (card.faceUp) {
card.scoredReveal = true;
}
state.peaks.push(card);
}
const starterWaste = deck[TRIPEAKS_NODE_COUNT];
starterWaste.faceUp = true;
starterWaste.scoredReveal = true;
if (hasRelic(state, 'fools_bells') && !starterWaste.enchantment) {
starterWaste.enchantment = 'wild';
}
state.waste = [starterWaste];
state.stock = deck.slice(TRIPEAKS_NODE_COUNT + 1);
const permAnyCount = (state.permanentAnyColorCols || []).length;
if (permAnyCount > 0) {
const basePool = state.peaks.slice(18, 28).filter((c) => c && !c.enchantment);
shuffleInPlace(basePool, state.rng);
for (let i = 0; i < Math.min(permAnyCount, basePool.length); i++) {
basePool[i].enchantment = 'wild';
}
}
if (hasRelic(state, 'cartographers_astrolabe')) {
for (const crownIdx of TRIPEAKS_PEAK_INDICES) {
if (state.peaks[crownIdx]) {
state.peaks[crownIdx].faceUp = true;
state.peaks[crownIdx].scoredReveal = true;
}
}
}
} else if (state.gameMode === 'pyramid') {
state.pyramid = [];
for (let i = 0; i < PYRAMID_NODE_COUNT; i++) {
const card = deck[i];
card.faceUp = true;
card.scoredReveal = true;
state.pyramid.push(card);
}
state.stock = deck.slice(PYRAMID_NODE_COUNT);
state.waste = [];
let wildStarts = (state.permanentAnyColorCols || []).length;
if (hasRelic(state, 'fools_bells')) wildStarts += 1;
if (hasRelic(state, 'cartographers_astrolabe')) wildStarts += 1;
if (wildStarts > 0) {
const basePool = state.pyramid.slice(21, 28).filter((c) => c && !c.enchantment);
shuffleInPlace(basePool, state.rng);
for (let i = 0; i < Math.min(wildStarts, basePool.length); i++) {
basePool[i].enchantment = 'wild';
}
}
} else if (state.gameMode === 'freecell') {
state.tableau = [[], [], [], [], [], [], [], []];
state.freeCells = [null, null, null, null];
state.freeCell = null;
state.stock = [];
state.waste = [];
for (let i = 0; i < deck.length; i++) {
const card = deck[i];
card.faceUp = true;
card.scoredReveal = true;
state.tableau[i % FREECELL_COLS].push(card);
}
if (hasRelic(state, 'cartographers_astrolabe') && state.tableau[7]?.length > 0) {
const deepCard = state.tableau[7][0];
if (!deepCard.enchantment) deepCard.enchantment = 'gilded';
}
} else if (state.gameMode === 'spider') {
state.tableau = [[], [], [], [], [], [], []];
state.spiderVaultsCompleted = 0;
state.spiderVaultColors = [];
let cursor = 0;
for (let col = 0; col < SPIDER_COLS; col++) {
for (let row = 0; row <= col; row++) {
const card = deck[cursor++];
card.faceUp = row === col;
if (card.faceUp) {
card.scoredReveal = true;
}
state.tableau[col].push(card);
}
}
state.stock = deck.slice(cursor);
state.waste = [];
if (hasRelic(state, 'fools_bells') && state.tableau[6]?.length > 0) {
const top7 = state.tableau[6][state.tableau[6].length - 1];
if (!top7.enchantment) top7.enchantment = 'wild';
}
if (hasRelic(state, 'cartographers_astrolabe') && state.tableau[6]?.length > 1) {
const deepCard = state.tableau[6][0];
deepCard.faceUp = true;
deepCard.scoredReveal = true;
}
} else if (state.gameMode === 'yukon') {
state.tableau = [[], [], [], [], [], [], []];
state.stock = [];
state.waste = [];
let cursor = 0;
for (let col = 0; col < YUKON_COLS; col++) {
const downCount = YUKON_DEAL_FACE_DOWN[col];
const upCount = YUKON_DEAL_FACE_UP[col];
for (let d = 0; d < downCount; d++) {
const card = deck[cursor++];
card.faceUp = false;
state.tableau[col].push(card);
}
for (let u = 0; u < upCount; u++) {
const card = deck[cursor++];
card.faceUp = true;
card.scoredReveal = true;
state.tableau[col].push(card);
}
}
if (hasRelic(state, 'cartographers_astrolabe') && state.tableau[6]?.length > 1) {
const deepCard = state.tableau[6][0];
deepCard.faceUp = true;
deepCard.scoredReveal = true;
}
} else {
let cursor = 0;
for (let col = 0; col < 7; col++) {
for (let row = 0; row <= col; row++) {
const card = deck[cursor++];
card.faceUp = row === col;
if (card.faceUp) {
card.scoredReveal = true;
}
state.tableau[col].push(card);
}
}
state.stock = deck.slice(cursor);
if (hasRelic(state, 'cartographers_astrolabe') && state.tableau[6]?.length > 1) {
const deepCard = state.tableau[6][0];
deepCard.faceUp = true;
deepCard.scoredReveal = true;
}
}
state.boardStalled = !hasAnyProductiveAction(state);
return {
state,
events: [{ type: 'ROUND_DEALT', roundNumber, encounter, gameMode: state.gameMode }],
};
}
const FUN_UNDO_STATIC_KEYS = ['masterDeck', 'chapterEntrySnapshot', 'encounter', 'chamberLevels', 'guildLevels'];
function pushUndoSnapshot(state) {
const snap = clone(state);
snap.undoStack = [];
if (state.funMode) {
for (const key of FUN_UNDO_STATIC_KEYS) delete snap[key];
snap.funSlimSnapshot = true;
state.undoStack.push(snap);
return;
}
state.undoStack.push(snap);
if (state.undoStack.length > 25) {
state.undoStack.shift();
}
}
export function undoLastMove(prevState) {
if (prevState.phase !== 'playing') {
return { state: prevState, events: [], rewound: false };
}
if (!prevState.undoStack.length) {
return { state: prevState, events: [], rewound: false };
}
if (!prevState.funMode && prevState.rewindsLeft <= 0) {
return {
state: prevState,
events: [{ type: 'MOVE_BLOCKED', reason: 'No Rewinds remaining this night.' }],
rewound: false,
};
}
const stackCopy = prevState.undoStack.slice();
const previous = clone(stackCopy.pop());
previous.undoStack = stackCopy;
if (previous.funSlimSnapshot) {
for (const key of FUN_UNDO_STATIC_KEYS) {
if (!(key in previous) && prevState[key] !== undefined) previous[key] = clone(prevState[key]);
}
delete previous.funSlimSnapshot;
}
previous.rewindsLeft = prevState.funMode ? 999 : Math.max(0, prevState.rewindsLeft - 1);
previous.maxRewinds = prevState.funMode ? 999 : Math.max(previous.maxRewinds || 1, prevState.maxRewinds || 1);
if (prevState.scoredOnce) {
previous.scoredOnce = clone(prevState.scoredOnce);
}
const events = [{ type: 'UNDO_PERFORMED', rewindsLeft: previous.rewindsLeft }];
if (hasRelic(previous, 'chronomancers_glass')) {
addMult(previous, events, 0.25, 'Time Rewind', 'chronomancers_glass');
}
return { state: previous, events, rewound: true };
}
function getCardColor(card) {
return SUIT_META[card.suit].color;
}
export function isColumnFrosted(state, colIndex) {
return (
state.encounter?.bossDecree?.id === 'frost_tax' &&
!state.frostThawed &&
(colIndex === 0 || colIndex === 1)
);
}
export function canMoveToFoundation(card, foundationIndex, state) {
if (!card || !card.faceUp) return false;
if (state?.gameMode === 'spider') return false;
const expectedSuit = SUITS[foundationIndex];
if (card.suit !== expectedSuit) return false;
if (state.encounter?.bossDecree?.id === 'cursed_court' && card.rank >= 11) {
const acesPlaced = state.foundations.filter((f) => f.length > 0).length;
if (acesPlaced < 2) return false;
}
const pile = state.foundations[foundationIndex];
if (pile.length === 0) return card.rank === 1;
return card.rank === pile[pile.length - 1].rank + 1;
}
export function getTableauStackRule(movingCard, targetColIndex, state, opts = {}) {
if (!movingCard || !movingCard.faceUp) return null;
const col = state.tableau[targetColIndex];
if (!col) return null;
const isKeystone = movingCard.enchantment === 'keystone';
if (opts.insertAtBase) {
if (!isKeystone || col.length === 0) return null;
return { kind: 'keystone_base', label: '⚓ TUCK TOP', color: '#c48cff', insertAtBase: true };
}
if (col.length === 0) {
if (state.gameMode === 'freecell') {
if (hasRelic(state, 'empty_throne')) {
return { kind: 'empty_throne', label: '♛ +40 THRONE', color: '#f2be5c' };
}
if (hasRelic(state, 'kings_decree') && movingCard.rank >= 11) {
return { kind: 'empty_throne', label: '♛ DECREE', color: '#f2be5c' };
}
return { kind: 'standard', label: null, color: '#ffd264' };
}
if (state.gameMode === 'spider') {
if (hasRelic(state, 'kings_decree') && movingCard.rank === 13) {
return { kind: 'empty_throne', label: '♛ +90 KING', color: '#f2be5c' };
}
return { kind: 'standard', label: null, color: '#ffd264' };
}
if (movingCard.rank === 13) {
return { kind: 'standard', label: null, color: '#ffd264' };
}
if (isKeystone) {
return { kind: 'keystone', label: '⚓ ANY SLOT', color: '#c48cff' };
}
if (hasRelic(state, 'empty_throne')) {
return { kind: 'empty_throne', label: '♛ ANY→EMPTY', color: '#f2be5c' };
}
if (hasRelic(state, 'kings_decree') && movingCard.rank >= 11) {
return { kind: 'empty_throne', label: '♛ DECREE', color: '#f2be5c' };
}
return null;
}
const top = col[col.length - 1];
if (!top.faceUp) return null;
if (state.gameMode === 'spider') {
const spiderRule = getSpiderStepRule(top, movingCard, state, targetColIndex, hasRelic);
if (!spiderRule) return null;
if (spiderRule === 'same_color') {
return { kind: 'same_color', label: '✦ SILK LINK', color: '#f7c95c' };
}
if (spiderRule === 'mixed_color') {
return { kind: 'mixed_color', label: '◇ MIXED', color: '#b5b8c8' };
}
if (spiderRule === 'ouroboros') {
return { kind: 'ouroboros', label: '∞ K↔A', color: '#f5c84c' };
}
if (spiderRule === 'pendulum') {
return { kind: 'pendulum', label: '⇅ PENDULUM', color: '#4be09b' };
}
if (spiderRule === 'bridge') {
return { kind: 'bridge_of_two', label: '⌒ SKIP 1', color: '#4fd2f5' };
}
if (spiderRule === 'keystone') {
return { kind: 'keystone', label: '⚓ ANY STACK', color: '#c48cff' };
}
return { kind: 'standard', label: null, color: '#ffd264' };
}
const sameColor = getCardColor(movingCard) === getCardColor(top);
const wild = movingCard.enchantment === 'wild' || top.enchantment === 'wild';
const anyColorCol = isColumnAnyColor(state, targetColIndex);
const colorOk = !sameColor || wild || anyColorCol;
const isStandardRank = movingCard.rank === top.rank - 1;
const isPendulumCard = movingCard.enchantment === 'pendulum' || top.enchantment === 'pendulum';
const isPendulumRank =
isPendulumCard &&
(Math.abs(movingCard.rank - top.rank) === 1 ||
(movingCard.rank === 13 && top.rank === 1) ||
(movingCard.rank === 1 && top.rank === 13));
const isOuroborosRank =
hasRelic(state, 'ouroboros_signet') &&
((movingCard.rank === 13 && top.rank === 1) || (movingCard.rank === 1 && top.rank === 13));
const isBridgeRank = hasRelic(state, 'bridge_of_two') && movingCard.rank === top.rank - 2;
if (colorOk) {
if (isStandardRank) {
if (sameColor) {
return { kind: 'any_color', label: wild ? '◐ WILD' : '❖ ANY COLOR', color: '#f48bb4' };
}
return { kind: 'standard', label: null, color: '#ffd264' };
}
if (isOuroborosRank) {
return { kind: 'ouroboros', label: '∞ K↔A', color: '#f5c84c' };
}
if (isPendulumRank) {
return { kind: 'pendulum', label: '⇅ PENDULUM', color: '#4be09b' };
}
if (isBridgeRank) {
return { kind: 'bridge_of_two', label: '⌒ SKIP 1', color: '#4fd2f5' };
}
}
if (isKeystone) {
return { kind: 'keystone', label: '⚓ ANY STACK', color: '#c48cff' };
}
return null;
}
export function canTuckAtTableauBase(movingCards, targetColIndex, state) {
if (!movingCards || movingCards.length !== 1) return false;
return Boolean(getTableauStackRule(movingCards[0], targetColIndex, state, { insertAtBase: true }));
}
export function canStackOnTableau(movingCard, targetColIndex, state) {
return Boolean(getTableauStackRule(movingCard, targetColIndex, state));
}
export function canMoveToFreeCell(cards, state, slotIndex = null) {
const cap = getFreeCellCapacity(state);
if (cap <= 0 || isParkLocked(state)) return false;
if (!cards || cards.length !== 1 || !cards[0].faceUp) return false;
const cells = getFreeCells(state);
if (slotIndex !== null && slotIndex !== undefined) {
return slotIndex >= 0 && slotIndex < cap && cells[slotIndex] === null;
}
return cells.some((c) => c === null);
}
function getGuildBonus(state, guildKey) {
const lvl = state.guildLevels?.[guildKey] || 1;
return (lvl - 1) * (GUILD_UPGRADES[guildKey]?.bonusPerLevel || 0);
}
function applyScore(state, events, basePoints, label, anchorCardId, frosted = false) {
if (frosted) {
events.push({
type: 'SCORE_POP',
text: 'FROSTED (0)',
color: '#88c9e8',
cardId: anchorCardId,
});
return 0;
}
const feverActive =
state.activeMidBuff?.id === 'golden_fever' && state.activeMidBuff.remainingMoves > 0;
const effectiveBase = feverActive ? basePoints * 2 : basePoints;
const total = Math.round(effectiveBase * state.mult);
state.score += total;
events.push({
type: 'SCORE_POP',
points: total,
basePoints: effectiveBase,
mult: state.mult,
text: `+${total}`,
subtext: feverActive && label ? `${label} · 2×` : label,
color: feverActive ? '#ffbc42' : '#f7d372',
cardId: anchorCardId,
});
return total;
}
function syncMultComponents(state) {
if (typeof state.baseMult !== 'number') {
state.baseMult = Math.round((state.mult ?? 1) * 100) / 100;
state.streakMult = 0;
}
if (typeof state.streakMult !== 'number') {
state.streakMult = 0;
}
state.mult = Math.round((state.baseMult + state.streakMult) * 100) / 100;
}
function addMult(state, events, delta, reason, relicId = null, cardId = null, isStreak = false) {
syncMultComponents(state);
let actualDelta = delta;
if (isStreak) {
const prev = state.streakMult;
const next = Math.min(MAX_STREAK_MULT, Math.round((prev + delta) * 100) / 100);
actualDelta = Math.round((next - prev) * 100) / 100;
state.streakMult = next;
state.mult = Math.round((state.baseMult + state.streakMult) * 100) / 100;
if (actualDelta <= 0) return;
} else {
state.baseMult = Math.round((state.baseMult + delta) * 100) / 100;
state.mult = Math.round((state.baseMult + state.streakMult) * 100) / 100;
}
if (relicId) {
events.push({ type: 'RELIC_TRIGGER', relicId, text: `+${actualDelta.toFixed(2)}×` });
}
events.push({
type: 'MULT_UP',
delta: actualDelta,
newMult: state.mult,
reason,
cardId,
});
}
function decayStreakOnReset(state) {
syncMultComponents(state);
state.streak = 0;
if (state.streakMult > 0) {
const decayed = Math.round(state.streakMult * 0.75 * 100) / 100;
state.streakMult = decayed < 0.05 ? 0 : decayed;
state.mult = Math.round((state.baseMult + state.streakMult) * 100) / 100;
}
}
function bumpStreak(state, events, cardId) {
state.streak += 1;
if (!state.roundStats) {
state.roundStats = { peakStreak: 0, reveals: 0, foundations: 0, columnsCleared: 0 };
}
state.roundStats.peakStreak = Math.max(state.roundStats.peakStreak || 0, state.streak);
if (state.streak >= 2) {
const streakStep = state.gameMode === 'tripeaks' || state.gameMode === 'pyramid' ? 0.15 : 0.1;
addMult(state, events, streakStep, `Streak ${state.streak}`, null, cardId, true);
if (hasRelic(state, 'chroniclers_quill')) {
events.push({ type: 'RELIC_TRIGGER', relicId: 'chroniclers_quill', text: '+15' });
applyScore(state, events, 15, 'Quill Streak', cardId, false);
}
}
events.push({ type: 'STREAK_UP', streak: state.streak });
if (!Array.isArray(state.streakMilestonesHit)) state.streakMilestonesHit = [];
const milestone = STREAK_MILESTONES.find(
(m) => m.streak === state.streak && !state.streakMilestonesHit.includes(m.streak)
);
if (milestone) {
state.streakMilestonesHit.push(milestone.streak);
const goldMult = hasTrial(state, 'glass_candelabra') ? 2 : 1;
const bonusGold = milestone.gold * goldMult;
if (bonusGold > 0) {
state.gold += bonusGold;
events.push({
type: 'GOLD_GAINED',
amount: bonusGold,
cardId,
text: `+${bonusGold} Gold`,
});
}
if (milestone.mult > 0) {
addMult(state, events, milestone.mult, milestone.title, null, cardId);
}
events.push({
type: 'STREAK_MILESTONE',
streak: milestone.streak,
title: milestone.title,
gold: bonusGold,
mult: milestone.mult,
color: milestone.color,
cardId,
});
}
if (state.bounty && !state.bounty.completed && (state.bounty.id === 'streak_five' || state.bounty.id === 'streak_four')) {
advanceBounty(state, events, state.streak, true, cardId);
}
}
function advanceBounty(state, events, valueOrDelta, isAbsolute = false, anchorCardId = null) {
const b = state.bounty;
if (!b || b.completed) return;
b.progress = isAbsolute ? Math.max(b.progress, valueOrDelta) : b.progress + valueOrDelta;
if (b.progress >= b.target) {
b.progress = b.target;
b.completed = true;
const hasLedger = hasRelic(state, 'bountiful_ledger');
const goldReward = b.rewardGold * (hasLedger ? 2 : 1);
const multReward = b.rewardMult + (hasLedger ? 0.35 : 0);
state.gold += goldReward;
addMult(state, events, multReward, `Bounty: ${b.name}`, hasLedger ? 'bountiful_ledger' : null, anchorCardId);
events.push({
type: 'GOLD_GAINED',
amount: goldReward,
cardId: anchorCardId,
text: `+${goldReward} Gold`,
});
events.push({
type: 'BOUNTY_COMPLETED',
name: b.name,
goldReward,
multReward,
});
}
}
function maybeTriggerGilded(state, events, card) {
if (card.enchantment === 'gilded' && !card.scoredGilded && markScoredOnce(state, 'gildedCards', card.id)) {
card.scoredGilded = true;
state.gold += 2;
applyScore(state, events, 30, 'Gilded', card.id, false);
events.push({
type: 'GOLD_GAINED',
amount: 2,
cardId: card.id,
text: '+2 Gold',
});
}
if (
hasGuildSynergy(state, 'alchemist') &&
(card.enchantment || card.seal) &&
!card.scoredAlchemistPact &&
markScoredOnce(state, 'alchemistPactCards', card.id)
) {
card.scoredAlchemistPact = true;
addMult(state, events, 0.2, "Philosopher's Glow", null, card.id);
}
}
function maybeTriggerWayfarerPact(state, events, cardId) {
if (!hasGuildSynergy(state, 'wayfarer')) return;
const earned = state.wayfarerPactGoldThisRound || 0;
if (earned >= 4) return;
state.wayfarerPactGoldThisRound = earned + 1;
state.gold += 1;
events.push({
type: 'GOLD_GAINED',
amount: 1,
cardId,
text: '+1g Pact',
});
}
function maybeTriggerTavernBell(state, events, cardId) {
if (hasRelic(state, 'tavern_bell') && state.movesMade > 0 && state.movesMade % 5 === 0) {
events.push({ type: 'RELIC_TRIGGER', relicId: 'tavern_bell', text: 'Bell!' });
addMult(state, events, 0.2, 'Tavern Bell', null, cardId);
applyScore(state, events, 90, 'Tavern Bell', cardId, false);
}
}
function tickActiveMidBuff(state, events) {
const buff = state.activeMidBuff;
if (!buff || buff.remainingMoves <= 0) return;
buff.remainingMoves -= 1;
if (buff.remainingMoves <= 0) {
events.push({
type: 'MID_EVENT_BUFF_ENDED',
buffId: buff.id,
name: buff.name,
failed: buff.id === 'royal_wager',
});
state.activeMidBuff = null;
}
}
function maybeTriggerMidHandEvent(state, events, opts = {}) {
if (state.funMode || opts.skipMidEventTrigger || opts.isAutoComplete) return;
if (state.phase !== 'playing' || state.boardCleared || state.pendingMidEvent) return;
if (state.score >= (state.encounter?.targetScore || Infinity)) return;
const triggers = state.midEventTriggers || [];
const idx = state.midEventsTriggeredThisRound || 0;
if (idx >= triggers.length) return;
if ((state.movesMade || 0) < triggers[idx]) return;
const seen = Array.isArray(state.seenMidEvents) ? state.seenMidEvents : [];
let pool = MID_HAND_EVENT_LIST.filter((ev) => !seen.includes(ev.id));
if (pool.length === 0) {
state.seenMidEvents = [];
pool = [...MID_HAND_EVENT_LIST];
}
const chosen = pickRandom(pool, state.rng) || MID_HAND_EVENT_LIST[0];
if (!chosen) return;
state.seenMidEvents = [...(state.seenMidEvents || []), chosen.id];
state.midEventsTriggeredThisRound = idx + 1;
state.pendingMidEvent = {
id: chosen.id,
arrivedAtMove: state.movesMade,
};
events.push({
type: 'MID_EVENT_ARRIVED',
eventId: chosen.id,
name: chosen.name,
eyebrow: chosen.eyebrow,
accent: chosen.accent,
});
}
function applyStarOmenBonusesForEvents(state, events) {
const omen = state.activeStarOmen;
if (!omen || (omen.remaining || 0) <= 0 || !Array.isArray(events) || events.length === 0) return;
if (omen.kind === 'reveal_bonus') {
const reveals = events.filter((e) => e.type === 'CARD_REVEALED');
for (const ev of reveals) {
if (omen.remaining <= 0) break;
applyScore(state, events, omen.bonusPoints || 80, omen.name, ev.cardId || null, false);
omen.remaining -= 1;
}
} else if (omen.kind === 'clear_mult') {
const clears = events.filter(
(e) =>
e.type === 'FOUNDATION_ASCEND' ||
e.type === 'PEAK_CLEARED' ||
e.type === 'PYRAMID_CLEARED' ||
e.type === 'SPIDER_VAULT_CLEARED'
);
for (const ev of clears) {
if (omen.remaining <= 0) break;
const delta = omen.bonusMult || 0.15;
state.mult = Number((state.mult + delta).toFixed(2));
events.push({ type: 'MULT_UP', delta, reason: omen.name, cardId: ev.cardId || null });
omen.remaining -= 1;
}
} else if (omen.kind === 'move_bonus') {
const scoredEv = events.find((e) => e.type === 'SCORE_GAINED');
if (scoredEv && omen.remaining > 0) {
applyScore(state, events, omen.bonusPoints || 45, omen.name, scoredEv.cardId || null, false);
omen.remaining -= 1;
}
}
if (omen.remaining <= 0) {
state.activeStarOmen = null;
}
}
function maybeTriggerStarOmen(state, events, opts = {}) {
if (state.funMode || opts.skipMidEventTrigger || opts.isAutoComplete) return;
if (state.phase !== 'playing' || state.boardCleared || state.starOmenTriggered) return;
if ((state.roundNumber || 1) < 2 || !state.starOmenTriggerMove) return;
if ((state.movesMade || 0) < state.starOmenTriggerMove) return;
const chosen = pickRandom(STARLIGHT_OMENS, state.rng) || STARLIGHT_OMENS[0];
if (!chosen) return;
state.starOmenTriggered = true;
if (chosen.kind === 'instant_gift') {
const addGold = chosen.gold || 3;
const addRewind = chosen.rewinds || 1;
state.gold = (state.gold || 0) + addGold;
state.rewindsLeft = (state.rewindsLeft || 0) + addRewind;
state.maxRewinds = Math.max(state.maxRewinds || 0, state.rewindsLeft);
state.activeStarOmen = null;
events.push({ type: 'GOLD_GAINED', amount: addGold, reason: chosen.name });
} else {
state.activeStarOmen = {
id: chosen.id,
name: chosen.name,
kind: chosen.kind,
bonusPoints: chosen.bonusPoints || 0,
bonusMult: chosen.bonusMult || 0,
summary: chosen.summary,
remaining: chosen.charges || 3,
total: chosen.charges || 3,
};
}
events.push({
type: 'STAR_OMEN_RISEN',
omenId: chosen.id,
name: chosen.name,
summary: chosen.summary,
lore: chosen.lore,
remaining: chosen.charges || 0,
});
}
function checkPostMoveState(state, events, opts = {}) {
applyStarOmenBonusesForEvents(state, events);
if (!state.funMode && !state.tributeReachedEmitted && state.score >= state.encounter.targetScore) {
state.tributeReachedEmitted = true;
events.push({
type: 'TRIBUTE_REACHED',
score: state.score,
target: state.encounter.targetScore,
});
}
if (state.gameMode === 'tripeaks') {
if (getRemainingPeakCount(state.peaks) === 0 && !state.boardCleared) {
state.boardCleared = true;
const clearBonus = Math.round(400 * state.mult);
state.score += clearBonus;
events.push({ type: 'BOARD_CLEARED', bonusPoints: clearBonus });
return finishRoundVictory(state, events, true);
}
} else if (state.gameMode === 'pyramid') {
if (getRemainingPyramidCount(state.pyramid) === 0 && !state.boardCleared) {
state.boardCleared = true;
const clearBonus = Math.round(450 * state.mult);
state.score += clearBonus;
events.push({ type: 'BOARD_CLEARED', bonusPoints: clearBonus });
return finishRoundVictory(state, events, true);
}
} else {
const foundationTotal = state.foundations.reduce((sum, f) => sum + f.length, 0);
if (foundationTotal === state.masterDeck.length && !state.boardCleared) {
state.boardCleared = true;
const clearBonus = Math.round(350 * state.mult);
state.score += clearBonus;
events.push({ type: 'BOARD_CLEARED', bonusPoints: clearBonus });
return finishRoundVictory(state, events, true);
}
}
maybeTriggerMidHandEvent(state, events, opts);
maybeTriggerStarOmen(state, events, opts);
state.boardStalled = !hasAnyProductiveAction(state);
if (state.boardStalled) {
events.push({ type: 'STALEMATE_DETECTED' });
}
return { state, events };
}
function revealTopOfColumnIfNeeded(state, events, colIndex) {
const col = state.tableau[colIndex];
if (!col || col.length === 0) return false;
const top = col[col.length - 1];
if (!top.faceUp) {
top.faceUp = true;
events.push({ type: 'CARD_REVEALED', cardId: top.id, colIndex });
if (!top.scoredReveal && markScoredOnce(state, 'revealedCards', top.id)) {
top.scoredReveal = true;
const frosted = isColumnFrosted(state, colIndex);
const luteLvl = state.chamberLevels?.minstrels_lute_stand || 0;
const scopeLvl = state.chamberLevels?.brass_telescope || 0;
const luteRevealBonus =
(luteLvl >= 3 ? 20 : luteLvl >= 2 ? 10 : 0) +
(scopeLvl >= 2 ? 25 : scopeLvl >= 1 ? 12 : 0);
let pts = 25 + getGuildBonus(state, 'scouting') + luteRevealBonus;
if (hasRelic(state, 'scout_lantern') && !frosted) {
pts += 35;
addMult(state, events, 0.15, 'Scout Lantern', 'scout_lantern', top.id);
}
applyScore(state, events, pts, 'Revealed', top.id, frosted);
if (top.seal === 'crimson' && !frosted) {
const extraReps = hasRelic(state, 'double_tide_seal') ? 2 : 1;
for (let r = 0; r < extraReps; r++) {
applyScore(state, events, pts, 'Crimson Seal!', top.id, false);
}
}
bumpStreak(state, events, top.id);
if (state.roundStats) state.roundStats.reveals += 1;
maybeTriggerWayfarerPact(state, events, top.id);
if (
state.bounty &&
!state.bounty.completed &&
(state.bounty.id === 'reveal_six' || state.bounty.id === 'reveal_five')
) {
advanceBounty(state, events, 1, false, top.id);
}
}
return true;
}
return false;
}
function checkAndSweepSpiderVaults(state, events) {
if (state.gameMode !== 'spider') return 0;
let sweptCount = 0;
for (let col = 0; col < SPIDER_COLS; col++) {
let completed = findCompletedSpiderRun(state.tableau[col], state, col, hasRelic);
while (completed) {
const removed = state.tableau[col].splice(completed.startIndex, 13);
const anchorCard = removed[removed.length - 1];
const nextVaultSlot = state.foundations.findIndex((f) => f.length === 0);
if (nextVaultSlot >= 0) {
state.foundations[nextVaultSlot].push(...removed.slice().reverse());
}
state.spiderVaultsCompleted = (state.spiderVaultsCompleted || 0) + 1;
if (!Array.isArray(state.spiderVaultColors)) state.spiderVaultColors = [];
state.spiderVaultColors.push(completed.color);
sweptCount += 1;
if (state.encounter?.bossDecree?.id === 'frost_tax' && !state.frostThawed) {
state.frostThawed = true;
events.push({ type: 'FROST_THAWED', text: 'First Silk Vault completed — Frost Tax thawed!' });
}
let vaultPts = 420 + getGuildBonus(state, 'crown') * 3;
let vaultMult = 0.6;
let vaultGold = 4;
if (state.encounter?.bossDecree?.id === 'dimmed_wick') {
vaultMult += 0.35;
}
if (hasRelic(state, 'architects_compass')) {
vaultPts += 160;
vaultMult += 0.4;
vaultGold += 2;
events.push({ type: 'RELIC_TRIGGER', relicId: 'architects_compass', text: '+160 & +2g' });
}
state.gold += vaultGold;
applyScore(state, events, vaultPts, '♛ 13-Card Silk Vault!', anchorCard?.id || null, false);
addMult(state, events, vaultMult, 'Silk Vault Completed', null, anchorCard?.id || null);
events.push({
type: 'GOLD_GAINED',
amount: vaultGold,
cardId: anchorCard?.id || null,
text: `+${vaultGold} Gold`,
});
events.push({
type: 'FOUNDATION_PLAY',
cardId: anchorCard?.id || null,
suit: anchorCard?.suit || 'hearts',
rank: 13,
foundationIndex: nextVaultSlot >= 0 ? nextVaultSlot : 0,
});
events.push({
type: 'SPIDER_VAULT_CLEARED',
colIndex: col,
color: completed.color,
vaultIndex: nextVaultSlot >= 0 ? nextVaultSlot : state.spiderVaultsCompleted - 1,
cardIds: removed.map((c) => c.id),
});
if (state.roundStats) {
state.roundStats.foundations = (state.roundStats.foundations || 0) + 13;
}
if (state.bounty && !state.bounty.completed && state.bounty.id === 'ascend_eight') {
advanceBounty(state, events, 13, false, anchorCard?.id || null);
}
revealTopOfColumnIfNeeded(state, events, col);
completed = findCompletedSpiderRun(state.tableau[col], state, col, hasRelic);
}
}
return sweptCount;
}
export function isValidDraggableRun(cards, state, sourceColIndex = null) {
if (!cards || !cards.length) return false;
if (state?.gameMode === 'yukon') {
return isYukonDraggableGroup(cards);
}
if (state?.gameMode === 'spider') {
const colIdx = sourceColIndex ?? -1;
const colOverride = colIdx >= 0 && isColumnAnyColor(state, colIdx);
const hasRelicWrapped = (s, id) =>
hasRelic(s, id) || (colOverride && id === 'jesters_troupe');
return isSpiderDraggableStack(cards, 0, state, colIdx, hasRelicWrapped);
}
const anyColorCol =
sourceColIndex !== null && sourceColIndex !== undefined
? isColumnAnyColor(state, sourceColIndex)
: getAnyColorColumns(state).size > 0;
for (let i = 0; i < cards.length; i++) {
if (!cards[i].faceUp) return false;
if (i > 0) {
const upper = cards[i - 1];
const lower = cards[i];
if (lower.enchantment === 'keystone') {
continue;
}
let rankOk = lower.rank === upper.rank - 1;
const isPendulum = upper.enchantment === 'pendulum' || lower.enchantment === 'pendulum';
if (!rankOk && isPendulum) {
if (
Math.abs(lower.rank - upper.rank) === 1 ||
(lower.rank === 13 && upper.rank === 1) ||
(lower.rank === 1 && upper.rank === 13)
) {
rankOk = true;
}
}
if (!rankOk && hasRelic(state, 'bridge_of_two') && lower.rank === upper.rank - 2) {
rankOk = true;
}
if (!rankOk && hasRelic(state, 'ouroboros_signet')) {
if ((lower.rank === 13 && upper.rank === 1) || (lower.rank === 1 && upper.rank === 13)) {
rankOk = true;
}
}
if (!rankOk) return false;
const wild = upper.enchantment === 'wild' || lower.enchantment === 'wild';
if (!wild && !anyColorCol && getCardColor(lower) === getCardColor(upper)) {
return false;
}
}
}
return true;
}
function getSourceCards(state, source) {
if (source.zone === 'peak') {
if (state.gameMode !== 'tripeaks') return null;
if (!isPeakCardExposed(state.peaks, source.index)) return null;
const card = state.peaks[source.index];
if (!card || !card.faceUp) return null;
return [card];
}
if (source.zone === 'pyramid') {
if (state.gameMode !== 'pyramid') return null;
if (!isPyramidCardExposed(state.pyramid, source.index)) return null;
const card = state.pyramid[source.index];
if (!card || !card.faceUp) return null;
return [card];
}
if (source.zone === 'waste') {
if (!state.waste.length) return null;
return [state.waste[state.waste.length - 1]];
}
if (source.zone === 'freeCell') {
const cells = getFreeCells(state);
const card = cells[source.index || 0];
if (!card) return null;
return [card];
}
if (source.zone === 'foundation') {
const pile = state.foundations[source.index];
if (!pile || !pile.length) return null;
return [pile[pile.length - 1]];
}
if (source.zone === 'tableau') {
const col = state.tableau[source.index];
if (!col || source.cardIndex < 0 || source.cardIndex >= col.length) return null;
const slice = col.slice(source.cardIndex);
if (!isValidDraggableRun(slice, state, source.index)) return null;
return slice;
}
return null;
}
function removeSourceCards(state, source) {
if (source.zone === 'peak') {
const c = state.peaks[source.index];
state.peaks[source.index] = null;
return c ? [c] : [];
}
if (source.zone === 'pyramid') {
const c = state.pyramid[source.index];
state.pyramid[source.index] = null;
return c ? [c] : [];
}
if (source.zone === 'waste') return [state.waste.pop()];
if (source.zone === 'freeCell') {
const idx = source.index || 0;
const cells = getFreeCells(state);
const c = cells[idx];
setFreeCellSlot(state, idx, null);
return [c];
}
if (source.zone === 'foundation') return [state.foundations[source.index].pop()];
if (source.zone === 'tableau') return state.tableau[source.index].splice(source.cardIndex);
return [];
}
export function moveCards(prevState, source, target, opts = {}) {
if (prevState.phase !== 'playing') {
return { state: prevState, events: [], moved: false };
}
if (source.zone === target.zone && source.index === target.index) {
return { state: prevState, events: [], moved: false };
}
if (source.zone === 'tableau' && source.index === 6 && isCol7Sealed(prevState)) {
return {
state: prevState,
events: [{ type: 'MOVE_BLOCKED', reason: 'Wax-Sealed Column 7: Ascend 1 Ace to a Foundation to break the seal.' }],
moved: false,
};
}
const candidateCards = getSourceCards(prevState, source);
if (!candidateCards || !candidateCards.length) {
return { state: prevState, events: [], moved: false };
}
const leadCard = candidateCards[0];
if (prevState.gameMode === 'pyramid') {
const isParking =
target.zone === 'freeCell' &&
!getFreeCells(prevState)[target.index ?? 0] &&
canMoveToFreeCell(candidateCards, prevState, target.index ?? 0);
if (isParking) {
} else if (target.zone === 'discard') {
const soloRule = getPyramidSoloRule(leadCard, prevState);
if (!soloRule) return { state: prevState, events: [], moved: false };
return executePyramidClear(prevState, source, null, soloRule, opts);
} else if (target.zone === 'pyramid' || target.zone === 'waste' || target.zone === 'freeCell') {
const partnerCards = getSourceCards(prevState, target);
if (!partnerCards || partnerCards.length !== 1) {
return { state: prevState, events: [], moved: false };
}
const pairRule = getPyramidPairRule(leadCard, partnerCards[0], prevState);
if (!pairRule) return { state: prevState, events: [], moved: false };
return executePyramidClear(prevState, source, target, pairRule, opts);
} else {
return { state: prevState, events: [], moved: false };
}
}
if (target.zone === 'waste' && prevState.gameMode === 'tripeaks') {
if (candidateCards.length !== 1) return { state: prevState, events: [], moved: false };
if (source.zone !== 'peak' && source.zone !== 'freeCell') {
return { state: prevState, events: [], moved: false };
}
const wasteTop = prevState.waste.length ? prevState.waste[prevState.waste.length - 1] : null;
if (!getTriPeaksMatchRule(leadCard, wasteTop, prevState)) {
return { state: prevState, events: [], moved: false };
}
} else if (target.zone === 'foundation') {
if (prevState.gameMode === 'spider') {
return {
state: prevState,
events: [
{
type: 'MOVE_BLOCKED',
reason: 'Silk Vaults fill automatically when you assemble a full 13-card K→A same-color run on a column!',
},
],
moved: false,
};
}
if (candidateCards.length !== 1) return { state: prevState, events: [], moved: false };
if (!canMoveToFoundation(leadCard, target.index, prevState)) {
const silentCourtBlocked =
prevState.encounter?.bossDecree?.id === 'cursed_court' &&
leadCard.rank >= 11 &&
leadCard.suit === SUITS[target.index] &&
prevState.foundations[target.index].length === leadCard.rank - 1;
return {
state: prevState,
events: silentCourtBlocked
? [{ type: 'MOVE_BLOCKED', reason: 'The Silent Court: Place 2 Aces before ascending Face Cards.' }]
: [],
moved: false,
};
}
} else if (target.zone === 'tableau') {
if (target.insertAtBase) {
if (!canTuckAtTableauBase(candidateCards, target.index, prevState)) {
return { state: prevState, events: [], moved: false };
}
} else {
if (
prevState.gameMode === 'freecell' &&
candidateCards.length > 1 &&
!canFreeCellSupermove(candidateCards, target.index, prevState, hasRelic)
) {
const limit = getFreeCellSupermoveLimit(prevState, target.index, hasRelic);
return {
state: prevState,
events: [
{
type: 'MOVE_BLOCKED',
reason: `Supermove limit is ${limit} card${limit === 1 ? '' : 's'} — open more FreeCells or an empty Column to move ${candidateCards.length} cards at once.`,
},
],
moved: false,
};
}
if (!canStackOnTableau(leadCard, target.index, prevState)) {
return { state: prevState, events: [], moved: false };
}
}
} else if (target.zone === 'freeCell') {
if (isParkLocked(prevState)) {
return {
state: prevState,
events: [{ type: 'MOVE_BLOCKED', reason: 'The Twin Lock: Clear a column or ascend 3 cards to unlock PARK.' }],
moved: false,
};
}
if (!canMoveToFreeCell(candidateCards, prevState, target.index ?? 0)) {
return { state: prevState, events: [], moved: false };
}
} else {
return { state: prevState, events: [], moved: false };
}
const state = clone(prevState);
pushUndoSnapshot(state);
const events = [];
const scoreBeforeMove = state.score;
const wasTargetEmptyTableau =
target.zone === 'tableau' && state.tableau[target.index].length === 0;
const targetParentId =
target.zone === 'tableau'
? target.insertAtBase
? `base_${target.index}`
: wasTargetEmptyTableau
? 'empty'
: state.tableau[target.index][state.tableau[target.index].length - 1].id
: null;
const moving = removeSourceCards(state, source);
const movedLead = moving[0];
state.movesMade += 1;
events.push({
type: 'CARD_MOVED',
cardIds: moving.map((c) => c.id),
source,
target,
});
if (
source.zone === 'freeCell' &&
hasRelic(state, 'smugglers_compass') &&
!movedLead.scoredCompass &&
markScoredOnce(state, 'compassCards', movedLead.id)
) {
movedLead.scoredCompass = true;
addMult(state, events, 0.3, "Smuggler's Compass", 'smugglers_compass', movedLead.id);
applyScore(state, events, 85, 'From PARK!', movedLead.id, false);
}
if (source.zone === 'freeCell' && state.gameMode === 'freecell' && markScoredOnce(state, 'freeCellOutCards', movedLead.id)) {
if (hasRelic(state, 'smugglers_satchel')) {
addMult(state, events, 0.2, "Smuggler's Satchel", 'smugglers_satchel', movedLead.id);
applyScore(state, events, 45, 'Reserve Surge', movedLead.id, false);
} else if (hasRelic(state, 'smugglers_dish')) {
addMult(state, events, 0.15, "Smuggler's Dish", 'smugglers_dish', movedLead.id);
applyScore(state, events, 30, 'Reserve Surge', movedLead.id, false);
}
if (hasRelic(state, 'heralds_trumpet')) {
addMult(state, events, 0.2, "Herald's Trumpet", 'heralds_trumpet', movedLead.id);
applyScore(state, events, 35, 'From Reserve', movedLead.id, false);
}
}
if (target.zone === 'waste' && state.gameMode === 'tripeaks') {
state.waste.push(movedLead);
maybeTriggerGilded(state, events, movedLead);
let basePts =
45 +
getGuildBonus(state, 'masonry') +
Math.round(getGuildBonus(state, 'crown') * 0.5) +
(state.permanentAnyColorCols?.length || 0) * 15;
if (state.justDrewStock && hasRelic(state, 'heralds_trumpet')) {
basePts += 35;
addMult(state, events, 0.2, "Herald's Trumpet", 'heralds_trumpet', movedLead.id);
}
state.justDrewStock = false;
if (state.encounter?.bossDecree?.id === 'iron_tithe') {
basePts += 30;
}
if (hasRelic(state, 'royal_exchequer') && state.gold > 0) {
const bonus = state.gold * 8;
basePts += bonus;
events.push({ type: 'RELIC_TRIGGER', relicId: 'royal_exchequer', text: `+${bonus}` });
}
if (hasRelic(state, 'tallow_hoarder') && state.candles > 0) {
const bonus = state.candles * 20;
basePts += bonus;
events.push({ type: 'RELIC_TRIGGER', relicId: 'tallow_hoarder', text: `+${bonus}` });
}
if (movedLead.rank >= 11 && hasRelic(state, 'royal_menagerie')) {
basePts += 55;
addMult(state, events, 0.2, 'Royal Menagerie', 'royal_menagerie', movedLead.id);
}
if (movedLead.rank >= 11 && hasRelic(state, 'kings_decree')) {
const kdMult = movedLead.rank === 13 ? 0.45 : 0.2;
addMult(state, events, kdMult, "King's Decree", 'kings_decree', movedLead.id);
}
if (movedLead.rank >= 11 && hasGuildSynergy(state, 'crown')) {
basePts += 15;
}
if (movedLead.rank === 1 && hasRelic(state, 'sovereigns_signet')) {
state.gold += 2;
addMult(state, events, 0.35, "Sovereign's Signet", 'sovereigns_signet', movedLead.id);
events.push({ type: 'GOLD_GAINED', amount: 2, cardId: movedLead.id, text: '+2 Gold' });
}
const cardColor = getCardColor(movedLead);
if (
hasRelic(state, 'jesters_ribbon') &&
state.lastFoundationColor &&
state.lastFoundationColor === cardColor
) {
basePts += 25;
addMult(state, events, 0.15, "Jester's Ribbon", 'jesters_ribbon', movedLead.id);
}
if (
hasRelic(state, 'minstrels_lute') &&
state.lastFoundationColor &&
state.lastFoundationColor !== cardColor
) {
basePts += 55;
addMult(state, events, 0.2, "Minstrel's Lute", 'minstrels_lute', movedLead.id);
}
state.lastFoundationColor = cardColor;
if (hasRelic(state, 'crimson_chalice') && cardColor === 'red') {
basePts += 35;
addMult(state, events, 0.15, 'Crimson Chalice', 'crimson_chalice', movedLead.id);
}
if (hasRelic(state, 'iron_gauntlet') && cardColor === 'black') {
basePts += 35;
addMult(state, events, 0.15, 'Iron Gauntlet', 'iron_gauntlet', movedLead.id);
}
if (hasRelic(state, 'prismatic_prism') && movedLead.enchantment === 'wild') {
basePts += 60;
addMult(state, events, 0.25, 'Prism of Babel', 'prismatic_prism', movedLead.id);
}
if (hasRelic(state, 'alchemists_alembic') && movedLead.enchantment && !movedLead.scoredAlembic) {
movedLead.scoredAlembic = true;
basePts += 50;
addMult(state, events, 0.25, 'Alembic', 'alchemists_alembic', movedLead.id);
}
if (movedLead.enchantment === 'stained_glass') {
const hasLoupe = hasRelic(state, 'glassblowers_loupe');
basePts *= hasLoupe ? 3 : 2;
addMult(state, events, 0.35, 'Stained-Glass', hasLoupe ? 'glassblowers_loupe' : null, movedLead.id);
if (hasLoupe) {
state.gold += 3;
events.push({ type: 'GOLD_GAINED', amount: 3, cardId: movedLead.id, text: '+3 Gold' });
}
}
const chainLabel = state.streak >= 1 ? `Chain ×${state.streak + 1}` : 'Cleared';
applyScore(state, events, basePts, chainLabel, movedLead.id, false);
if (state.encounter?.bossDecree?.id === 'dimmed_wick') {
addMult(state, events, 0.15, 'Dimmed Wick', null, movedLead.id);
}
if (movedLead.seal) {
const hasDoubleTide = hasRelic(state, 'double_tide_seal');
if (hasDoubleTide) {
addMult(state, events, 0.25, 'Double-Tide Seal', 'double_tide_seal', movedLead.id);
}
if (movedLead.seal === 'crimson') {
const reps = hasDoubleTide ? 2 : 1;
for (let r = 0; r < reps; r++) {
applyScore(state, events, basePts, 'Crimson Retrigger!', movedLead.id, false);
}
} else if (movedLead.seal === 'amber') {
const goldGain = hasDoubleTide ? 6 : 3;
state.gold += goldGain;
events.push({ type: 'GOLD_GAINED', amount: goldGain, cardId: movedLead.id, text: `+${goldGain} Gold (Seal)` });
} else if (movedLead.seal === 'sapphire' && state.scrolls.length < getMaxScrolls(state)) {
const newScroll = pickRandom(SCROLL_LIST, state.rng);
if (newScroll) {
state.scrolls.push(newScroll.id);
events.push({
type: 'SCROLL_USED',
scrollId: newScroll.id,
cardId: movedLead.id,
text: `Sapphire Seal conjured ${newScroll.name}!`,
});
}
}
}
bumpStreak(state, events, movedLead.id);
if (hasGuildSynergy(state, 'vanguard')) {
bumpStreak(state, events, movedLead.id);
}
if (source.zone === 'peak') {
state.peaksCleared = (state.peaksCleared || 0) + 1;
if (state.roundStats) state.roundStats.foundations = (state.roundStats.foundations || 0) + 1;
if (state.activeMidBuff?.id === 'royal_wager') {
state.activeMidBuff.progress = (state.activeMidBuff.progress || 0) + 1;
if (state.activeMidBuff.progress >= state.activeMidBuff.target) {
const wagerGold = state.activeMidBuff.rewardGold || 6;
const wagerPts = state.activeMidBuff.rewardPoints || 240;
state.gold += wagerGold;
applyScore(state, events, wagerPts, 'Royal Wager Won!', movedLead.id, false);
events.push({ type: 'GOLD_GAINED', amount: wagerGold, cardId: movedLead.id, text: `+${wagerGold}g Wager!` });
events.push({ type: 'ROYAL_WAGER_COMPLETED', rewardGold: wagerGold, rewardPoints: wagerPts, cardId: movedLead.id });
state.activeMidBuff = null;
}
}
if (state.bounty && !state.bounty.completed && state.bounty.id === 'clear_fifteen') {
advanceBounty(state, events, 1, false, movedLead.id);
}
if (TRIPEAKS_PEAK_INDICES.includes(source.index) && !state.crownedPeaks?.[source.index]) {
if (!Array.isArray(state.crownedPeaks)) state.crownedPeaks = [false, false, false];
state.crownedPeaks[source.index] = true;
let crownGold = 2 + (state.encounter?.bossDecree?.id === 'tax_collector' ? 3 : 0);
let crownPts = 180 + getGuildBonus(state, 'vanguard');
let crownMult = 0.35;
if (hasRelic(state, 'empty_throne')) {
crownPts += 100;
crownMult += 0.2;
events.push({ type: 'RELIC_TRIGGER', relicId: 'empty_throne', text: '+100 & +0.2×' });
}
if (hasRelic(state, 'architects_compass')) {
crownPts += 160;
crownMult += 0.4;
crownGold += 2;
events.push({ type: 'RELIC_TRIGGER', relicId: 'architects_compass', text: '+160 & +2g' });
}
state.gold += crownGold;
applyScore(state, events, crownPts, 'Peak Crown!', movedLead.id, false);
addMult(state, events, crownMult, 'Summit Crown', null, movedLead.id);
events.push({ type: 'GOLD_GAINED', amount: crownGold, cardId: movedLead.id, text: `+${crownGold}g Crown!` });
events.push({
type: 'PEAK_CROWNED',
peakIndex: source.index,
cardId: movedLead.id,
bonusPoints: crownPts,
gold: crownGold,
});
if (state.roundStats) state.roundStats.columnsCleared = (state.roundStats.columnsCleared || 0) + 1;
maybeTriggerWayfarerPact(state, events, movedLead.id);
if (state.bounty && !state.bounty.completed && state.bounty.id === 'crown_two') {
advanceBounty(state, events, 1, false, movedLead.id);
}
}
const newlyExposed = getNewlyExposedParents(state.peaks, source.index);
const luteLvl = state.chamberLevels?.minstrels_lute_stand || 0;
const scopeLvl = state.chamberLevels?.brass_telescope || 0;
const luteRevealBonus =
(luteLvl >= 3 ? 20 : luteLvl >= 2 ? 10 : 0) +
(scopeLvl >= 2 ? 25 : scopeLvl >= 1 ? 12 : 0);
for (const parentIdx of newlyExposed) {
const parentCard = state.peaks[parentIdx];
if (parentCard && !parentCard.faceUp) {
parentCard.faceUp = true;
events.push({ type: 'CARD_REVEALED', cardId: parentCard.id, peakIndex: parentIdx });
if (hasRelic(state, 'midas_inkwell') && !parentCard.enchantment) {
parentCard.enchantment = 'gilded';
const master = state.masterDeck.find((c) => c.id === parentCard.id);
if (master) master.enchantment = 'gilded';
events.push({ type: 'RELIC_TRIGGER', relicId: 'midas_inkwell', text: 'Gilded!' });
events.push({ type: 'CARD_ENCHANTED', cardId: parentCard.id, enchantment: 'gilded' });
}
if (!parentCard.scoredReveal && markScoredOnce(state, 'revealedCards', parentCard.id)) {
parentCard.scoredReveal = true;
let revPts = 30 + getGuildBonus(state, 'scouting') + luteRevealBonus;
if (hasRelic(state, 'scout_lantern')) {
revPts += 35;
addMult(state, events, 0.15, 'Scout Lantern', 'scout_lantern', parentCard.id);
}
applyScore(state, events, revPts, 'Uncovered', parentCard.id, false);
if (parentCard.seal === 'crimson') {
const extraReps = hasRelic(state, 'double_tide_seal') ? 2 : 1;
for (let r = 0; r < extraReps; r++) {
applyScore(state, events, revPts, 'Crimson Seal!', parentCard.id, false);
}
}
if (state.roundStats) state.roundStats.reveals += 1;
maybeTriggerWayfarerPact(state, events, parentCard.id);
if (state.bounty && !state.bounty.completed && state.bounty.id === 'reveal_six') {
advanceBounty(state, events, 1, false, parentCard.id);
}
}
}
}
}
} else if (target.zone === 'foundation') {
state.foundations[target.index].push(movedLead);
maybeTriggerGilded(state, events, movedLead);
if (state.activeMidBuff?.id === 'royal_wager') {
state.activeMidBuff.progress = (state.activeMidBuff.progress || 0) + 1;
if (state.activeMidBuff.progress >= state.activeMidBuff.target) {
const wagerGold = state.activeMidBuff.rewardGold || 6;
const wagerPts = state.activeMidBuff.rewardPoints || 240;
state.gold += wagerGold;
applyScore(state, events, wagerPts, 'Royal Wager Won!', movedLead.id, false);
events.push({
type: 'GOLD_GAINED',
amount: wagerGold,
cardId: movedLead.id,
text: `+${wagerGold}g Wager!`,
});
events.push({
type: 'ROYAL_WAGER_COMPLETED',
rewardGold: wagerGold,
rewardPoints: wagerPts,
cardId: movedLead.id,
});
state.activeMidBuff = null;
}
}
if (
state.encounter?.bossDecree?.id === 'frost_tax' &&
!state.frostThawed &&
getCardColor(movedLead) === 'red'
) {
state.frostThawed = true;
events.push({ type: 'FROST_THAWED', text: 'Frost Thawed!', cardId: movedLead.id });
}
if (!movedLead.scoredFoundation && markScoredOnce(state, 'foundationCards', movedLead.id)) {
movedLead.scoredFoundation = true;
let basePts = 25 + movedLead.rank * 12 + getGuildBonus(state, 'crown');
if (source.zone === 'waste' && state.starterDeckId === 'merchant_draw3') {
basePts += 25;
}
if (source.zone === 'waste' && hasRelic(state, 'heralds_trumpet')) {
basePts += 35;
addMult(state, events, 0.2, "Herald's Trumpet", 'heralds_trumpet', movedLead.id);
}
if (state.encounter?.bossDecree?.id === 'iron_tithe') {
basePts += 40;
}
if (state.encounter?.bossDecree?.id === 'tax_collector') {
state.gold += 1;
events.push({
type: 'GOLD_GAINED',
amount: 1,
cardId: movedLead.id,
text: '+1g Tithe',
});
}
if (hasRelic(state, 'royal_exchequer') && state.gold > 0) {
const bonus = state.gold * 10;
basePts += bonus;
events.push({ type: 'RELIC_TRIGGER', relicId: 'royal_exchequer', text: `+${bonus}` });
}
if (hasRelic(state, 'tallow_hoarder') && state.candles > 0) {
const bonus = state.candles * 25;
basePts += bonus;
events.push({ type: 'RELIC_TRIGGER', relicId: 'tallow_hoarder', text: `+${bonus}` });
}
if (movedLead.rank >= 11 && hasRelic(state, 'royal_menagerie')) {
basePts += 65;
addMult(state, events, 0.25, 'Royal Menagerie', 'royal_menagerie', movedLead.id);
}
if (movedLead.rank >= 11 && hasGuildSynergy(state, 'crown')) {
basePts += 15;
}
if (movedLead.rank === 1 && hasRelic(state, 'sovereigns_signet')) {
state.gold += 2;
addMult(state, events, 0.4, "Sovereign's Signet", 'sovereigns_signet', movedLead.id);
events.push({
type: 'GOLD_GAINED',
amount: 2,
cardId: movedLead.id,
text: '+2 Gold',
});
}
const cardColor = getCardColor(movedLead);
if (
hasRelic(state, 'minstrels_lute') &&
state.lastFoundationColor &&
state.lastFoundationColor !== cardColor
) {
basePts += 75;
addMult(state, events, 0.25, "Minstrel's Lute", 'minstrels_lute', movedLead.id);
}
state.lastFoundationColor = cardColor;
if (movedLead.enchantment === 'stained_glass') {
const hasLoupe = hasRelic(state, 'glassblowers_loupe');
basePts *= hasLoupe ? 3 : 2;
addMult(state, events, 0.35, 'Stained-Glass', hasLoupe ? 'glassblowers_loupe' : null, movedLead.id);
if (hasLoupe) {
state.gold += 3;
events.push({ type: 'GOLD_GAINED', amount: 3, cardId: movedLead.id, text: '+3 Gold' });
}
}
if (hasRelic(state, 'crimson_chalice') && getCardColor(movedLead) === 'red') {
basePts += 45;
addMult(state, events, 0.2, 'Crimson Chalice', 'crimson_chalice', movedLead.id);
}
if (hasRelic(state, 'iron_gauntlet') && getCardColor(movedLead) === 'black') {
basePts += 45;
addMult(state, events, 0.2, 'Iron Gauntlet', 'iron_gauntlet', movedLead.id);
}
const bossMultBonus = state.encounter?.bossDecree?.id === 'dimmed_wick' ? 0.15 : 0;
applyScore(state, events, basePts, 'Ascended', movedLead.id, false);
addMult(state, events, 0.1 + bossMultBonus, 'Foundation', null, movedLead.id);
if (movedLead.seal) {
const hasDoubleTide = hasRelic(state, 'double_tide_seal');
if (hasDoubleTide) {
addMult(state, events, 0.25, 'Double-Tide Seal', 'double_tide_seal', movedLead.id);
}
if (movedLead.seal === 'crimson') {
const reps = hasDoubleTide ? 2 : 1;
for (let r = 0; r < reps; r++) {
applyScore(state, events, basePts, 'Crimson Retrigger!', movedLead.id, false);
}
} else if (movedLead.seal === 'amber') {
const goldGain = hasDoubleTide ? 6 : 3;
state.gold += goldGain;
events.push({
type: 'GOLD_GAINED',
amount: goldGain,
cardId: movedLead.id,
text: `+${goldGain} Gold (Seal)`,
});
} else if (movedLead.seal === 'sapphire') {
if (state.scrolls.length < getMaxScrolls(state)) {
const newScroll = pickRandom(SCROLL_LIST, state.rng);
if (newScroll) {
state.scrolls.push(newScroll.id);
events.push({
type: 'SCROLL_USED',
scrollId: newScroll.id,
cardId: movedLead.id,
text: `Sapphire Seal conjured ${newScroll.name}!`,
});
}
}
}
}
bumpStreak(state, events, movedLead.id);
if (hasGuildSynergy(state, 'vanguard')) {
bumpStreak(state, events, movedLead.id);
}
if (state.roundStats) state.roundStats.foundations += 1;
events.push({
type: 'FOUNDATION_ASCEND',
cardId: movedLead.id,
foundationIndex: target.index,
rank: movedLead.rank,
});
if (state.foundations[target.index].length === 13) {
events.push({
type: 'SUIT_COMPLETED',
cardId: movedLead.id,
foundationIndex: target.index,
suit: movedLead.suit,
});
}
if (isParkLocked(state)) {
const totalAscended = state.foundations.reduce((sum, f) => sum + f.length, 0);
if (totalAscended >= 3) {
state.parkUnlocked = true;
events.push({ type: 'PARK_UNLOCKED', text: 'The Twin Lock shattered! Brass PARK slots unlocked.' });
}
}
if (state.bounty && !state.bounty.completed) {
if (state.bounty.id === 'ascend_aces' && movedLead.rank === 1) {
advanceBounty(state, events, 1, false, movedLead.id);
} else if (state.bounty.id === 'ascend_eight') {
advanceBounty(state, events, 1, false, movedLead.id);
}
}
}
if (
hasRelic(state, 'midas_inkwell') &&
source.zone === 'tableau' &&
state.tableau[source.index].length > 0
) {
const exposed = state.tableau[source.index][state.tableau[source.index].length - 1];
if (!exposed.enchantment) {
exposed.enchantment = 'gilded';
const master = state.masterDeck.find((c) => c.id === exposed.id);
if (master) master.enchantment = 'gilded';
events.push({ type: 'RELIC_TRIGGER', relicId: 'midas_inkwell', text: 'Gilded!' });
events.push({ type: 'CARD_ENCHANTED', cardId: exposed.id, enchantment: 'gilded' });
}
}
} else if (target.zone === 'tableau') {
if (target.insertAtBase) {
state.tableau[target.index].unshift(...moving);
} else {
state.tableau[target.index].push(...moving);
}
maybeTriggerGilded(state, events, movedLead);
const frosted = isColumnFrosted(state, target.index);
const linkKey = `${movedLead.id}->${targetParentId}`;
const isFreshParent =
!movedLead.scoredParents.includes(targetParentId) &&
markScoredOnce(state, 'tableauLinks', linkKey);
if (isFreshParent) {
movedLead.scoredParents.push(targetParentId);
const fromUtility = source.zone === 'waste' || source.zone === 'freeCell';
const masonryBonus = getGuildBonus(state, 'masonry');
if (wasTargetEmptyTableau && movedLead.rank === 13 && hasRelic(state, 'kings_decree')) {
const kPts = state.gameMode === 'spider' ? 90 : 45;
const kMult = state.gameMode === 'spider' ? 0.35 : 0.5;
addMult(state, events, kMult, "King's Decree", 'kings_decree', movedLead.id);
applyScore(state, events, kPts + masonryBonus, "King's Throne", movedLead.id, frosted);
bumpStreak(state, events, movedLead.id);
} else if (wasTargetEmptyTableau && state.gameMode === 'freecell' && movedLead.rank >= 11 && hasRelic(state, 'kings_decree')) {
addMult(state, events, 0.3, "King's Decree", 'kings_decree', movedLead.id);
applyScore(state, events, 30 + masonryBonus, 'Royal Spire', movedLead.id, frosted);
bumpStreak(state, events, movedLead.id);
} else if (wasTargetEmptyTableau && state.gameMode === 'freecell' && hasRelic(state, 'empty_throne')) {
applyScore(state, events, 40 + masonryBonus, 'Empty Throne', movedLead.id, frosted);
bumpStreak(state, events, movedLead.id);
} else if (state.gameMode === 'spider' && !wasTargetEmptyTableau) {
const parentCard =
state.tableau[target.index].length > moving.length
? state.tableau[target.index][state.tableau[target.index].length - moving.length - 1]
: null;
const isSameSilk =
parentCard && isSpiderSameColorPair(parentCard, movedLead, state, target.index, hasRelic);
let pts = (isSameSilk ? 35 : 12) + masonryBonus;
if (isSameSilk && state.encounter?.bossDecree?.id === 'iron_tithe') {
pts += 25;
}
if (isSuitCursed(state, movedLead.suit)) {
pts = Math.max(1, Math.round(pts * 0.5));
}
applyScore(state, events, pts, isSameSilk ? 'Silk Link!' : 'Tucked', movedLead.id, frosted);
if (isSameSilk) {
bumpStreak(state, events, movedLead.id);
}
} else if (fromUtility || !wasTargetEmptyTableau) {
let pts = (fromUtility ? 18 : 10) + masonryBonus;
if (state.gameMode === 'yukon' && moving.length >= 2) {
pts += 10;
if (hasRelic(state, 'heralds_trumpet') && !frosted) {
pts += 35;
addMult(state, events, 0.2, "Herald's Trumpet", 'heralds_trumpet', movedLead.id);
}
}
if (source.zone === 'waste' && state.starterDeckId === 'merchant_draw3') {
pts += 25;
}
if (source.zone === 'waste' && hasRelic(state, 'heralds_trumpet') && !frosted) {
pts += 35;
addMult(state, events, 0.2, "Herald's Trumpet", 'heralds_trumpet', movedLead.id);
}
if (isSuitCursed(state, movedLead.suit)) {
pts = Math.max(1, Math.round(pts * 0.5));
}
applyScore(state, events, pts, fromUtility ? 'Played' : 'Linked', movedLead.id, frosted);
bumpStreak(state, events, movedLead.id);
}
if (hasRelic(state, 'prismatic_prism') && movedLead.enchantment === 'wild' && !frosted) {
addMult(state, events, 0.25, 'Prism of Babel', 'prismatic_prism', movedLead.id);
applyScore(state, events, 65, 'Wild Prism', movedLead.id, false);
}
if (
hasRelic(state, 'alchemists_alembic') &&
movedLead.enchantment &&
!movedLead.scoredAlembic &&
markScoredOnce(state, 'alembicCards', movedLead.id)
) {
movedLead.scoredAlembic = true;
addMult(state, events, 0.25, 'Alembic', 'alchemists_alembic', movedLead.id);
applyScore(state, events, 50, 'Alchemical Link', movedLead.id, frosted);
}
}
} else if (target.zone === 'freeCell') {
const slotIdx = target.index ?? 0;
setFreeCellSlot(state, slotIdx, movedLead);
if (hasRelic(state, 'smugglers_satchel') && markScoredOnce(state, 'parkCards', movedLead.id)) {
applyScore(state, events, 15, 'Double-Tray', movedLead.id, false);
events.push({ type: 'RELIC_TRIGGER', relicId: 'smugglers_satchel', text: '+15' });
} else if (hasRelic(state, 'smugglers_dish') && markScoredOnce(state, 'parkCards', movedLead.id)) {
events.push({ type: 'RELIC_TRIGGER', relicId: 'smugglers_dish', text: 'Parked' });
}
if (source.zone === 'peak' && state.gameMode === 'tripeaks') {
const newlyExposed = getNewlyExposedParents(state.peaks, source.index);
const luteLvl = state.chamberLevels?.minstrels_lute_stand || 0;
const scopeLvl = state.chamberLevels?.brass_telescope || 0;
const luteRevealBonus =
(luteLvl >= 3 ? 20 : luteLvl >= 2 ? 10 : 0) +
(scopeLvl >= 2 ? 25 : scopeLvl >= 1 ? 12 : 0);
for (const parentIdx of newlyExposed) {
const parentCard = state.peaks[parentIdx];
if (parentCard && !parentCard.faceUp) {
parentCard.faceUp = true;
events.push({ type: 'CARD_REVEALED', cardId: parentCard.id, peakIndex: parentIdx });
if (!parentCard.scoredReveal && markScoredOnce(state, 'revealedCards', parentCard.id)) {
parentCard.scoredReveal = true;
const revPts = 30 + getGuildBonus(state, 'scouting') + luteRevealBonus;
applyScore(state, events, revPts, 'Uncovered', parentCard.id, false);
if (state.roundStats) state.roundStats.reveals += 1;
if (state.bounty && !state.bounty.completed && state.bounty.id === 'reveal_six') {
advanceBounty(state, events, 1, false, parentCard.id);
}
}
}
}
}
}
if (source.zone === 'tableau') {
const srcCol = state.tableau[source.index];
if (
srcCol.length === 0 &&
!(source.cardIndex === 0 && target.zone === 'tableau' && wasTargetEmptyTableau) &&
markScoredOnce(state, 'clearedCols', source.index)
) {
const frosted = isColumnFrosted(state, source.index);
let clearPts = 80 + getGuildBonus(state, 'vanguard');
let clearMult = 0.25;
if (state.gameMode === 'spider' && hasRelic(state, 'empty_throne') && !frosted) {
clearPts += 75;
clearMult += 0.25;
events.push({ type: 'RELIC_TRIGGER', relicId: 'empty_throne', text: '+75 & +0.25×' });
}
if (hasRelic(state, 'architects_compass') && !frosted) {
clearPts += 160;
clearMult += 0.4;
state.gold += 2;
events.push({ type: 'RELIC_TRIGGER', relicId: 'architects_compass', text: '+160 & +2g' });
events.push({ type: 'GOLD_GAINED', amount: 2, cardId: movedLead.id, text: '+2 Gold' });
}
applyScore(state, events, clearPts, 'Column Clear!', movedLead.id, frosted);
addMult(state, events, clearMult, 'Cleared Column', null, movedLead.id);
if (state.roundStats) state.roundStats.columnsCleared += 1;
maybeTriggerWayfarerPact(state, events, movedLead.id);
if (isParkLocked(state)) {
state.parkUnlocked = true;
events.push({ type: 'PARK_UNLOCKED', text: 'The Twin Lock shattered! Brass PARK slots unlocked.' });
}
events.push({ type: 'COLUMN_CLEARED', colIndex: source.index });
if (state.bounty && !state.bounty.completed && state.bounty.id === 'clear_column') {
advanceBounty(state, events, 1, false, movedLead.id);
}
} else {
revealTopOfColumnIfNeeded(state, events, source.index);
}
}
if (state.gameMode === 'spider') {
checkAndSweepSpiderVaults(state, events);
}
if (state.activeMidBuff?.id === 'bard_encore' && state.activeMidBuff.remainingMoves > 0) {
applyScore(state, events, state.activeMidBuff.bonusPts || 35, "Bard's Encore", movedLead.id, false);
}
if ((state.gameMode === 'freecell' || state.gameMode === 'yukon') && state.score <= scoreBeforeMove) {
decayStreakOnReset(state);
}
maybeTriggerTavernBell(state, events, movedLead.id);
tickActiveMidBuff(state, events);
const finalResult = checkPostMoveState(state, events, opts);
return { ...finalResult, moved: true };
}
export function getMagicCandleCount(state) {
if (!state) return 0;
const maxMagic = Math.max(0, Number(state.magicCandles || 0));
const lit = Math.max(0, Number(state.candles || 0));
return Math.min(lit, maxMagic);
}
export function hasActiveMagicCandle(state) {
return getMagicCandleCount(state) > 0;
}
export function slipDrawOne(prevState, opts = {}) {
if (prevState.phase !== 'playing') {
return { state: prevState, events: [], acted: false };
}
if ((prevState.gameMode || 'klondike') !== 'klondike' || getDrawCount(prevState) !== 3) {
return { state: prevState, events: [], acted: false };
}
if ((prevState.slipDrawsLeft || 0) <= 0) {
return {
state: prevState,
events: [{ type: 'MOVE_BLOCKED', reason: 'No Slip-1 shifts remaining this deal.' }],
acted: false,
};
}
if (!prevState.stock.length) {
return {
state: prevState,
events: [{ type: 'MOVE_BLOCKED', reason: 'Stock pile is empty — recycle Waste first.' }],
acted: false,
};
}
const state = clone(prevState);
pushUndoSnapshot(state);
const events = [];
const scoreBeforeMove = state.score;
state.slipDrawsLeft -= 1;
const card = state.stock.pop();
card.faceUp = true;
card.scoredReveal = true;
state.waste.push(card);
state.wasteDrawsThisRound += 1;
decayStreakOnReset(state);
state.justDrewStock = true;
state.movesMade += 1;
events.push({ type: 'STOCK_DRAWN', cardIds: [card.id], isSlipDraw: true });
events.push({
type: 'SCORE_POP',
points: 0,
text: 'Slip 1',
subtext: `${state.slipDrawsLeft} left`,
color: '#9ad6ff',
cardId: card.id,
});
maybeTriggerTavernBell(state, events, card.id);
tickActiveMidBuff(state, events);
const finalResult = checkPostMoveState(state, events, opts);
return { ...finalResult, acted: true };
}
export function drawFromStock(prevState, opts = {}) {
if (prevState.phase !== 'playing') {
return { state: prevState, events: [], acted: false };
}
if (prevState.gameMode === 'freecell') {
if (prevState.funMode) {
return { state: prevState, events: [], acted: false };
}
if (prevState.candles <= 0) {
return {
state: prevState,
events: [{ type: 'MOVE_BLOCKED', reason: 'All Vigil Candles are spent. Finish the watch or End Vigil.' }],
acted: false,
};
}
const state = clone(prevState);
pushUndoSnapshot(state);
const events = [];
state.candles -= 1;
state.rewindsLeft = (state.rewindsLeft || 0) + 1;
state.maxRewinds = Math.max(state.maxRewinds || 1, state.rewindsLeft);
const arcaneCandelabra = (state.chamberLevels?.sovereign_candelabra || 0) >= 4;
addMult(state, events, 0.25, 'Candelabra Sanctuary', null);
if (arcaneCandelabra) {
addMult(state, events, 0.25, 'Arcane Candelabra', null);
}
if (hasRelic(state, 'phoenix_taper')) {
state.gold += 2;
addMult(state, events, 0.45, 'Phoenix Taper', 'phoenix_taper');
events.push({ type: 'GOLD_GAINED', amount: 2, text: '+2 Gold (Taper)' });
}
events.push({
type: 'STOCK_RECYCLED',
candlesLeft: state.candles,
arcaneBoost: arcaneCandelabra ? 0.25 : 0,
isSanctuary: true,
});
return { ...checkPostMoveState(state, events, opts), acted: true };
}
if (prevState.gameMode === 'spider') {
const state = clone(prevState);
const events = [];
if (state.stock.length > 0) {
pushUndoSnapshot(state);
const waveSize = Math.min(SPIDER_COLS, state.stock.length);
const dealtIds = [];
let sameColorHits = 0;
for (let col = 0; col < waveSize; col++) {
const card = state.stock.pop();
card.faceUp = true;
card.scoredReveal = true;
const colPile = state.tableau[col];
const prevTop = colPile.length ? colPile[colPile.length - 1] : null;
colPile.push(card);
dealtIds.push(card.id);
if (prevTop && prevTop.faceUp && getSpiderStepRule(prevTop, card, state, col, hasRelic) === 'same_color') {
sameColorHits += 1;
}
}
state.movesMade += 1;
decayStreakOnReset(state);
if (state.encounter?.bossDecree?.id === 'iron_tithe') {
state.score = Math.max(0, state.score - 15);
events.push({ type: 'SCORE_POP', points: -15, text: '-15', subtext: 'Iron Tithe', color: '#e06c64' });
}
if (hasRelic(state, 'heralds_trumpet')) {
applyScore(state, events, 35, "Herald's Wave", dealtIds[0] || null, false);
addMult(state, events, 0.2, "Herald's Trumpet", 'heralds_trumpet', dealtIds[0] || null);
} else if (sameColorHits > 0) {
applyScore(state, events, sameColorHits * 20, 'Silk Wave!', dealtIds[0] || null, false);
}
events.push({
type: 'STOCK_DRAWN',
cardIds: dealtIds,
isSpiderWave: true,
wavesLeft: getSpiderStockWavesLeft(state.stock.length),
});
checkAndSweepSpiderVaults(state, events);
tickActiveMidBuff(state, events);
return { ...checkPostMoveState(state, events, opts), acted: true };
}
if (state.funMode) {
return {
state: prevState,
events: [{ type: 'MOVE_BLOCKED', reason: 'All stock cards have been dealt.' }],
acted: false,
};
}
if (state.candles <= 0) {
return {
state: prevState,
events: [{ type: 'MOVE_BLOCKED', reason: 'Stock and Vigil Candles are spent. Finish weaving or End Vigil.' }],
acted: false,
};
}
pushUndoSnapshot(state);
state.candles -= 1;
state.rewindsLeft = (state.rewindsLeft || 0) + 1;
state.maxRewinds = Math.max(state.maxRewinds || 1, state.rewindsLeft);
const arcaneCandelabra = (state.chamberLevels?.sovereign_candelabra || 0) >= 4;
addMult(state, events, 0.35, 'Loom Sanctuary', null);
if (arcaneCandelabra) {
addMult(state, events, 0.25, 'Arcane Candelabra', null);
}
if (hasRelic(state, 'phoenix_taper')) {
state.gold += 2;
addMult(state, events, 0.45, 'Phoenix Taper', 'phoenix_taper');
events.push({ type: 'GOLD_GAINED', amount: 2, text: '+2 Gold (Taper)' });
}
const wasMagicFlame = state.candles < (state.magicCandles || 0);
const revealed = revealHiddenTableauCards(state, events, 2);
const wildCount = revealed.length > 0 ? 1 : 2;
enchantRandomFaceUpCards(state, events, 'wild', wildCount);
const anyCols = getAnyColorColumns(state);
if (!Array.isArray(state.roundAnyColorCols)) state.roundAnyColorCols = [];
const colsToBind = wasMagicFlame ? SPIDER_COLS : 2;
let boundCount = 0;
for (let c = 0; c < SPIDER_COLS && boundCount < colsToBind; c++) {
if (!anyCols.has(c)) {
state.roundAnyColorCols.push(c);
anyCols.add(c);
boundCount += 1;
}
}
if (boundCount > 0) {
events.push({
type: 'SCORE_POP',
points: 0,
text: wasMagicFlame ? 'All Looms Open' : `+${boundCount} Silk Looms`,
subtext: 'Any-Color Silk',
color: '#79c8ff',
});
}
checkAndSweepSpiderVaults(state, events);
events.push({
type: 'STOCK_RECYCLED',
candlesLeft: state.candles,
arcaneBoost: arcaneCandelabra ? 0.25 : 0,
isSanctuary: true,
isLoomSanctuary: true,
});
return { ...checkPostMoveState(state, events, opts), acted: true };
}
if (prevState.gameMode === 'yukon') {
if (prevState.funMode) {
return { state: prevState, events: [], acted: false };
}
if (prevState.candles <= 0) {
return {
state: prevState,
events: [{ type: 'MOVE_BLOCKED', reason: 'All Vigil Candles are spent. Finish the watch or End Vigil.' }],
acted: false,
};
}
const state = clone(prevState);
pushUndoSnapshot(state);
const events = [];
state.candles -= 1;
state.rewindsLeft = (state.rewindsLeft || 0) + 1;
state.maxRewinds = Math.max(state.maxRewinds || 1, state.rewindsLeft);
const arcaneCandelabra = (state.chamberLevels?.sovereign_candelabra || 0) >= 4;
addMult(state, events, 0.35, 'Vault Sanctuary', null);
if (arcaneCandelabra) {
addMult(state, events, 0.25, 'Arcane Candelabra', null);
}
if (hasRelic(state, 'phoenix_taper')) {
state.gold += 2;
addMult(state, events, 0.45, 'Phoenix Taper', 'phoenix_taper');
events.push({ type: 'GOLD_GAINED', amount: 2, text: '+2 Gold (Taper)' });
}
const revealed = revealHiddenTableauCards(state, events, 1);
if (!revealed.length) {
enchantRandomFaceUpCards(state, events, 'gilded', 1);
}
events.push({
type: 'STOCK_RECYCLED',
candlesLeft: state.candles,
arcaneBoost: arcaneCandelabra ? 0.25 : 0,
isSanctuary: true,
isVaultSanctuary: true,
});
return { ...checkPostMoveState(state, events, opts), acted: true };
}
const state = clone(prevState);
const events = [];
if (state.stock.length > 0) {
pushUndoSnapshot(state);
const drawCount = getDrawCount(state);
const actualCount = Math.min(drawCount, state.stock.length);
const drawnIds = [];
for (let i = 0; i < actualCount; i++) {
const card = state.stock.pop();
card.faceUp = true;
card.scoredReveal = true;
state.waste.push(card);
drawnIds.push(card.id);
state.wasteDrawsThisRound += 1;
if (
state.encounter?.bossDecree?.id === 'crowns_toll' &&
state.wasteDrawsThisRound % 3 === 0
) {
applyScore(state, events, 45, "Crown's Toll", card.id, false);
}
}
decayStreakOnReset(state);
state.justDrewStock = true;
state.movesMade += 1;
events.push({ type: 'STOCK_DRAWN', cardIds: drawnIds });
if (state.encounter?.bossDecree?.id === 'iron_tithe' && state.score > 0) {
const tax = Math.min(state.score, 10);
state.score -= tax;
events.push({
type: 'SCORE_POP',
points: -tax,
text: `-${tax}`,
subtext: 'Iron Tithe',
color: '#e57a68',
cardId: drawnIds[drawnIds.length - 1],
});
}
if (state.encounter?.peril?.id === 'leadened_stock' && state.score > 0) {
const wasteBeforeDraw = Math.max(0, state.waste.length - actualCount);
const levy = Math.min(state.score, Math.min(16, wasteBeforeDraw * 2));
if (levy > 0) {
state.score -= levy;
events.push({
type: 'SCORE_POP',
points: -levy,
text: `-${levy}`,
subtext: 'Leadened Stock',
color: '#e57a68',
cardId: drawnIds[drawnIds.length - 1],
});
}
}
maybeTriggerTavernBell(state, events, drawnIds[drawnIds.length - 1]);
tickActiveMidBuff(state, events);
const finalResult = checkPostMoveState(state, events, opts);
return { ...finalResult, acted: true };
}
const canRecycleWaste =
state.gameMode === 'tripeaks' ? state.waste.length > 1 : state.waste.length > 0;
if (canRecycleWaste) {
if (!state.funMode && state.candles <= 0) {
events.push({
type: 'MOVE_BLOCKED',
reason: 'All Vigil Candles are spent. Play remaining cards, use a Letter, or End Vigil.',
});
return { state: prevState, events, acted: false };
}
pushUndoSnapshot(state);
if (!state.funMode) {
state.candles -= 1;
}
decayStreakOnReset(state);
if (state.gameMode === 'tripeaks') {
const activeTop = state.waste.pop();
state.stock = state.waste.reverse().map((c) => ({ ...c, faceUp: false }));
state.waste = activeTop ? [activeTop] : [];
} else {
state.stock = state.waste.reverse().map((c) => ({ ...c, faceUp: false }));
state.waste = [];
}
const arcaneCandelabra = (state.chamberLevels?.sovereign_candelabra || 0) >= 4;
events.push({
type: 'STOCK_RECYCLED',
candlesLeft: state.candles,
arcaneBoost: arcaneCandelabra ? 0.25 : 0,
});
if (arcaneCandelabra) {
addMult(state, events, 0.25, 'Arcane Candelabra', null);
}
if (state.encounter?.bossDecree?.id === 'tax_collector') {
if (state.gold >= 2) {
state.gold -= 2;
events.push({ type: 'SCORE_POP', points: 0, text: '-2 Gold', subtext: 'Tax Collector', color: '#e57a68' });
} else if (state.score > 0) {
const levy = Math.round(state.score * 0.15);
state.score = Math.max(0, state.score - levy);
events.push({ type: 'SCORE_POP', points: -levy, text: `-${levy}`, subtext: 'Tax Collector', color: '#e57a68' });
}
}
if (hasRelic(state, 'phoenix_taper')) {
state.gold += 2;
addMult(state, events, 0.45, 'Phoenix Taper', 'phoenix_taper');
events.push({
type: 'GOLD_GAINED',
amount: 2,
text: '+2 Gold (Taper)',
});
}
const finalResult = checkPostMoveState(state, events);
return { ...finalResult, acted: true };
}
return { state: prevState, events: [], acted: false };
}
function findNextAutoCompleteMove(state) {
let bestSource = null;
let bestRank = 99;
let bestTarget = null;
if (state.waste.length > 0) {
const w = state.waste[state.waste.length - 1];
const fIdx = SUITS.indexOf(w.suit);
if (canMoveToFoundation(w, fIdx, state) && w.rank < bestRank) {
bestRank = w.rank;
bestSource = { zone: 'waste', index: 0, cardIndex: state.waste.length - 1 };
bestTarget = { zone: 'foundation', index: fIdx };
}
}
const freeCells = getFreeCells(state);
for (let i = 0; i < freeCells.length; i++) {
const fc = freeCells[i];
if (!fc) continue;
const fIdx = SUITS.indexOf(fc.suit);
if (canMoveToFoundation(fc, fIdx, state) && fc.rank < bestRank) {
bestRank = fc.rank;
bestSource = { zone: 'freeCell', index: i };
bestTarget = { zone: 'foundation', index: fIdx };
}
}
for (let col = 0; col < 7; col++) {
if (col === 6 && isCol7Sealed(state)) continue;
const pile = state.tableau[col];
if (!pile.length) continue;
const top = pile[pile.length - 1];
const fIdx = SUITS.indexOf(top.suit);
if (canMoveToFoundation(top, fIdx, state) && top.rank < bestRank) {
bestRank = top.rank;
bestSource = { zone: 'tableau', index: col, cardIndex: pile.length - 1 };
bestTarget = { zone: 'foundation', index: fIdx };
}
}
if (bestSource) {
return { kind: 'move', source: bestSource, target: bestTarget };
}
const hasStockTax =
state.encounter?.bossDecree?.id === 'iron_tithe' ||
state.encounter?.peril?.id === 'leadened_stock';
if (state.stock.length > 0 && getDrawCount(state) === 1 && !hasStockTax) {
return { kind: 'stock' };
}
return null;
}
function executePyramidClear(prevState, source, partnerTarget, rule, opts = {}) {
const state = clone(prevState);
pushUndoSnapshot(state);
const events = [];
const scoreBeforeMove = state.score;
const movedA = removeSourceCards(state, source);
const cardA = movedA[0];
let cardB = null;
if (partnerTarget) {
const movedB = removeSourceCards(state, partnerTarget);
cardB = movedB[0] || null;
}
const clearedCards = cardB ? [cardA, cardB] : [cardA];
state.movesMade += 1;
state.justDrewStock = false;
const isSolo = !cardB;
events.push({
type: 'CARD_MOVED',
cardIds: clearedCards.map((c) => c.id),
source,
target: partnerTarget || { zone: 'discard', index: 0 },
});
events.push({
type: 'PYRAMID_CLEARED',
cardIds: clearedCards.map((c) => c.id),
isSolo,
ruleKind: rule.kind,
source,
partnerTarget,
});
for (const c of clearedCards) {
maybeTriggerGilded(state, events, c);
}
if (
(source.zone === 'freeCell' || partnerTarget?.zone === 'freeCell') &&
hasRelic(state, 'smugglers_compass')
) {
const fcCard = source.zone === 'freeCell' ? cardA : cardB;
if (fcCard && !fcCard.scoredCompass) {
fcCard.scoredCompass = true;
addMult(state, events, 0.3, "Smuggler's Compass", 'smugglers_compass', fcCard.id);
applyScore(state, events, 85, 'From PARK!', fcCard.id, false);
}
}
let basePts =
(isSolo ? 70 : 115) +
getGuildBonus(state, 'masonry') +
Math.round(getGuildBonus(state, 'crown') * 0.6) +
(state.permanentAnyColorCols?.length || 0) * 15;
if (state.encounter?.bossDecree?.id === 'iron_tithe') {
basePts += 35;
}
if (
!isSolo &&
(source.zone === 'waste' || partnerTarget?.zone === 'waste') &&
hasRelic(state, 'heralds_trumpet')
) {
basePts += 35;
addMult(state, events, 0.2, "Herald's Trumpet", 'heralds_trumpet', cardA.id);
}
if (isSolo && cardA.rank === 13 && hasRelic(state, 'kings_decree')) {
basePts += 60;
addMult(state, events, 0.4, "King's Decree", 'kings_decree', cardA.id);
}
if (!isSolo && hasRelic(state, 'jesters_ribbon') && getCardColor(cardA) === getCardColor(cardB)) {
basePts += 35;
addMult(state, events, 0.2, "Jester's Ribbon", 'jesters_ribbon', cardA.id);
}
if (hasRelic(state, 'royal_exchequer') && state.gold > 0) {
const bonus = state.gold * 10;
basePts += bonus;
events.push({ type: 'RELIC_TRIGGER', relicId: 'royal_exchequer', text: `+${bonus}` });
}
if (hasRelic(state, 'tallow_hoarder') && state.candles > 0) {
const bonus = state.candles * 22;
basePts += bonus;
events.push({ type: 'RELIC_TRIGGER', relicId: 'tallow_hoarder', text: `+${bonus}` });
}
for (const c of clearedCards) {
if (c.rank >= 11 && hasRelic(state, 'royal_menagerie')) {
basePts += 55;
addMult(state, events, 0.2, 'Royal Menagerie', 'royal_menagerie', c.id);
}
if (c.rank >= 11 && hasGuildSynergy(state, 'crown')) {
basePts += 15;
}
if (c.rank === 1 && hasRelic(state, 'sovereigns_signet')) {
state.gold += 2;
addMult(state, events, 0.35, "Sovereign's Signet", 'sovereigns_signet', c.id);
events.push({ type: 'GOLD_GAINED', amount: 2, cardId: c.id, text: '+2 Gold' });
}
const col = getCardColor(c);
if (hasRelic(state, 'crimson_chalice') && col === 'red') {
basePts += 35;
addMult(state, events, 0.15, 'Crimson Chalice', 'crimson_chalice', c.id);
}
if (hasRelic(state, 'iron_gauntlet') && col === 'black') {
basePts += 35;
addMult(state, events, 0.15, 'Iron Gauntlet', 'iron_gauntlet', c.id);
}
if (hasRelic(state, 'prismatic_prism') && c.enchantment === 'wild') {
basePts += 65;
addMult(state, events, 0.25, 'Prism of Babel', 'prismatic_prism', c.id);
}
if (hasRelic(state, 'alchemists_alembic') && c.enchantment && !c.scoredAlembic) {
c.scoredAlembic = true;
basePts += 50;
addMult(state, events, 0.25, 'Alembic', 'alchemists_alembic', c.id);
}
if (c.enchantment === 'stained_glass') {
const hasLoupe = hasRelic(state, 'glassblowers_loupe');
basePts *= hasLoupe ? 3 : 2;
addMult(state, events, 0.35, 'Stained-Glass', hasLoupe ? 'glassblowers_loupe' : null, c.id);
if (hasLoupe) {
state.gold += 3;
events.push({ type: 'GOLD_GAINED', amount: 3, cardId: c.id, text: '+3 Gold' });
}
}
}
const label = isSolo ? (cardA.rank === 13 ? 'King 13!' : 'Solo Clear!') : 'Pair 13!';
applyScore(state, events, basePts, label, cardA.id, false);
if (state.encounter?.bossDecree?.id === 'dimmed_wick') {
addMult(state, events, 0.15, 'Dimmed Wick', null, cardA.id);
}
for (const c of clearedCards) {
if (!c.seal) continue;
const hasDoubleTide = hasRelic(state, 'double_tide_seal');
if (hasDoubleTide) {
addMult(state, events, 0.25, 'Double-Tide Seal', 'double_tide_seal', c.id);
}
if (c.seal === 'crimson') {
const reps = hasDoubleTide ? 2 : 1;
for (let r = 0; r < reps; r++) {
applyScore(state, events, basePts, 'Crimson Retrigger!', c.id, false);
}
} else if (c.seal === 'amber') {
const goldGain = hasDoubleTide ? 6 : 3;
state.gold += goldGain;
events.push({ type: 'GOLD_GAINED', amount: goldGain, cardId: c.id, text: `+${goldGain} Gold (Seal)` });
} else if (c.seal === 'sapphire' && state.scrolls.length < getMaxScrolls(state)) {
const newScroll = pickRandom(SCROLL_LIST, state.rng);
if (newScroll) {
state.scrolls.push(newScroll.id);
events.push({
type: 'SCROLL_USED',
scrollId: newScroll.id,
cardId: c.id,
text: `Sapphire Seal conjured ${newScroll.name}!`,
});
}
}
}
if (isSolo && cardA.rank === 13 && hasRelic(state, 'midas_inkwell')) {
const exposedUnenchanted = [];
for (let i = 0; i < PYRAMID_NODE_COUNT; i++) {
if (isPyramidCardExposed(state.pyramid, i) && !state.pyramid[i].enchantment) {
exposedUnenchanted.push(state.pyramid[i]);
}
}
if (exposedUnenchanted.length) {
const targetC = pickRandom(exposedUnenchanted, state.rng) || exposedUnenchanted[0];
targetC.enchantment = 'gilded';
const master = state.masterDeck.find((m) => m.id === targetC.id);
if (master) master.enchantment = 'gilded';
events.push({ type: 'RELIC_TRIGGER', relicId: 'midas_inkwell', text: 'Gilded!' });
events.push({ type: 'CARD_ENCHANTED', cardId: targetC.id, enchantment: 'gilded' });
}
}
bumpStreak(state, events, cardA.id);
if (hasGuildSynergy(state, 'vanguard')) {
bumpStreak(state, events, cardA.id);
}
const pyrRemovedCount =
(source.zone === 'pyramid' ? 1 : 0) + (partnerTarget?.zone === 'pyramid' ? 1 : 0);
state.pyramidCleared = (state.pyramidCleared || 0) + pyrRemovedCount;
if (state.roundStats) {
state.roundStats.foundations = (state.roundStats.foundations || 0) + clearedCards.length;
}
if (state.activeMidBuff?.id === 'royal_wager' && pyrRemovedCount > 0) {
state.activeMidBuff.progress = (state.activeMidBuff.progress || 0) + pyrRemovedCount;
if (state.activeMidBuff.progress >= state.activeMidBuff.target) {
const wagerGold = state.activeMidBuff.rewardGold || 6;
const wagerPts = state.activeMidBuff.rewardPoints || 240;
state.gold += wagerGold;
applyScore(state, events, wagerPts, 'Royal Wager Won!', cardA.id, false);
events.push({ type: 'GOLD_GAINED', amount: wagerGold, cardId: cardA.id, text: `+${wagerGold}g Wager!` });
events.push({ type: 'ROYAL_WAGER_COMPLETED', rewardGold: wagerGold, rewardPoints: wagerPts, cardId: cardA.id });
state.activeMidBuff = null;
}
}
if (state.bounty && !state.bounty.completed) {
if (state.bounty.id === 'pair_six' && !isSolo) {
advanceBounty(state, events, 1, false, cardA.id);
} else if (state.bounty.id === 'solo_kings' && isSolo && cardA.rank === 13) {
advanceBounty(state, events, 1, false, cardA.id);
}
}
if (!Array.isArray(state.clearedPyramidRows)) state.clearedPyramidRows = [];
for (let r = PYRAMID_ROWS - 1; r >= 0; r--) {
if (!state.clearedPyramidRows.includes(r) && isPyramidRowEmpty(state.pyramid, r)) {
state.clearedPyramidRows.push(r);
let rowPts = 95 + getGuildBonus(state, 'vanguard');
let rowMult = 0.2;
let rowGold = state.encounter?.bossDecree?.id === 'tax_collector' ? 3 : r === 0 ? 3 : 1;
if (hasRelic(state, 'architects_compass')) {
rowPts += 160;
rowMult += 0.4;
rowGold += 2;
events.push({ type: 'RELIC_TRIGGER', relicId: 'architects_compass', text: '+160 & +2g' });
}
state.gold += rowGold;
applyScore(state, events, rowPts, r === 0 ? 'Apex Crown!' : `Row ${r + 1} Clear!`, cardA.id, false);
addMult(state, events, rowMult, r === 0 ? 'Apex Crown' : `Tier ${r + 1} Clear`, null, cardA.id);
events.push({ type: 'GOLD_GAINED', amount: rowGold, cardId: cardA.id, text: `+${rowGold}g Row!` });
events.push({ type: 'PYRAMID_ROW_CLEARED', rowIndex: r, bonusPoints: rowPts, gold: rowGold });
if (state.roundStats) state.roundStats.columnsCleared = (state.roundStats.columnsCleared || 0) + 1;
maybeTriggerWayfarerPact(state, events, cardA.id);
if (state.bounty && !state.bounty.completed && state.bounty.id === 'clear_two_rows') {
advanceBounty(state, events, 1, false, cardA.id);
}
}
}
if (state.gameMode === 'spider') {
checkAndSweepSpiderVaults(state, events);
}
if (state.activeMidBuff?.id === 'bard_encore' && state.activeMidBuff.remainingMoves > 0) {
applyScore(state, events, state.activeMidBuff.bonusPts || 35, "Bard's Encore", cardA.id, false);
}
maybeTriggerTavernBell(state, events, cardA.id);
tickActiveMidBuff(state, events);
const finalResult = checkPostMoveState(state, events, opts);
return { ...finalResult, moved: true };
}
export function canAutoComplete(state) {
if (!state || state.phase !== 'playing') return false;
if (state.gameMode === 'tripeaks') {
const path = findTriPeaksAutoCompletePath(state);
return Array.isArray(path) && path.length > 0;
}
if (state.gameMode === 'pyramid') {
return Boolean(findPyramidAutoCompleteStep(state, getFreeCells));
}
if (state.gameMode === 'freecell') {
return canAutoCompleteFreeCell(state, canMoveToFoundation, getFreeCells);
}
if (state.gameMode === 'spider') {
return canAutoCompleteSpider(state, hasRelic, getFreeCells);
}
if (state.gameMode === 'yukon') {
return canAutoCompleteYukon(state, canMoveToFoundation, getFreeCells);
}
for (let col = 0; col < 7; col++) {
const pile = state.tableau[col];
for (let i = 0; i < pile.length; i++) {
if (!pile[i].faceUp) return false;
}
}
const freeCells = getFreeCells(state);
const remainingCount =
state.stock.length +
state.waste.length +
freeCells.filter(Boolean).length +
state.tableau.reduce((sum, c) => sum + c.length, 0);
if (remainingCount <= 0) return false;
const simFound = state.foundations.map((f) => f.length);
const simTab = state.tableau.map((col) => col.map((c) => ({ suit: c.suit, rank: c.rank })));
const simFree = freeCells.map((c) => (c ? { suit: c.suit, rank: c.rank } : null));
const simWaste = state.waste.map((c) => ({ suit: c.suit, rank: c.rank }));
const simStock = state.stock.map((c) => ({ suit: c.suit, rank: c.rank }));
const isSilentCourt = state.encounter?.bossDecree?.id === 'cursed_court';
const hasSealedCol7 = state.encounter?.peril?.id === 'sealed_col7';
const hasStockTax =
state.encounter?.bossDecree?.id === 'iron_tithe' ||
state.encounter?.peril?.id === 'leadened_stock';
const allowStockDraw = getDrawCount(state) === 1 && !hasStockTax;
const canAscendSim = (card) => {
const fIdx = SUITS.indexOf(card.suit);
if (fIdx < 0) return false;
if (isSilentCourt && card.rank >= 11) {
const acesPlaced = simFound.filter((len) => len > 0).length;
if (acesPlaced < 2) return false;
}
return card.rank === simFound[fIdx] + 1;
};
let movedTotal = 0;
let guard = 0;
while (movedTotal < remainingCount && guard < 110) {
guard += 1;
let pick = null;
if (simWaste.length > 0) {
const w = simWaste[simWaste.length - 1];
if (canAscendSim(w)) {
pick = { zone: 'waste', idx: 0, rank: w.rank, fIdx: SUITS.indexOf(w.suit) };
}
}
for (let i = 0; i < simFree.length; i++) {
const fc = simFree[i];
if (fc && canAscendSim(fc) && (!pick || fc.rank < pick.rank)) {
pick = { zone: 'freeCell', idx: i, rank: fc.rank, fIdx: SUITS.indexOf(fc.suit) };
}
}
const col7StillSealed = hasSealedCol7 && simFound.every((len) => len === 0);
for (let col = 0; col < 7; col++) {
if (col === 6 && col7StillSealed) continue;
const pile = simTab[col];
if (!pile.length) continue;
const top = pile[pile.length - 1];
if (canAscendSim(top) && (!pick || top.rank < pick.rank)) {
pick = { zone: 'tableau', idx: col, rank: top.rank, fIdx: SUITS.indexOf(top.suit) };
}
}
if (pick) {
if (pick.zone === 'waste') simWaste.pop();
else if (pick.zone === 'freeCell') simFree[pick.idx] = null;
else simTab[pick.idx].pop();
simFound[pick.fIdx] += 1;
movedTotal += 1;
continue;
}
if (allowStockDraw && simStock.length > 0) {
simWaste.push(simStock.pop());
continue;
}
return false;
}
return movedTotal === remainingCount;
}
export function performNextAutoCompleteStep(prevState) {
if (prevState.gameMode === 'tripeaks') {
const path = findTriPeaksAutoCompletePath(prevState);
if (!path || !path.length) return { state: prevState, events: [], moved: false };
return moveCards(
prevState,
{ zone: 'peak', index: path[0] },
{ zone: 'waste', index: 0 },
{ isAutoComplete: true }
);
}
if (prevState.gameMode === 'pyramid') {
const next = findPyramidAutoCompleteStep(prevState, getFreeCells);
if (!next) return { state: prevState, events: [], moved: false };
return moveCards(prevState, next.source, next.target, { isAutoComplete: true });
}
if (prevState.gameMode === 'freecell') {
const next = findNextFreeCellAutoCompleteMove(prevState, canMoveToFoundation, getFreeCells);
if (!next) return { state: prevState, events: [], moved: false };
return moveCards(prevState, next.source, next.target, { isAutoComplete: true });
}
if (prevState.gameMode === 'spider') {
const next = findNextSpiderAutoCompleteMove(prevState, hasRelic);
if (!next) return { state: prevState, events: [], moved: false };
return moveCards(
prevState,
{ zone: 'tableau', index: next.source.col, cardIndex: next.source.cardIndex },
{ zone: 'tableau', index: next.target.col },
{ isAutoComplete: true }
);
}
if (prevState.gameMode === 'yukon') {
const next = findNextYukonAutoCompleteMove(prevState, canMoveToFoundation, getFreeCells);
if (!next) return { state: prevState, events: [], moved: false };
return moveCards(prevState, next.source, next.target, { isAutoComplete: true });
}
const next = findNextAutoCompleteMove(prevState);
if (!next) return { state: prevState, events: [], moved: false };
if (next.kind === 'stock') {
const res = drawFromStock(prevState, { isAutoComplete: true });
return { state: res.state, events: res.events, moved: res.acted };
}
return moveCards(prevState, next.source, next.target, { isAutoComplete: true });
}
export function hasAnyProductiveAction(state) {
if (state.phase !== 'playing') return true;
if (state.gameMode === 'tripeaks') {
return hasTriPeaksProductiveAction(state, getFreeCells, canMoveToFreeCell);
}
if (state.gameMode === 'pyramid') {
return hasPyramidProductiveAction(state, getFreeCells, canMoveToFreeCell);
}
if (state.gameMode === 'freecell') {
return hasFreeCellProductiveAction(state, {
getFreeCells,
canMoveToFoundation,
canStackOnTableau,
canMoveToFreeCell,
isValidDraggableRun,
hasRelic,
});
}
if (state.gameMode === 'spider') {
return hasAnySpiderProductiveAction(state, hasRelic, getFreeCells);
}
if (state.gameMode === 'yukon') {
return hasAnyYukonProductiveAction(state, {
getFreeCells,
canMoveToFoundation,
canStackOnTableau,
canMoveToFreeCell,
hasRelic,
});
}
if (state.stock.length > 0) return true;
if (state.waste.length > 0 && state.candles > 0) return true;
if (state.waste.length > 0) {
const w = state.waste[state.waste.length - 1];
if (canMoveToFoundation(w, SUITS.indexOf(w.suit), state)) return true;
for (let c = 0; c < 7; c++) {
if (canStackOnTableau(w, c, state)) return true;
}
if (canMoveToFreeCell([w], state)) return true;
}
for (const fc of getFreeCells(state)) {
if (!fc) continue;
if (canMoveToFoundation(fc, SUITS.indexOf(fc.suit), state)) return true;
for (let c = 0; c < 7; c++) {
if (canStackOnTableau(fc, c, state)) return true;
}
}
for (let col = 0; col < 7; col++) {
if (col === 6 && isCol7Sealed(state)) continue;
const pile = state.tableau[col];
if (!pile.length) continue;
const top = pile[pile.length - 1];
if (canMoveToFoundation(top, SUITS.indexOf(top.suit), state)) return true;
for (let idx = 0; idx < pile.length; idx++) {
const card = pile[idx];
if (!card.faceUp) continue;
if (!isValidDraggableRun(pile.slice(idx), state, col)) continue;
const uncoversHidden = idx > 0 && !pile[idx - 1].faceUp;
const exposesFoundationPlay =
idx > 0 &&
pile[idx - 1].faceUp &&
canMoveToFoundation(pile[idx - 1], SUITS.indexOf(pile[idx - 1].suit), state);
const isBaseOfColumn = idx === 0;
for (let targetCol = 0; targetCol < 7; targetCol++) {
if (targetCol === col) continue;
if (!canStackOnTableau(card, targetCol, state)) continue;
const targetEmpty = state.tableau[targetCol].length === 0;
if (isBaseOfColumn && targetEmpty) continue;
const parentId = targetEmpty
? 'empty'
: state.tableau[targetCol][state.tableau[targetCol].length - 1].id;
const freshLink = !card.scoredParents.includes(parentId);
if (uncoversHidden || exposesFoundationPlay || (isBaseOfColumn && !targetEmpty) || freshLink) {
return true;
}
}
}
if (canMoveToFreeCell([top], state) && pile.length > 1) {
return true;
}
}
return false;
}
export function findSmartMoveForSource(state, source) {
if (state.phase !== 'playing') return null;
if (state.gameMode === 'pyramid') {
const cards = getSourceCards(state, source);
if (!cards || cards.length !== 1) return null;
const leadCard = cards[0];
if (getPyramidSoloRule(leadCard, state)) {
return { zone: 'discard', index: 0 };
}
const allMoves = findAllPyramidLegalMoves(state, getFreeCells);
for (const m of allMoves) {
if (m.isSolo) continue;
const srcMatch =
m.source.zone === source.zone && (source.zone === 'waste' || m.source.index === source.index);
const dstMatch =
m.target.zone === source.zone && (source.zone === 'waste' || m.target.index === source.index);
if (srcMatch) return m.target;
if (dstMatch) return m.source;
}
if (source.zone !== 'freeCell' && canMoveToFreeCell(cards, state)) {
const openIdx = getFreeCells(state).findIndex((c) => c === null);
if (openIdx >= 0) return { zone: 'freeCell', index: openIdx };
}
return null;
}
if (state.gameMode === 'tripeaks') {
const cards = getSourceCards(state, source);
if (!cards || cards.length !== 1) return null;
const leadCard = cards[0];
const wasteTop = state.waste.length ? state.waste[state.waste.length - 1] : null;
if (
(source.zone === 'peak' || source.zone === 'freeCell') &&
getTriPeaksMatchRule(leadCard, wasteTop, state)
) {
return { zone: 'waste', index: 0 };
}
if (source.zone === 'peak' && canMoveToFreeCell(cards, state)) {
const openIdx = getFreeCells(state).findIndex((c) => c === null);
if (openIdx >= 0) return { zone: 'freeCell', index: openIdx };
}
return null;
}
if (source.zone === 'tableau' && source.index === 6 && isCol7Sealed(state)) return null;
const cards = getSourceCards(state, source);
if (!cards || !cards.length) return null;
const leadCard = cards[0];
if (cards.length === 1 && source.zone !== 'foundation') {
const fIdx = SUITS.indexOf(leadCard.suit);
if (fIdx >= 0 && canMoveToFoundation(leadCard, fIdx, state)) {
return { zone: 'foundation', index: fIdx };
}
}
let bestCol = null;
let bestScore = -1;
const isBaseOfTableau = source.zone === 'tableau' && source.cardIndex === 0;
const colCount = getTableauColumnCount(state);
for (let col = 0; col < colCount; col++) {
if (source.zone === 'tableau' && source.index === col) continue;
if (state.gameMode === 'freecell' && cards.length > 1 && !canFreeCellSupermove(cards, col, state, hasRelic)) {
continue;
}
const rule = getTableauStackRule(leadCard, col, state);
if (!rule) continue;
const targetEmpty = state.tableau[col].length === 0;
if (isBaseOfTableau && targetEmpty) continue;
const parentId = targetEmpty
? 'empty'
: state.tableau[col][state.tableau[col].length - 1].id;
const freshLink = !leadCard.scoredParents.includes(parentId);
const frosted = isColumnFrosted(state, col);
let score = targetEmpty
? leadCard.rank === 13 && hasRelic(state, 'kings_decree')
? 85
: rule.kind === 'keystone'
? 68
: 40
: rule.kind === 'same_color'
? 145
: rule.kind === 'mixed_color'
? 72
: rule.kind === 'keystone'
? 55
: 100;
if (freshLink) score += 25;
if (!frosted) score += 15;
score += Math.min(14, state.tableau[col].length * 2);
if (score > bestScore) {
bestScore = score;
bestCol = col;
}
}
if (bestCol !== null) {
return { zone: 'tableau', index: bestCol };
}
if (cards.length === 1 && source.zone !== 'freeCell' && canMoveToFreeCell(cards, state)) {
const openIdx = getFreeCells(state).findIndex((c) => c === null);
if (openIdx >= 0) {
return { zone: 'freeCell', index: openIdx };
}
}
return null;
}
export function findBestHintMove(state) {
if (state.phase !== 'playing') return null;
if (state.gameMode === 'tripeaks') {
return findTriPeaksBestHint(state, getFreeCells);
}
if (state.gameMode === 'pyramid') {
return findPyramidBestHint(state, getFreeCells);
}
if (state.gameMode === 'freecell') {
return findFreeCellBestHint(state, {
getFreeCells,
canMoveToFoundation,
canStackOnTableau,
canMoveToFreeCell,
isValidDraggableRun,
hasRelic,
});
}
if (state.gameMode === 'spider') {
const sh = findBestSpiderHintMove(state, hasRelic, getFreeCells);
if (!sh) return null;
if (sh.action === 'draw') {
return { kind: 'stock', priority: 20, reason: sh.label };
}
const src =
sh.source.zone === 'freeCell'
? { zone: 'freeCell', index: sh.source.slot }
: { zone: 'tableau', index: sh.source.col, cardIndex: sh.source.cardIndex };
const dst =
sh.target.zone === 'freeCell'
? { zone: 'freeCell', index: sh.target.index ?? sh.target.slot ?? 0 }
: { zone: 'tableau', index: sh.target.col };
const cardObj =
src.zone === 'freeCell'
? getFreeCells(state)[src.index]
: state.tableau[src.index]?.[src.cardIndex];
return {
kind: 'move',
priority: sh.priority || 100,
source: src,
target: dst,
cardId: cardObj?.id || null,
reason: sh.label,
};
}
if (state.gameMode === 'yukon') {
return findBestYukonHintMove(state, {
getFreeCells,
canMoveToFoundation,
canStackOnTableau,
hasRelic,
});
}
const candidates = [];
const pushMove = (priority, source, target, cardId, reason) => {
candidates.push({ kind: 'move', priority, source, target, cardId, reason });
};
if (state.waste.length > 0) {
const w = state.waste[state.waste.length - 1];
const source = { zone: 'waste', index: 0, cardIndex: state.waste.length - 1 };
const fIdx = SUITS.indexOf(w.suit);
if (canMoveToFoundation(w, fIdx, state)) {
let prio = 142 - w.rank * 3;
if (state.encounter?.bossDecree?.id === 'frost_tax' && !state.frostThawed && getCardColor(w) === 'red') {
prio += 35;
}
pushMove(prio, source, { zone: 'foundation', index: fIdx }, w.id, 'Ascend from Waste to Foundation');
}
for (let col = 0; col < 7; col++) {
if (!canStackOnTableau(w, col, state)) continue;
const targetEmpty = state.tableau[col].length === 0;
let prio = targetEmpty ? 82 : 88;
if (hasRelic(state, 'heralds_trumpet')) prio += 12;
if (!isColumnFrosted(state, col)) prio += 4;
pushMove(prio, source, { zone: 'tableau', index: col }, w.id, 'Play Waste card onto Tableau');
}
}
const freeCells = getFreeCells(state);
for (let i = 0; i < freeCells.length; i++) {
const fc = freeCells[i];
if (!fc) continue;
const source = { zone: 'freeCell', index: i, cardIndex: 0 };
const fIdx = SUITS.indexOf(fc.suit);
if (canMoveToFoundation(fc, fIdx, state)) {
let prio = 144 - fc.rank * 3;
if (hasRelic(state, 'smugglers_compass')) prio += 14;
pushMove(prio, source, { zone: 'foundation', index: fIdx }, fc.id, 'Ascend from PARK to Foundation');
}
for (let col = 0; col < 7; col++) {
if (!canStackOnTableau(fc, col, state)) continue;
let prio = state.tableau[col].length === 0 ? 76 : 86;
if (hasRelic(state, 'smugglers_compass')) prio += 14;
pushMove(prio, source, { zone: 'tableau', index: col }, fc.id, 'Play PARK card onto Tableau');
}
}
for (let col = 0; col < 7; col++) {
if (col === 6 && isCol7Sealed(state)) continue;
const pile = state.tableau[col];
if (!pile.length) continue;
const top = pile[pile.length - 1];
const fIdx = SUITS.indexOf(top.suit);
if (canMoveToFoundation(top, fIdx, state)) {
let prio = 140 - top.rank * 3;
if (pile.length > 1 && !pile[pile.length - 2].faceUp) prio += 16;
if (state.encounter?.bossDecree?.id === 'frost_tax' && !state.frostThawed && getCardColor(top) === 'red') {
prio += 35;
}
pushMove(
prio,
{ zone: 'tableau', index: col, cardIndex: pile.length - 1 },
{ zone: 'foundation', index: fIdx },
top.id,
'Ascend card to Foundation'
);
}
const hiddenCount = pile.filter((c) => !c.faceUp).length;
for (let idx = 0; idx < pile.length; idx++) {
const card = pile[idx];
if (!card.faceUp) continue;
if (!isValidDraggableRun(pile.slice(idx), state, col)) continue;
const uncoversHidden = idx > 0 && !pile[idx - 1].faceUp;
const exposesFoundation =
idx > 0 &&
pile[idx - 1].faceUp &&
canMoveToFoundation(pile[idx - 1], SUITS.indexOf(pile[idx - 1].suit), state);
const isBaseOfCol = idx === 0;
for (let targetCol = 0; targetCol < 7; targetCol++) {
if (targetCol === col) continue;
if (!canStackOnTableau(card, targetCol, state)) continue;
const targetEmpty = state.tableau[targetCol].length === 0;
if (isBaseOfCol && targetEmpty) continue;
const parentId = targetEmpty
? 'empty'
: state.tableau[targetCol][state.tableau[targetCol].length - 1].id;
const freshLink = !card.scoredParents.includes(parentId);
let prio = 0;
let reason = 'Build tableau sequence';
if (uncoversHidden) {
prio = 115 + hiddenCount * 4;
reason = 'Uncover face-down card';
} else if (exposesFoundation) {
prio = 108;
reason = 'Expose card for Foundation';
} else if (isBaseOfCol && !targetEmpty) {
prio = 96;
reason = 'Clear tableau column';
} else if (freshLink && (isBaseOfCol || (targetEmpty && card.rank === 13 && hasRelic(state, 'kings_decree')))) {
prio = 70;
reason = "Move King for King's Decree";
} else if (freshLink && !targetEmpty) {
prio = 52;
reason = 'Link tableau cards';
}
if (prio > 0) {
if (!isColumnFrosted(state, targetCol)) prio += 3;
pushMove(
prio,
{ zone: 'tableau', index: col, cardIndex: idx },
{ zone: 'tableau', index: targetCol },
card.id,
reason
);
}
}
}
if (canMoveToFreeCell([top], state) && pile.length > 1) {
const openIdx = getFreeCells(state).findIndex((c) => c === null);
const below = pile[pile.length - 2];
if (openIdx >= 0 && !below.faceUp) {
pushMove(
78,
{ zone: 'tableau', index: col, cardIndex: pile.length - 1 },
{ zone: 'freeCell', index: openIdx },
top.id,
'PARK card to uncover hidden card'
);
} else if (openIdx >= 0 && canMoveToFoundation(below, SUITS.indexOf(below.suit), state)) {
pushMove(
74,
{ zone: 'tableau', index: col, cardIndex: pile.length - 1 },
{ zone: 'freeCell', index: openIdx },
top.id,
'PARK card to expose Foundation play'
);
}
}
}
candidates.sort((a, b) => b.priority - a.priority);
if (candidates.length > 0 && candidates[0].priority >= 60) {
return candidates[0];
}
if (state.stock.length > 0) {
return { kind: 'stock', reason: 'Draw from Stock' };
}
if (state.waste.length > 0 && state.candles > 0) {
return { kind: 'stock', reason: 'Redraw Stock (1 Candle)' };
}
return candidates[0] || null;
}
export function useScroll(prevState, scrollSlotIndex, targetInfo = null) {
if (prevState.phase !== 'playing') return { state: prevState, events: [], used: false };
const scrollId = prevState.scrolls[scrollSlotIndex];
if (!scrollId) return { state: prevState, events: [], used: false };
const state = clone(prevState);
pushUndoSnapshot(state);
const events = [];
const scoreBeforeMove = state.score;
if (scrollId === 'royal_pardon') {
state.scrolls.splice(scrollSlotIndex, 1);
state.candles += 1;
state.maxCandles = Math.max(state.maxCandles, state.candles);
addMult(state, events, 0.5, 'Royal Pardon');
events.push({ type: 'SCROLL_USED', scrollId, text: '+1 Candle & +0.5× Mult' });
return { ...checkPostMoveState(state, events), used: true };
}
if (scrollId === 'sands_of_return') {
state.scrolls.splice(scrollSlotIndex, 1);
state.rewindsLeft += 2;
state.maxRewinds = Math.max(state.maxRewinds, state.rewindsLeft);
addMult(state, events, 0.25, 'Sands of Return');
events.push({ type: 'SCROLL_USED', scrollId, text: '+2 Rewinds & +0.25× Mult' });
return { ...checkPostMoveState(state, events), used: true };
}
if (scrollId === 'scroll_of_fortune') {
state.scrolls.splice(scrollSlotIndex, 1);
if (state.gameMode === 'freecell') {
state.rewindsLeft = (state.rewindsLeft || 0) + 1;
state.maxRewinds = Math.max(state.maxRewinds || 1, state.rewindsLeft);
addMult(state, events, 0.35, 'Scroll of Fortune');
events.push({ type: 'SCROLL_USED', scrollId, text: '+1 Rewind & +0.35× Mult!' });
return { ...checkPostMoveState(state, events), used: true };
}
if (state.gameMode === 'spider') {
if (state.stock.length > 1) {
shuffleInPlace(state.stock, state.rng);
}
state.rewindsLeft = (state.rewindsLeft || 0) + 1;
state.maxRewinds = Math.max(state.maxRewinds || 1, state.rewindsLeft);
addMult(state, events, 0.35, 'Scroll of Fortune');
events.push({ type: 'SCROLL_USED', scrollId, text: 'Shuffled Stock Waves, +1 Rewind & +0.35× Mult!' });
return { ...checkPostMoveState(state, events), used: true };
}
if (state.gameMode === 'yukon') {
state.rewindsLeft = (state.rewindsLeft || 0) + 1;
state.maxRewinds = Math.max(state.maxRewinds || 1, state.rewindsLeft);
addMult(state, events, 0.35, 'Scroll of Fortune');
revealHiddenTableauCards(state, events, 1);
events.push({ type: 'SCROLL_USED', scrollId, text: 'Vault Fortune: +1 Rewind, +0.35× Mult & 1 card illuminated!' });
return { ...checkPostMoveState(state, events), used: true };
}
if (state.gameMode === 'tripeaks') {
const activeTop = state.waste.length ? state.waste.pop() : null;
const combined = [...state.stock, ...state.waste].map((c) => ({ ...c, faceUp: false }));
shuffleInPlace(combined, state.rng);
state.stock = combined;
state.waste = activeTop ? [activeTop] : [];
} else {
const combined = [...state.stock, ...state.waste].map((c) => ({ ...c, faceUp: false }));
shuffleInPlace(combined, state.rng);
state.stock = combined;
state.waste = [];
}
addMult(state, events, 0.3, 'Scroll of Fortune');
events.push({ type: 'SCROLL_USED', scrollId, text: 'Shuffled Stock (No Candle Lost) & +0.3× Mult' });
return { ...checkPostMoveState(state, events), used: true };
}
if (scrollId === 'scroll_of_dawn') {
if (state.gameMode === 'freecell') {
let card = null;
if (targetInfo?.zone === 'tableau') card = state.tableau[targetInfo.index]?.[targetInfo.cardIndex];
else if (targetInfo?.zone === 'freeCell') card = getFreeCells(state)[targetInfo.index || 0] || null;
if (!card) return { state: prevState, events: [], used: false };
state.scrolls.splice(scrollSlotIndex, 1);
card.enchantment = 'gilded';
const master = state.masterDeck.find((c) => c.id === card.id);
if (master) master.enchantment = 'gilded';
applyScore(state, events, 60 + getGuildBonus(state, 'scouting'), 'Scroll of Dawn', card.id, false);
events.push({ type: 'CARD_ENCHANTED', cardId: card.id, enchantment: 'gilded' });
events.push({ type: 'SCROLL_USED', scrollId, cardId: card.id, text: `Illuminated & Gilded ${formatReadableCard(card)} (+60 Base)!` });
return { ...checkPostMoveState(state, events), used: true };
}
if (state.gameMode === 'pyramid') {
if (targetInfo?.zone !== 'pyramid' || !isPyramidCardExposed(state.pyramid, targetInfo.index)) {
return { state: prevState, events: [], used: false };
}
const card = state.pyramid[targetInfo.index];
if (!card) return { state: prevState, events: [], used: false };
state.scrolls.splice(scrollSlotIndex, 1);
state.pyramid[targetInfo.index] = null;
state.pyramidCleared = (state.pyramidCleared || 0) + 1;
applyScore(state, events, 60 + getGuildBonus(state, 'scouting'), 'Scroll of Dawn', card.id, false);
events.push({ type: 'PYRAMID_CLEARED', cardIds: [card.id], isSolo: true, ruleKind: 'scroll' });
events.push({ type: 'SCROLL_USED', scrollId, cardId: card.id, text: `Illuminated & banished ${formatReadableCard(card)}!` });
return { ...checkPostMoveState(state, events), used: true };
}
let card = null;
if (targetInfo?.zone === 'tableau') {
card = state.tableau[targetInfo.index]?.[targetInfo.cardIndex];
} else if (targetInfo?.zone === 'peak' && state.gameMode === 'tripeaks') {
card = state.peaks?.[targetInfo.index] || null;
}
if (!card || card.faceUp) return { state: prevState, events: [], used: false };
state.scrolls.splice(scrollSlotIndex, 1);
card.faceUp = true;
card.scoredReveal = true;
applyScore(state, events, 60 + getGuildBonus(state, 'scouting'), 'Scroll of Dawn', card.id, false);
if (state.roundStats) state.roundStats.reveals += 1;
events.push({
type: 'CARD_REVEALED',
cardId: card.id,
colIndex: targetInfo.zone === 'tableau' ? targetInfo.index : undefined,
peakIndex: targetInfo.zone === 'peak' ? targetInfo.index : undefined,
});
events.push({ type: 'SCROLL_USED', scrollId, cardId: card.id, text: 'Illuminated!' });
if (state.bounty && !state.bounty.completed && state.bounty.id === 'reveal_six') {
advanceBounty(state, events, 1, false, card.id);
}
return { ...checkPostMoveState(state, events), used: true };
}
if (scrollId === 'scroll_of_anarchy') {
if (state.gameMode === 'pyramid') {
let card = null;
if (targetInfo?.zone === 'pyramid') card = state.pyramid?.[targetInfo.index] || null;
else if (targetInfo?.zone === 'waste' && state.waste.length) card = state.waste[state.waste.length - 1];
else if (targetInfo?.zone === 'freeCell') card = getFreeCells(state)[targetInfo.index || 0] || null;
if (!card || !card.faceUp) return { state: prevState, events: [], used: false };
state.scrolls.splice(scrollSlotIndex, 1);
card.enchantment = 'wild';
const master = state.masterDeck.find((c) => c.id === card.id);
if (master) master.enchantment = 'wild';
addMult(state, events, 0.25, "Jester's Banner", null, card.id);
events.push({ type: 'CARD_ENCHANTED', cardId: card.id, enchantment: 'wild' });
events.push({
type: 'SCROLL_USED',
scrollId,
cardId: card.id,
text: `${formatReadableCard(card)} marked Smudged Ink.`,
});
return { ...checkPostMoveState(state, events), used: true };
}
if (state.gameMode === 'tripeaks') {
const wasteTop = state.waste.length ? state.waste[state.waste.length - 1] : null;
if (!wasteTop) return { state: prevState, events: [], used: false };
state.scrolls.splice(scrollSlotIndex, 1);
wasteTop.enchantment = 'wild';
addMult(state, events, 0.25, "Jester's Banner", null, wasteTop.id);
events.push({ type: 'CARD_ENCHANTED', cardId: wasteTop.id, enchantment: 'wild' });
events.push({
type: 'SCROLL_USED',
scrollId,
cardId: wasteTop.id,
text: 'Active Waste card marked Smudged Ink.',
});
return { ...checkPostMoveState(state, events), used: true };
}
if (!targetInfo || targetInfo.zone !== 'tableau') {
return { state: prevState, events: [], used: false };
}
const colIdx = targetInfo.index;
const maxColIdx = getTableauColumnCount(state) - 1;
if (colIdx < 0 || colIdx > maxColIdx || isColumnAnyColor(state, colIdx)) {
return { state: prevState, events: [], used: false };
}
state.scrolls.splice(scrollSlotIndex, 1);
state.roundAnyColorCols = [...(state.roundAnyColorCols || []), colIdx];
addMult(state, events, 0.25, "Jester's Banner");
events.push({
type: 'SCROLL_USED',
scrollId,
text: `Column ${colIdx + 1} now allows Any-Color stacking this night.`,
});
return { ...checkPostMoveState(state, events), used: true };
}
if (
scrollId === 'alchemists_wax' ||
scrollId === 'artisans_leaf' ||
scrollId === 'scroll_of_midas' ||
scrollId === 'scroll_of_pendulum' ||
scrollId === 'scroll_of_keystone'
) {
if (!targetInfo) return { state: prevState, events: [], used: false };
let card = null;
if (targetInfo.zone === 'tableau') {
card = state.tableau[targetInfo.index]?.[targetInfo.cardIndex];
} else if (targetInfo.zone === 'peak' && state.gameMode === 'tripeaks') {
card = state.peaks?.[targetInfo.index] || null;
} else if (targetInfo.zone === 'pyramid' && state.gameMode === 'pyramid') {
card = state.pyramid?.[targetInfo.index] || null;
} else if (targetInfo.zone === 'waste' && state.waste.length) {
card = state.waste[state.waste.length - 1];
} else if (targetInfo.zone === 'freeCell') {
card = getFreeCells(state)[targetInfo.index || 0] || null;
}
if (!card || !card.faceUp) return { state: prevState, events: [], used: false };
const nextEnchant =
scrollId === 'alchemists_wax'
? 'wild'
: scrollId === 'artisans_leaf'
? 'stained_glass'
: scrollId === 'scroll_of_pendulum'
? 'pendulum'
: scrollId === 'scroll_of_keystone'
? 'keystone'
: 'gilded';
state.scrolls.splice(scrollSlotIndex, 1);
card.enchantment = nextEnchant;
const master = state.masterDeck.find((c) => c.id === card.id);
if (master) master.enchantment = nextEnchant;
if (scrollId === 'scroll_of_midas') {
state.gold += 3;
events.push({ type: 'GOLD_GAINED', amount: 3, cardId: card.id, text: '+3 Gold' });
}
events.push({ type: 'CARD_ENCHANTED', cardId: card.id, enchantment: nextEnchant });
events.push({
type: 'SCROLL_USED',
scrollId,
cardId: card.id,
text:
nextEnchant === 'wild'
? 'Smudged Ink'
: nextEnchant === 'stained_glass'
? 'Leaded-Glass'
: nextEnchant === 'pendulum'
? 'Two-Way Ink (Up or Down)'
: nextEnchant === 'keystone'
? 'Cornerstone (Top or Bottom of Any Stack)'
: 'Gilt-Inked (+3 hm)',
});
return { ...checkPostMoveState(state, events, { skipMidEventTrigger: true }), used: true };
}
return { state: prevState, events: [], used: false };
}
function enchantRandomFaceUpCards(state, events, enchantment, count = 1) {
const exposedPool = [];
const visibleFallbackPool = [];
if (state.gameMode === 'tripeaks') {
for (let i = 0; i < (state.peaks || []).length; i++) {
const card = state.peaks[i];
if (!card || !card.faceUp || card.enchantment) continue;
if (isPeakCardExposed(state.peaks, i)) exposedPool.push(card);
else visibleFallbackPool.push(card);
}
} else if (state.gameMode === 'pyramid') {
for (let i = 0; i < (state.pyramid || []).length; i++) {
const card = state.pyramid[i];
if (!card || !card.faceUp || card.enchantment) continue;
if (isPyramidCardExposed(state.pyramid, i)) exposedPool.push(card);
else visibleFallbackPool.push(card);
}
} else {
const colCount = getTableauColumnCount(state);
for (let col = 0; col < colCount; col++) {
const pile = state.tableau[col] || [];
for (let i = 0; i < pile.length; i++) {
const card = pile[i];
if (!card.faceUp || card.enchantment) continue;
if (i === pile.length - 1) exposedPool.push(card);
else visibleFallbackPool.push(card);
}
}
}
if (state.waste?.length > 0) {
const topW = state.waste[state.waste.length - 1];
if (topW && topW.faceUp && !topW.enchantment) visibleFallbackPool.push(topW);
}
for (const fc of getFreeCells(state)) {
if (fc && fc.faceUp && !fc.enchantment) exposedPool.push(fc);
}
shuffleInPlace(exposedPool, state.rng);
shuffleInPlace(visibleFallbackPool, state.rng);
const prioritized = [...exposedPool, ...visibleFallbackPool];
const badgeLabel =
enchantment === 'wild'
? '◐ WILD-BANNER!'
: enchantment === 'pendulum'
? '⇅ PENDULUM!'
: enchantment === 'keystone'
? '⚓ KEYSTONE!'
: '✦ GILDED!';
const popColor =
enchantment === 'wild'
? '#f48bb4'
: enchantment === 'pendulum'
? '#4be09b'
: enchantment === 'keystone'
? '#c48cff'
: '#ffd966';
const enchanted = [];
for (const card of prioritized.slice(0, count)) {
card.enchantment = enchantment;
const master = state.masterDeck.find((c) => c.id === card.id);
if (master) master.enchantment = enchantment;
enchanted.push(card);
events.push({ type: 'CARD_ENCHANTED', cardId: card.id, enchantment });
events.push({
type: 'SCORE_POP',
points: 0,
text: badgeLabel,
subtext: formatReadableCard(card),
color: popColor,
cardId: card.id,
});
}
if (enchanted.length < count) {
const masterPool = state.masterDeck.filter((c) => !c.enchantment);
shuffleInPlace(masterPool, state.rng);
for (const masterCard of masterPool.slice(0, count - enchanted.length)) {
masterCard.enchantment = enchantment;
const mirror = (c) => {
if (c && c.id === masterCard.id) c.enchantment = enchantment;
};
state.stock.forEach(mirror);
state.waste.forEach(mirror);
state.tableau.forEach((col) => col.forEach(mirror));
(state.peaks || []).forEach(mirror);
(state.pyramid || []).forEach(mirror);
getFreeCells(state).forEach(mirror);
enchanted.push(masterCard);
events.push({ type: 'CARD_ENCHANTED', cardId: masterCard.id, enchantment });
}
}
return enchanted;
}
function revealHiddenTableauCards(state, events, count = 1) {
if (state.gameMode === 'tripeaks') {
const hidden = [];
for (let i = (state.peaks || []).length - 1; i >= 0; i--) {
const c = state.peaks[i];
if (c && !c.faceUp) hidden.push({ idx: i, card: c });
}
if (!hidden.length) return [];
shuffleInPlace(hidden, state.rng);
const picks = hidden.slice(0, count);
const revealed = [];
const luteLvl = state.chamberLevels?.minstrels_lute_stand || 0;
const luteRevealBonus = luteLvl >= 3 ? 20 : luteLvl >= 2 ? 10 : 0;
for (const pick of picks) {
const card = pick.card;
card.faceUp = true;
events.push({ type: 'CARD_REVEALED', cardId: card.id, peakIndex: pick.idx });
if (!card.scoredReveal) {
card.scoredReveal = true;
let pts = 35 + getGuildBonus(state, 'scouting') + luteRevealBonus;
if (hasRelic(state, 'scout_lantern')) {
pts += 35;
addMult(state, events, 0.15, 'Scout Lantern', 'scout_lantern', card.id);
}
applyScore(state, events, pts, 'Scouted!', card.id, false);
if (state.roundStats) state.roundStats.reveals += 1;
if (state.bounty && !state.bounty.completed && state.bounty.id === 'reveal_six') {
advanceBounty(state, events, 1, false, card.id);
}
}
revealed.push(card);
}
return revealed;
}
const candidates = [];
for (let col = 0; col < 7; col++) {
const pile = state.tableau[col];
for (let idx = pile.length - 1; idx >= 0; idx--) {
if (!pile[idx].faceUp) {
candidates.push({ col, idx, card: pile[idx] });
}
}
}
if (candidates.length === 0) return [];
const topmost = [];
const deeper = [];
const seenCols = new Set();
for (const item of candidates) {
if (!seenCols.has(item.col)) {
seenCols.add(item.col);
topmost.push(item);
} else {
deeper.push(item);
}
}
shuffleInPlace(topmost, state.rng);
shuffleInPlace(deeper, state.rng);
const picks = [...topmost, ...deeper].slice(0, count);
const revealed = [];
for (const pick of picks) {
const card = pick.card;
card.faceUp = true;
events.push({ type: 'CARD_REVEALED', cardId: card.id, colIndex: pick.col });
if (!card.scoredReveal) {
card.scoredReveal = true;
const frosted = isColumnFrosted(state, pick.col);
const luteLvl = state.chamberLevels?.minstrels_lute_stand || 0;
const scopeLvl = state.chamberLevels?.brass_telescope || 0;
const luteRevealBonus =
(luteLvl >= 3 ? 20 : luteLvl >= 2 ? 10 : 0) +
(scopeLvl >= 2 ? 25 : scopeLvl >= 1 ? 12 : 0);
let pts = 35 + getGuildBonus(state, 'scouting') + luteRevealBonus;
if (hasRelic(state, 'scout_lantern') && !frosted) {
pts += 35;
addMult(state, events, 0.15, 'Scout Lantern', 'scout_lantern', card.id);
}
applyScore(state, events, pts, 'Scouted!', card.id, frosted);
if (state.roundStats) state.roundStats.reveals += 1;
if (state.bounty && !state.bounty.completed && state.bounty.id === 'reveal_six') {
advanceBounty(state, events, 1, false, card.id);
}
}
revealed.push(card);
}
return revealed;
}
export function resolveMidHandEvent(prevState, optionId) {
if (prevState.phase !== 'playing' || !prevState.pendingMidEvent) {
return { state: prevState, events: [], resolved: false };
}
const eventId = prevState.pendingMidEvent.id;
const eventDef = MID_HAND_EVENTS[eventId];
if (!eventDef) {
return { state: prevState, events: [], resolved: false };
}
const state = clone(prevState);
const events = [];
state.pendingMidEvent = null;
if (optionId === 'decline') {
state.midEventsDismissedThisRound = (state.midEventsDismissedThisRound || 0) + 1;
events.push({ type: 'MID_EVENT_DISMISSED', eventId, name: eventDef.name });
return { state, events, resolved: true };
}
let summaryText = '';
if (eventId === 'traveling_bard') {
if (optionId === 'momentum') {
addMult(state, events, 0.45, 'Traveling Bard');
state.rewindsLeft += 2;
state.maxRewinds = Math.max(state.maxRewinds || 1, state.rewindsLeft);
summaryText = 'Ballad of Momentum: +0.45× Mult & +2 Rewinds!';
} else {
state.gold += 4;
events.push({ type: 'GOLD_GAINED', amount: 4, text: '+4 Gold' });
state.activeMidBuff = {
id: 'bard_encore',
name: "Bard's Encore",
badge: '+35 Base Pts / move',
remainingMoves: 3,
bonusPts: 35,
};
summaryText = 'Encore of Gold: +4 Gold & +35 Base Pts on your next 3 moves!';
}
} else if (eventId === 'wandering_alchemist') {
const enchant = optionId === 'pendulum_elixir' ? 'pendulum' : 'wild';
const cards = enchantRandomFaceUpCards(state, events, enchant, 1);
const label = enchant === 'pendulum' ? 'Two-Way Ink (⇅)' : 'Smudged Ink (◐)';
if (cards.length > 0) {
summaryText = `Keeper Gerren marked ${formatReadableCard(cards[0])} with ${label}.`;
} else {
applyScore(state, events, 120, 'Keeper Remedy', null, false);
summaryText = 'Keeper Gerren left a tonic (+120 Points).';
}
} else if (eventId === 'smugglers_drop') {
if (optionId === 'borrowed_tray') {
const currentCap = getFreeCellCapacity(state);
if (currentCap < 2) {
state.roundBonusParkSlots = (state.roundBonusParkSlots || 0) + 1;
state.freeCells = getFreeCells(state);
summaryText = 'Borrowed Brass Tray: +1 PARK slot unlocked for this deal!';
} else {
addMult(state, events, 0.35, "Smuggler's Bonus");
applyScore(state, events, 150, "Smuggler's Bonus", null, false);
summaryText = 'Already at 2 PARK trays — gained +150 Points & +0.35× Mult!';
}
} else {
const ruleScrolls = ['scroll_of_anarchy', 'scroll_of_keystone', 'scroll_of_pendulum', 'scroll_of_dawn'];
if (state.scrolls.length < getMaxScrolls(state)) {
const scrollId = pickRandom(ruleScrolls, state.rng) || 'scroll_of_dawn';
state.scrolls.push(scrollId);
summaryText = `Contraband Scroll tucked into pouch: ${SCROLLS[scrollId]?.name || 'Scroll'}!`;
} else {
state.gold += 5;
events.push({ type: 'GOLD_GAINED', amount: 5, text: '+5 Gold' });
summaryText = 'Belt Pouch full — Smuggler slipped +5 Gold Crowns instead!';
}
}
} else if (eventId === 'royal_herald') {
if (optionId === 'accept_wager') {
const isTP = state.gameMode === 'tripeaks';
const isPyr = state.gameMode === 'pyramid';
state.activeMidBuff = {
id: 'royal_wager',
name: 'Royal Wager',
badge: isTP ? 'Clear 4 Peak Cards' : isPyr ? 'Clear 4 Pyramid Cards' : 'Ascend 2 Foundations',
remainingMoves: 6,
progress: 0,
target: isTP || isPyr ? 4 : 2,
rewardGold: 6,
rewardPoints: 240,
};
summaryText = isTP
? 'Royal Wager Accepted! Clear 4 Peak cards within 6 moves for +6 Gold & +240 Points!'
: isPyr
? 'Royal Wager Accepted! Clear 4 Pyramid cards within 6 moves for +6 Gold & +240 Points!'
: 'Royal Wager Accepted! Ascend 2 cards within 6 moves for +6 Gold & +240 Points!';
} else {
state.gold += 2;
state.candles += 1;
state.maxCandles = Math.max(state.maxCandles || 1, state.candles);
events.push({ type: 'GOLD_GAINED', amount: 2, text: '+2 Gold' });
summaryText = 'Safe Stipend: +2 Gold & +1 lit Tavern Candle!';
}
} else if (eventId === 'jesters_gambit') {
if (optionId === 'anarchy_col') {
addMult(state, events, 0.25, "Jester's Gambit");
if (state.gameMode === 'tripeaks') {
const wasteTop = state.waste.length ? state.waste[state.waste.length - 1] : null;
if (wasteTop) {
wasteTop.enchantment = 'wild';
events.push({ type: 'CARD_ENCHANTED', cardId: wasteTop.id, enchantment: 'wild' });
summaryText = `Active ${formatReadableCard(wasteTop)} in Waste marked Smudged Ink.`;
} else {
applyScore(state, events, 140, 'Forged Writ', null, false);
summaryText = 'Forged Writ granted +140 Points.';
}
} else if (state.gameMode === 'pyramid') {
const cards = enchantRandomFaceUpCards(state, events, 'wild', 1);
summaryText = cards.length
? `${formatReadableCard(cards[0])} on the Pyramid marked Smudged Ink.`
: 'Forged Writ granted +140 Points.';
if (!cards.length) applyScore(state, events, 140, 'Forged Writ', null, false);
} else {
let bestCol = -1;
let bestLen = -1;
const colCount = getTableauColumnCount(state);
for (let col = 0; col < colCount; col++) {
if (isColumnAnyColor(state, col)) continue;
if ((state.tableau[col]?.length || 0) > bestLen) {
bestLen = state.tableau[col].length;
bestCol = col;
}
}
if (bestCol >= 0) {
state.roundAnyColorCols = [...(state.roundAnyColorCols || []), bestCol];
summaryText = `Column ${bestCol + 1} now stacks Any-Color this night.`;
} else {
applyScore(state, events, 140, 'Forged Writ', null, false);
summaryText = 'All columns already allow Any-Color (+140 Points).';
}
}
} else {
const cards = enchantRandomFaceUpCards(state, events, 'keystone', 1);
summaryText = cards.length
? `Pike Daggert marked ${formatReadableCard(cards[0])} as Cornerstone (⚓).`
: 'Cornerstone Seal granted +120 Points.';
if (!cards.length) applyScore(state, events, 120, 'Cornerstone Seal', null, false);
}
} else if (eventId === 'hearthfire_surge') {
if (optionId === 'golden_fever') {
state.activeMidBuff = {
id: 'golden_fever',
name: 'Hearthfire Surge',
badge: '2× Base Points',
remainingMoves: 4,
baseMult: 2,
};
summaryText = 'Hearthfire Surge! Your next 4 moves score 2× Base Points!';
} else {
state.candles += 1;
state.maxCandles = Math.max(state.maxCandles || 1, state.candles);
if (state.gameMode === 'pyramid') {
const expIndices = [];
for (let i = PYRAMID_NODE_COUNT - 1; i >= 0; i--) {
if (isPyramidCardExposed(state.pyramid, i)) expIndices.push(i);
}
const pickIdx = expIndices.length ? pickRandom(expIndices, state.rng) : null;
if (pickIdx !== null && state.pyramid[pickIdx]) {
const banished = state.pyramid[pickIdx];
state.pyramid[pickIdx] = null;
state.pyramidCleared = (state.pyramidCleared || 0) + 1;
events.push({ type: 'PYRAMID_CLEARED', cardIds: [banished.id], isSolo: true, ruleKind: 'visitor' });
applyScore(state, events, 80, 'Hearth Banish', banished.id, false);
summaryText = `Relit +1 Candle & banished ${formatReadableCard(banished)} from the Pyramid (+80 Base)!`;
} else {
applyScore(state, events, 80, 'Hearth Light', null, false);
summaryText = 'Relit +1 Tavern Candle & gained +80 Points!';
}
} else if (state.gameMode === 'freecell') {
const gilded = enchantRandomFaceUpCards(state, events, 'gilded', 1);
applyScore(state, events, 80, 'Hearth Light', gilded[0]?.id || null, false);
summaryText = gilded.length
? `Relit +1 Tavern Candle & Gilded ${formatReadableCard(gilded[0])} (+80 Base)!`
: 'Relit +1 Tavern Candle & gained +80 Points!';
} else {
const revealed = revealHiddenTableauCards(state, events, 1);
applyScore(state, events, 80, 'Hearth Light', revealed[0]?.id || null, false);
summaryText = revealed.length
? 'Relit +1 Tavern Candle & illuminated a hidden card (+80 Points)!'
: 'Relit +1 Tavern Candle & gained +80 Points!';
}
}
} else if (eventId === 'cartographer_scout') {
if (optionId === 'reveal_shadows') {
if (state.gameMode === 'pyramid') {
const expIndices = [];
for (let i = PYRAMID_NODE_COUNT - 1; i >= 0; i--) {
if (isPyramidCardExposed(state.pyramid, i)) expIndices.push(i);
}
const pickIdx = expIndices.length ? pickRandom(expIndices, state.rng) : null;
if (pickIdx !== null && state.pyramid[pickIdx]) {
const banished = state.pyramid[pickIdx];
state.pyramid[pickIdx] = null;
state.pyramidCleared = (state.pyramidCleared || 0) + 1;
events.push({ type: 'PYRAMID_CLEARED', cardIds: [banished.id], isSolo: true, ruleKind: 'visitor' });
applyScore(state, events, 120, 'Scout Shatter!', banished.id, false);
summaryText = `Scout banished ${formatReadableCard(banished)} from the Pyramid & awarded +120 Base Points!`;
} else {
applyScore(state, events, 200, 'Clear Horizon', null, false);
summaryText = 'Scout awarded +200 Base Points!';
}
} else if (state.gameMode === 'freecell') {
const gilded = enchantRandomFaceUpCards(state, events, 'gilded', 1);
applyScore(state, events, 120, 'Gilded Telemetry', gilded[0]?.id || null, false);
summaryText = gilded.length
? `Scout Gilded ${formatReadableCard(gilded[0])} & awarded +120 Base Points!`
: 'Scout awarded +120 Base Points!';
} else {
const revealed = revealHiddenTableauCards(state, events, 2);
const missing = Math.max(0, 2 - revealed.length);
if (missing > 0) {
applyScore(state, events, missing * 120, 'Clear Horizon', null, false);
}
summaryText =
revealed.length === 2
? 'Scout revealed 2 hidden cards!'
: revealed.length === 1
? 'Scout revealed 1 hidden card & awarded +120 Points!'
: 'All cards already revealed — Scout awarded +240 Points!';
}
} else {
if (state.gameMode === 'freecell') {
state.rewindsLeft = (state.rewindsLeft || 0) + 1;
state.maxRewinds = Math.max(state.maxRewinds || 1, state.rewindsLeft);
addMult(state, events, 0.4, 'Spire Sanctuary');
summaryText = 'Spire Sanctuary: +1 Rewind & +0.40× Mult!';
} else if (state.gameMode === 'spider') {
if (state.stock.length > 1) shuffleInPlace(state.stock, state.rng);
state.rewindsLeft = (state.rewindsLeft || 0) + 1;
state.maxRewinds = Math.max(state.maxRewinds || 1, state.rewindsLeft);
addMult(state, events, 0.4, 'Loom Sanctuary');
summaryText = 'Loom Sanctuary: Stock waves shuffled, +1 Rewind & +0.40× Mult!';
} else if (state.gameMode === 'yukon') {
state.rewindsLeft = (state.rewindsLeft || 0) + 1;
state.maxRewinds = Math.max(state.maxRewinds || 1, state.rewindsLeft);
addMult(state, events, 0.4, 'Vault Sanctuary');
summaryText = 'Vault Sanctuary: +1 Rewind & +0.40× Mult!';
} else if (state.gameMode === 'tripeaks') {
const activeTop = state.waste.length ? state.waste.pop() : null;
const combined = [...state.stock, ...state.waste].map((c) => ({ ...c, faceUp: false }));
shuffleInPlace(combined, state.rng);
state.stock = combined;
state.waste = activeTop ? [activeTop] : [];
addMult(state, events, 0.4, 'Charted Deck');
summaryText = 'Stock & Waste reshuffled with zero Candle cost + 0.40× Mult!';
} else {
const combined = [...state.stock, ...state.waste].map((c) => ({ ...c, faceUp: false }));
shuffleInPlace(combined, state.rng);
state.stock = combined;
state.waste = [];
addMult(state, events, 0.4, 'Charted Deck');
summaryText = 'Stock & Waste reshuffled with zero Candle cost + 0.40× Mult!';
}
}
} else if (eventId === 'gilded_patron') {
if (optionId === 'gild_pair') {
const cards = enchantRandomFaceUpCards(state, events, 'gilded', 2);
summaryText = cards.length
? `Patron gilded ${cards.length} card${cards.length > 1 ? 's' : ''} permanently (+30 Pts & +2g)!`
: 'Patron gifted +150 Points!';
if (!cards.length) applyScore(state, events, 150, 'Patron Gift', null, false);
} else {
const fee = Math.min(2, state.gold);
if (fee > 0) state.gold -= fee;
addMult(state, events, 0.75, 'Royal Investment');
applyScore(state, events, 220, 'Royal Investment', null, false);
summaryText =
fee > 0
? `Invested ${fee} Gold → +0.75× Mult & +220 Points!`
: 'Patron waived the fee → +0.75× Mult & +220 Points!';
}
} else {
return { state: prevState, events: [], resolved: false };
}
const eastWindowLvl = Math.max(0, Math.min(2, Number(state.chamberLevels?.east_window || 0)));
if (eastWindowLvl > 0) {
state.gold += eastWindowLvl;
events.push({ type: 'GOLD_GAINED', amount: eastWindowLvl, text: `+${eastWindowLvl} hm (East Window)` });
if (eastWindowLvl >= 2) {
addMult(state, events, 0.1, 'East Window');
}
}
events.push({
type: 'MID_EVENT_RESOLVED',
eventId,
optionId,
name: eventDef.name,
text: summaryText,
});
return { ...checkPostMoveState(state, events, { skipMidEventTrigger: true }), resolved: true };
}
export function tallyAndEndRound(prevState) {
if (prevState.phase !== 'playing') return { state: prevState, events: [] };
const state = clone(prevState);
const events = [];
if (state.score >= state.encounter.targetScore) {
return finishRoundVictory(state, events, state.boardCleared);
}
state.phase = 'gameover';
state.lastRoundSummary = {
won: false,
score: state.score,
targetScore: state.encounter.targetScore,
roundNumber: state.roundNumber,
title: state.encounter.title,
movesMade: state.movesMade || 0,
roundStats: state.roundStats || { peakStreak: 0, reveals: 0, foundations: 0, columnsCleared: 0 },
};
events.push({ type: 'ROUND_LOST', summary: state.lastRoundSummary });
return { state, events };
}
function finishRoundVictory(state, events, fullClear) {
const advanced = Boolean(fullClear);
const wardHeldOnly = !advanced;
const tapestryBonusGold = (state.chamberLevels?.wayfarer_tapestry || 0) >= 3 ? 1 : 0;
const asceticBonusGold = hasTrial(state, 'iron_economy') ? 3 : 0;
const baseReward = state.encounter.rewardGold + tapestryBonusGold + asceticBonusGold;
const hearthBonus = hasGuildSynergy(state, 'hearth');
const candleBonus = state.candles * (hearthBonus ? 2 : 1);
const clearBonusGold = fullClear ? 4 : 0;
const interestCap = state.interestCap ?? 5;
const interest = Math.min(interestCap, Math.floor(state.gold / 5));
const totalGoldEarned = baseReward + candleBonus + clearBonusGold + interest;
if (advanced && hasTrial(state, 'iron_economy') && (state.scrolls?.length || 0) < (state.maxScrolls ?? MAX_SCROLLS)) {
const giftScroll = pickRandom(SCROLL_LIST, state.rng);
if (giftScroll) state.scrolls.push(giftScroll.id);
}
const isVariantEndless = Boolean(state.variantEndless);
const isPracticeRun = Boolean(state.isPracticeRun);
const practiceComplete =
advanced && isPracticeRun && state.roundNumber >= (state.practiceEndRound || state.roundNumber);
const grandVictory =
advanced && !isPracticeRun && !isVariantEndless && state.roundNumber === CAMPAIGN_FINAL_ROUND && !state.campaignWon;
if (grandVictory) {
state.campaignWon = true;
}
state.gold += totalGoldEarned;
state.totalScoreAllRounds += state.score;
if (advanced) {
state.roundsWon += 1;
if (isVariantEndless) {
state.endlessDepth = (state.endlessDepth || 0) + 1;
}
}
state.pendingRetrySameNight = wardHeldOnly;
state.phase = 'victory_summary';
state.lastRoundSummary = {
won: true,
funMode: Boolean(state.funMode),
gameMode: state.gameMode || 'klondike',
fullClear,
advanced,
wardHeldOnly,
isBoss: Boolean(state.encounter?.isBoss),
grandVictory,
isPracticeRun,
practiceComplete,
variantEndless: isVariantEndless,
variantEndlessMode: state.variantEndlessMode || state.gameMode,
endlessDepth: state.endlessDepth || 0,
endlessMode: Boolean(state.endlessMode),
stakeId: state.stakeId || 'oak',
hearthSynergy: hearthBonus,
score: state.score,
targetScore: state.encounter.targetScore,
roundNumber: state.roundNumber,
title: state.encounter.title,
baseReward,
candleBonus,
clearBonusGold,
interest,
totalGoldEarned,
embersEarned: calculateRunEmbers(state, {
won: true,
fullClear,
wardHeldOnly,
isBoss: Boolean(state.encounter?.isBoss),
grandVictory,
}).totalEmbers,
movesMade: state.movesMade || 0,
roundStats: state.roundStats || { peakStreak: 0, reveals: 0, foundations: 0, columnsCleared: 0 },
};
events.push({ type: 'ROUND_WON', summary: state.lastRoundSummary });
return { state, events };
}
export function openCrossroads(prevState) {
const state = clone(prevState);
const eligible = CROSSROADS_BOON_LIST.filter((b) => {
if (b.id === 'reliquary_expansion' && getMaxRelics(state) >= MAX_RELICS_CAP) return false;
if (b.id === 'scroll_satchel' && getMaxScrolls(state) >= MAX_SCROLLS_CAP) return false;
if (b.id === 'smugglers_vault' && getFreeCellCapacity(state) >= 2) return false;
if (b.id === 'jesters_charter' && getAnyColorColumns(state).size >= 7) return false;
return true;
});
shuffleInPlace(eligible, state.rng);
state.phase = 'crossroads';
state.crossroads = {
offers: eligible.slice(0, 3).map((b) => b.id),
};
return { state, events: [{ type: 'CROSSROADS_OPENED', offers: state.crossroads.offers }] };
}
export function chooseCrossroadsBoon(prevState, boonId) {
if (prevState.phase !== 'crossroads' || !prevState.crossroads?.offers?.includes(boonId)) {
return { state: prevState, events: [], chosen: false };
}
const state = clone(prevState);
const events = [];
const boon = CROSSROADS_BOONS[boonId];
if (boonId === 'guildsmith_anvil') {
for (const g of GUILD_UPGRADE_LIST) {
state.guildLevels[g.id] = (state.guildLevels[g.id] || 1) + 1;
}
} else if (boonId === 'reliquary_expansion') {
state.maxRelics = Math.min(MAX_RELICS_CAP, getMaxRelics(state) + 1);
state.gold += 3;
events.push({ type: 'GOLD_GAINED', amount: 3, text: '+3 Gold' });
} else if (boonId === 'tallow_shrine') {
state.bonusCandles = (state.bonusCandles || 0) + 1;
state.bonusRewinds = (state.bonusRewinds || 0) + 1;
} else if (boonId === 'royal_mint') {
state.gold += 12;
state.interestCap = Math.min(11, (state.interestCap ?? 5) + 3);
events.push({ type: 'GOLD_GAINED', amount: 12, text: '+12 Gold' });
} else if (boonId === 'alchemist_blessing') {
const unsealed = state.masterDeck.filter((c) => !c.seal);
const sealPool = [...(unsealed.length >= 2 ? unsealed : state.masterDeck)];
shuffleInPlace(sealPool, state.rng);
if (sealPool[0]) sealPool[0].seal = 'crimson';
if (sealPool[1]) sealPool[1].seal = 'sapphire';
const unenchanted = state.masterDeck.filter((c) => !c.enchantment);
const encPool = [...(unenchanted.length ? unenchanted : state.masterDeck)];
shuffleInPlace(encPool, state.rng);
if (encPool[0]) encPool[0].enchantment = 'stained_glass';
events.push({ type: 'CARD_ENCHANTED', cardId: encPool[0]?.id || null, enchantment: 'stained_glass' });
} else if (boonId === 'scroll_satchel') {
state.maxScrolls = Math.min(MAX_SCROLLS_CAP, getMaxScrolls(state) + 1);
for (let i = 0; i < 2; i++) {
if (state.scrolls.length < state.maxScrolls) {
const s = pickRandom(SCROLL_LIST, state.rng);
if (s) state.scrolls.push(s.id);
}
}
} else if (boonId === 'jesters_charter') {
const existing = getAnyColorColumns(state);
const nextPerm = [...(state.permanentAnyColorCols || [])];
let added = 0;
for (let col = 0; col < 7 && added < 2; col++) {
if (!existing.has(col) && !nextPerm.includes(col)) {
nextPerm.push(col);
added += 1;
}
}
state.permanentAnyColorCols = nextPerm;
} else if (boonId === 'smugglers_vault') {
state.bonusParkSlots = Math.min(2, (state.bonusParkSlots || 0) + 1);
state.gold += 4;
events.push({ type: 'GOLD_GAINED', amount: 4, text: '+4 Gold' });
}
state.boonsTaken = [...(state.boonsTaken || []), boonId];
state.crossroads = null;
state.phase = 'shop';
state.shop = generateShopInventory(state);
events.push({ type: 'CROSSROADS_CHOSEN', boonId, name: boon?.name || boonId });
events.push({ type: 'SHOP_OPENED' });
return { state, events, chosen: true };
}
export function evaluateDeeds(state, events = [], alreadyUnlocked = [], dailySeedCode = null) {
const unlockedSet = new Set(alreadyUnlocked || []);
const newlyUnlocked = [];
const grant = (id) => {
if (!unlockedSet.has(id)) {
unlockedSet.add(id);
newlyUnlocked.push(id);
}
};
const wonEvent = events.find((e) => e.type === 'ROUND_WON');
if (wonEvent || state.roundsWon >= 1) {
grant('first_tribute');
}
if (wonEvent?.summary?.isBoss) {
grant('boss_slayer');
}
if (wonEvent?.summary?.fullClear || state.boardCleared) {
grant('crown_cascade');
}
if ((state.streak || 0) >= 7) {
grant('unbroken_chain');
}
if ((state.score || 0) >= 2500 || (wonEvent?.summary?.score || 0) >= 2500) {
grant('high_roller');
}
const craftedCount = (state.masterDeck || []).filter((c) => c.enchantment || c.seal).length;
if (craftedCount >= 5) {
grant('master_alchemist');
}
if ((state.roundNumber || 1) >= 7) {
grant('wayfarer_legend');
}
if (wonEvent && ((dailySeedCode && state.seedCode === dailySeedCode) || isDailySeedCode(state.seedCode))) {
grant('daily_chronicler');
}
if (wonEvent?.summary?.grandVictory || state.campaignWon) {
grant('throne_victor');
}
if (getActiveGuildSynergies(state).length >= 2) {
grant('guildmaster');
}
if (events.some((e) => e.type === 'PEAK_CROWNED')) {
grant('peak_summit');
}
if (events.some((e) => e.type === 'PYRAMID_ROW_CLEARED')) {
grant('gilded_apex');
}
if (events.some((e) => e.type === 'SPIDER_VAULT_CLEARED') || (state.spiderVaultsCompleted || 0) >= 1) {
grant('silk_weaver');
}
if (wonEvent && (state.gameMode === 'freecell' || state.gameMode === 'yukon')) {
grant('unbound_delver');
}
return newlyUnlocked;
}
export function openShop(prevState) {
const state = clone(prevState);
state.phase = 'shop';
state.shop = generateShopInventory(state);
return { state, events: [{ type: 'SHOP_OPENED' }] };
}
function generateShopInventory(state) {
const isEarlyGame = (state.roundNumber || 1) <= 2;
const availableRelics = RELIC_LIST.filter((r) => !state.relics.includes(r.id));
let relicPool = [...availableRelics];
if (isEarlyGame) {
const earlyRelics = availableRelics.filter((r) => EARLY_RELIC_IDS.includes(r.id));
const laterRelics = availableRelics.filter((r) => !EARLY_RELIC_IDS.includes(r.id));
shuffleInPlace(earlyRelics, state.rng);
shuffleInPlace(laterRelics, state.rng);
relicPool = [...earlyRelics, ...laterRelics];
} else {
shuffleInPlace(relicPool, state.rng);
}
const shopMarkup = hasTrial(state, 'iron_economy') ? 2 : 0;
const relicOffers = relicPool.slice(0, 3).map((r) => ({
kind: 'relic',
id: r.id,
cost: r.cost + shopMarkup,
sold: false,
}));
const scrollPool = isEarlyGame
? SCROLL_LIST.filter((s) => EARLY_SCROLL_IDS.includes(s.id))
: [...SCROLL_LIST];
shuffleInPlace(scrollPool, state.rng);
const scrollOffers = scrollPool.slice(0, 2).map((s) => ({
kind: 'scroll',
id: s.id,
cost: s.cost + shopMarkup,
sold: false,
}));
const chosenGuild = pickRandom(GUILD_UPGRADE_LIST, state.rng);
const currentGuildLvl = state.guildLevels?.[chosenGuild.id] || 1;
const guildOffer = chosenGuild
? {
kind: 'guild',
id: chosenGuild.id,
nextLevel: currentGuildLvl + 1,
cost: chosenGuild.cost + (currentGuildLvl - 1),
sold: false,
}
: null;
const sealKeys = Object.keys(WAX_SEALS);
const isSealCasket = !isEarlyGame && state.roundNumber % 2 === 1;
const chosenUpgrade = isSealCasket
? { upgradeKind: 'seal', upgradeId: pickRandom(sealKeys, state.rng) }
: {
upgradeKind: 'enchantment',
upgradeId: pickRandom(['gilded', 'wild', 'stained_glass', 'pendulum', 'keystone'], state.rng),
};
const casketOffer = {
kind: 'casket',
...chosenUpgrade,
cost: 5,
sold: false,
};
const wildInkOffer = {
kind: 'wild_ink',
upgradeKind: 'enchantment',
upgradeId: 'wild',
cost: 3,
sold: false,
};
const stake = ROYAL_STAKES[state.stakeId] || ROYAL_STAKES.oak;
const tapestryDiscount = (state.chamberLevels?.wayfarer_tapestry || 0) >= 1 ? 1 : 0;
const baseReroll = Math.max(2, (stake.baseRerollCost || 3) - tapestryDiscount);
const effectiveRerollCost = (state.freeShopRerolls || 0) > 0 ? 0 : baseReroll;
return {
rerollCost: effectiveRerollCost,
baseRerollCost: baseReroll,
relicOffers,
scrollOffers,
guildOffer,
casketOffer,
wildInkOffer,
casketChoice: null,
};
}
export function buyShopItem(prevState, offerType, offerIndex) {
if (prevState.phase !== 'shop' || !prevState.shop) {
return { state: prevState, events: [], bought: false };
}
const state = clone(prevState);
const events = [];
if (offerType === 'relic') {
const offer = state.shop.relicOffers[offerIndex];
if (!offer || offer.sold) return { state: prevState, events: [], bought: false };
if (state.gold < offer.cost) {
return { state: prevState, events: [{ type: 'MOVE_BLOCKED', reason: 'Not enough half-marks.' }], bought: false };
}
const maxRelics = getMaxRelics(state);
if (state.relics.length >= maxRelics) {
return { state: prevState, events: [{ type: 'MOVE_BLOCKED', reason: `Keepsake shelf is full (max ${maxRelics}). Trade one first.` }], bought: false };
}
state.gold -= offer.cost;
offer.sold = true;
state.relics.push(offer.id);
events.push({ type: 'SHOP_BOUGHT', kind: 'relic', id: offer.id });
return { state, events, bought: true };
}
if (offerType === 'scroll') {
const offer = state.shop.scrollOffers[offerIndex];
if (!offer || offer.sold) return { state: prevState, events: [], bought: false };
if (state.gold < offer.cost) {
return { state: prevState, events: [{ type: 'MOVE_BLOCKED', reason: 'Not enough half-marks.' }], bought: false };
}
const maxScrolls = getMaxScrolls(state);
if (state.scrolls.length >= maxScrolls) {
return { state: prevState, events: [{ type: 'MOVE_BLOCKED', reason: `Letter pouch is full (max ${maxScrolls} Letters).` }], bought: false };
}
state.gold -= offer.cost;
offer.sold = true;
state.scrolls.push(offer.id);
events.push({ type: 'SHOP_BOUGHT', kind: 'scroll', id: offer.id });
return { state, events, bought: true };
}
if (offerType === 'guild') {
const offer = state.shop.guildOffer;
if (!offer || offer.sold) return { state: prevState, events: [], bought: false };
if (state.gold < offer.cost) {
return { state: prevState, events: [{ type: 'MOVE_BLOCKED', reason: 'Not enough half-marks.' }], bought: false };
}
state.gold -= offer.cost;
offer.sold = true;
state.guildLevels[offer.id] = (state.guildLevels[offer.id] || 1) + 1;
events.push({ type: 'SHOP_BOUGHT', kind: 'guild', id: offer.id, level: state.guildLevels[offer.id] });
return { state, events, bought: true };
}
if (offerType === 'casket') {
const offer = state.shop.casketOffer;
if (!offer || offer.sold || state.shop.casketChoice) return { state: prevState, events: [], bought: false };
if (state.gold < offer.cost) {
return { state: prevState, events: [{ type: 'MOVE_BLOCKED', reason: 'Not enough half-marks.' }], bought: false };
}
state.gold -= offer.cost;
offer.sold = true;
const preferred =
offer.upgradeKind === 'seal'
? state.masterDeck.filter((c) => !c.seal)
: state.masterDeck.filter((c) => !c.enchantment);
const pool = [...(preferred.length >= 4 ? preferred : state.masterDeck)];
shuffleInPlace(pool, state.rng);
state.shop.casketChoice = {
upgradeKind: offer.upgradeKind,
upgradeId: offer.upgradeId,
cardIds: pool.slice(0, 4).map((c) => c.id),
};
events.push({ type: 'SHOP_BOUGHT', kind: 'casket' });
return { state, events, bought: true };
}
if (offerType === 'wild_ink') {
const offer = state.shop.wildInkOffer;
if (!offer || offer.sold || state.shop.casketChoice) return { state: prevState, events: [], bought: false };
if (state.gold < offer.cost) {
return { state: prevState, events: [{ type: 'MOVE_BLOCKED', reason: 'Not enough half-marks.' }], bought: false };
}
state.gold -= offer.cost;
offer.sold = true;
const preferred = state.masterDeck.filter((c) => c.enchantment !== 'wild');
const pool = [...(preferred.length >= 3 ? preferred : state.masterDeck)];
shuffleInPlace(pool, state.rng);
state.shop.casketChoice = {
upgradeKind: 'enchantment',
upgradeId: 'wild',
sourceName: 'Smudged Ink Vial',
cardIds: pool.slice(0, 3).map((c) => c.id),
};
events.push({ type: 'SHOP_BOUGHT', kind: 'wild_ink' });
return { state, events, bought: true };
}
return { state: prevState, events: [], bought: false };
}
export function resolveCasketChoice(prevState, chosenCardId = null) {
if (prevState.phase !== 'shop' || !prevState.shop?.casketChoice) {
return { state: prevState, events: [], resolved: false };
}
const state = clone(prevState);
const choice = state.shop.casketChoice;
const events = [];
if (chosenCardId && choice.cardIds.includes(chosenCardId)) {
const card = state.masterDeck.find((c) => c.id === chosenCardId);
if (card) {
if (choice.upgradeKind === 'seal') {
card.seal = choice.upgradeId;
} else {
card.enchantment = choice.upgradeId;
}
events.push({
type: 'CARD_ENCHANTED',
cardId: card.id,
upgradeKind: choice.upgradeKind,
upgradeId: choice.upgradeId,
});
}
} else {
state.gold += 2;
events.push({ type: 'GOLD_GAINED', amount: 2, text: '+2 Gold' });
}
state.shop.casketChoice = null;
return { state, events, resolved: true };
}
export function rerollShop(prevState) {
if (prevState.phase !== 'shop' || !prevState.shop) {
return { state: prevState, events: [], rerolled: false };
}
const cost = prevState.shop.rerollCost ?? 3;
if (prevState.gold < cost) {
return { state: prevState, events: [{ type: 'MOVE_BLOCKED', reason: 'Not enough half-marks to check the next cart.' }], rerolled: false };
}
const state = clone(prevState);
const preservedCasketChoice = state.shop.casketChoice ? clone(state.shop.casketChoice) : null;
if (cost === 0 && (state.freeShopRerolls || 0) > 0) {
state.freeShopRerolls -= 1;
const baseCost = prevState.shop.baseRerollCost ?? 3;
state.shop = generateShopInventory(state);
state.shop.rerollCost = baseCost;
if (preservedCasketChoice) state.shop.casketChoice = preservedCasketChoice;
return { state, events: [{ type: 'SHOP_REROLLED' }], rerolled: true };
}
state.gold -= cost;
const nextRerollCost = cost + 1;
state.shop = generateShopInventory(state);
state.shop.rerollCost = nextRerollCost;
if (preservedCasketChoice) state.shop.casketChoice = preservedCasketChoice;
return { state, events: [{ type: 'SHOP_REROLLED' }], rerolled: true };
}
export function calculateRunEmbers(state, summary = null) {
const s = summary || state?.lastRoundSummary || {};
const wonCampaign = Boolean(s.grandVictory);
const wonDeal = Boolean(s.won || wonCampaign);
const luteLvl = state?.chamberLevels?.minstrels_lute_stand || 0;
const booksLvl = state?.chamberLevels?.leather_books || 0;
const emberMult =
(luteLvl >= 3 ? 1.5 : luteLvl >= 2 ? 1.3 : luteLvl >= 1 ? 1.15 : 1.0) +
(booksLvl >= 2 ? 0.2 : booksLvl >= 1 ? 0.1 : 0);
if (!wonDeal) {
return {
baseEmbers: 0,
roundEmbers: 0,
tributeEmbers: 0,
ascendEmbers: 0,
grandBonus: 0,
emberMult,
totalEmbers: 0,
missedGoal: true,
};
}
if (state?.variantEndless || s.variantEndless) {
const endlessPerClear = s.fullClear === false ? 0 : 2;
return {
baseEmbers: endlessPerClear,
roundEmbers: 0,
tributeEmbers: 0,
ascendEmbers: 0,
grandBonus: 0,
emberMult: 1,
totalEmbers: endlessPerClear,
missedGoal: false,
variantEndless: true,
};
}
const isWardHeldOnly = Boolean(s.wardHeldOnly || (wonDeal && s.fullClear === false));
const baseEmbers = isWardHeldOnly
? s.isBoss
? 12
: 8
: s.isBoss
? 20
: 12;
const roundEmbers = s.fullClear ? 6 : 0;
const grandBonus = wonCampaign ? 25 : 0;
const trialBonusPct = getTrialsEmberBonusPct(state?.activeTrials || []);
const stakeEmberBonusPct = ROYAL_STAKES[state?.stakeId || s?.stakeId]?.emberBonusPct || 0;
const totalMult = emberMult * (1 + (trialBonusPct + stakeEmberBonusPct) / 100);
const rawTotal = baseEmbers + roundEmbers + grandBonus;
const totalEmbers = Math.max(1, Math.round(rawTotal * totalMult));
return {
baseEmbers,
roundEmbers,
tributeEmbers: 0,
ascendEmbers: 0,
grandBonus,
emberMult,
trialBonusPct,
stakeEmberBonusPct,
totalEmbers,
missedGoal: false,
};
}
export function buildRunChronicleText(state, summary = null) {
const s = summary || state?.lastRoundSummary || {};
const roundNum = s.roundNumber || state?.roundNumber || 1;
const actNum = Math.ceil(roundNum / 3);
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
const actRoman = ROMAN[(actNum - 1) % ROMAN.length] || String(actNum);
const mode = state?.gameMode || 'klondike';
const variantDef = SOLITAIRE_VARIANTS[mode] || SOLITAIRE_VARIANTS.klondike;
const stake = ROYAL_STAKES[s.stakeId || state?.stakeId] || ROYAL_STAKES.oak;
const deckName = STARTER_DECKS[state?.starterDeckId]?.name || 'The Road Deck';
const isDaily = isDailySeedCode(state?.seedCode);
const isEndless = Boolean(state?.variantEndless || s.variantEndless);
const outcome = s.grandVictory
? 'Long Vigil Complete'
: s.fullClear
? 'Full Clear'
: s.wardHeldOnly
? 'Ward Held (Spoils Banked)'
: s.won
? 'Dawn Won'
: 'Ward Fell Short';
const headerTag = isDaily
? `DAILY WATCH (${state.seedCode})`
: isEndless
? `ENDLESS ${(variantDef?.shortName || mode).toUpperCase()} · DEPTH ${s.endlessDepth || state?.endlessDepth || roundNum}`
: `NIGHT ${roundNum}/${CAMPAIGN_FINAL_ROUND}${s.grandVictory ? ' ♛' : ''}`;
const scoreStr = `${(s.score ?? state?.score ?? 0).toLocaleString()} / ${(s.targetScore ?? state?.encounter?.targetScore ?? 0).toLocaleString()}`;
const moves = s.movesMade ?? state?.movesMade ?? 0;
const peakStreak = s.roundStats?.peakStreak ?? state?.roundStats?.peakStreak ?? 0;
const candlesLeft = state?.candles ?? 0;
const keepsakes = Array.isArray(state?.relics) ? state.relics.length : 0;
const seedLine = isDaily ? '' : `Seed: ${state?.seedCode || 'WELLON'} · `;
return [
`SOLITARY WARDEN · ${headerTag}`,
`Act ${actRoman} (${variantDef?.shortName || mode}) · ${stake.name}`,
`Ward Strength: ${scoreStr} · ${outcome}`,
`Moves: ${moves} · Peak Streak: ${peakStreak}× · Candles Left: ${candlesLeft}`,
`Deck: ${deckName} · Keepsakes: ${keepsakes}`,
`${seedLine}gunderse.github.io/solutide-pages`,
].join('\n');
}
export function purchaseChamberUpgrade(metaStats, upgradeId) {
const def = CHAMBER_UPGRADES[upgradeId];
if (!def || !metaStats) return { meta: metaStats, upgraded: false, reason: 'Unknown Chamber upgrade.' };
const levels = { ...(metaStats.chamberLevels || {}) };
const currentLvl = Math.max(0, Number(levels[upgradeId] || 0));
if (currentLvl >= def.maxLevel) {
return { meta: metaStats, upgraded: false, reason: 'Already at Masterwork tier!' };
}
const cost = def.costs[currentLvl];
const embers = Number(metaStats.hearthEmbers || 0);
if (embers < cost) {
return { meta: metaStats, upgraded: false, reason: `Need ${cost} Hearth Embers (you have ${embers}).` };
}
levels[upgradeId] = currentLvl + 1;
const nextMeta = {
...metaStats,
hearthEmbers: embers - cost,
chamberLevels: levels,
};
return { meta: nextMeta, upgraded: true, newLevel: currentLvl + 1, cost };
}
export function isDeckUnlocked(deckId, metaStats = null, unlockAllModes = false) {
const def = STARTER_DECKS[deckId];
if (!def) return false;
if (deckId === 'wayfarer' || !def.emberCost || unlockAllModes) return true;
if (!metaStats || typeof metaStats !== 'object') return false;
if (Array.isArray(metaStats.unlockedDecks) && metaStats.unlockedDecks.includes(deckId)) return true;
if (metaStats.deckVictories && typeof metaStats.deckVictories[deckId] === 'number') return true;
const unlockNight = Number(def.unlockNight || 0);
if (unlockNight > 0) {
const cleared = Array.isArray(metaStats.chaptersCleared) ? metaStats.chaptersCleared : [];
if (cleared.includes(unlockNight)) return true;
if (Number(metaStats.highestChapterUnlocked || 1) > unlockNight) return true;
if (unlockNight >= CAMPAIGN_FINAL_ROUND && Number(metaStats.runsWon || 0) > 0) return true;
}
return false;
}
export function purchaseDeckUnlock(metaStats, deckId) {
const def = STARTER_DECKS[deckId];
if (!def || !metaStats) return { meta: metaStats, unlocked: false, reason: 'Unknown deck.' };
if (isDeckUnlocked(deckId, metaStats, false)) {
return {
meta: { ...metaStats, selectedDeckId: deckId },
unlocked: false,
alreadyUnlocked: true,
reason: 'This deck is already unlocked.',
};
}
const cost = Math.max(0, Number(def.emberCost || 0));
const embers = Number(metaStats.hearthEmbers || 0);
if (embers < cost) {
return { meta: metaStats, unlocked: false, reason: `Need ${cost} Hearth Embers (you have ${embers}).` };
}
const prevUnlocked = Array.isArray(metaStats.unlockedDecks) ? metaStats.unlockedDecks : ['wayfarer'];
const unlockedDecks = prevUnlocked.includes(deckId) ? [...prevUnlocked] : [...prevUnlocked, deckId];
const nextMeta = {
...metaStats,
hearthEmbers: embers - cost,
unlockedDecks,
selectedDeckId: deckId,
};
return { meta: nextMeta, unlocked: true, cost, deckId };
}
export function selectStarterDeck(metaStats, deckId, unlockAllModes = false) {
if (!STARTER_DECKS[deckId] || !metaStats) {
return { meta: metaStats, selected: false, reason: 'Unknown deck.' };
}
if (!isDeckUnlocked(deckId, metaStats, unlockAllModes)) {
return { meta: metaStats, selected: false, reason: 'Unlock this deck with Hearth Embers or campaign progress first.' };
}
return {
meta: { ...metaStats, selectedDeckId: deckId },
selected: true,
deckId,
};
}
export function sellRelic(prevState, relicIndex) {
if (prevState.phase !== 'shop') return { state: prevState, events: [] };
const relicId = prevState.relics[relicIndex];
if (!relicId) return { state: prevState, events: [] };
const state = clone(prevState);
const def = RELICS[relicId];
const refund = Math.max(2, Math.floor((def?.cost || 4) / 2));
state.relics.splice(relicIndex, 1);
state.gold += refund;
return { state, events: [{ type: 'RELIC_SOLD', relicId, refund }] };
}
export function advanceToNextRound(prevState, updatedChamberLevels = null) {
const state = clone(prevState);
if (updatedChamberLevels) {
state.chamberLevels = { ...(state.chamberLevels || {}), ...updatedChamberLevels };
}
if (state.pendingRetrySameNight) {
state.pendingRetrySameNight = false;
state.chapterAttempts = 1;
state.strengthenPasses = (state.strengthenPasses || 0) + 1;
state.rng = {
seed:
hashString(
`${state.seedCode || 'WELLON'}:R${state.roundNumber}:STRENGTHEN:${state.strengthenPasses}`
) || 1,
};
return dealRound(state, state.roundNumber);
}
if (state.isPracticeRun && state.roundNumber >= (state.practiceEndRound || state.roundNumber)) {
return { state, events: [] };
}
return dealRound(state, state.roundNumber + 1);
}
export function retryCurrentChapter(prevState, updatedChamberLevels = null) {
if (!prevState) return { state: prevState, events: [] };
const state = clone(prevState);
const snap = prevState.chapterEntrySnapshot;
const targetRound = snap?.roundNumber || prevState.roundNumber || 1;
if (snap) {
state.gold = snap.gold;
state.relics = [...(snap.relics || [])];
state.scrolls = [...(snap.scrolls || [])];
state.masterDeck = clone(snap.masterDeck || state.masterDeck);
state.guildLevels = clone(snap.guildLevels || state.guildLevels);
state.permanentAnyColorCols = [...(snap.permanentAnyColorCols || [])];
state.bonusParkSlots = snap.bonusParkSlots || 0;
state.bonusCandles = snap.bonusCandles || 0;
state.bonusRewinds = snap.bonusRewinds || 0;
state.boonsTaken = [...(snap.boonsTaken || [])];
state.maxRelics = snap.maxRelics ?? MAX_RELICS;
state.maxScrolls = snap.maxScrolls ?? MAX_SCROLLS;
state.interestCap = snap.interestCap ?? 5;
state.totalScoreAllRounds = snap.totalScoreAllRounds || 0;
state.roundsWon = snap.roundsWon || 0;
state.seenMidEvents = [...(snap.seenMidEvents || [])];
}
if (updatedChamberLevels) {
const oldLevels = state.chamberLevels || {};
const nextLevels = { ...oldLevels, ...updatedChamberLevels };
const oldRewindBonus =
(oldLevels.chronomancer_hourglass || 0) >= 3
? 2
: (oldLevels.chronomancer_hourglass || 0) >= 1
? 1
: 0;
const newRewindBonus =
(nextLevels.chronomancer_hourglass || 0) >= 3
? 2
: (nextLevels.chronomancer_hourglass || 0) >= 1
? 1
: 0;
if (newRewindBonus > oldRewindBonus) {
state.bonusRewinds = (state.bonusRewinds || 0) + (newRewindBonus - oldRewindBonus);
}
const oldBrazier = oldLevels.hearth_brazier || 0;
const newBrazier = nextLevels.hearth_brazier || 0;
if (newBrazier > oldBrazier) {
state.gold += newBrazier - oldBrazier;
}
const oldApoth = oldLevels.apothecary_shelf || 0;
const newApoth = nextLevels.apothecary_shelf || 0;
if (newApoth > oldApoth) {
const apothRng = {
seed: hashString(`${state.seedCode || 'WELLON'}:R${targetRound}:APOTH:${newApoth}`) || 1,
};
const pool = state.masterDeck.filter((c) => !c.enchantment);
shuffleInPlace(pool, apothRng);
if (oldApoth < 1 && newApoth >= 1 && pool[0]) pool[0].enchantment = 'wild';
if (oldApoth < 2 && newApoth >= 2 && pool[1]) {
pool[1].enchantment = pickRandom(['pendulum', 'keystone'], apothRng) || 'pendulum';
}
if (oldApoth < 3 && newApoth >= 3 && state.scrolls.length < getMaxScrolls(state)) {
state.scrolls.push(pickRandom(EARLY_SCROLL_IDS, apothRng) || 'scroll_of_dawn');
}
}
const oldDesk = oldLevels.letters_desk || 0;
const newDesk = nextLevels.letters_desk || 0;
if (oldDesk < 2 && newDesk >= 2) {
state.maxScrolls = Math.min(MAX_SCROLLS_CAP, (state.maxScrolls ?? MAX_SCROLLS) + 1);
}
if (oldDesk < 1 && newDesk >= 1 && state.scrolls.length < getMaxScrolls(state)) {
state.scrolls.push('scroll_of_dawn');
}
state.chamberLevels = nextLevels;
}
const nextAttempt = (prevState.chapterAttempts || 1) + 1;
state.chapterAttempts = nextAttempt;
state.rng = {
seed: hashString(`${state.seedCode || 'WELLON'}:R${targetRound}:ATTEMPT${nextAttempt}`) || 1,
};
return dealRound(state, targetRound);
}
