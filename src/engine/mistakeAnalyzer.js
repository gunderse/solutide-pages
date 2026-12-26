import { RANK_LABELS, SUITS, getSuitDisplayMeta } from './constants.js?v=0.99.6';
import {
findBestHintMove,
getTableauStackRule,
getFreeCells,
getDrawCount,
canMoveToFoundation,
canStackOnTableau,
moveCards,
drawFromStock,
getTriPeaksMatchRule,
TRIPEAKS_NODES,
TRIPEAKS_PEAK_INDICES,
getPyramidSoloRule,
getPyramidPairRule,
} from './gameEngine.js?v=0.99.6';
const MAX_RECORDED_MISTAKES = 12;
export function formatCardLabel(card, suitTheme = 'medieval') {
if (!card) return '?';
const rank = RANK_LABELS[card.rank] || String(card.rank);
const sym = getSuitDisplayMeta(card.suit, suitTheme).symbol;
return `${rank}${sym}`;
}
export function formatZoneLabel(targetOrSource, state = null, suitTheme = 'medieval') {
if (!targetOrSource) return 'Table';
if (targetOrSource.zone === 'stock') return 'Stock';
if (targetOrSource.zone === 'waste') return 'Waste';
if (targetOrSource.zone === 'peak') {
return TRIPEAKS_PEAK_INDICES.includes(targetOrSource.index) ? 'Summit Crown' : 'Three Peaks';
}
if (targetOrSource.zone === 'pyramid') {
const c = state?.pyramid?.[targetOrSource.index];
if (c) return formatCardLabel(c, suitTheme);
return targetOrSource.index === 0 ? 'Apex Crown' : 'Pyramid';
}
if (targetOrSource.zone === 'discard') {
return 'Crown 13';
}
if (targetOrSource.zone === 'freeCell') {
const cap = state ? getFreeCells(state).length : 1;
return cap > 1 ? `PARK ${((targetOrSource.index || 0) + 1)}` : 'PARK';
}
if (targetOrSource.zone === 'foundation') {
const suit = SUITS[targetOrSource.index || 0];
const sym = getSuitDisplayMeta(suit, suitTheme).symbol;
return `${sym} Foundation`;
}
if (targetOrSource.zone === 'tableau') {
const colNum = (targetOrSource.index || 0) + 1;
if (targetOrSource.insertAtBase) return `Col ${colNum} Top`;
const col = state?.tableau?.[targetOrSource.index];
if (col && col.length > 0) {
const top = col[col.length - 1];
if (top && top.faceUp) {
return `Col ${colNum} (${formatCardLabel(top, suitTheme)})`;
}
}
return `Empty Col ${colNum}`;
}
return 'Table';
}
function slimCard(c) {
if (!c) return null;
return {
id: c.id,
suit: c.suit,
rank: c.rank,
faceUp: Boolean(c.faceUp),
enchantment: c.enchantment || null,
seal: c.seal || null,
};
}
export function createReplaySnapshot(state) {
return {
starterDeckId: state.starterDeckId || 'wayfarer',
gameMode: state.gameMode || 'klondike',
roundNumber: state.roundNumber || 1,
score: state.score || 0,
targetScore: state.encounter?.targetScore || 550,
mult: state.mult || 1.0,
candles: state.candles ?? 0,
maxCandles: state.maxCandles ?? 3,
relics: [...(state.relics || [])],
permanentAnyColorCols: [...(state.permanentAnyColorCols || [])],
roundAnyColorCols: [...(state.roundAnyColorCols || [])],
stock: (state.stock || []).map(slimCard),
waste: (state.waste || []).map(slimCard),
freeCells: getFreeCells(state).map(slimCard),
foundations: (state.foundations || [[], [], [], []]).map((pile) => pile.map(slimCard)),
tableau: (state.tableau || [[], [], [], [], [], [], []]).map((col) => col.map(slimCard)),
peaks: (state.peaks || []).map(slimCard),
crownedPeaks: [...(state.crownedPeaks || [false, false, false])],
pyramid: (state.pyramid || []).map(slimCard),
clearedPyramidRows: [...(state.clearedPyramidRows || [])],
};
}
function findCardById(state, cardId) {
if (!cardId || !state) return null;
for (const c of state.waste || []) if (c.id === cardId) return c;
for (const c of getFreeCells(state)) if (c && c.id === cardId) return c;
for (const col of state.tableau || []) {
for (const c of col) if (c.id === cardId) return c;
}
for (const f of state.foundations || []) {
for (const c of f) if (c.id === cardId) return c;
}
for (const c of state.stock || []) if (c.id === cardId) return c;
return null;
}
function getMoveSummary(state, source, target, suitTheme) {
let leadCard = null;
let uncoversHidden = false;
let revealedCard = null;
if (source.zone === 'pyramid') {
leadCard = state.pyramid?.[source.index] || null;
} else if (source.zone === 'peak') {
leadCard = state.peaks?.[source.index] || null;
const node = TRIPEAKS_NODES[source.index];
if (node) {
for (const parentIdx of node.covers) {
const parentCard = state.peaks?.[parentIdx];
if (!parentCard || parentCard.faceUp) continue;
const parentNode = TRIPEAKS_NODES[parentIdx];
if (parentNode.coveredBy.every((cIdx) => cIdx === source.index || !state.peaks?.[cIdx])) {
uncoversHidden = true;
revealedCard = parentCard;
break;
}
}
}
} else if (source.zone === 'waste' && state.waste.length) {
leadCard = state.waste[state.waste.length - 1];
} else if (source.zone === 'freeCell') {
leadCard = getFreeCells(state)[source.index || 0] || null;
} else if (source.zone === 'tableau') {
const col = state.tableau[source.index] || [];
leadCard = col[source.cardIndex] || col[col.length - 1] || null;
if (source.cardIndex > 0 && col[source.cardIndex - 1] && !col[source.cardIndex - 1].faceUp) {
uncoversHidden = true;
revealedCard = col[source.cardIndex - 1];
}
} else if (source.zone === 'foundation') {
const f = state.foundations[source.index] || [];
leadCard = f[f.length - 1] || null;
}
let ruleKind = 'standard';
let ruleLabel = null;
if (target.zone === 'tableau' && leadCard) {
const rule = getTableauStackRule(leadCard, target.index, state, {
insertAtBase: Boolean(target.insertAtBase),
});
if (rule) {
ruleKind = rule.kind;
ruleLabel = rule.label;
}
} else if (target.zone === 'waste' && state.gameMode === 'tripeaks' && leadCard) {
const wasteTop = state.waste.length ? state.waste[state.waste.length - 1] : null;
const rule = getTriPeaksMatchRule(leadCard, wasteTop, state);
if (rule) {
ruleKind = rule.kind;
ruleLabel = rule.label;
}
} else if (state.gameMode === 'pyramid' && leadCard) {
if (target.zone === 'discard') {
const rule = getPyramidSoloRule(leadCard, state);
if (rule) {
ruleKind = rule.kind;
ruleLabel = rule.label;
}
} else {
let partner = null;
if (target.zone === 'pyramid') partner = state.pyramid?.[target.index] || null;
else if (target.zone === 'waste' && state.waste.length) partner = state.waste[state.waste.length - 1];
else if (target.zone === 'freeCell') partner = getFreeCells(state)[target.index || 0] || null;
const rule = getPyramidPairRule(leadCard, partner, state);
if (rule) {
ruleKind = rule.kind;
ruleLabel = rule.label;
}
}
}
let targetCard = null;
if (target.zone === 'pyramid') {
targetCard = state.pyramid?.[target.index] || null;
} else if (target.zone === 'waste') {
if (state.waste.length > 0) targetCard = state.waste[state.waste.length - 1];
} else if (target.zone === 'tableau') {
const tCol = state.tableau[target.index] || [];
if (tCol.length > 0) targetCard = tCol[tCol.length - 1];
} else if (target.zone === 'foundation') {
const fPile = state.foundations[target.index] || [];
if (fPile.length > 0) targetCard = fPile[fPile.length - 1];
}
const cardText = formatCardLabel(leadCard, suitTheme);
const destText = formatZoneLabel(target, state, suitTheme);
return {
cardId: leadCard?.id || null,
cardRank: leadCard?.rank || null,
cardSuit: leadCard?.suit || null,
cardLabel: cardText,
targetZone: target.zone,
targetIndex: target.index ?? 0,
targetCardRank: targetCard?.rank || null,
targetCardSuit: targetCard?.suit || (target.zone === 'foundation' ? SUITS[target.index || 0] : null),
destLabel: destText,
label: `${cardText} → ${destText}`,
uncoversHidden,
revealedCardId: revealedCard?.id || null,
ruleKind,
ruleLabel,
};
}
function tableauMoveHasNetProgress(state, best, bestInfo) {
if (!best || best.source?.zone !== 'tableau' || best.target?.zone !== 'tableau') return true;
if (bestInfo?.uncoversHidden) return true;
const srcCol = state.tableau?.[best.source.index] || [];
const dstCol = state.tableau?.[best.target.index] || [];
const ci = best.source.cardIndex ?? srcCol.length - 1;
if (ci === 0 && dstCol.length > 0) return true;
if (ci > 0 && srcCol[ci - 1]?.faceUp) {
const exposed = srcCol[ci - 1];
const fIdx = SUITS.indexOf(exposed.suit);
if (fIdx >= 0 && canMoveToFoundation(exposed, fIdx, state)) return true;
}
if (state.gameMode === 'spider') {
if ((best.priority || 0) >= 450) return true;
const lead = srcCol[ci];
const dstTop = dstCol[dstCol.length - 1];
if (lead && dstTop && bestInfo?.ruleKind === 'same_color') {
const prevUnder = ci > 0 ? srcCol[ci - 1] : null;
const leadIsRed = lead.suit === 'hearts' || lead.suit === 'diamonds';
const prevIsRed = prevUnder ? prevUnder.suit === 'hearts' || prevUnder.suit === 'diamonds' : null;
const alreadySameColorBelow = Boolean(
prevUnder && prevUnder.faceUp && prevUnder.rank === lead.rank + 1 && prevIsRed === leadIsRed
);
if (!alreadySameColorBelow) return true;
}
}
return false;
}
export function evaluateActionForMistake(prevState, action, suitTheme = 'medieval', opts = {}) {
if (!prevState || prevState.phase !== 'playing') return null;
if ((prevState.movesMade || 0) === 0) return null;
const gentleIntroOnly = Boolean(opts?.gentleIntroOnly);
if (gentleIntroOnly) {
if ((prevState.gameMode || 'klondike') !== 'klondike') return null;
if (action?.kind !== 'stock_draw') return null;
if (getDrawCount(prevState) === 3) return null;
if (!prevState.waste?.length) return null;
}
if (prevState.gameMode === 'yukon') {
if (action.kind === 'stock_recycle' || action.kind === 'stock_draw') {
const best = findBestHintMove(prevState);
if (!best || best.kind !== 'move' || (best.priority || 0) < 150) return null;
const verifyLegal = moveCards(prevState, best.source, best.target);
if (!verifyLegal.moved) return null;
const bestInfo = getMoveSummary(prevState, best.source, best.target, suitTheme);
if (!tableauMoveHasNetProgress(prevState, best, bestInfo)) return null;
return {
moveNumber: (prevState.movesMade || 0) + 1,
severity: 'critical',
category: 'burned_candle',
headline: 'Spent Candle With Open Group Lift',
actualAction: {
kind: 'stock_recycle',
label: 'Invoked Vault Sanctuary (-1 Candle)',
detail: `Spent a Tavern Candle while ${bestInfo.label} was wide open on the Vault.`,
cardId: null,
source: { zone: 'stock', index: 0 },
target: { zone: 'stock', index: 0 },
},
bestMove: {
source: best.source,
target: best.target,
cardId: best.cardId,
cardRank: bestInfo.cardRank,
cardSuit: bestInfo.cardSuit,
cardLabel: bestInfo.cardLabel,
targetZone: bestInfo.targetZone,
targetIndex: bestInfo.targetIndex,
targetCardRank: bestInfo.targetCardRank,
targetCardSuit: bestInfo.targetCardSuit,
label: bestInfo.label,
reason: best.reason,
ruleKind: bestInfo.ruleKind,
ruleLabel: bestInfo.ruleLabel,
uncoversHidden: bestInfo.uncoversHidden,
revealedCardId: bestInfo.revealedCardId,
priority: best.priority,
},
snapshot: createReplaySnapshot(prevState),
};
}
if (action.kind !== 'move' || !action.source || !action.target || action.target.zone !== 'tableau') {
return null;
}
const dstPile = prevState.tableau[action.target.index] || [];
if (!dstPile.length) return null;
const dstTop = dstPile[dstPile.length - 1];
const dstFoundIdx = SUITS.indexOf(dstTop.suit);
const buriedReadyFound = dstFoundIdx >= 0 && canMoveToFoundation(dstTop, dstFoundIdx, prevState);
if (!buriedReadyFound) return null;
const srcPile = action.source.zone === 'tableau' ? prevState.tableau[action.source.index] || [] : [];
const srcUncovers =
action.source.zone === 'tableau' &&
(action.source.cardIndex ?? 0) > 0 &&
!srcPile[(action.source.cardIndex ?? 1) - 1]?.faceUp;
if (srcUncovers && dstTop.rank > 2) return null;
const bestSource = { zone: 'tableau', index: action.target.index, cardIndex: dstPile.length - 1 };
const bestTarget = { zone: 'foundation', index: dstFoundIdx };
const verifyLegal = moveCards(prevState, bestSource, bestTarget);
if (!verifyLegal.moved) return null;
const actualInfo = getMoveSummary(prevState, action.source, action.target, suitTheme);
const bestInfo = getMoveSummary(prevState, bestSource, bestTarget, suitTheme);
return {
moveNumber: (prevState.movesMade || 0) + 1,
severity: 'critical',
category: 'yukon_buried_foundation',
headline: `Buried Ready ${bestInfo.cardLabel} Foundation`,
actualAction: {
kind: 'move',
label: actualInfo.label,
detail: `Stacked ${actualInfo.cardLabel} on top of ${bestInfo.cardLabel} instead of ascending ${bestInfo.cardLabel} to the Foundation first.`,
cardId: actualInfo.cardId,
source: action.source,
target: action.target,
},
bestMove: {
source: bestSource,
target: bestTarget,
cardId: dstTop.id,
cardRank: bestInfo.cardRank,
cardSuit: bestInfo.cardSuit,
cardLabel: bestInfo.cardLabel,
targetZone: bestInfo.targetZone,
targetIndex: bestInfo.targetIndex,
targetCardRank: bestInfo.targetCardRank,
targetCardSuit: bestInfo.targetCardSuit,
label: bestInfo.label,
reason: `Ascend ${bestInfo.cardLabel} to Foundation before burying it`,
ruleKind: null,
ruleLabel: null,
uncoversHidden: false,
revealedCardId: null,
priority: 210,
},
snapshot: createReplaySnapshot(prevState),
};
}
if (prevState.gameMode === 'spider') {
if (action.kind !== 'stock_draw' && action.kind !== 'stock_recycle') return null;
const best = findBestHintMove(prevState);
if (!best || best.kind !== 'move') return null;
if (action.kind === 'stock_draw' && (best.priority || 0) < 110) return null;
const verifyLegal = moveCards(prevState, best.source, best.target);
if (!verifyLegal.moved) return null;
const bestInfo = getMoveSummary(prevState, best.source, best.target, suitTheme);
if (!tableauMoveHasNetProgress(prevState, best, bestInfo)) return null;
const isSanctuary = action.kind === 'stock_recycle';
const isVault = (best.priority || 0) >= 450;
const isSameSilk = bestInfo.ruleKind === 'same_color' || (best.priority || 0) >= 150;
let category = 'spider_early_deal';
let headline = 'Dealt Stock Wave Too Early';
if (isSanctuary) {
category = 'burned_candle';
headline = 'Spent Candle With Open Silk Move';
} else if (isVault) {
category = 'missed_vault';
headline = 'Passed Up 13-Card Silk Vault!';
} else if (bestInfo.uncoversHidden) {
category = 'missed_reveal';
headline = 'Buried Open Hidden-Card Flip';
} else if (isSameSilk) {
category = 'spider_early_deal';
headline = 'Buried Open Same-Color Silk Link';
}
const stockTop = prevState.stock.length ? prevState.stock[prevState.stock.length - 1] : null;
return {
moveNumber: (prevState.movesMade || 0) + 1,
severity: isVault || bestInfo.uncoversHidden || isSanctuary ? 'critical' : 'major',
category,
headline,
actualAction: {
kind: action.kind,
label: isSanctuary ? 'Invoked Loom Sanctuary (-1 Candle)' : 'Dealt 7-Card Stock Wave',
detail: isSanctuary
? `Spent a Tavern Candle while ${bestInfo.label} was open on the Loom.`
: `Dealt a fresh Stock wave over all columns instead of playing ${bestInfo.label}.`,
cardId: stockTop?.id || null,
source: { zone: 'stock', index: 0 },
target: { zone: 'tableau', index: 0 },
},
bestMove: {
source: best.source,
target: best.target,
cardId: best.cardId,
cardRank: bestInfo.cardRank,
cardSuit: bestInfo.cardSuit,
cardLabel: bestInfo.cardLabel,
targetZone: bestInfo.targetZone,
targetIndex: bestInfo.targetIndex,
targetCardRank: bestInfo.targetCardRank,
targetCardSuit: bestInfo.targetCardSuit,
label: bestInfo.label,
reason: best.reason,
ruleKind: bestInfo.ruleKind,
ruleLabel: bestInfo.ruleLabel,
uncoversHidden: bestInfo.uncoversHidden,
revealedCardId: bestInfo.revealedCardId,
priority: best.priority,
},
snapshot: createReplaySnapshot(prevState),
};
}
if (prevState.gameMode === 'freecell') {
if (action.kind !== 'move' || !action.source || !action.target) return null;
if (action.target.zone === 'foundation') return null;
const best = findBestHintMove(prevState);
if (!best || best.kind !== 'move') return null;
if (
action.source.zone === best.source.zone &&
action.source.index === best.source.index &&
action.target.zone === best.target.zone &&
action.target.index === best.target.index
) {
return null;
}
const verifyLegal = moveCards(prevState, best.source, best.target);
if (!verifyLegal.moved) return null;
const freeCells = getFreeCells(prevState);
const emptyBefore = freeCells.filter((c) => !c).length;
const cloggedLastCell = action.target.zone === 'freeCell' && emptyBefore <= 1;
if (!cloggedLastCell || best.priority < 108) return null;
const actualInfo = getMoveSummary(prevState, action.source, action.target, suitTheme);
const bestInfo = getMoveSummary(prevState, best.source, best.target, suitTheme);
if (!tableauMoveHasNetProgress(prevState, best, bestInfo)) return null;
return {
moveNumber: (prevState.movesMade || 0) + 1,
severity: 'critical',
category: 'clogged_freecell',
headline: 'Filled Final Reserve Cell Early',
actualAction: {
kind: 'move',
label: actualInfo.label,
detail: `Parked ${actualInfo.cardLabel} into the last empty Reserve Cell while ${bestInfo.label} was open.`,
cardId: actualInfo.cardId,
source: action.source,
target: action.target,
},
bestMove: {
source: best.source,
target: best.target,
cardId: best.cardId,
cardRank: bestInfo.cardRank,
cardSuit: bestInfo.cardSuit,
cardLabel: bestInfo.cardLabel,
targetZone: bestInfo.targetZone,
targetIndex: bestInfo.targetIndex,
targetCardRank: bestInfo.targetCardRank,
targetCardSuit: bestInfo.targetCardSuit,
label: bestInfo.label,
reason: best.reason,
ruleKind: bestInfo.ruleKind,
ruleLabel: bestInfo.ruleLabel,
uncoversHidden: false,
revealedCardId: null,
priority: best.priority,
},
snapshot: createReplaySnapshot(prevState),
};
}
if (prevState.gameMode === 'pyramid') {
if (action.kind !== 'stock_draw' && action.kind !== 'stock_recycle') {
return null;
}
const best = findBestHintMove(prevState);
if (!best || best.kind !== 'move') return null;
if (best.priority < 90 && action.kind !== 'stock_recycle') return null;
const verifyLegal = moveCards(prevState, best.source, best.target);
if (!verifyLegal.moved) return null;
const bestInfo = getMoveSummary(prevState, best.source, best.target, suitTheme);
const isRecycle = action.kind === 'stock_recycle';
const isRuleBender =
bestInfo.ruleKind &&
['wild', 'keystone', 'pendulum', 'bridge_of_two', 'ouroboros', 'empty_throne'].includes(bestInfo.ruleKind);
let category = 'missed_pair';
let headline = 'Passed Up Open Sum-13 Pair';
if (isRecycle) {
category = 'burned_candle';
headline = 'Burned a Candle With Open Clear';
} else if (best.isSolo) {
category = 'missed_king';
headline = bestInfo.ruleKind === 'king' ? 'Passed Up Solo King (13)' : `Passed Up ${bestInfo.ruleLabel}`;
} else if (isRuleBender) {
category = 'missed_rule_bender';
headline = `Missed ${bestInfo.ruleLabel || 'Rule-Bender'} Pair`;
}
const severity =
isRecycle || best.isSolo || best.source?.index === 0 || (best.uncoversCount || 0) > 0
? 'critical'
: 'major';
const stockTop = prevState.stock.length ? prevState.stock[prevState.stock.length - 1] : null;
const wasteTop = prevState.waste.length ? prevState.waste[prevState.waste.length - 1] : null;
return {
moveNumber: (prevState.movesMade || 0) + 1,
severity,
category,
headline,
gentleIntro: gentleIntroOnly,
actualAction: {
kind: action.kind,
label: isRecycle ? 'Redrew Stock (-1 Candle)' : 'Drew from Stock',
detail: isRecycle
? `Extinguished a Tavern Candle while ${bestInfo.label} was open on the Pyramid.`
: `Drew from Stock instead of clearing ${bestInfo.label}.`,
cardId: stockTop?.id || wasteTop?.id || null,
source: { zone: 'stock', index: 0 },
target: { zone: 'waste', index: 0 },
},
bestMove: {
source: best.source,
target: best.target,
cardId: best.cardId,
cardRank: bestInfo.cardRank,
cardSuit: bestInfo.cardSuit,
cardLabel: bestInfo.cardLabel,
targetZone: bestInfo.targetZone,
targetIndex: bestInfo.targetIndex,
targetCardRank: bestInfo.targetCardRank,
targetCardSuit: bestInfo.targetCardSuit,
label: bestInfo.label,
reason: best.reason,
ruleKind: bestInfo.ruleKind,
ruleLabel: bestInfo.ruleLabel,
uncoversHidden: false,
revealedCardId: null,
priority: best.priority,
},
snapshot: createReplaySnapshot(prevState),
};
}
if (prevState.gameMode === 'tripeaks') {
if (action.kind !== 'stock_draw' && action.kind !== 'stock_recycle') {
return null;
}
const best = findBestHintMove(prevState);
if (!best || best.kind !== 'move') return null;
const verifyLegal = moveCards(prevState, best.source, best.target);
if (!verifyLegal.moved) return null;
const bestInfo = getMoveSummary(prevState, best.source, best.target, suitTheme);
const isRecycle = action.kind === 'stock_recycle';
const isRuleBender =
bestInfo.ruleKind &&
['wild', 'keystone', 'wrap', 'pendulum', 'bridge_of_two', 'ouroboros'].includes(bestInfo.ruleKind);
let category = 'missed_chain';
let headline = 'Broke Open Peak Chain';
if (isRecycle) {
category = 'burned_candle';
headline = 'Burned a Candle With Open Chain';
} else if (best.clearsCrown) {
category = 'missed_crown';
headline = 'Passed Up Summit Crown';
} else if (bestInfo.uncoversHidden) {
category = 'missed_reveal';
headline = 'Missed Buried Peak Flip';
} else if (isRuleBender) {
category = 'missed_rule_bender';
headline = `Missed ${bestInfo.ruleLabel || 'Rule-Bender'} Chain`;
}
const severity =
isRecycle || best.clearsCrown || bestInfo.uncoversHidden || (prevState.streak || 0) >= 2
? 'critical'
: 'major';
const wasteTop = prevState.waste.length ? prevState.waste[prevState.waste.length - 1] : null;
const stockTop = prevState.stock.length ? prevState.stock[prevState.stock.length - 1] : null;
return {
moveNumber: (prevState.movesMade || 0) + 1,
severity,
category,
headline,
gentleIntro: gentleIntroOnly,
actualAction: {
kind: action.kind,
label: isRecycle ? 'Redrew Stock (-1 Candle)' : 'Drew from Stock',
detail: isRecycle
? `Extinguished a Tavern Candle while ${bestInfo.label} was playable on the Peaks.`
: `Drew over ${formatCardLabel(wasteTop, suitTheme)} and reset your Streak instead of playing ${bestInfo.cardLabel}.`,
cardId: stockTop?.id || wasteTop?.id || null,
source: { zone: 'stock', index: 0 },
target: { zone: 'waste', index: 0 },
},
bestMove: {
source: best.source,
target: best.target,
cardId: best.cardId,
cardRank: bestInfo.cardRank,
cardSuit: bestInfo.cardSuit,
cardLabel: bestInfo.cardLabel,
targetZone: bestInfo.targetZone,
targetIndex: bestInfo.targetIndex,
targetCardRank: bestInfo.targetCardRank,
targetCardSuit: bestInfo.targetCardSuit,
label: bestInfo.label,
reason: best.reason,
ruleKind: bestInfo.ruleKind,
ruleLabel: bestInfo.ruleLabel,
uncoversHidden: bestInfo.uncoversHidden,
revealedCardId: bestInfo.revealedCardId,
priority: best.priority,
},
snapshot: createReplaySnapshot(prevState),
};
}
const isDraw3 = getDrawCount(prevState) === 3;
let best = null;
if (!isDraw3 && action.kind === 'stock_draw' && prevState.waste.length > 0) {
const w = prevState.waste[prevState.waste.length - 1];
const wSource = { zone: 'waste', index: 0, cardIndex: prevState.waste.length - 1 };
for (let col = 0; col < 7; col++) {
if (canStackOnTableau(w, col, prevState)) {
best = {
kind: 'move',
priority: prevState.tableau[col].length === 0 ? 84 : 90,
source: wSource,
target: { zone: 'tableau', index: col },
cardId: w.id,
reason: 'Play Waste card before drawing over it',
};
break;
}
}
}
if (!best && !gentleIntroOnly) {
best = findBestHintMove(prevState);
}
if (!best || best.kind !== 'move') return null;
if (gentleIntroOnly && (best.source?.zone !== 'waste' || best.target?.zone !== 'tableau')) {
return null;
}
if (isDraw3 && action.kind === 'stock_draw' && best.source?.zone === 'waste') {
return null;
}
if (
best.source?.zone === 'waste' &&
(!prevState.waste.length || best.source.cardIndex !== prevState.waste.length - 1)
) {
return null;
}
const verifyLegal = moveCards(prevState, best.source, best.target);
if (!verifyLegal.moved) return null;
const bestInfo = getMoveSummary(prevState, best.source, best.target, suitTheme);
const isRuleBenderMove =
bestInfo.ruleKind &&
['ouroboros', 'bridge_of_two', 'pendulum', 'keystone', 'keystone_base', 'any_color', 'empty_throne'].includes(
bestInfo.ruleKind
);
if (action.kind === 'stock_draw' || action.kind === 'stock_recycle') {
const isRecycle = action.kind === 'stock_recycle';
if (best.priority < 82) return null;
if (best.target.zone === 'foundation' && !bestInfo.uncoversHidden) {
return null;
}
if (!tableauMoveHasNetProgress(prevState, best, bestInfo)) {
return null;
}
let category = 'missed_move';
let headline = 'Passed Up Open Play';
if (isRecycle) {
category = 'burned_candle';
headline = 'Burned a Tavern Candle Early';
} else if (best.source.zone === 'waste') {
category = 'passed_waste';
headline = 'Buried Playable Waste Card';
} else if (bestInfo.uncoversHidden) {
category = 'missed_reveal';
headline = 'Missed Face-Down Reveal';
} else if (isRuleBenderMove) {
category = 'missed_rule_bender';
headline = `Forgot ${bestInfo.ruleLabel || 'Rule-Bender'} Power`;
}
const severity =
isRecycle || best.source.zone === 'waste' || bestInfo.uncoversHidden ? 'critical' : 'major';
const wasteTop = prevState.waste.length ? prevState.waste[prevState.waste.length - 1] : null;
const stockTop = prevState.stock.length ? prevState.stock[prevState.stock.length - 1] : null;
return {
moveNumber: (prevState.movesMade || 0) + 1,
severity,
category,
headline,
gentleIntro: gentleIntroOnly,
actualAction: {
kind: action.kind,
label: isRecycle ? 'Redrew Stock (-1 Candle)' : 'Drew from Stock',
detail: isRecycle
? `Extinguished a Tavern Candle while ${bestInfo.label} was open on the table.`
: best.source.zone === 'waste' && wasteTop
? `Flipped Stock right over playable ${formatCardLabel(wasteTop, suitTheme)} in Waste.`
: `Flipped Stock instead of playing ${bestInfo.label}.`,
cardId: stockTop?.id || wasteTop?.id || null,
source: { zone: 'stock', index: 0 },
target: { zone: 'waste', index: 0 },
},
bestMove: {
source: best.source,
target: best.target,
cardId: best.cardId,
cardRank: bestInfo.cardRank,
cardSuit: bestInfo.cardSuit,
cardLabel: bestInfo.cardLabel,
targetZone: bestInfo.targetZone,
targetIndex: bestInfo.targetIndex,
targetCardRank: bestInfo.targetCardRank,
targetCardSuit: bestInfo.targetCardSuit,
label: bestInfo.label,
reason: best.reason,
ruleKind: bestInfo.ruleKind,
ruleLabel: bestInfo.ruleLabel,
uncoversHidden: bestInfo.uncoversHidden,
revealedCardId: bestInfo.revealedCardId,
priority: best.priority,
},
snapshot: createReplaySnapshot(prevState),
};
}
if (action.kind === 'move' && action.source && action.target) {
if (action.target.zone === 'foundation') return null;
if (
action.source.zone === best.source.zone &&
action.source.index === best.source.index &&
action.target.zone === best.target.zone &&
action.target.index === best.target.index
) {
return null;
}
const actualInfo = getMoveSummary(prevState, action.source, action.target, suitTheme);
if (actualInfo.uncoversHidden) return null;
if (action.source.zone === 'tableau' && action.target.zone === 'tableau') {
const srcCol = prevState.tableau[action.source.index] || [];
const clearedCol = action.source.cardIndex === 0 && prevState.tableau[action.target.index].length > 0;
const exposedFoundation =
action.source.cardIndex > 0 &&
srcCol[action.source.cardIndex - 1]?.faceUp &&
canMoveToFoundation(
srcCol[action.source.cardIndex - 1],
SUITS.indexOf(srcCol[action.source.cardIndex - 1].suit),
prevState
);
if (clearedCol || exposedFoundation) return null;
const bigReveal = bestInfo.uncoversHidden && best.priority >= 115;
if (!bigReveal) return null;
return {
moveNumber: (prevState.movesMade || 0) + 1,
severity: 'major',
category: 'missed_reveal',
headline: 'Missed Face-Down Reveal',
actualAction: {
kind: 'move',
label: actualInfo.label,
detail: `Shuffled ${actualInfo.label} without uncovering any hidden cards.`,
cardId: actualInfo.cardId,
source: action.source,
target: action.target,
},
bestMove: {
source: best.source,
target: best.target,
cardId: best.cardId,
cardRank: bestInfo.cardRank,
cardSuit: bestInfo.cardSuit,
cardLabel: bestInfo.cardLabel,
targetZone: bestInfo.targetZone,
targetIndex: bestInfo.targetIndex,
targetCardRank: bestInfo.targetCardRank,
targetCardSuit: bestInfo.targetCardSuit,
label: bestInfo.label,
reason: best.reason,
ruleKind: bestInfo.ruleKind,
ruleLabel: bestInfo.ruleLabel,
uncoversHidden: bestInfo.uncoversHidden,
revealedCardId: bestInfo.revealedCardId,
priority: best.priority,
},
snapshot: createReplaySnapshot(prevState),
};
}
}
return null;
}
export function appendRoundMistake(state, mistake) {
if (!state || !mistake) return;
const list = Array.isArray(state.roundMistakes) ? [...state.roundMistakes] : [];
list.push(mistake);
if (list.length > MAX_RECORDED_MISTAKES) {
let dropIdx = 0;
let lowestScore = Infinity;
for (let i = 0; i < list.length; i++) {
const m = list[i];
const rank = (m.severity === 'critical' ? 200 : 100) + (m.bestMove?.priority || 0);
if (rank < lowestScore) {
lowestScore = rank;
dropIdx = i;
}
}
list.splice(dropIdx, 1);
}
state.roundMistakes = list;
}
function hydrateSimulationState(snapshot, finalState) {
const mkCard = (c) => ({
...c,
scoredReveal: Boolean(c.faceUp),
scoredFoundation: false,
scoredGilded: false,
scoredAlembic: false,
scoredCompass: false,
scoredAlchemistPact: false,
scoredParents: [],
});
const freeCells = (snapshot.freeCells || []).map((c) => (c ? mkCard(c) : null));
return {
...finalState,
phase: 'playing',
gameMode: snapshot.gameMode || finalState.gameMode || 'klondike',
score: snapshot.score || 0,
mult: snapshot.mult || 1.0,
streak: 0,
candles: snapshot.candles ?? 0,
maxCandles: snapshot.maxCandles ?? finalState.maxCandles ?? 3,
stock: (snapshot.stock || []).map(mkCard),
waste: (snapshot.waste || []).map(mkCard),
freeCells,
freeCell: freeCells[0] || null,
foundations: (snapshot.foundations || [[], [], [], []]).map((pile) => pile.map(mkCard)),
tableau: (snapshot.tableau || [[], [], [], [], [], [], []]).map((col) => col.map(mkCard)),
peaks: (snapshot.peaks || []).map((c) => (c ? mkCard(c) : null)),
crownedPeaks: [...(snapshot.crownedPeaks || [false, false, false])],
peaksCleared: (snapshot.peaks || []).filter((c) => !c).length,
pyramid: (snapshot.pyramid || []).map((c) => (c ? mkCard(c) : null)),
clearedPyramidRows: [...(snapshot.clearedPyramidRows || [])],
pyramidCleared: (snapshot.pyramid || []).filter((c) => !c).length,
permanentAnyColorCols: [...(snapshot.permanentAnyColorCols || [])],
roundAnyColorCols: [...(snapshot.roundAnyColorCols || [])],
undoStack: [],
roundMistakes: [],
tributeReachedEmitted: false,
boardCleared: false,
};
}
function runGreedyRolloutFromMistake(mistake, finalState, maxSteps = 64) {
try {
let sim = hydrateSimulationState(mistake.snapshot, finalState);
const target = sim.encounter?.targetScore || mistake.snapshot?.targetScore || 550;
const firstRes = moveCards(sim, mistake.bestMove.source, mistake.bestMove.target);
if (!firstRes.moved) {
return { reachedTarget: false, peakScore: sim.score };
}
sim = firstRes.state;
let peakScore = sim.score;
if (sim.score >= target || sim.phase === 'victory_summary') {
return { reachedTarget: true, peakScore: sim.score };
}
let consecutiveStockDraws = 0;
for (let step = 0; step < maxSteps && sim.phase === 'playing'; step++) {
const hint = findBestHintMove(sim);
if (!hint) break;
if (hint.kind === 'move') {
const res = moveCards(sim, hint.source, hint.target);
if (!res.moved) break;
sim = res.state;
consecutiveStockDraws = 0;
} else if (hint.kind === 'stock') {
consecutiveStockDraws += 1;
if (consecutiveStockDraws > 28) break;
const res = drawFromStock(sim);
if (!res.acted) break;
sim = res.state;
} else {
break;
}
if (sim.score > peakScore) peakScore = sim.score;
if (sim.score >= target || sim.phase === 'victory_summary') {
return { reachedTarget: true, peakScore };
}
}
return { reachedTarget: peakScore >= target, peakScore };
} catch {
return { reachedTarget: false, peakScore: finalState?.score || 0 };
}
}
export function analyzeCouldHaveWon(roundMistakes, finalState) {
const mistakes = Array.isArray(roundMistakes) ? roundMistakes : [];
const actualScore = finalState?.lastRoundSummary?.score ?? finalState?.score ?? 0;
const targetScore =
finalState?.lastRoundSummary?.targetScore ?? finalState?.encounter?.targetScore ?? 550;
const missedReveals = mistakes.filter((m) => m.bestMove?.uncoversHidden).length;
const missedFoundations = mistakes.filter((m) => m.bestMove?.target?.zone === 'foundation').length;
const missedCandles = mistakes.filter((m) => m.category === 'burned_candle').length;
if (mistakes.length === 0) {
return {
verdict: 'tough_deal',
verdictBadge: 'CLEAN PLAY · CRUEL DEAL',
verdictHeadline: 'No Major Blunders Detected',
verdictBody:
'You played cleanly without passing over obvious reveals or Foundation plays — this seed was a stern test. Try another deck, stronger Relics, or a fresh shuffle!',
simulatedBestScore: actualScore,
targetScore,
actualScore,
missedReveals: 0,
missedFoundations: 0,
missedCandles: 0,
keyTurningPointIndex: 0,
};
}
let simulatedBestScore = actualScore;
let reachedTarget = false;
let keyTurningPointIndex = 0;
const sampleIndices = Array.from(
new Set([0, Math.min(1, mistakes.length - 1), Math.floor(mistakes.length / 2), mistakes.length - 1])
);
for (const idx of sampleIndices) {
const roll = runGreedyRolloutFromMistake(mistakes[idx], finalState, 60);
if (roll.peakScore > simulatedBestScore) {
simulatedBestScore = roll.peakScore;
keyTurningPointIndex = idx;
}
if (roll.reachedTarget) {
reachedTarget = true;
keyTurningPointIndex = idx;
break;
}
}
if (reachedTarget) {
return {
verdict: 'winnable',
verdictBadge: 'YES — VICTORY WAS WITHIN REACH!',
verdictHeadline: `Spoils Goal of ${targetScore.toLocaleString()} Was Reachable!`,
verdictBody: `Taking the missed line at Turn ${mistakes[keyTurningPointIndex].moveNumber} projects to ${simulatedBestScore.toLocaleString()} Points (beating the ${targetScore.toLocaleString()} Spoils Goal). Watch each turning point below!`,
simulatedBestScore,
targetScore,
actualScore,
missedReveals,
missedFoundations,
missedCandles,
keyTurningPointIndex,
};
}
return {
verdict: 'close',
verdictBadge: 'KEY TURNING POINTS FOUND',
verdictHeadline: `${mistakes.length} Turning Point${mistakes.length === 1 ? '' : 's'} Left Points on the Felt`,
verdictBody: `Replaying from Turn ${mistakes[keyTurningPointIndex].moveNumber} projects up to ${simulatedBestScore.toLocaleString()} Points (${Math.max(0, simulatedBestScore - actualScore).toLocaleString()} more than your ${actualScore.toLocaleString()}). Review your plays below!`,
simulatedBestScore,
targetScore,
actualScore,
missedReveals,
missedFoundations,
missedCandles,
keyTurningPointIndex,
};
}
