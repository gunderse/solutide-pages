export const SUITS = ['spades', 'hearts', 'clubs', 'diamonds'];
export const SUIT_META = {
spades: {
symbol: '♠',
color: 'black',
ink: '#1f2328',
accent: '#3e4c59',
house: 'Iron Crown',
},
hearts: {
symbol: '♥',
color: 'red',
ink: '#9e1f24',
accent: '#c83e37',
house: 'Crimson Chalice',
},
clubs: {
symbol: '♣',
color: 'black',
ink: '#1c3329',
accent: '#2c5240',
house: 'Briar Oak',
},
diamonds: {
symbol: '♦',
color: 'red',
ink: '#b53a1e',
accent: '#d97724',
house: 'Amber Sun',
},
};
export const RANK_LABELS = {
1: 'A',
2: '2',
3: '3',
4: '4',
5: '5',
6: '6',
7: '7',
8: '8',
9: '9',
10: '10',
11: 'J',
12: 'Q',
13: 'K',
};
export const SUIT_THEMES = {
medieval: {
id: 'medieval',
name: 'Medieval Houses',
subtitle: 'Swords & Shields (Dark) vs Chalices & Suns (Warm)',
suits: {
spades: { label: 'Swords', symbol: '⚔', ink: '#1f2328', accent: '#3e4c59' },
hearts: { label: 'Chalices', symbol: '❦', ink: '#9e1f24', accent: '#c83e37' },
clubs: { label: 'Shields', symbol: '⛨', ink: '#1c3329', accent: '#2c5240' },
diamonds: { label: 'Suns', symbol: '☀', ink: '#b53a1e', accent: '#d97724' },
},
},
classic: {
id: 'classic',
name: 'Classic Royal',
subtitle: 'Spades & Clubs (Dark) vs Hearts & Diamonds (Red)',
suits: {
spades: { label: 'Spades', symbol: '♠', ink: '#1f2328', accent: '#3e4c59' },
hearts: { label: 'Hearts', symbol: '♥', ink: '#9e1f24', accent: '#c83e37' },
clubs: { label: 'Clubs', symbol: '♣', ink: '#1c3329', accent: '#2c5240' },
diamonds: { label: 'Diamonds', symbol: '♦', ink: '#b53a1e', accent: '#d97724' },
},
},
arcane: {
id: 'arcane',
name: 'Ward-Stone Marks',
subtitle: 'Moons & Runes (Cool) vs Flames & Crowns (Warm)',
suits: {
spades: { label: 'Moons', symbol: '☾', ink: '#1e2944', accent: '#3c5280' },
hearts: { label: 'Flames', symbol: '✦', ink: '#a82026', accent: '#d94832' },
clubs: { label: 'Runes', symbol: '☩', ink: '#1b352c', accent: '#2c6652' },
diamonds: { label: 'Crowns', symbol: '♛', ink: '#b84a18', accent: '#e08926' },
},
},
};
export const SUIT_THEME_LIST = Object.values(SUIT_THEMES);
export function getSuitDisplayMeta(suit, themeId = 'classic') {
const theme = SUIT_THEMES[themeId] || SUIT_THEMES.classic;
const base = SUIT_META[suit] || SUIT_META.spades;
const themed = theme.suits[suit] || {};
return {
...base,
...themed,
};
}
export function resolveSuitTheme(suitThemePref = 'auto', starterDeckId = 'wayfarer') {
if (suitThemePref && suitThemePref !== 'auto' && SUIT_THEMES[suitThemePref]) {
return suitThemePref;
}
const deck = STARTER_DECKS[starterDeckId] || STARTER_DECKS.wayfarer;
return deck?.defaultSuitTheme || 'classic';
}
export const WELLON_LIBRARY_URL = 'https://gunderse.github.io/wellon-library/';
export const STARTER_DECKS = {
wayfarer: {
id: 'wayfarer',
name: 'The Road Deck',
tagline: 'Balanced Classic Draw-1',
icon: 'compass',
defaultSuitTheme: 'classic',
cardBackAsset: './assets/card-back.webp',
cardBackTint: null,
cardBackRim: '#c99c4c',
emberCost: 0,
unlockNight: 1,
drawCount: 1,
candles: 3,
rewinds: 1,
startingGold: 4,
startingRelics: [],
startingScrolls: ['scroll_of_dawn'],
description: 'Draw 1 card at a time with 3 Vigil Candles, 1 Rewind per night, and a Dawn Watch Dispatch.',
},
merchant_draw3: {
id: 'merchant_draw3',
name: "Carter's Tally",
tagline: 'Draw-3 · 2× Slip-1 · Heavy Purse',
icon: 'scales',
defaultSuitTheme: 'classic',
cardBackAsset: './assets/card-back-merchant.webp',
cardBackTint: null,
cardBackRim: '#c9a65a',
emberCost: 18,
unlockNight: 3,
drawCount: 3,
candles: 4,
rewinds: 2,
startingGold: 7,
startingRelics: [],
startingScrolls: ['alchemists_wax'],
description: 'Draws 3 cards per turn with 4 Vigil Candles, 2 Rewinds, 2× Slip-1 single-card cycle shifts per vigil, +25 Bonus Points on Waste plays, and 7 half-marks.',
},
gilded_court: {
id: 'gilded_court',
name: "The Queen's Court",
tagline: 'High-Coin Vigil Engine',
icon: 'crown',
defaultSuitTheme: 'medieval',
cardBackAsset: './assets/card-back-gilded.webp',
cardBackTint: null,
cardBackRim: '#e0c06c',
emberCost: 26,
unlockNight: 5,
drawCount: 1,
candles: 2,
rewinds: 1,
startingGold: 5,
startingRelics: [],
startingScrolls: ['scroll_of_dawn'],
gildedCourtStart: true,
description: 'All 4 Kings and 4 Queens start permanently Gilt-Inked (+30 Pts & +2 half-marks). Only 2 Vigil Candles per night.',
},
chronomancer: {
id: 'chronomancer',
name: 'The Window-Sill Deck',
tagline: 'Reserve Tray & Extra Rewinds',
icon: 'rewind',
defaultSuitTheme: 'arcane',
cardBackAsset: './assets/card-back-chronomancer.webp',
cardBackTint: null,
cardBackRim: '#8eb2d8',
emberCost: 32,
unlockNight: 7,
drawCount: 1,
candles: 2,
rewinds: 3,
startingGold: 4,
startingRelics: ['smugglers_dish'],
startingScrolls: ['sands_of_return'],
description: "Starts with The Courier's Tray unlocked, 3 Rewinds per night, and an Unsent Postscript letter.",
},
starlight_observatory: {
id: 'starlight_observatory',
name: 'The Star-Chart Deck',
tagline: 'Star-Read Vigil · 4 Candles · +0.15× Mult',
icon: 'sparkle',
defaultSuitTheme: 'arcane',
cardBackAsset: './assets/card-back-starlight.webp',
cardBackTint: null,
cardBackRim: '#d9b563',
emberCost: 38,
unlockNight: 9,
drawCount: 1,
candles: 4,
rewinds: 1,
startingGold: 5,
startingMultBonus: 0.15,
startingRelics: [],
startingScrolls: ['scroll_of_dawn'],
description: "Charted by Eryss's brass glass: 4 Vigil Candles, +0.15× starting Multiplier every night, 5 half-marks, and a Dawn Watch Dispatch.",
},
alchemist: {
id: 'alchemist',
name: 'The Ink & Wax Deck',
tagline: 'Sealed Letters & Gilt Craft',
icon: 'flask',
defaultSuitTheme: 'arcane',
cardBackAsset: './assets/card-back-alchemist.webp',
cardBackTint: null,
cardBackRim: '#c49ed6',
emberCost: 44,
unlockNight: 11,
drawCount: 1,
candles: 3,
rewinds: 1,
startingGold: 5,
startingRelics: [],
startingScrolls: ['scroll_of_midas'],
alchemistSealsStart: true,
description: 'Starts with 1 Crimson & 1 Amber Wax-Sealed card in your deck, a Gilt-Edged Writ, and 5 half-marks.',
},
jesters_troupe: {
id: 'jesters_troupe',
name: "The Fool's Pack",
tagline: 'Rule-Bending · Any-Color Col 1',
icon: 'mask',
defaultSuitTheme: 'medieval',
cardBackAsset: './assets/card-back-jester.webp',
cardBackTint: null,
cardBackRim: '#d9889e',
emberCost: 52,
unlockNight: 13,
drawCount: 1,
candles: 3,
rewinds: 1,
startingGold: 5,
startingRelics: [],
startingScrolls: ['alchemists_wax'],
startingAnyColorCols: [0],
startingWildCount: 2,
description: 'Column 1 permanently allows Any-Color stacks, 2 deck cards start Smudged Ink, plus a Note in Smudged Ink.',
},
ironwood_sentinel: {
id: 'ironwood_sentinel',
name: 'The Ironwood Pack',
tagline: 'Ward-Stone Oak · 2 Cornerstones · Two-Way Ink',
icon: 'oak',
defaultSuitTheme: 'classic',
cardBackAsset: './assets/card-back-ironwood.webp',
cardBackTint: null,
cardBackRim: '#84b8d8',
emberCost: 62,
unlockNight: 15,
drawCount: 1,
candles: 3,
rewinds: 2,
startingGold: 5,
startingRelics: [],
startingScrolls: ['scroll_of_keystone'],
startingKeystoneCount: 2,
startingPendulumCount: 1,
description: 'Inlaid with Greyveil oak and Ward-Stone veins: 2 cards start Cornerstone, 1 starts Two-Way Ink, plus 2 Rewinds and a Cornerstone Seal.',
},
morwens_heirloom: {
id: 'morwens_heirloom',
name: "Morwen's Heirloom",
tagline: "Sixty-Year Signet · A↔K Wrap · 6 Half-Marks",
icon: 'crown',
defaultSuitTheme: 'medieval',
cardBackAsset: './assets/card-back-heirloom.webp',
cardBackTint: null,
cardBackRim: '#e6c36d',
emberCost: 85,
unlockNight: 18,
drawCount: 1,
candles: 3,
rewinds: 2,
startingGold: 6,
startingRelics: ['ouroboros_signet'],
startingScrolls: ['scroll_of_dawn'],
description: "Queen Morwen's royal deck: opens with Morwen's Signet (Aces and Kings wrap freely), 2 Rewinds, 6 half-marks, and a Dawn Watch Dispatch.",
},
};
export const STARTER_DECK_LIST = Object.values(STARTER_DECKS);
export const CAMPAIGN_FINAL_ROUND = 18;
export const ROYAL_STAKES = {
oak: {
id: 'oak',
tier: 0,
name: 'Oak Vigil',
short: 'Standard',
icon: 'oak',
color: '#9c7238',
targetMult: 1.0,
bossTargetMult: 1.0,
baseRerollCost: 3,
startingGoldDelta: 0,
ante2CandleDelta: 0,
bossGoldBonus: 0,
emberBonusPct: 0,
description: 'Standard Greyveil watch. Hold the ward across all 6 Acts until dawn.',
},
iron: {
id: 'iron',
tier: 1,
name: 'Iron Vigil',
short: 'Tier I',
icon: 'sword',
color: '#6d7e8c',
targetMult: 1.15,
bossTargetMult: 1.15,
baseRerollCost: 3,
startingGoldDelta: 0,
ante2CandleDelta: 0,
bossGoldBonus: 1,
emberBonusPct: 15,
description: '+15% Ward Strength required across all nights; Pressure nights pay +1 bonus half-mark and +15% Hearth Embers.',
},
crimson: {
id: 'crimson',
tier: 2,
name: 'Ash Vigil',
short: 'Tier II',
icon: 'diamond',
color: '#9e322e',
targetMult: 1.15,
bossTargetMult: 1.32,
baseRerollCost: 4,
startingGoldDelta: 0,
ante2CandleDelta: 0,
bossGoldBonus: 2,
emberBonusPct: 30,
description: 'Iron Vigil + Carters rerolls start at 4 half-marks, Pressure targets climb to +32%, and all holds earn +30% Hearth Embers.',
},
gilded_crown: {
id: 'gilded_crown',
tier: 3,
name: "Wither's Vigil",
short: 'Tier III',
icon: 'crown',
color: '#c99634',
targetMult: 1.2,
bossTargetMult: 1.4,
baseRerollCost: 4,
startingGoldDelta: -1,
ante2CandleDelta: -1,
bossGoldBonus: 3,
emberBonusPct: 50,
description: 'Hardest watch: +20%/+40% targets, -1 starting half-mark, -1 Vigil Candle in Act II+ (min 1), and +50% Hearth Embers.',
},
};
export const ROYAL_STAKE_LIST = Object.values(ROYAL_STAKES);
export const ROYAL_TRIALS = {
anthology_shuffle: {
id: 'anthology_shuffle',
name: 'Six-Night Vigil',
short: '6-Game Shuffle',
icon: 'dice',
accent: '#689cc4',
emberBonusPct: 20,
tag: 'VARIETY',
description: 'Every Night rotates through all 6 Solitaire arts: Klondike, Tri-Peaks, Pyramid, FreeCell, Spider, and Yukon.',
},
midas_touch: {
id: 'midas_touch',
name: 'Crown-Heavy Tithe',
short: 'Gilt A/K · +25% Ward',
icon: 'fleur',
accent: '#cfa142',
emberBonusPct: 15,
tag: 'PRESSURE',
description: 'All 4 Aces & 4 Kings start permanently Gilt-Inked (+30 Pts & +2 half-marks), but Ward targets are +25% steeper.',
},
jesters_carnival: {
id: 'jesters_carnival',
name: "Fool's Reckoning",
short: 'Smudged Start · All Pressures',
icon: 'mask',
accent: '#b8546a',
emberBonusPct: 10,
tag: 'RULE-BENDER',
description: "Begin with The Fool's Ribbon + 2 Smudged Ink cards, but a Wither's Pressure governs every single night.",
},
glass_candelabra: {
id: 'glass_candelabra',
name: 'Single Tallow',
short: '1 Candle · +0.50× Mult',
icon: 'candle',
accent: '#c87e42',
emberBonusPct: 35,
tag: 'CHALLENGE',
description: 'Only 1 Vigil Candle per night, but begin every vigil with +0.50× Mult and DOUBLE Streak Milestone coin.',
},
chrono_rush: {
id: 'chrono_rush',
name: 'Borrowed Hours',
short: '+3 Rewinds · +30% Ward',
icon: 'rewind',
accent: '#7c6eb8',
emberBonusPct: 25,
tag: 'TACTICAL',
description: 'Gain +3 Rewinds every night for patient planning, while Ward Strength targets climb +30% higher.',
},
iron_economy: {
id: 'iron_economy',
name: 'Pock-Poor Vow',
short: '0 hm Start · +2 hm Carts',
icon: 'chain',
accent: '#5aa68c',
emberBonusPct: 30,
tag: 'HARDCORE',
description: 'Start pock-poor (0 half-marks) with Carters prices +2 half-marks, but every dawn awards +1 free Letter & +3 half-marks.',
},
};
export const ROYAL_TRIAL_LIST = Object.values(ROYAL_TRIALS);
export function getTrialsEmberBonusPct(activeTrials = []) {
if (!Array.isArray(activeTrials)) return 0;
return activeTrials.reduce((sum, id) => sum + (ROYAL_TRIALS[id]?.emberBonusPct || 0), 0);
}
export const STREAK_MILESTONES = [
{ streak: 5, title: 'Steady Hand', gold: 1, mult: 0, color: '#e6c274' },
{ streak: 8, title: "Warden's Rhythm", gold: 2, mult: 0.25, color: '#e09e52' },
{ streak: 12, title: 'Unbroken Watch', gold: 3, mult: 0.5, color: '#f2de9b' },
];
export const ENCHANTMENTS = {
gilded: {
id: 'gilded',
name: 'Gilt-Inked',
short: 'GILT',
description: '+30 Points & +2 half-marks the first time this card moves each night.',
badgeColor: '#c99b40',
},
wild: {
id: 'wild',
name: 'Smudged Ink',
short: 'WILD',
description: 'Counts as both Red and Black on the tableau.',
badgeColor: '#9e2e32',
},
stained_glass: {
id: 'stained_glass',
name: 'Leaded-Glass',
short: '×2',
description: 'Doubles Foundation Points when ascending (+0.35× Mult).',
badgeColor: '#3f7ea3',
},
pendulum: {
id: 'pendulum',
name: 'Two-Way Ink',
short: '⇅',
description: 'Allows tableau cards to stack EITHER 1 rank UP or 1 rank DOWN (and wraps K↔A) on or from this card.',
badgeColor: '#3a7f62',
},
keystone: {
id: 'keystone',
name: 'Cornerstone',
short: '⚓',
description: 'May be placed on an empty column, at the bottom (exposed tip) of ANY stack, or tucked at the top (base) of any stack.',
badgeColor: '#6f54a6',
},
};
export const WAX_SEALS = {
crimson: {
id: 'crimson',
name: 'Crimson Wax Seal',
short: '2×',
color: '#9e282c',
rim: '#f0b8a8',
glyph: 'Ⅱ',
description: 'Retriggers this card’s Reveal and Foundation scoring a second time.',
},
amber: {
id: 'amber',
name: 'Amber Wax Seal',
short: '+3hm',
color: '#b87d24',
rim: '#f5dfa2',
glyph: '⚜',
description: 'Pays +3 half-marks when this card ascends to a Foundation.',
},
sapphire: {
id: 'sapphire',
name: 'Ward-Blue Wax Seal',
short: 'LTR',
color: '#2e648c',
rim: '#b6dcf5',
glyph: '✦',
description: 'Slips a random Letter into your Letter Pouch when ascending to a Foundation.',
},
};
export const WAX_SEAL_LIST = Object.values(WAX_SEALS);
export const TAVERN_BOUNTIES = [
{
id: 'ascend_aces',
name: 'Four Banners',
description: 'Ascend 3 Aces to Foundations',
target: 3,
rewardGold: 4,
rewardMult: 0.25,
},
{
id: 'streak_five',
name: 'Hot Hand',
description: 'Reach a 5-move Streak',
target: 5,
rewardGold: 3,
rewardMult: 0.3,
},
{
id: 'clear_column',
name: 'Open Ground',
description: 'Clear any empty tableau column',
target: 1,
rewardGold: 4,
rewardMult: 0.25,
},
{
id: 'reveal_six',
name: 'Pathfinder',
description: 'Reveal 6 face-down cards',
target: 6,
rewardGold: 3,
rewardMult: 0.25,
},
{
id: 'ascend_eight',
name: 'Crown Tithe',
description: 'Ascend 8 cards to Foundations',
target: 8,
rewardGold: 4,
rewardMult: 0.3,
},
];
export const TRIPEAKS_BOUNTIES = [
{
id: 'streak_five',
name: 'Clockwork Chain',
description: 'Chain 5 consecutive Peak cards without drawing',
target: 5,
rewardGold: 4,
rewardMult: 0.3,
},
{
id: 'crown_two',
name: 'Summit Climber',
description: 'Claim 2 golden Peak Crowns',
target: 2,
rewardGold: 5,
rewardMult: 0.35,
},
{
id: 'reveal_six',
name: 'Alpine Scout',
description: 'Uncover 6 buried Peak cards',
target: 6,
rewardGold: 3,
rewardMult: 0.25,
},
{
id: 'clear_fifteen',
name: 'Ridge Sweeper',
description: 'Clear 15 cards from the Three Peaks',
target: 15,
rewardGold: 4,
rewardMult: 0.3,
},
];
export const PYRAMID_BOUNTIES = [
{
id: 'pair_six',
name: 'Gilded Tally',
description: 'Match 6 Sum-13 pairs on the Pyramid',
target: 6,
rewardGold: 4,
rewardMult: 0.3,
},
{
id: 'solo_kings',
name: 'Royal Dismissal',
description: 'Clear 2 Kings solo from the Pyramid or Waste',
target: 2,
rewardGold: 4,
rewardMult: 0.3,
},
{
id: 'clear_two_rows',
name: 'Tier Collapse',
description: 'Clear 2 complete Pyramid rows',
target: 2,
rewardGold: 5,
rewardMult: 0.35,
},
{
id: 'streak_four',
name: 'Courtly Cadence',
description: 'Chain 4 consecutive Pyramid clears without drawing',
target: 4,
rewardGold: 4,
rewardMult: 0.3,
},
];
export const FREECELL_BOUNTIES = [
{
id: 'ascend_aces',
name: 'Four Banners',
description: 'Ascend 3 Aces to Foundations',
target: 3,
rewardGold: 4,
rewardMult: 0.25,
},
{
id: 'clear_column',
name: 'Open Spire',
description: 'Clear any open FreeCell column',
target: 1,
rewardGold: 4,
rewardMult: 0.3,
},
{
id: 'streak_five',
name: 'Astral Flow',
description: 'Reach a 5-move FreeCell Streak',
target: 5,
rewardGold: 4,
rewardMult: 0.3,
},
{
id: 'ascend_eight',
name: 'Sovereign Tithe',
description: 'Ascend 8 cards to Foundations',
target: 8,
rewardGold: 5,
rewardMult: 0.35,
},
];
export const SPIDER_BOUNTIES = [
{
id: 'reveal_five',
name: 'Silk Pathfinder',
description: 'Reveal 5 face-down Spider cards',
target: 5,
rewardGold: 4,
rewardMult: 0.25,
},
{
id: 'clear_column',
name: 'Open Loom',
description: 'Clear any Spider column completely open',
target: 1,
rewardGold: 4,
rewardMult: 0.3,
},
{
id: 'streak_five',
name: 'Crimson Thread',
description: 'Reach a 5-move Spider Streak',
target: 5,
rewardGold: 4,
rewardMult: 0.3,
},
{
id: 'ascend_eight',
name: 'Silk Weaver',
description: 'Complete 1 full 13-card K→A Silk Vault',
target: 13,
rewardGold: 5,
rewardMult: 0.4,
},
];
export const YUKON_BOUNTIES = [
{
id: 'reveal_five',
name: 'Vault Delver',
description: 'Reveal 5 buried Yukon cards',
target: 5,
rewardGold: 4,
rewardMult: 0.25,
},
{
id: 'ascend_aces',
name: 'Unbound Banners',
description: 'Ascend 3 Aces to Foundations',
target: 3,
rewardGold: 4,
rewardMult: 0.25,
},
{
id: 'clear_column',
name: 'Open Archive',
description: 'Clear any Yukon column open for Kings',
target: 1,
rewardGold: 4,
rewardMult: 0.3,
},
{
id: 'ascend_eight',
name: 'Eternal Tithe',
description: 'Ascend 8 cards to Foundations',
target: 8,
rewardGold: 5,
rewardMult: 0.35,
},
];
export const SOLITAIRE_VARIANTS = {
klondike: {
id: 'klondike',
name: 'Klondike',
shortName: 'KLONDIKE',
act: 1,
actLabel: 'Act I · The Vigil Begins',
narrator: 'Ouldeon',
implemented: true,
accent: '#d4a654',
tagline: '7 Columns · 4 Ward Foundations',
shortRule: 'Build descending alternating colors on the 7 columns and ascend Ace→King by suit.',
},
tripeaks: {
id: 'tripeaks',
name: 'Tri-Peaks',
shortName: 'TRI-PEAKS',
act: 2,
actLabel: 'Act II · The Three Ridges',
narrator: 'Ouldeon',
implemented: true,
accent: '#689cc4',
tagline: '3 Eastern Ridges · ±1 Chains & K↔A Wrap',
shortRule: 'Tap any exposed Ridge card one rank higher or lower than your active card. Suit is ignored and K wraps to A.',
},
pyramid: {
id: 'pyramid',
name: 'Pyramid',
shortName: 'PYRAMID',
act: 3,
actLabel: 'Act III · The Gallery of Queens',
narrator: 'Ouldeon',
implemented: true,
accent: '#c87e42',
tagline: '28 Portrait Cards · Pair Exposed Cards to 13',
shortRule: 'Pair any two exposed cards summing to 13 (A=1, J=11, Q=12), or tap a King solo to clear it.',
},
freecell: {
id: 'freecell',
name: 'FreeCell',
shortName: 'FREECELL',
act: 4,
actLabel: 'Act IV · The Heart of the Ward',
narrator: 'Ouldeon',
implemented: true,
accent: '#6d98d6',
tagline: 'All 52 Cards Open · 4 Ward Cells',
shortRule: 'All 52 cards start face-up across 8 open columns with 4 reserve cells above.',
},
spider: {
id: 'spider',
name: 'Spider',
shortName: 'SPIDER',
act: 5,
actLabel: 'Act V · The Grey Web',
narrator: 'Ouldeon',
implemented: true,
accent: '#b45a6e',
tagline: '52-Card 2-Color Spider · Weave K→A Runs',
shortRule: 'Build descending on any color, drag matching-color runs together, and weave 13-card K to A ribbons into the 4 Vaults.',
},
yukon: {
id: 'yukon',
name: 'Yukon',
shortName: 'YUKON',
act: 6,
actLabel: 'Act VI · The Long Night',
narrator: 'Ouldeon',
implemented: true,
accent: '#5aa68c',
tagline: 'All 52 Cards Dealt · Lift ANY Face-Up Group',
shortRule: 'All 52 cards lie across 7 columns with no draw pile. Lift any face-up card carrying every card below it onto an alternating parent.',
},
};
export const SOLITAIRE_VARIANT_LIST = Object.values(SOLITAIRE_VARIANTS);
export function getGameModeForRound(roundNumber = 1, forcedGameMode = null) {
if (forcedGameMode && SOLITAIRE_VARIANTS[forcedGameMode]?.implemented) {
return forcedGameMode;
}
const r = Number(roundNumber) || 1;
if (r >= 4 && r <= 6) return 'tripeaks';
if (r >= 7 && r <= 9) return 'pyramid';
if (r >= 10 && r <= 12) return 'freecell';
if (r >= 13 && r <= 15) return 'spider';
if (r >= 16 && r <= 18) return 'yukon';
return 'klondike';
}
export const RELIC_VARIANT_NOTES = {
jesters_ribbon: {
tripeaks: 'Three Ridges Adaptation: Chaining two same-color Ridge cards in a row grants +25 Base Pts & +0.15× Mult.',
pyramid: 'Pyramid Adaptation: Matching a same-color Sum-13 pair (Red+Red or Black+Black) grants +35 Base Pts & +0.20× Mult.',
spider: 'Spider Adaptation: Column 1 allows dragging MIXED-color runs AND completes 13-card vaults regardless of color.',
},
fools_bells: {
tripeaks: 'Three Ridges Adaptation: Turns your starting Waste card Smudged Ink at the start of every deal.',
pyramid: 'Pyramid Adaptation: Turns one exposed Base Pyramid card Smudged Ink (pairs with anything) at deal start.',
spider: 'Spider Adaptation: Turns the exposed top card of Column 7 Smudged Ink at deal start — bridging both colors.',
},
ouroboros_signet: {
tripeaks: 'Three Ridges Adaptation: Allows matching the SAME rank (Echo chain, e.g. 7 → 7) in addition to K↔A wrap.',
pyramid: 'Pyramid Adaptation: Aces & Kings gain ±1 sum grace (A+J=12 and K+A=14 clear as pairs).',
spider: 'Spider Adaptation: Allows wrapping Ace onto King or King onto Ace in Spider columns.',
},
bridge_of_two: {
tripeaks: 'Three Ridges Adaptation: Allows leaping ±2 ranks up or down (even Q↔A and K↔2).',
pyramid: 'Pyramid Adaptation: Widens legal Pyramid pairs to sum 12, 13, OR 14 (±1 tolerance).',
spider: 'Spider Adaptation: Allows bridging 2 ranks down on Spider stacks (e.g. 6 onto 8).',
},
empty_throne: {
tripeaks: 'Three Ridges Adaptation: Clearing a Ridge summit grants +100 extra Base Pts & +0.20× Mult.',
pyramid: 'Pyramid Adaptation: Queens (12) can also clear SOLO with one tap, just like Kings.',
freecell: 'FreeCell Adaptation: Adds +2 virtual FreeCells to your Supermove capacity AND awards +40 Base Pts when starting an empty column.',
spider: 'Spider Adaptation: Clearing any Spider column completely open awards +75 extra Base Pts & +0.25× Mult.',
},
kings_decree: {
tripeaks: 'Three Ridges Adaptation: Clearing any Court card (J, Q, K) grants +0.20× Mult (+0.45× for Kings).',
pyramid: 'Pyramid Adaptation: Clearing a King solo awards +60 extra Base Pts & +0.40× Mult.',
freecell: 'FreeCell Adaptation: Moving any Court card (J, Q, K) into an empty column grants +0.30× Mult (+0.50× for Kings).',
spider: 'Spider Adaptation: Moving a King (or King-led run) into an empty column grants +90 Base Pts & +0.35× Mult.',
},
smugglers_dish: {
freecell: 'FreeCell Adaptation: Since 4 Reserve Cells are already open, playing any card out of a FreeCell awards +30 Base Pts & +0.15× Mult.',
spider: 'Spider Adaptation: Opens a Brass PARK slot beside the board so you can lift 1 blocking card off a mixed stack.',
},
smugglers_satchel: {
freecell: 'FreeCell Adaptation: Playing any card out of a FreeCell awards +45 extra Base Pts & +0.20× Mult.',
spider: 'Spider Adaptation: Opens a 2nd Brass PARK slot to untangle deep Spider knots.',
},
architects_compass: {
tripeaks: 'Three Ridges Adaptation: Clearing any Ridge summit awards +160 extra Base Pts, +0.40× Mult & +2 half-marks.',
pyramid: 'Pyramid Adaptation: Clearing any complete Pyramid row awards +160 extra Base Pts, +0.40× Mult & +2 half-marks.',
spider: 'Spider Adaptation: Completing any 13-card K→A run awards +160 extra Base Pts, +0.40× Mult & +2 half-marks.',
},
heralds_trumpet: {
tripeaks: 'Three Ridges Adaptation: Your first Ridge chain after drawing from Stock grants +35 Base Pts & +0.20× Mult.',
pyramid: 'Pyramid Adaptation: Completing a Sum-13 pair using the Waste card grants +35 Base Pts & +0.20× Mult.',
freecell: 'FreeCell Adaptation: Moving any card out of a Reserve FreeCell grants +35 Base Pts & +0.20× Mult.',
spider: 'Spider Adaptation: Dealing a Stock wave across the 7 columns grants +35 Base Pts & +0.20× Mult.',
yukon: 'Yukon Adaptation: Every multi-card Unbound Group Lift (2+ cards) grants +35 Base Pts & +0.20× Mult.',
},
midas_inkwell: {
tripeaks: 'Three Ridges Adaptation: Uncovering a buried Ridge card permanently inks it in Gilded Ink (+30 Pts & +2 half-marks).',
pyramid: 'Pyramid Adaptation: Solo-clearing a King permanently inks one exposed Pyramid card in Gilded Ink.',
},
cartographers_astrolabe: {
tripeaks: 'Three Ridges Adaptation: Reveals all 3 Ridge summit cards face-up from turn 1.',
pyramid: 'Pyramid Adaptation: Begins every Pyramid deal with +1 free Smudged Ink card on the base row.',
freecell: 'FreeCell Adaptation: Permanently inks the deepest card of Column 8 in Gilded Ink at deal start (+30 Pts & +2 hm).',
spider: 'Spider Adaptation: Reveals the deepest buried card of Column 7 face-up at deal start.',
},
};
export function getRelicDescriptionForMode(relicId, gameMode = 'klondike') {
const base = RELICS[relicId]?.description || '';
if (!gameMode || gameMode === 'klondike') return base;
const note = RELIC_VARIANT_NOTES[relicId]?.[gameMode];
return note ? `${note} (Klondike: ${base})` : base;
}
export function getScrollDescriptionForMode(scrollId, gameMode = 'klondike') {
const base = SCROLLS[scrollId]?.description || '';
if (gameMode === 'tripeaks') {
if (scrollId === 'scroll_of_anarchy') {
return 'Three Ridges: Turns your active Waste card Smudged Ink (play ANY exposed Ridge card next) & +0.25× Mult.';
}
if (scrollId === 'scroll_of_dawn') {
return 'Three Ridges: Turns any face-down buried Ridge card face-up & awards +60 Base Points.';
}
}
if (gameMode === 'pyramid') {
if (scrollId === 'scroll_of_anarchy') {
return 'Pyramid: Marks any exposed card with Smudged Ink (pairs with ANY card) & grants +0.25× Mult.';
}
if (scrollId === 'scroll_of_dawn') {
return 'Pyramid: Clears ANY single exposed Pyramid card solo for +60 Base Points.';
}
if (scrollId === 'scroll_of_keystone') {
return 'Pyramid: Marks a card Cornerstone (clears SOLO with one tap, just like a King).';
}
if (scrollId === 'scroll_of_pendulum') {
return 'Pyramid: Marks a card Two-Way Ink (pairs with sum 12, 13, OR 14).';
}
}
if (gameMode === 'freecell') {
if (scrollId === 'scroll_of_dawn') {
return 'FreeCell: Permanently marks any card on the board with Gilded Ink (+30 Pts & +2 half-marks) and awards +60 Base Points.';
}
if (scrollId === 'scroll_of_fortune') {
return 'FreeCell: Grants +1 Rewind charge & +0.35× Mult immediately.';
}
}
if (gameMode === 'spider') {
if (scrollId === 'scroll_of_anarchy') {
return 'Spider: Makes any column Any-Color this night — drag mixed-color runs AND complete mixed K→A vaults in it.';
}
if (scrollId === 'scroll_of_fortune') {
return 'Spider: Shuffles remaining Stock waves & grants +1 Rewind charge and +0.35× Mult immediately.';
}
}
if (gameMode === 'yukon') {
if (scrollId === 'scroll_of_fortune') {
return 'Yukon: Grants +1 Rewind, +0.35× Mult & immediately reveals 1 buried face-down card.';
}
}
return base;
}
export function getMidEventForMode(eventId, gameMode = 'klondike') {
const base = MID_HAND_EVENTS[eventId];
if (!base) return null;
if (!gameMode || gameMode === 'klondike') return base;
const cloned = { ...base, options: base.options.map((o) => ({ ...o })) };
if (gameMode === 'tripeaks') {
if (eventId === 'jesters_gambit') {
cloned.prompt = 'Pike Daggert taps an ink-stained finger against the sill and grins at the three ridges laid out in cards.';
cloned.options[0].title = "Pike's Smudged Waste";
cloned.options[0].badge = 'Smudged Waste + 0.25× Mult';
cloned.options[0].description = 'Turn your active Waste card Smudged Ink so ANY exposed Ridge card chains next (+0.25× Mult).';
cloned.options[1].description = 'Permanently mark a visible Ridge card as Cornerstone (plays on ANY rank).';
} else if (eventId === 'royal_herald') {
cloned.options[0].badge = 'Clear 4 Ridges in 6 Moves → +6 hm & +240';
cloned.options[0].description = 'Clear 4 Ridge cards within your next 6 moves for +6 half-marks & +240 Points.';
} else if (eventId === 'wandering_alchemist') {
cloned.options[0].description = 'Permanently mark a visible Ridge card as Smudged Ink (plays on ANY rank).';
cloned.options[1].description = 'Permanently mark a visible Ridge card as Two-Way Ink (leaps ±2 ranks).';
} else if (eventId === 'hearthfire_surge') {
cloned.options[1].description = 'Relight +1 Vigil Candle and immediately reveal 1 buried Ridge card for +80 bonus Points.';
} else if (eventId === 'cartographer_scout') {
cloned.options[0].description = 'Immediately reveal up to 2 buried Ridge cards (+120 Points per missing hidden card).';
cloned.options[1].description = 'Shuffle Stock & buried Waste back together without burning a Vigil Candle and gain +0.40× Mult.';
}
} else if (gameMode === 'pyramid') {
if (eventId === 'jesters_gambit') {
cloned.prompt = 'Pike Daggert sizes up the pyramid from the ledge and offers to bend the rule of thirteen.';
cloned.options[0].title = 'Smudged Ink Favor';
cloned.options[0].badge = 'Exposed Smudged Card + 0.25× Mult';
cloned.options[0].description = 'Mark an exposed Pyramid card Smudged Ink (pairs with ANY card) & gain +0.25× Mult.';
cloned.options[1].description = 'Permanently mark an exposed Pyramid card as Cornerstone (clears SOLO like a King).';
} else if (eventId === 'royal_herald') {
cloned.options[0].badge = 'Clear 4 Pyramid Cards in 6 Moves → +6 hm';
cloned.options[0].description = 'Clear 4 Pyramid cards within your next 6 moves for +6 half-marks & +240 Points.';
} else if (eventId === 'wandering_alchemist') {
cloned.options[0].description = 'Permanently mark an exposed Pyramid card as Smudged Ink (pairs with ANY card).';
cloned.options[1].description = 'Permanently mark an exposed Pyramid card as Two-Way Ink (pairs on sum 12, 13, or 14).';
} else if (eventId === 'hearthfire_surge') {
cloned.options[1].badge = '+1 Candle · Clear 1 Base Card';
cloned.options[1].description = 'Relight +1 Vigil Candle and immediately clear 1 exposed Pyramid card for +80 bonus Points.';
} else if (eventId === 'cartographer_scout') {
cloned.options[0].title = 'Pull a Loose Stone';
cloned.options[0].badge = 'Clear 1 Exposed Card + 120 Pts';
cloned.options[0].description = 'Immediately clear 1 exposed Pyramid card solo and award +120 bonus Base Points.';
cloned.options[1].description = 'Shuffle Stock & Waste back together without burning a Vigil Candle and gain +0.40× Mult.';
}
} else if (gameMode === 'freecell') {
if (eventId === 'hearthfire_surge') {
cloned.options[1].badge = '+1 Candle · Gild 1 Card (+80 Pts)';
cloned.options[1].description = 'Relight +1 Vigil Candle and permanently mark 1 open card on the board in Gilded Ink (+80 Base Points).';
} else if (eventId === 'cartographer_scout') {
cloned.options[0].title = 'Tallied Writ';
cloned.options[0].badge = 'Gild 1 Card · +120 Pts';
cloned.options[0].description = 'Permanently mark an open FreeCell card in Gilded Ink and award +120 bonus Base Points.';
cloned.options[1].title = 'Quiet Watch';
cloned.options[1].badge = '+1 Rewind · +0.40× Mult';
cloned.options[1].description = 'Steady your hand for +1 Rewind charge and +0.40× Multiplier immediately.';
}
} else if (gameMode === 'spider') {
if (eventId === 'jesters_gambit') {
cloned.prompt = 'Pike Daggert whistles softly at the tangled lines and offers to loosen the colors for one night.';
cloned.options[0].description = 'One column becomes Any-Color this night — drag mixed-color stacks & complete mixed K→A runs in it (+0.25× Mult).';
} else if (eventId === 'royal_herald') {
cloned.options[0].badge = 'Join 4 Same-Color Links in 6 Moves → +6 hm';
cloned.options[0].description = 'Make 4 productive Spider links or reveals within your next 6 moves for +6 half-marks & +240 Points.';
} else if (eventId === 'cartographer_scout') {
cloned.options[1].title = 'Steady the Loom';
cloned.options[1].badge = '+1 Rewind · +0.40× Mult';
cloned.options[1].description = 'Reshuffle remaining Stock waves, gain +1 Rewind charge, and +0.40× Multiplier immediately.';
}
} else if (gameMode === 'yukon') {
if (eventId === 'cartographer_scout') {
cloned.options[1].title = 'Quiet Watch';
cloned.options[1].badge = '+1 Rewind · +0.40× Mult';
cloned.options[1].description = 'Steady your hand for +1 Rewind charge and +0.40× Multiplier immediately.';
}
}
return cloned;
}
export const GUILD_UPGRADES = {
scouting: {
id: 'scouting',
name: 'Watchtower Charter',
actionName: 'Card Reveals',
icon: 'replay',
cost: 4,
bonusPerLevel: 15,
description: 'Permanently adds +15 Base Points whenever you reveal a face-down card.',
},
masonry: {
id: 'masonry',
name: 'Stonework Charter',
actionName: 'Tableau Links',
icon: 'masonry',
cost: 4,
bonusPerLevel: 8,
description: 'Permanently adds +8 Base Points whenever you form a new tableau stack link.',
},
crown: {
id: 'crown',
name: 'High-Seat Charter',
actionName: 'Foundations',
icon: 'crown',
cost: 5,
bonusPerLevel: 22,
description: 'Permanently adds +22 Base Points whenever any card ascends to a Foundation.',
},
vanguard: {
id: 'vanguard',
name: 'Rampart Charter',
actionName: 'Column Clears',
icon: 'banner',
cost: 5,
bonusPerLevel: 60,
description: 'Permanently adds +60 Base Points whenever you clear a tableau column.',
},
};
export const GUILD_UPGRADE_LIST = Object.values(GUILD_UPGRADES);
export const RELIC_GUILDS = {
crown: {
id: 'crown',
name: 'House of the Crown',
bonusName: 'Castle Seal',
icon: 'crown',
color: '#c99b40',
threshold: 2,
description: 'Begin every night at 1.35× Mult, and Court Cards (J, Q, K) gain +15 Base Points on ascend.',
},
wayfarer: {
id: 'wayfarer',
name: 'House of the Road',
bonusName: "Road-Ward's Pact",
icon: 'compass',
color: '#4f8f7a',
threshold: 2,
description: 'Revealing cards or clearing columns pays +1 half-mark (up to +4 half-marks per night).',
},
alchemist: {
id: 'alchemist',
name: 'House of the Still',
bonusName: "Keeper's Draught",
icon: 'flask',
color: '#7c5694',
threshold: 2,
description: 'Each Inked or Wax-Sealed card grants +0.20× Mult the first time it moves each night.',
},
hearth: {
id: 'hearth',
name: 'House of the Hearth',
bonusName: 'Long Ember',
icon: 'candle',
color: '#c87e3c',
threshold: 2,
description: 'Every lit Vigil Candle remaining at dawn pays double (+2 half-marks each).',
},
vanguard: {
id: 'vanguard',
name: 'House of the Watch',
bonusName: "Watchman's Cadence",
icon: 'sword',
color: '#a33a3c',
threshold: 2,
description: 'Every Foundation ascend builds +1 bonus Streak step (+0.10× extra Mult).',
},
};
export const RELIC_GUILD_LIST = Object.values(RELIC_GUILDS);
export const RELICS = {
smugglers_dish: {
id: 'smugglers_dish',
guild: 'wayfarer',
name: "The Courier's Tray",
cost: 5,
rarity: 'Uncommon',
icon: 'deck',
color: '#b8883e',
description: 'Unlocks +1 Brass PARK slot (up to 2) beside the Stock where you can set aside any single card.',
},
scout_lantern: {
id: 'scout_lantern',
guild: 'wayfarer',
name: 'The Watchtower Lantern',
cost: 6,
rarity: 'Common',
icon: 'lantern',
color: '#cf9a3c',
description: 'Flipping any face-down card grants +35 Points and +0.15× Mult this night.',
},
jesters_ribbon: {
id: 'jesters_ribbon',
guild: 'alchemist',
name: "The Fool's Ribbon",
cost: 7,
rarity: 'Rare',
icon: 'mask',
color: '#9c3e54',
description: 'Odd tableau columns (1, 3, 5, 7) allow same-color descending stacks.',
},
ouroboros_signet: {
id: 'ouroboros_signet',
guild: 'alchemist',
name: 'Iron Loop Ring',
cost: 7,
rarity: 'Rare',
icon: 'chain',
color: '#467a62',
description: 'Kings may sit on Aces and Aces may sit on Kings on the tableau.',
},
kings_decree: {
id: 'kings_decree',
guild: 'crown',
name: "Morwen's Signet",
cost: 6,
rarity: 'Uncommon',
icon: 'crown',
color: '#ba8836',
description: 'Empty columns also accept Queens & Jacks. Moving a King into an empty column adds +0.5× Mult.',
},
midas_inkwell: {
id: 'midas_inkwell',
guild: 'crown',
name: "The Warden's Inkwell",
cost: 8,
rarity: 'Rare',
icon: 'quill',
color: '#c99b38',
description: 'Ascending a card to a Foundation permanently Gilt-Inks the newly exposed card beneath it.',
},
crimson_chalice: {
id: 'crimson_chalice',
guild: 'vanguard',
name: 'Red-Glazed Cup',
cost: 5,
rarity: 'Common',
icon: 'trophy',
color: '#a33530',
description: 'Ascending a Heart or Diamond grants +45 Points and +0.2× Mult.',
},
iron_gauntlet: {
id: 'iron_gauntlet',
guild: 'vanguard',
name: 'Gatehouse Glove',
cost: 5,
rarity: 'Common',
icon: 'oak',
color: '#5a6b78',
description: 'Ascending a Spade or Club grants +45 Points and +0.2× Mult.',
},
chroniclers_quill: {
id: 'chroniclers_quill',
guild: 'hearth',
name: 'Goose-Quill & Knife',
cost: 5,
rarity: 'Common',
icon: 'quill',
color: '#5c7a89',
description: '+1 Vigil Candle each night, and +15 Points per active Streak step.',
},
chronomancers_glass: {
id: 'chronomancers_glass',
guild: 'vanguard',
name: 'Three-Minute Sandglass',
cost: 6,
rarity: 'Uncommon',
icon: 'rewind',
color: '#6b8ab8',
description: '+2 Rewinds every night. Turning the sandglass grants +0.25× Mult for the night.',
},
tavern_bell: {
id: 'tavern_bell',
guild: 'hearth',
name: 'The Gate Bell',
cost: 6,
rarity: 'Common',
icon: 'soundOn',
color: '#c89238',
description: 'Every 5th move in a vigil rings the gate bell for +90 Points and +0.2× Mult.',
},
royal_exchequer: {
id: 'royal_exchequer',
guild: 'crown',
name: 'The Castle Roll',
cost: 7,
rarity: 'Rare',
icon: 'guide',
color: '#cfa340',
description: 'Ascending a card to a Foundation grants +10 Base Points for every half-mark in your purse.',
},
glassblowers_loupe: {
id: 'glassblowers_loupe',
guild: 'alchemist',
name: 'Cracked Spectacle Lens',
cost: 7,
rarity: 'Rare',
icon: 'replay',
color: '#4284a8',
description: 'Leaded-Glass cards triple Foundation Points (instead of ×2) and pay +3 half-marks on ascend.',
},
architects_compass: {
id: 'architects_compass',
guild: 'wayfarer',
name: "Mason's Dividers",
cost: 6,
rarity: 'Uncommon',
icon: 'compass',
color: '#aa7e42',
description: 'Clearing an empty tableau column grants +160 extra Points, +0.4× Mult, and +2 half-marks.',
},
alchemists_alembic: {
id: 'alchemists_alembic',
guild: 'alchemist',
name: "Keeper's Tin Kettle",
cost: 6,
rarity: 'Uncommon',
icon: 'flask',
color: '#8a5272',
description: 'Linking any Inked card onto the tableau grants +50 Points and +0.25× Mult.',
},
tallow_hoarder: {
id: 'tallow_hoarder',
guild: 'hearth',
name: "The Tallow Chandler's Cache",
cost: 5,
rarity: 'Common',
icon: 'candle',
color: '#cf8e42',
description: 'Every lit Vigil Candle you still hold adds +25 Base Points to every Foundation ascend.',
},
double_tide_seal: {
id: 'double_tide_seal',
guild: 'alchemist',
name: 'Split-Wax Stamp',
cost: 7,
rarity: 'Rare',
icon: 'fleur',
color: '#a3353a',
description: 'Wax-Sealed cards gain +0.25× Mult on ascend and trigger Amber/Crimson seal bonuses twice.',
},
bountiful_ledger: {
id: 'bountiful_ledger',
guild: 'vanguard',
name: 'The Pip-Tallier',
cost: 5,
rarity: 'Common',
icon: 'scroll',
color: '#8c6936',
description: 'Completing a night’s Watch Task pays double half-marks and +0.35× extra Mult.',
},
royal_menagerie: {
id: 'royal_menagerie',
guild: 'crown',
name: 'Portrait Frame Clasp',
cost: 6,
rarity: 'Uncommon',
icon: 'crown',
color: '#ba8630',
description: 'Ascending any Court Card (J, Q, K) grants +65 Base Points and +0.25× Mult.',
},
smugglers_compass: {
id: 'smugglers_compass',
guild: 'wayfarer',
name: 'Pock-Poor Purse',
cost: 6,
rarity: 'Rare',
icon: 'coin',
color: '#4f8a76',
description: 'Playing a card OUT of your Brass PARK slot grants +85 Points and +0.3× Mult.',
},
heralds_trumpet: {
id: 'heralds_trumpet',
guild: 'vanguard',
name: "Post-Rider's Horn",
cost: 6,
rarity: 'Uncommon',
icon: 'horn',
color: '#c48e3c',
description: 'Playing any card from the Waste onto the Tableau or a Foundation grants +35 Base Points and +0.2× Mult.',
},
phoenix_taper: {
id: 'phoenix_taper',
guild: 'hearth',
name: "Snuffer's Ember-Box",
cost: 7,
rarity: 'Rare',
icon: 'flame',
color: '#c4582c',
description: 'Spending a Vigil Candle on a Stock redraw raises your multiplier, pays half-marks, and lights one Ward-Blue Magic Candle.',
},
minstrels_lute: {
id: 'minstrels_lute',
guild: 'hearth',
name: 'Gut-String Peg',
cost: 6,
rarity: 'Uncommon',
icon: 'music',
color: '#b87c3e',
description: 'Alternating Red and Black cards on consecutive Foundation ascends grants +75 Base Points and +0.25× Mult.',
},
cartographers_astrolabe: {
id: 'cartographers_astrolabe',
guild: 'wayfarer',
name: 'The Brass Telescope',
cost: 7,
rarity: 'Rare',
icon: 'replay',
color: '#4c849e',
description: 'Begins every night with the deepest buried card of Column 7 automatically revealed.',
},
sovereigns_signet: {
id: 'sovereigns_signet',
guild: 'crown',
name: 'Old Crown Coin',
cost: 8,
rarity: 'Rare',
icon: 'coin',
color: '#cfa642',
description: 'Ascending any Ace to a Foundation immediately grants +0.40× Mult and +2 half-marks.',
},
fools_bells: {
id: 'fools_bells',
guild: 'hearth',
name: 'Tarnished Collar Bell',
cost: 4,
rarity: 'Common',
icon: 'mask',
color: '#c46c8a',
description: 'Unlocks 1 permanent Any-Color tableau column (Column 1, or the next locked column if already unlocked).',
},
smugglers_satchel: {
id: 'smugglers_satchel',
guild: 'wayfarer',
name: 'Twin Belt Pockets',
cost: 6,
rarity: 'Uncommon',
icon: 'deck',
color: '#ba883c',
description: 'Unlocks a second Brass PARK slot and awards bonus Base Points whenever you park a card.',
},
prismatic_prism: {
id: 'prismatic_prism',
guild: 'alchemist',
name: 'Flawed Window Pane',
cost: 6,
rarity: 'Uncommon',
icon: 'diamond',
color: '#a33854',
description: 'Playing any Smudged Ink card onto the tableau grants +65 Base Points and +0.25× Mult.',
},
empty_throne: {
id: 'empty_throne',
guild: 'crown',
name: 'Blank Vellum Writ',
cost: 6,
rarity: 'Uncommon',
icon: 'scroll',
color: '#bd923c',
description: 'ANY face-up card or valid stack may be placed into an empty tableau column (not just Kings).',
},
bridge_of_two: {
id: 'bridge_of_two',
guild: 'vanguard',
name: 'Two-Step Span',
cost: 7,
rarity: 'Rare',
icon: 'chain',
color: '#b45a3e',
description: 'Cards on the tableau may also stack 2 ranks lower (e.g. Red 6 onto Black 8) to bridge gaps.',
},
};
export const RELIC_LIST = Object.values(RELICS);
export const SCROLLS = {
scroll_of_dawn: {
id: 'scroll_of_dawn',
name: 'Dawn Watch Dispatch',
cost: 3,
needsTarget: 'facedown',
icon: 'sun',
color: '#c88e36',
description: 'Click any face-down tableau card to reveal it immediately (+60 Points).',
},
alchemists_wax: {
id: 'alchemists_wax',
name: 'Note in Smudged Ink',
cost: 3,
needsTarget: 'faceup',
icon: 'quill',
color: '#9e282d',
description: 'Click any face-up card to permanently mark it Smudged Ink (counts as Red & Black).',
},
artisans_leaf: {
id: 'artisans_leaf',
name: 'Pressed-Pane Letter',
cost: 4,
needsTarget: 'faceup',
icon: 'diamond',
color: '#347696',
description: 'Click any face-up card to permanently mark it Leaded-Glass (×2 Foundation Pts).',
},
scroll_of_midas: {
id: 'scroll_of_midas',
name: 'Gilt-Edged Writ',
cost: 4,
needsTarget: 'faceup',
icon: 'coin',
color: '#cc9c38',
description: 'Click any face-up card to permanently mark it Gilt-Inked (+30 Pts & +2 half-marks) and gain +3 half-marks.',
},
royal_pardon: {
id: 'royal_pardon',
name: "Chandler's Requisition",
cost: 4,
needsTarget: null,
icon: 'candle',
color: '#b54a34',
description: 'Relights +1 Vigil Candle (extra Draw pass) and grants +0.5× Mult this night.',
},
sands_of_return: {
id: 'sands_of_return',
name: 'Unsent Postscript',
cost: 3,
needsTarget: null,
icon: 'rewind',
color: '#6380ab',
description: 'Grants +2 Rewinds this night and +0.25× Mult immediately.',
},
scroll_of_fortune: {
id: 'scroll_of_fortune',
name: 'Letter from the Reach',
cost: 3,
needsTarget: null,
icon: 'scroll',
color: '#4c866e',
description: 'Shuffles Stock & Waste back into Stock without burning a Vigil Candle and grants +0.30× Mult.',
},
scroll_of_anarchy: {
id: 'scroll_of_anarchy',
name: "A Fool's Margin Note",
cost: 3,
needsTarget: 'column',
icon: 'mask',
color: '#b54c6e',
description: 'Click any tableau card to make its entire column allow Any-Color stacks this night (+0.25× Mult).',
},
scroll_of_pendulum: {
id: 'scroll_of_pendulum',
name: 'Two-Way Cipher',
cost: 3,
needsTarget: 'faceup',
icon: 'powers',
color: '#367d5d',
description: 'Click any face-up card to permanently mark it Two-Way Ink (build UP or DOWN ±1 rank & K↔A wrap).',
},
scroll_of_keystone: {
id: 'scroll_of_keystone',
name: 'Cornerstone Deed',
cost: 3,
needsTarget: 'faceup',
icon: 'masonry',
color: '#6f4eb0',
description: 'Click any face-up card to permanently mark it Cornerstone (place at top or bottom of ANY stack).',
},
};
export const EARLY_RELIC_IDS = [
'fools_bells',
'smugglers_dish',
'smugglers_satchel',
'empty_throne',
'scout_lantern',
'crimson_chalice',
'iron_gauntlet',
'tavern_bell',
'chroniclers_quill',
'kings_decree',
'heralds_trumpet',
'bountiful_ledger',
];
export const EARLY_SCROLL_IDS = [
'scroll_of_dawn',
'alchemists_wax',
'scroll_of_anarchy',
'scroll_of_pendulum',
'scroll_of_keystone',
'royal_pardon',
'scroll_of_midas',
];
export const SCROLL_LIST = Object.values(SCROLLS);
export const TAVERN_PERILS = [
{
id: 'cursed_suit',
name: 'Copper-Tainted Suit',
description: 'One suit scores half Base Points on the tableau until its Ace ascends to a Foundation.',
},
{
id: 'sealed_col7',
name: 'Grey-Choked Column 7',
description: 'Cards cannot move out of Column 7 until you ascend at least 1 Ace to a Foundation.',
},
{
id: 'leadened_stock',
name: 'Ash-Heavy Deck',
description: 'Drawing from Stock costs -2 Points per card already in Waste (up to -16), rewarding board play.',
},
{
id: 'short_wick',
name: 'The Thin Tallow',
description: 'Begin this night with 1 fewer Vigil Candle (min 1), but earn +3 bonus half-marks if the ward holds.',
},
];
export const BOSS_DECREES = [
{
id: 'frost_tax',
name: 'The Grey Rime',
description: 'Columns 1 & 2 are rimed in grey frost and score 0 Points until you ascend a Red card to a Foundation.',
},
{
id: 'crowns_toll',
name: 'The Clipped Coin',
description: 'Stock switches to Draw-3, but every 3rd Waste card drawn grants +45 bonus Points.',
},
{
id: 'cursed_court',
name: 'The Hush of the Gallery',
description: 'Face cards (J, Q, K) cannot ascend to Foundations until at least 2 Aces are placed.',
},
{
id: 'dimmed_wick',
name: 'Ash on the Wick',
description: 'You begin with 1 fewer Vigil Candle this night, but all Foundation plays gain +0.15× extra Mult.',
},
{
id: 'iron_tithe',
name: 'The Copper Tithe',
description: 'Drawing from Stock costs -10 Points (min 0), but every Foundation ascend grants +40 extra Base Points.',
},
{
id: 'tax_collector',
name: 'The Pinch & Toll',
description: 'Redrawing Stock costs 2 half-marks (or -15% Points if pock-poor), but every Foundation ascend pays +1 half-mark.',
},
{
id: 'twin_lock',
name: 'The Rusted Latch',
description: 'Brass PARK slots stay latched until you clear an empty column or ascend 3 cards to Foundations.',
},
];
export const OULDEON_VICTORY_LINES = [
'The ward holds. Do not look so surprised.',
'Dawn, again. The grey remains unimpressed.',
'Another night, kept. Nobody will thank her. Good.',
'The sun arrives, as if it had something to do with it.',
'She holds. The castle takes the credit. Castles do.',
'Morning. The candles are shorter. So is the list of complaints.',
'The grey withdraws a step. It is not defeat. It is manners.',
'Dawn finds her where it left her. That is the job.',
'Somewhere in the east, something is disappointed. Let it be.',
'Well dealt. I will not say it twice.',
];
export const OULDEON_DEFEAT_LINES = [
'The light flickers. It does that.',
'A poor night. The castle did not fall. Mark that.',
'Sit. Breathe. The cards are not going anywhere. Neither is she.',
'The ward bent. Bent is not broken. Deal.',
'Every warden before her lost a night. None of them stopped there.',
'Hm. Again, then.',
'The grey took a little. It always takes a little. She takes it back.',
'Not every night is won. Every night is kept. Those are different words.',
'Shuffle. The stone is patient. Learn from it.',
'You looked away. So did she. Look again.',
];
export function pickOuldeonLine(pool, recentLines = [], rngFn = Math.random) {
if (!Array.isArray(pool) || pool.length === 0) return { line: '', recent: [] };
const blocked = new Set((Array.isArray(recentLines) ? recentLines : []).slice(-3));
const candidates = pool.filter((line) => !blocked.has(line));
const list = candidates.length > 0 ? candidates : pool;
const raw = typeof rngFn === 'function' ? Number(rngFn()) : Math.random();
const idx = Math.floor(Math.max(0, Math.min(0.999999, raw)) * list.length);
const line = list[idx];
const nextRecent = [...(Array.isArray(recentLines) ? recentLines : []), line].slice(-3);
return { line, recent: nextRecent };
}
export const CAMPAIGN_CHAPTERS = [
{
chapter: 1,
act: 1,
actName: 'Act I · The Vigil Begins',
title: 'The First Watch',
narrator: 'Ouldeon',
loreIntro:
'Her first night. Do not expect fanfare. A woman, a candle, fifty-two cards. The light shines upon us today. Watch.',
guidanceTip:
'Reach the Ward Strength mark to bank half-marks and Embers. Clear every card to win the Night and move on. Fall short and nothing permanent is lost.',
victoryLore: 'At dawn, the Carters reach the gate.',
defeatLore: null,
eryss: {
dusk: 'Mother kept this chair warm for sixty years. It is cold now. Fine. I will warm it.',
dawn: 'One night. She did twenty-one thousand of them. I have done one.',
fallen: 'Again, then. The stone does not care how I feel about it.',
},
},
{
chapter: 2,
act: 1,
actName: 'Act I · The Vigil Begins',
title: 'Ash on the Sill',
narrator: 'Ouldeon',
loreIntro:
'By the second night the air smells faintly of ash, and someone always knocks at a lighted window. Do not answer without looking first.',
guidanceTip:
'Combine Keepsakes, Letters, and Callers at the Window to bend Klondike rules and raise Ward Strength faster. Your Keepsakes stay intact if you retry.',
victoryLore: 'She pours cold tea and resets the deck.',
defeatLore: null,
eryss: {
dusk: 'Ash on the sill. Nothing is burning. Something, somewhere, is.',
dawn: 'Someone knocked twice in the night. I did not open. Mother would have. Mother had more practice.',
fallen: 'My hands are too quick. Slow hands. Hers were slow.',
},
},
{
chapter: 3,
act: 1,
actName: 'Act I · The Vigil Begins',
title: 'The Copper Well',
narrator: 'Ouldeon',
loreIntro:
'Well water tastes of copper before the crops fail. They call it the Wither: the land forgetting how to be alive, beginning in the east. Tonight the grey leans harder on the door. Steady.',
guidanceTip:
'Pressure Nights impose a Boss Decree shown beneath the title. Reach Ward Strength to hold the gate and enter Act II.',
victoryLore: 'The Crossroads Shrine opens before dawn.',
defeatLore: null,
eryss: {
dusk: 'The well tastes of pennies. The cook says it is the pipes. We do not have pipes.',
dawn: 'Fifteen wagons at the gate this morning. Last spring it was forty. I count them. Someone should.',
fallen: 'Draw water. Boil it. Deal again.',
},
},
{
chapter: 4,
act: 2,
actName: 'Act II · The Three Ridges',
title: 'The Brass Glass',
narrator: 'Ouldeon',
loreIntro:
'She keeps a telescope for the same reason you keep a grudge: to see what is coming and pretend otherwise. Watch the three ridges.',
guidanceTip:
'Act II plays as Tri-Peaks. Clear the three ridges by tapping any exposed card one rank higher or lower than your active card; suit is ignored and K wraps to A. Saved Embers can furnish the Chamber between nights.',
victoryLore: 'Three ridges cleared before first light. She lowers the brass glass. Enough.',
defeatLore: null,
eryss: {
dusk: "Mother's glass. Her thumbprint is still on the brass. I have not cleaned it. I will not.",
dawn: "The Herdsman's Lantern is up over the third ridge. When it stands alone, the sky falls. It is not alone tonight. Good.",
fallen: 'The glass shows me what is coming. It has never once shown me how to stop it.',
},
},
{
chapter: 5,
act: 2,
actName: 'Act II · The Three Ridges',
title: 'Empty Steadings',
narrator: 'Ouldeon',
loreIntro:
'Chimneys without smoke along the eastern road. The grey is patient in the valley tonight. Count two cards ahead before touching the deck.',
guidanceTip:
'Smudged Ink and Cornerstone cards play on any rank in Tri-Peaks, while Two-Way Ink and Two-Step Span leap two ranks.',
victoryLore: null,
defeatLore: null,
eryss: {
dusk: "Harrow's steading, dark. The Tolley place, dark. I knew the names of their dogs.",
dawn: 'A thread of smoke at the Tolley place. A traveller, probably. I will pretend it is them.',
fallen: 'Count the chimneys again. Count them slower.',
},
},
{
chapter: 6,
act: 2,
actName: 'Act II · The Three Ridges',
title: 'The Eastern Haze',
narrator: 'Ouldeon',
loreIntro:
'The eastern haze does not hurry. It has never needed to. Tonight the grey leans harder on the door. Begin.',
guidanceTip:
'Clearing a Ridge Summit raises your multiplier at once. Clear summits early in a chain to lift every card that follows.',
victoryLore: 'The ridges hold until sunrise. Behind her, the long corridor of the Gallery waits.',
defeatLore: null,
eryss: {
dusk: 'The haze has a smell now. Old pages. Wet ash. Something dry trying to remember rain.',
dawn: 'It stopped at the second ridge. It has stopped there before. It does not stay stopped.',
fallen: 'It does not hurry. I can learn that from it.',
},
},
{
chapter: 7,
act: 3,
actName: 'Act III · The Gallery of Queens',
title: 'Painted Eyes',
narrator: 'Ouldeon',
loreIntro:
'Generations of queens stare down from the walls. They have opinions. They are too dead to share them. Count carefully.',
guidanceTip:
'Act III plays as Pyramid. All 28 cards lie face-up from the first turn. Pair any two exposed cards summing to 13 (A=1, J=11, Q=12), and tap Kings solo.',
victoryLore: 'Even the portraits look mildly mollified.',
defeatLore: null,
eryss: {
dusk: 'Eleven queens on this wall and one empty frame. They hung it the day I was born. Subtle, my family.',
dawn: 'Queen Isolde looks disappointed. She looks disappointed in every portrait. It was her face.',
fallen: 'Every one of them lost a night or two. Nobody painted those.',
},
},
{
chapter: 8,
act: 3,
actName: 'Act III · The Gallery of Queens',
title: 'Letters from Morwen',
narrator: 'Ouldeon',
loreIntro:
'A stack of tied letters sits beside the inkwell — her mother’s hand, steady to the last line. The hall grows cold around the candle. Deal.',
guidanceTip:
'Smudged Ink pairs with any card in Pyramid, Cornerstone clears solo like a King, and Two-Way Ink or Two-Step Span accept sums of 12, 13, or 14.',
victoryLore: null,
defeatLore: null,
eryss: {
dusk: 'She left letters. To Eryss, the first night alone. To Eryss, the first bad night. I am saving that one.',
dawn: 'I opened the one marked the first good night. It says: Do not get used to it. Thank you, Mother.',
fallen: 'Tonight I open the other one.',
},
},
{
chapter: 9,
act: 3,
actName: 'Act III · The Gallery of Queens',
title: 'The Weight of Stone',
narrator: 'Ouldeon',
loreIntro:
'We are not royalty, her mother once wrote. We are architecture. Tonight the grey tests the mortar. Watch.',
guidanceTip:
'Look for Pyramid-to-Pyramid pairs before drawing Stock. Saving Vigil Candles lets you cycle back for trapped high ranks.',
victoryLore: 'The Gallery stands quiet at dawn. Down the cold stair, the stone hums.',
defeatLore: null,
eryss: {
dusk: 'We are not royalty. We are architecture. She wrote it like a joke. It was not a joke.',
dawn: 'Down the stair the stone is humming. I have never heard it hum. I do not like that I like it.',
fallen: 'Architecture does not get tired. I do. Again.',
},
},
{
chapter: 10,
act: 4,
actName: 'Act IV · The Heart of the Ward',
title: 'The Faint Blue Pulse',
narrator: 'Ouldeon',
loreIntro:
'Everything in a castle is carried by something. Ask the stone what carries it. No. Do not ask.',
guidanceTip:
'Act IV plays as FreeCell. All 52 cards lie open across 8 columns with 4 Reserve Cells above. Keep cells and empty columns open to move whole sequences at once.',
victoryLore: 'The pale blue light steadies. Dawn takes its place on the sill.',
defeatLore: null,
eryss: {
dusk: 'Forty-one steps down. The stone is warm, which stones are not. I put my hand on it, the way she did.',
dawn: 'The pulse slowed to match mine. Or mine slowed to match it. I would rather not know which.',
fallen: 'It flickered. So did I.',
},
},
{
chapter: 11,
act: 4,
actName: 'Act IV · The Heart of the Ward',
title: 'Four Quiet Cells',
narrator: 'Ouldeon',
loreIntro:
'Four small cells to hold what cannot yet be placed. The frost creeps inward from the stair. Patience is not meekness; it is arithmetic.',
guidanceTip:
'Empty columns double how many cards you can move in one Supermove, and unspent Vigil Candles pay extra half-marks at dawn.',
victoryLore: null,
defeatLore: null,
eryss: {
dusk: 'Four cells under the stair. Mother kept winter apples in them. I keep what cannot be used yet. Same idea.',
dawn: 'Patience. She was better at it. I am getting better at pretending.',
fallen: 'Too much held, too little placed. Let some of it go.',
},
},
{
chapter: 12,
act: 4,
actName: 'Act IV · The Heart of the Ward',
title: 'What Carries the Wall',
narrator: 'Ouldeon',
loreIntro:
'Tonight the grey leans harder on the door. Every wall has something behind it. Watch what is behind this one. Begin.',
guidanceTip:
'Reach Ward Strength or clear all 52 cards to hold the Heart of the Ward and enter Act V.',
victoryLore: 'Beyond the parapet, grey threads stir.',
defeatLore: null,
eryss: {
dusk: 'People call Greyveil my cage. The cage is not the castle.',
dawn: 'The cage is how much you care about what is inside it. I care a great deal. That is the whole trap, and I walked in gladly.',
fallen: 'The wall held. I did not. The wall wins.',
},
},
{
chapter: 13,
act: 5,
actName: 'Act V · The Grey Web',
title: 'Dry Branches',
narrator: 'Ouldeon',
loreIntro:
'It spreads the way gossip does: quietly, and with great enthusiasm. Mind the threads.',
guidanceTip:
'Act V plays as 52-card Two-Color Spider. Build descending on any color, drag matching-color runs together, and untangle early columns to weave 13-card K to A ribbons into the 4 Vaults.',
victoryLore: null,
defeatLore: null,
eryss: {
dusk: 'The orchard has gone grey from the east side in. Half a tree, alive. Half a tree, remembering.',
dawn: 'One branch on the west side put out a leaf. Small. Stubborn. I approve of it.',
fallen: 'Grey spreads. So does patience, if you let it.',
},
},
{
chapter: 14,
act: 5,
actName: 'Act V · The Grey Web',
title: 'Black-Eyed Strangers',
narrator: 'Ouldeon',
loreIntro:
'Figures stand beyond the ditch, moving without haste and blinking not at all. Mist hangs low across the orchard wall. Keep your hands steady.',
guidanceTip:
'Empty columns are priceless in Spider. Set off-color cards aside to unite long matching-color runs and sweep a 13-card Vault.',
victoryLore:
'They turn back into the mist before sunrise. What was done to them can be undone. Not here. Not by her. Not yet.',
defeatLore: null,
eryss: {
dusk: 'There are people beyond the ditch who do not blink. I know one of them. He sold me candles every winter.',
dawn: 'The candle-seller looked back once, at the edge of the mist. I am choosing to believe that means something.',
fallen: 'Do not look at their eyes. Look at the cards.',
},
},
{
chapter: 15,
act: 5,
actName: 'Act V · The Grey Web',
title: 'The Unblinking Gate',
narrator: 'Ouldeon',
loreIntro:
'The web draws taut against the iron bars. Tonight the grey leans harder on the door. Watch what she does with her hands.',
guidanceTip:
'Reach Ward Strength or sweep all 4 Vaults to hold Act V and step into Act VI.',
victoryLore: 'The threads slacken at first light. One last stretch of dark remains.',
defeatLore: null,
eryss: {
dusk: 'The threads are on the gate now, fine as hair. The iron is cold enough to hurt. I keep my hand on it anyway.',
dawn: 'The threads slacken. Every night matters. The next few matter more.',
fallen: 'My hands are shaking. Fine. Shaking hands can still deal.',
},
},
{
chapter: 16,
act: 6,
actName: 'Act VI · The Long Night',
title: 'The Outer Portcullis',
narrator: 'Ouldeon',
loreIntro:
'The longest night is not the darkest. It is merely the one you have been avoiding. Begin.',
guidanceTip:
'Act VI plays as Yukon. All 52 cards lie across 7 deep columns with no draw pile. Lift any face-up card carrying every card below it onto an alternating parent.',
victoryLore: null,
defeatLore: null,
eryss: {
dusk: 'The outer gate first. Then the inner. Then me. That is the order. I have made my peace with the order.',
dawn: 'The outer gate held. I ate bread standing up. Mother would have sat down. Mother had more time.',
fallen: 'Back to the outer gate. It is not going anywhere.',
},
},
{
chapter: 17,
act: 6,
actName: 'Act VI · The Long Night',
title: 'A Pinch and a Prayer',
narrator: 'Ouldeon',
loreIntro:
'Ash drifts across the courtyard cobbles. The iron gate groans against a windless night. She does not pray; she counts.',
guidanceTip:
'Ascend Aces and 2s early before burying them under deep group lifts, and tap your Candelabra if the columns pin down.',
victoryLore: null,
defeatLore: null,
eryss: {
dusk: 'Cook left a prayer card on my tray. I put it under the candle. It can help hold the light.',
dawn: 'I counted to fifty-two six hundred times last night. No one prays that much.',
fallen: 'Count again. From one.',
},
},
{
chapter: 18,
act: 6,
actName: 'Act VI · The Long Night',
title: 'The Turning of Dawn',
narrator: 'Ouldeon',
loreIntro:
'Every card on the oak table. Every candle counted. Tonight the grey leans with all its weight upon the gate. Sit down. Deal.',
guidanceTip:
'The final watch of all 6 Acts. Reach Ward Strength or clear all 52 cards to see dawn break over Greyveil and unlock The Watch Goes On.',
victoryLore:
'Dawn breaks cold and clear over Greyveil. The ward holds. She sets the deck square on the oak, and waits for dusk.',
defeatLore: null,
eryss: {
dusk: 'Every candle in the castle is lit. Every card is on the table. If the grey wants Greyveil tonight, it can wait its turn.',
dawn: 'Sixty years, Mother. I have done eighteen nights. Do not laugh.',
fallen: 'Not tonight, then. Tomorrow is also a night.',
},
},
];
export const EXPEDITION_UNLOCK_RULES = {
daily_chronicle: {
id: 'daily_chronicle',
name: 'Daily Deal',
unlockChapter: 2,
requirementText: 'Hold Night 1 to unlock',
},
alternate_decks: {
id: 'alternate_decks',
name: 'Alternate Decks & Seeds',
unlockChapter: 3,
requirementText: 'Hold Night 2 to unlock',
},
royal_stakes: {
id: 'royal_stakes',
name: 'Harder Vigils & Trials',
unlockChapter: 4,
requirementText: 'Hold Act I (Night 3) to unlock',
},
};
export const CALIBRATED_NIGHT_TARGETS = [
2200, 1850, 4950,
4500, 4400, 5850,
1850, 1650, 3900,
225, 250, 700,
600, 575, 875,
4400, 3550, 6900,
];
const VARIANT_ACT_INDEX = {
klondike: 0,
tripeaks: 1,
pyramid: 2,
freecell: 3,
spider: 4,
yukon: 5,
};
export function getEncounterConfig(
roundNumber,
rngSeed = 0,
stakeId = 'oak',
forcedGameMode = null,
activeTrials = []
) {
const stake = ROYAL_STAKES[stakeId] || ROYAL_STAKES.oak;
const trialSet = new Set(Array.isArray(activeTrials) ? activeTrials : []);
const ante = Math.floor((roundNumber - 1) / 3) + 1;
const stageInAnte = ((roundNumber - 1) % 3) + 1;
const isBoss = stageInAnte === 3;
let gameMode = getGameModeForRound(roundNumber, forcedGameMode);
if (!forcedGameMode && trialSet.has('anthology_shuffle')) {
const modePool = ['klondike', 'tripeaks', 'pyramid', 'freecell', 'spider', 'yukon'];
const offset = Math.abs(rngSeed) % modePool.length;
gameMode = modePool[(roundNumber - 1 + offset) % modePool.length];
}
const variant = SOLITAIRE_VARIANTS[gameMode] || SOLITAIRE_VARIANTS.klondike;
const variantActIdx = VARIANT_ACT_INDEX[gameMode] ?? 0;
const calibratedIdx =
roundNumber >= 1 && roundNumber <= CALIBRATED_NIGHT_TARGETS.length && !forcedGameMode && !trialSet.has('anthology_shuffle')
? roundNumber - 1
: variantActIdx * 3 + (stageInAnte - 1);
const baseTarget = CALIBRATED_NIGHT_TARGETS[calibratedIdx] || 2200;
const endlessScale = roundNumber > CALIBRATED_NIGHT_TARGETS.length ? Math.pow(1.22, ante - 6) : 1.0;
const stakeMult = isBoss ? stake.bossTargetMult : stake.targetMult;
let trialTargetMult = 1.0;
if (trialSet.has('midas_touch')) trialTargetMult *= 1.25;
if (trialSet.has('chrono_rush')) trialTargetMult *= 1.3;
const targetScore =
Math.max(100, Math.round((baseTarget * endlessScale * stakeMult * trialTargetMult) / 25) * 25);
const chapterDef = CAMPAIGN_CHAPTERS[roundNumber - 1] || null;
const endlessTitles = ['Another Dusk', 'The Grey Season', 'The Lantern Year'];
const title = chapterDef
? chapterDef.title
: endlessTitles[stageInAnte - 1] || 'The Long Watch';
let bossDecree = null;
let peril = null;
const isNonKlondike = gameMode === 'tripeaks' || gameMode === 'pyramid';
if (isBoss || trialSet.has('jesters_carnival')) {
const decreePool =
gameMode === 'freecell' || gameMode === 'yukon'
? BOSS_DECREES.filter((d) => ['cursed_court', 'dimmed_wick', 'frost_tax'].includes(d.id))
: gameMode === 'spider'
? BOSS_DECREES.filter((d) => ['dimmed_wick', 'frost_tax', 'iron_tithe'].includes(d.id))
: isNonKlondike
? BOSS_DECREES.filter((d) => ['dimmed_wick', 'iron_tithe', 'tax_collector'].includes(d.id))
: BOSS_DECREES;
const rawDecree = decreePool[(ante - 1 + Math.abs(rngSeed % decreePool.length)) % decreePool.length];
if (gameMode === 'tripeaks' && rawDecree) {
const descMap = {
dimmed_wick: 'Begin with 1 fewer Vigil Candle, but every Ridge summit & chain scores +0.15× extra Mult.',
iron_tithe: 'Drawing from Stock costs -10 Points (min 0), but every Ridge card cleared grants +30 extra Base Points.',
tax_collector: 'Redrawing Stock costs 2 half-marks (or -15% Points if empty), but every Ridge summit pays +3 half-marks.',
};
bossDecree = { ...rawDecree, description: descMap[rawDecree.id] || rawDecree.description };
} else if (gameMode === 'pyramid' && rawDecree) {
const descMap = {
dimmed_wick: 'Begin with 1 fewer Vigil Candle, but every Sum-13 Pair & Solo King scores +0.15× extra Mult.',
iron_tithe: 'Drawing from Stock costs -10 Points (min 0), but every Pyramid clear grants +35 extra Base Points.',
tax_collector: 'Redrawing Stock costs 2 half-marks (or -15% Points if empty), but every Pyramid Row Clear pays +3 half-marks.',
};
bossDecree = { ...rawDecree, description: descMap[rawDecree.id] || rawDecree.description };
} else if (gameMode === 'spider' && rawDecree) {
const descMap = {
dimmed_wick: 'Begin with 1 fewer Vigil Candle, but every 13-card K→A run grants +0.35× extra Mult.',
frost_tax: 'Columns 1 & 2 are rimed in frost and score half Points until you complete your first 13-card run.',
iron_tithe: 'Dealing a Stock Wave costs -15 Points (min 0), but every same-color link grants +25 extra Base Points.',
};
bossDecree = { ...rawDecree, description: descMap[rawDecree.id] || rawDecree.description };
} else {
bossDecree = rawDecree;
}
} else if (ante >= 2 && stageInAnte === 2) {
const perilPool =
gameMode === 'freecell' || gameMode === 'spider' || gameMode === 'yukon'
? TAVERN_PERILS.filter((p) => ['cursed_suit', 'short_wick'].includes(p.id))
: isNonKlondike
? TAVERN_PERILS.filter((p) => ['short_wick', 'leadened_stock'].includes(p.id))
: TAVERN_PERILS;
const rawPeril = perilPool[(ante - 2 + Math.abs(rngSeed % perilPool.length)) % perilPool.length];
if (rawPeril.id === 'cursed_suit') {
const cursedSuit = SUITS[Math.abs((rngSeed + roundNumber) % SUITS.length)];
const sm = SUIT_META[cursedSuit];
peril = {
...rawPeril,
cursedSuit,
name: `Cursed ${sm.symbol} ${cursedSuit[0].toUpperCase() + cursedSuit.slice(1)}`,
description: `${sm.symbol} cards score half Base Points on the tableau until the ${sm.symbol} Ace ascends.`,
};
} else {
peril = { ...rawPeril };
}
}
return {
roundNumber,
chapter: roundNumber,
ante,
stageInAnte,
isBoss,
isCampaignFinale: roundNumber === CAMPAIGN_FINAL_ROUND,
gameMode,
variant,
actName: chapterDef ? chapterDef.actName : `The Watch Goes On · Act ${ante}`,
title,
narrator: chapterDef?.narrator || 'Ouldeon',
loreIntro:
chapterDef?.loreIntro ||
'Another dusk over Greyveil. The grey has not grown tired. Neither, it appears, has she.',
guidanceTip: chapterDef?.guidanceTip || '',
victoryLore: chapterDef ? chapterDef.victoryLore : null,
defeatLore: chapterDef ? chapterDef.defeatLore : null,
eryss: chapterDef?.eryss || {
dusk: 'Candles trimmed. Pack squared. Another dusk.',
dawn: 'One more night kept. One more morning earned.',
fallen: 'Not this deal. Again, then.',
},
targetScore,
rewardGold:
(isBoss
? 8 + ante + (stake.bossGoldBonus || 0)
: 4 + stageInAnte + Math.floor((ante - 1) / 2)) +
(peril?.id === 'short_wick' ? 3 : 0),
bossDecree,
peril,
};
}
export const CROSSROADS_BOONS = {
guildsmith_anvil: {
id: 'guildsmith_anvil',
name: "The Master's Seal",
tagline: 'Every House Strengthened',
icon: 'guide',
color: '#c8923a',
description: 'Permanently levels up all 4 House Charters by +1 Level immediately.',
},
reliquary_expansion: {
id: 'reliquary_expansion',
name: 'Broadened Keepsake Shelf',
tagline: 'Extra Keepsake Slot',
icon: 'powers',
color: '#b48234',
description: 'Permanently unlocks +1 Keepsake Shelf slot (up to 7) and awards +3 half-marks.',
},
tallow_shrine: {
id: 'tallow_shrine',
name: "Chandler's Blessing",
tagline: 'Enduring Flame & Sand',
icon: 'candle',
color: '#d48438',
description: 'Permanently grants +1 Vigil Candle and +1 Rewind at the start of every future night.',
},
royal_mint: {
id: 'royal_mint',
name: "Merchant's Strongbox",
tagline: 'Heavy Silver Purse',
icon: 'coin',
color: '#c9a038',
description: 'Immediately awards +12 half-marks (a Crown’s weight in silver) and raises dawn interest cap by +3 half-marks.',
},
alchemist_blessing: {
id: 'alchemist_blessing',
name: 'Ink & Wax Casket',
tagline: 'Triple Deck Marks',
icon: 'flask',
color: '#7c4e94',
description: 'Stamps 1 Crimson & 1 Ward-Blue Wax Seal onto unsealed deck cards and marks 1 card Leaded-Glass.',
},
scroll_satchel: {
id: 'scroll_satchel',
name: 'Deepened Letter Pouch',
tagline: 'Extra Letter Slot',
icon: 'scroll',
color: '#4f8a76',
description: 'Permanently unlocks +1 Letter Pouch slot (up to 5) and delivers 2 random Letters.',
},
jesters_charter: {
id: 'jesters_charter',
name: "The Fool's Licence",
tagline: 'Rule-Bending Freedom',
icon: 'mask',
color: '#b54c6e',
description: 'Permanently unlocks +2 additional Any-Color tableau columns for the rest of this vigil.',
},
smugglers_vault: {
id: 'smugglers_vault',
name: 'Hidden Tray',
tagline: 'Extra Reserve Slot',
icon: 'deck',
color: '#ba883c',
description: 'Permanently unlocks +1 Brass PARK slot (up to 2) and immediately awards +4 half-marks.',
},
};
export const CROSSROADS_BOON_LIST = Object.values(CROSSROADS_BOONS);
export const CHRONICLE_DEEDS = [
{
id: 'first_tribute',
name: 'First Dawn',
icon: 'banner',
description: 'Hold the ward through your first night at Greyveil.',
},
{
id: 'boss_slayer',
name: 'Held Against Pressure',
icon: 'crown',
description: "Endure a Wither's Pressure night and see dawn.",
},
{
id: 'crown_cascade',
name: 'Clean Clear to Dawn',
icon: 'sparkle',
description: 'Clear all 52 cards cleanly off the oak table.',
},
{
id: 'unbroken_chain',
name: 'Steady Hand',
icon: 'flame',
description: 'Reach a 7-move Streak in a single vigil.',
},
{
id: 'high_roller',
name: 'Bright Ward',
icon: 'fleur',
description: 'Reach 2,500 or more Ward Strength in a single night.',
},
{
id: 'master_alchemist',
name: 'Ink & Wax Master',
icon: 'flask',
description: 'Hold 5 or more Inked or Wax-Sealed cards in your deck.',
},
{
id: 'wayfarer_legend',
name: 'The Gallery Reached',
icon: 'compass',
description: 'Reach Act III: The Gallery of Queens (Night 7 or beyond).',
},
{
id: 'daily_chronicler',
name: 'Daily Deal Kept',
icon: 'sun',
description: 'Hold the ward in a Daily Deal.',
},
{
id: 'throne_victor',
name: 'Solitary Warden',
icon: 'crown',
description: 'Hold the ward across all 6 Acts (Night 18) until dawn breaks over Greyveil.',
},
{
id: 'guildmaster',
name: 'Two Houses Sworn',
icon: 'powers',
description: 'Activate 2 different House of the Reach Synergies simultaneously.',
},
{
id: 'peak_summit',
name: 'Ridge Watcher',
icon: 'peak',
description: 'Clear a Ridge Summit in Act II: The Three Ridges.',
},
{
id: 'gilded_apex',
name: 'Keeper of the Gallery',
icon: 'pyramid',
description: 'Clear a full row or apex in Act III: The Gallery of Queens.',
},
{
id: 'silk_weaver',
name: 'Grey Web Unwoven',
icon: 'sparkle',
description: 'Complete a 13-card K→A run in Act V: The Grey Web.',
},
{
id: 'unbound_delver',
name: 'Dawn at the Gate',
icon: 'key',
description: 'Hold a night in Act IV: The Heart of the Ward or Act VI: The Long Night.',
},
];
export const CHAMBER_UPGRADES = {
sovereign_candelabra: {
id: 'sovereign_candelabra',
name: "The Warden's Candelabra",
subtitle: 'Iron candelabra — each lit taper buys one deck redraw',
art: './assets/ornament-candelabra.webp',
tierArts: [
'./assets/ornament-candelabra.webp',
'./assets/ornament-candelabra.webp',
'./assets/ornament-candelabra-arcane.webp',
'./assets/ornament-candelabra-arcane.webp',
],
tierNames: [
'Three-Candle Iron Candelabra',
'Four-Branch Tower Candelabra',
'Five-Wick Watch Candelabra',
"Warden's Sapphire Candelabra",
],
revealChapter: 1,
giftedAtStart: true,
maxLevel: 4,
costs: [0, 14, 30, 54],
tierDescriptions: [
'Gifted at First Watch: Lights 3 Vigil Candles (3 deck redraws) every night.',
'Expands to 4 Vigil Candles (+1 redraw) & +0.10× starting Multiplier.',
'Expands to 5 Vigil Candles — bottom flame is a Sapphire Ward-Flame (burns last, grants Veil-Sight peek at top Draw card) & +0.20× Mult.',
'5 Candles (2 Sapphire Ward-Flames burning last with Veil-Sight peek): each snuffed flame grants +0.25× Mult, plus +0.30× starting Mult.',
],
},
hearth_brazier: {
id: 'hearth_brazier',
name: 'The Chamber Hearth',
subtitle: 'Stone hearth that keeps the chill out and fills her purse',
art: './assets/ornament-hearth.webp',
revealChapter: 1,
maxLevel: 3,
costs: [10, 24, 46],
tierDescriptions: [
'Start every watch with +1 half-mark.',
'Start every watch with +2 half-marks.',
'Start every watch with +3 half-marks.',
],
},
wayfarer_tapestry: {
id: 'wayfarer_tapestry',
name: 'Tapestry of the Queens',
subtitle: 'Faded wool weaving — draws better terms from the carters',
art: './assets/ornament-tapestry.webp',
revealChapter: 2,
maxLevel: 3,
costs: [16, 32, 56],
tierDescriptions: [
'Carters at the Gate cart checks start -1 hm cheaper (min 2 hm).',
'Cheaper cart checks + your first cart check each watch is Free.',
'Cheaper cart checks, 1 Free check, +1 bonus half-mark every dawn & +1 permanent Reserve Tray (PARK) slot.',
],
},
chronomancer_hourglass: {
id: 'chronomancer_hourglass',
name: 'The Window-Sill Sandglass',
subtitle: 'Brass and dark sand for steadier turns',
art: './assets/ornament-hourglass.webp',
revealChapter: 2,
maxLevel: 3,
costs: [18, 36, 62],
tierDescriptions: [
'+1 Rewind charge at the start of every night.',
'+1 Rewind every night & +1 bonus Vigil Candle throughout Act I.',
'+2 Rewinds every night & +1 bonus Vigil Candle throughout Act I.',
],
},
brass_telescope: {
id: 'brass_telescope',
name: 'The Brass Telescope',
subtitle: 'Set by the eastern embrasure to watch the ridge road',
art: './assets/item-hourglass-sands.webp',
revealChapter: 2,
maxLevel: 2,
costs: [14, 34],
tierDescriptions: [
'+12 Base Points whenever you reveal a face-down card.',
'+25 Base Points whenever you reveal a face-down card.',
],
},
apothecary_shelf: {
id: 'apothecary_shelf',
name: 'The Herb Shelf',
subtitle: 'Dried willow-bark, beeswax, and small vials of smudged ink',
art: './assets/ornament-apothecary.webp',
revealChapter: 3,
maxLevel: 3,
costs: [20, 42, 70],
tierDescriptions: [
'Begin every watch with 1 random Smudged Ink card in your pack.',
'Begin with 1 Smudged Ink card + 1 random Two-Way or Cornerstone card.',
'Begin with 2 Smudged Ink (Wild) cards, 1 Two-Way/Cornerstone + a bonus starting Letter in your pouch.',
],
},
minstrels_lute_stand: {
id: 'minstrels_lute_stand',
name: 'The Gifted Instrument',
subtitle: 'A quiet stringed instrument left against the stone wall',
art: './assets/ornament-lute.webp',
revealChapter: 3,
maxLevel: 3,
costs: [15, 30, 52],
tierDescriptions: [
'Earn +15% more Hearth Embers whenever the ward holds.',
'Earn +30% more Hearth Embers & +10 Base Points on every card reveal.',
'Earn +50% more Hearth Embers & +20 Base Points on every card reveal.',
],
},
map_table: {
id: 'map_table',
name: 'The Map Table',
subtitle: 'Ink-stained charts of the Reach and the eastern ridge',
art: './assets/item-guild-charter.webp',
revealChapter: 3,
maxLevel: 2,
costs: [18, 42],
tierDescriptions: [
'Begin every night in Act II+ with +0.15× starting Multiplier.',
'Begin every night in Act II+ with +0.30× starting Multiplier.',
],
},
leather_books: {
id: 'leather_books',
name: 'Leather-Bound Books',
subtitle: 'Old ward ledgers and worn histories stacked by the chair',
art: './assets/item-wax-casket.webp',
revealChapter: 4,
maxLevel: 2,
costs: [20, 46],
tierDescriptions: [
'Earn +10% extra Hearth Embers whenever the ward holds.',
'Earn +20% extra Hearth Embers & +1 starting Rewind in Act III+.',
],
},
letters_desk: {
id: 'letters_desk',
name: 'The Letters Desk',
subtitle: 'A narrow writing table with sealing wax and folded notes',
art: './assets/item-scroll-dawn.webp',
revealChapter: 4,
maxLevel: 2,
costs: [22, 48],
tierDescriptions: [
'Begin every watch with a Dawn Watch Dispatch letter in your pouch.',
'Begin with a Dawn Watch Dispatch AND +1 extra Letter Pouch slot.',
],
},
east_window: {
id: 'east_window',
name: 'The East Window',
subtitle: 'Deep stone embrasure looking out toward the grey horizon',
art: './assets/chamber-hub-bg.webp',
revealChapter: 5,
maxLevel: 2,
costs: [24, 52],
tierDescriptions: [
'Callers at the Window leave +1 extra half-mark whenever you hear their offer.',
'Callers at the Window leave +2 extra half-marks, +0.10× Mult & +1 Loom Reserve Tray in Spider and Yukon.',
],
},
wardstone_alcove: {
id: 'wardstone_alcove',
name: 'The Ward-Stone Alcove',
subtitle: 'A dark stone set in the tower wall — it pulses faintly blue',
art: './assets/ornament-candelabra-arcane.webp',
revealChapter: 6,
maxLevel: 2,
costs: [28, 60],
tierDescriptions: [
'Begin every night with +5% of the night’s Ward Strength already banked.',
'Begin every night with +10% Ward Strength banked & Column 1 permanently allows Any-Color stacking.',
],
},
};
export function getChamberUpgradeArt(upgrade, level = 0) {
if (!upgrade) return './assets/ornament-hearth.webp';
if (Array.isArray(upgrade.tierArts) && upgrade.tierArts.length > 0) {
const idx = Math.max(0, Math.min(upgrade.tierArts.length - 1, Math.max(1, level) - 1));
return upgrade.tierArts[idx];
}
return upgrade.art;
}
export function getChamberUpgradeTitle(upgrade, level = 0) {
if (!upgrade) return '';
if (Array.isArray(upgrade.tierNames) && level >= 1) {
const idx = Math.max(0, Math.min(upgrade.tierNames.length - 1, level - 1));
return upgrade.tierNames[idx];
}
return upgrade.name;
}
export const CHAMBER_UPGRADE_LIST = Object.values(CHAMBER_UPGRADES);
export function getChamberRankInfo(chamberLevels = {}) {
const totalLevels = CHAMBER_UPGRADE_LIST.reduce(
(sum, u) => sum + Math.max(0, Math.min(u.maxLevel, Number(chamberLevels[u.id] || 0))),
0
);
const maxTotal = CHAMBER_UPGRADE_LIST.reduce((sum, u) => sum + u.maxLevel, 0);
let title = 'Cold Tower Room';
if (totalLevels >= 27) title = 'Greyveil Watchtower';
else if (totalLevels >= 19) title = "Keeper's Watchtower";
else if (totalLevels >= 11) title = "Warden's Study";
else if (totalLevels >= 5) title = 'Lived-In Chamber';
else if (totalLevels >= 1) title = 'Warming Hearth';
return { totalLevels, maxTotal, title };
}
export const MID_HAND_EVENTS = {
traveling_bard: {
id: 'traveling_bard',
name: 'Simonus',
eyebrow: 'CALLER AT THE GATE · WANDERING BARD',
icon: 'music',
portrait: './assets/portrait-bard.webp',
accent: '#c89242',
prompt: 'A wandering bard with a very old stringed instrument calls up from the gate, looking as if he has just arrived and cannot remember why.',
eryssReply: 'He sang something I knew as a child. By the last verse he had forgotten the tune. I had not.',
options: [
{
id: 'momentum',
title: 'Tune the Vigil',
badge: '+0.45× Mult · +2 Rewinds',
description: 'Lift your active Multiplier by +0.45× and gain +2 Rewinds for this night.',
},
{
id: 'encore',
title: 'Air for Half-Marks',
badge: '+4 hm · +35 Pts (3 moves)',
description: 'Receive +4 half-marks at the gate, and your next 3 moves score +35 bonus Base Points each.',
},
],
},
wandering_alchemist: {
id: 'wandering_alchemist',
name: 'Keeper Gerren',
eyebrow: 'CALLER AT THE GATE · THE HOLDFAST',
icon: 'flask',
portrait: './assets/portrait-alchemist.webp',
accent: '#7c629c',
prompt: 'An elderly Keeper with a walnut-brown face waits quietly at the gate with remedies and a flask of warm tea.',
eryssReply: 'Keepers own nothing and stay where it hurts. He brought tea. He always brings tea.',
options: [
{
id: 'wild_ink',
title: 'Bottle of Smudged Ink',
badge: 'Permanent Smudged Ink Card',
description: 'Permanently mark a face-up card on the oak as Smudged Ink (counts as Red & Black).',
},
{
id: 'pendulum_elixir',
title: 'Two-Way Ink Draught',
badge: 'Permanent Two-Way (⇅) Card',
description: 'Permanently mark a face-up card on the oak as Two-Way Ink (build UP or DOWN ±1 & K↔A).',
},
],
},
smugglers_drop: {
id: 'smugglers_drop',
name: 'The Fox',
eyebrow: 'CALLER AT THE WINDOW · GENTLEMAN THIEF',
icon: 'deck',
portrait: './assets/portrait-fox.webp',
accent: '#4c8672',
prompt: 'The Fox, nobleman by day and gentleman thief by night, leans on the sill with his fox mask at his chest and slides a parcel onto the stone.',
eryssReply: 'A nobleman at my window at midnight. Mother warned me about this. She did not mention the parcel.',
options: [
{
id: 'borrowed_tray',
title: 'Borrowed Brass Tray',
badge: '+1 PARK Slot (This Night)',
description: 'Unlock +1 temporary PARK slot for this vigil (or +150 Points & +0.35× Mult if already at 2 slots).',
},
{
id: 'contraband_scroll',
title: 'Unsealed Letter',
badge: 'Free Rule-Bending Letter',
description: 'Receive a free rule-bending Letter straight into your Letter Pouch (or +5 half-marks if full).',
},
],
},
royal_herald: {
id: 'royal_herald',
name: 'Rider from the Reach',
eyebrow: 'CALLER AT THE GATE · DISPATCH',
icon: 'horn',
portrait: './assets/portrait-herald.webp',
accent: '#cfa142',
prompt: 'A mud-spattered rider from the Reach pauses at the gatehouse with a wager or a silver stipend.',
eryssReply: 'News from the Reach is always a week old and always worse than it was.',
options: [
{
id: 'accept_wager',
title: 'Take the Rider’s Wager',
badge: 'Ascend 2 in 6 Moves → +6 hm & +240',
description: 'Ascend 2 cards to Foundations within your next 6 moves to claim +6 half-marks & +240 Points.',
},
{
id: 'safe_stipend',
title: 'Take the Road Stipend',
badge: '+2 hm · +1 Vigil Candle',
description: 'Accept +2 half-marks and +1 lit Vigil Candle immediately without a wager.',
},
],
},
jesters_gambit: {
id: 'jesters_gambit',
name: 'Pike Daggert',
eyebrow: 'CALLER AT THE WINDOW · GOOD-HEARTED PIRATE',
icon: 'mask',
portrait: './assets/portrait-pike.webp',
accent: '#b54c6e',
prompt: 'A weathered, good-hearted pirate in a feathered hat and brass-buttoned coat leans in at the sill, grinning as ink-stained fingers drum a tune.',
eryssReply: "He offered to forge my mother's seal. I said no. He looked relieved. I think he was testing me.",
options: [
{
id: 'anarchy_col',
title: 'Forged Column Writ',
badge: 'Any-Color Stack + 0.25× Mult',
description: 'Your tallest standard tableau column allows Any-Color stacking this night (+0.25× Mult).',
},
{
id: 'keystone_blessing',
title: 'Cornerstone Forgery',
badge: 'Permanent Cornerstone (⚓) Card',
description: 'Permanently mark a face-up card on the oak as Cornerstone (place at top OR bottom of any stack).',
},
],
},
hearthfire_surge: {
id: 'hearthfire_surge',
name: 'Erwin Teluron',
eyebrow: 'CALLER AT THE GATE · BLACKSMITH',
icon: 'flame',
portrait: './assets/portrait-erwin.webp',
accent: '#c86b2e',
prompt: 'A huge, kind blacksmith with scarred hands and a small pouch on a cord at his neck leaves fresh forge-coals by the gate.',
eryssReply: 'He left coals by the gate and would not take payment. He touches the pouch at his neck as if it is warm. Perhaps it is.',
options: [
{
id: 'golden_fever',
title: 'Bank the Forge-Coals',
badge: '2× Base Points (Next 4 Moves)',
description: 'Stoke the Chamber Hearth: your next 4 moves score double Base Points.',
},
{
id: 'relight_wick',
title: 'Fresh Tallow & Spark',
badge: '+1 Candle · Reveal 1 Card',
description: 'Relight +1 Vigil Candle and immediately reveal 1 face-down tableau card for +80 bonus Points.',
},
],
},
cartographer_scout: {
id: 'cartographer_scout',
name: 'Gideon Castell',
eyebrow: 'CALLER AT THE GATE · FORESTMAN',
icon: 'lantern',
portrait: './assets/portrait-gideon.webp',
accent: '#427c9c',
prompt: 'A tired, kind man, the last forestman, rests his oaken longbow against the gate and shares what he saw along the eastern ridge.',
eryssReply: 'The last forestman. He looked at my walls the way I look at the eastern road. Neither of us said anything. It was a good conversation.',
options: [
{
id: 'reveal_shadows',
title: 'Scout the Shadows',
badge: 'Flip 2 Hidden Cards',
description: 'Immediately reveal up to 2 face-down tableau cards (awards +120 Points per missing hidden card).',
},
{
id: 'chart_deck',
title: 'Turn the Deck Clean',
badge: 'Free Stock Shuffle · +0.40× Mult',
description: 'Shuffle Stock & Waste back together without burning a Vigil Candle and gain +0.40× Mult.',
},
],
},
gilded_patron: {
id: 'gilded_patron',
name: 'Lord Breck',
eyebrow: 'CALLER AT THE GATE · NOBLEMAN',
icon: 'coin',
portrait: './assets/portrait-breck.webp',
accent: '#c99b42',
prompt: 'Crown-heavy and conscience-light, Lord Breck leans from a dry carriage to offer silver on his own terms.',
eryssReply: 'Lord Breck stayed in his carriage. His boots have never touched mud. Mine have never touched anything else.',
options: [
{
id: 'gild_pair',
title: 'Gilt-Ink Two Cards',
badge: '2 Permanent Gilt-Inked Cards',
description: 'Permanently mark 2 face-up cards on the oak Gilt-Inked (+30 Pts & +2 half-marks whenever played).',
},
{
id: 'royal_investment',
title: 'Crown-Heavy Bargain',
badge: '-2 hm → +0.75× Mult & +220 Pts',
description: 'Spend 2 half-marks (free if pock-poor) for an immediate +0.75× Mult surge and +220 Points.',
},
],
},
};
export const CHARACTER_PORTRAITS = {
Ouldeon: './assets/portrait-ouldeon.webp',
Eryss: './assets/portrait-eryss.webp',
Morwen: './assets/portrait-morwen.webp',
};
export const MORWEN_LETTERS = [
{
id: 'first_night',
triggerLabel: 'Opened on the first night alone',
lockedHint: 'Unlocks as Night 1 begins.',
title: 'To Eryss, on the first night alone',
salutation: 'Eryss,',
paragraphs: [
'If you are reading this, I am finished and you are not. Good. That is the right order.',
'Sit in the chair. It will be too warm, then too cold, then simply a chair. Light three candles, not four. Four is showing off.',
'Count everything. Trust the counting more than the feeling. The feeling will tell you the ward is failing every night for a year. The counting will tell you the truth.',
],
signoff: '— Mother',
body: 'Eryss,\n\nIf you are reading this, I am finished and you are not. Good. That is the right order.\n\nSit in the chair. It will be too warm, then too cold, then simply a chair. Light three candles, not four. Four is showing off.\n\nCount everything. Trust the counting more than the feeling. The feeling will tell you the ward is failing every night for a year. The counting will tell you the truth.\n\n— Mother',
},
{
id: 'first_bad_night',
triggerLabel: 'Opened after the first lost night',
lockedHint: 'Kept sealed until a night falls short.',
title: 'To Eryss, on the first bad night',
salutation: 'Eryss,',
paragraphs: [
'So. It bent. Of course it bent. It bent under me in my second winter, and under your grandmother more often than she admitted, and she cheated at cards.',
'Here is the whole secret, and it is not much of one: the ward does not need you to be good at this. It needs you to be there. Go and be there.',
],
signoff: '— Mother',
body: 'Eryss,\n\nSo. It bent. Of course it bent. It bent under me in my second winter, and under your grandmother more often than she admitted, and she cheated at cards.\n\nHere is the whole secret, and it is not much of one: the ward does not need you to be good at this. It needs you to be there. Go and be there.\n\n— Mother',
},
{
id: 'first_good_night',
triggerLabel: 'Opened after Night 8',
lockedHint: 'Unlocks when Night 8 is held.',
title: 'To Eryss, on the first good night',
salutation: 'Eryss,',
paragraphs: ['Do not get used to it.'],
signoff: '— Mother',
postscript: 'P.S. The brass glass sticks. Hit it, gently, on the left.',
body: 'Eryss,\n\nDo not get used to it.\n\n— Mother\n\nP.S. The brass glass sticks. Hit it, gently, on the left.',
},
{
id: 'architecture',
triggerLabel: 'Opened after Night 9',
lockedHint: 'Unlocks when Night 9 is held.',
title: 'To Eryss, when you have stopped counting the years',
salutation: 'Eryss,',
paragraphs: [
'We are not royalty. We are architecture. Nobody thanks a wall. Walls do not mind.',
'You will mind, for a while. Then one morning you will see smoke from a chimney you kept warm, and you will understand that you were thanked.',
],
signoff: '— Mother',
body: 'Eryss,\n\nWe are not royalty. We are architecture. Nobody thanks a wall. Walls do not mind.\n\nYou will mind, for a while. Then one morning you will see smoke from a chimney you kept warm, and you will understand that you were thanked.\n\n— Mother',
},
];
export const GALLERY_OF_QUEENS = [
{ n: 1, name: 'Wenna the First', held: '38 years', plaque: 'She laid the first stone and never said where she found it.', portrait: './assets/portrait-queen-wenna.webp' },
{ n: 2, name: 'Brannagh', held: '41 years', plaque: 'Bought grain in the famine year with her own crown. Wore a copper circlet after.', portrait: './assets/portrait-queen-brannagh.webp' },
{ n: 3, name: 'Aveline', held: '9 years', plaque: 'The shortest watch. Fever took her at the table. The ward held anyway.', portrait: './assets/portrait-queen-aveline.webp' },
{ n: 4, name: 'Hesper', held: '52 years', plaque: 'Painted the stars on the tower ceiling. Most of the names stuck.', portrait: './assets/portrait-queen-hesper.webp' },
{ n: 5, name: 'Corisande', held: '33 years', plaque: 'Refused three kings. Married a stonemason.', portrait: './assets/portrait-queen-corisande.webp' },
{ n: 6, name: 'Isolde', held: '47 years', plaque: 'Disappointed in everyone. Correct about most of them.', portrait: './assets/portrait-queen-isolde.webp' },
{ n: 7, name: 'Maudry', held: '28 years', plaque: "Held through the Year of Falling Stars, when the Herdsman's Lantern stood alone and the sky burned.", portrait: './assets/portrait-queen-maudry.webp' },
{ n: 8, name: 'Tamsin', held: '36 years', plaque: 'Taught the castle cats to sleep on the warm step above the stone.', portrait: './assets/portrait-queen-tamsin.webp' },
{ n: 9, name: 'Elowen', held: '44 years', plaque: 'Began the custom of letters for the next warden. Kept it short.', portrait: './assets/portrait-queen-elowen.webp' },
{ n: 10, name: 'Rhiannet', held: '50 years', plaque: "Eryss's grandmother. Hands like a sailor. Cheated at cards. Won anyway.", portrait: './assets/portrait-queen-rhiannet.webp' },
{ n: 11, name: 'Morwen', held: '60 years', plaque: 'Sixty years. Steady to the last line.', portrait: './assets/portrait-morwen.webp' },
{ n: 12, name: 'Eryss', held: '', plaque: 'Not yet.', plaqueAfterFinale: 'She counted. It held.', portrait: './assets/portrait-eryss.webp' },
];
export const WITHER_INTRO_TEXT =
'The Wither: the grey that drains the land, spreading from the east. Tonight it presses harder.';
export const STAGED_NIGHT_INTROS = {
1: 'Reach Ward Strength to bank Embers and half-marks; clear the full table to advance to the next Night. Vigil Candles buy redraws.',
2: 'Callers now arrive at the window, Letters rest in your pouch, and the Carters trade Keepsakes at dawn.',
3: 'Pressure Nights impose a Boss Decree beneath the title. Hold the ward to reach the Crossroads.',
4: 'Watch Tasks offer extra half-marks during a night, and Missed plays notes openings passed by.',
};
export const STARLIGHT_OMENS = [
{
id: 'herdsman_lantern',
name: "The Herdsman's Lantern",
kind: 'reveal_bonus',
charges: 3,
bonusPoints: 80,
summary: 'Next 3 card reveals grant +80 Ward Strength.',
lore: 'It is not alone over the third ridge tonight.',
},
{
id: 'shepherds_eye',
name: "The Shepherd's Eye",
kind: 'clear_mult',
charges: 3,
bonusMult: 0.15,
summary: 'Next 3 ascends or clears grant +0.15× Mult.',
lore: 'Two names for one patient star.',
},
{
id: 'clear_eastern_ridge',
name: 'Clear Eastern Ridge',
kind: 'instant_gift',
charges: 0,
gold: 3,
rewinds: 1,
summary: '+1 Rewind & +3 Silver Half-Marks.',
lore: 'A break in the ash-cloud before midnight.',
},
{
id: 'starlight_cadence',
name: 'Starlight Cadence',
kind: 'move_bonus',
charges: 4,
bonusPoints: 45,
summary: 'Next 4 scoring moves gain +45 Ward Strength.',
lore: 'Eryss counts the beats between constellations.',
},
];
export function getNightSystemVisibility(state) {
const night = Math.max(1, Number(state?.roundNumber || 1));
const hasRelics = Array.isArray(state?.relics) && state.relics.length > 0;
const hasScrolls = Array.isArray(state?.scrolls) && state.scrolls.length > 0;
return {
night,
showKeepsakes: night >= 2 || hasRelics,
showLetterPouch: night >= 2 || hasScrolls,
showCallers: night >= 2,
showBossDecree: night >= 3,
showWatchTasks: night >= 4,
showMissedAndFoul: night >= 4,
};
}
export function getUnlockedGalleryFrameSet(metaStats) {
const frames = new Set(Array.isArray(metaStats?.unlockedGalleryFrames) ? metaStats.unlockedGalleryFrames : []);
const cleared = Array.isArray(metaStats?.chaptersCleared) ? metaStats.chaptersCleared : [];
for (const ch of cleared) {
if (ch >= 1 && ch <= 11) frames.add(ch);
if (ch >= CAMPAIGN_FINAL_ROUND) frames.add(12);
}
return frames;
}
export function getNextUnseenLetter(metaStats) {
const unlocked = new Set(Array.isArray(metaStats?.unlockedLetters) ? metaStats.unlockedLetters : []);
const seen = new Set(Array.isArray(metaStats?.seenLetters) ? metaStats.seenLetters : []);
return MORWEN_LETTERS.find((l) => unlocked.has(l.id) && !seen.has(l.id)) || null;
}
export const EPILOGUE_STEPS = [
{
eyebrow: 'OULDEON · AN OAK HOLLOW · I',
speaker: 'Ouldeon',
portrait: 'ouldeon',
heading: 'Dawn',
text: 'Dawn. You will want to know if she won. Wardens do not win. They keep. She kept.',
},
{
eyebrow: 'ERYSS · THE TOWER WINDOW · II',
speaker: 'Eryss',
portrait: 'eryss',
heading: 'Smoke on the Eastern Road',
text: 'Smoke. One chimney, at the Tolley place. Then two. I counted them twice, to be sure. I am sure. Mother wrote that I would understand. I understand.',
},
{
eyebrow: 'ERYSS · THE WARD-STONE · III',
speaker: 'Eryss',
portrait: 'eryss',
heading: 'Forty-One Steps Down',
text: 'I went down to the stone. It was warm. For a moment I thought it was growing. Stones do not grow. I am tired.',
},
{
eyebrow: 'OULDEON · AN OAK HOLLOW · IV',
speaker: 'Ouldeon',
portrait: 'ouldeon',
heading: 'What I Promised',
text: 'I said I would tell you what this story is about. I will tell you what it is near. A woman. A stone. And something very old, a long way west, that has been listening to both of them for twelve generations. That is all you are getting. You have earned that much.',
},
{
eyebrow: 'OULDEON · THE NEXT DUSK · V',
speaker: 'Ouldeon',
portrait: 'ouldeon',
heading: 'The Grey Comes Back',
text: 'Tonight the grey comes back. It always does. She will be at the table. Her deck is square. Her candles are trimmed. You may join her. Begin.',
ctaLabel: 'Keep the Watch →',
secondaryLabel: 'Return to the Chamber',
},
];
export function isEpilogueUnlocked(metaStats) {
if (!metaStats) return false;
const cleared = Array.isArray(metaStats.chaptersCleared) ? metaStats.chaptersCleared : [];
return cleared.includes(CAMPAIGN_FINAL_ROUND) || Number(metaStats.runsWon || 0) > 0;
}
export function getNarratorPortrait(narrator = 'Ouldeon') {
return CHARACTER_PORTRAITS[narrator] || './assets/portrait-ouldeon.webp';
}
export const MID_HAND_EVENT_LIST = Object.values(MID_HAND_EVENTS);
export const MAX_RELICS = 5;
export const MAX_SCROLLS = 3;
export const MAX_RELICS_CAP = 7;
export const MAX_SCROLLS_CAP = 5;
export const BASE_CANDLES = 3;
export const BASE_REWINDS = 1;
