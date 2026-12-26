import { iconSvg } from './icons.js?v=0.99.6';
const BADGE_TYPES = {
gold: { cls: 'hb-gold', icon: 'coin' },
mult: { cls: 'hb-mult', icon: 'sparkle' },
pts: { cls: 'hb-pts', icon: 'crown' },
candle: { cls: 'hb-candle', icon: 'candle' },
magic: { cls: 'hb-magic', icon: 'replay' },
rewind: { cls: 'hb-rewind', icon: 'rewind' },
rule: { cls: 'hb-rule', icon: 'mask' },
ember: { cls: 'hb-ember', icon: 'ember' },
park: { cls: 'hb-park', icon: 'key' },
scroll: { cls: 'hb-scroll', icon: 'scroll' },
};
export function renderBadge(type, label) {
const def = BADGE_TYPES[type] || BADGE_TYPES.pts;
return `<span class="herald-badge ${def.cls}">${iconSvg(def.icon, 'ui-icon xs')}<span>${label}</span></span>`;
}
export function extractBonusBadges(text = '', meta = {}) {
const badges = [];
const seen = new Set();
const add = (type, label) => {
const key = `${type}:${label.toLowerCase()}`;
if (seen.has(key) || badges.length >= 4) return;
seen.add(key);
badges.push(renderBadge(type, label));
};
if (meta.drawCount === 3) add('rule', 'Draw-3 + 2× Slip-1');
if (typeof meta.candles === 'number') add('candle', `${meta.candles} Candles`);
if (typeof meta.rewinds === 'number' && meta.rewinds > 0) add('rewind', `${meta.rewinds} Rewind${meta.rewinds > 1 ? 's' : ''}`);
if (typeof meta.startingGold === 'number' && meta.startingGold > 0) add('gold', `${meta.startingGold} hm`);
const s = String(text || '');
if (/sapphire magic candle|veil-sight|magic candle|ward-flame/i.test(s)) {
add('magic', 'Sapphire Veil-Sight');
}
if (/any[- ]color/i.test(s)) add('rule', 'Any-Color Stack');
else if (/ouroboros|k↔a|king.{0,12}ace|wrap/i.test(s)) add('rule', 'K↔A Wrap');
else if (/bridge|skip.{0,10}rank|±2/i.test(s)) add('rule', 'Skip-1 Bridge');
else if (/two-way ink|pendulum|up\s*(?:or|\/)\s*down|±1 rank/i.test(s)) add('rule', 'Up / Down ±1');
else if (/cornerstone|keystone|bottom or top|top or bottom/i.test(s)) add('rule', 'Top/Bottom Tuck');
else if (/empty.{0,14}column|any card.{0,14}empty/i.test(s)) add('rule', 'Any Empty Base');
else if (/smudged ink|wild[- ]?banner|wild ink|wild card/i.test(s)) add('rule', 'Smudged Ink');
const multMatch = s.match(/([+-]?\d+(?:\.\d+)?\s*[×x]\s*(?:starting\s+)?(?:bonus\s+)?Mult|2×\s*Base\s*Points)/i);
if (multMatch) {
const clean = multMatch[1].replace(/\s+/g, ' ').replace(/x\b/i, '×').replace(/starting /i, '').replace(/bonus /i, '');
add('mult', clean);
}
const ptsMatch = s.match(/(\+\d+\s*(?:Base\s*)?(?:Bonus\s*)?(?:Points|Pts))/i);
if (ptsMatch) {
add('pts', ptsMatch[1].replace(/Base\s*|Bonus\s*/gi, '').replace(/Points/i, 'Pts'));
}
const goldMatch = s.match(/([+-]?\d+\s*(?:bonus\s+)?(?:half-marks?|hm|Gold(?:\s+Crowns?)?)|\+\d+g\b)/i);
if (goldMatch && !meta.startingGold) {
const clean = goldMatch[1]
.replace(/bonus /i, '')
.replace(/half-marks?/i, 'hm')
.replace(/Gold(?:\s+Crowns?)?/i, 'hm')
.replace(/g\b/i, ' hm');
add('gold', clean);
}
const candleMatch = s.match(/(\+\d+\s*(?:bonus\s+)?(?:Vigil\s+|Tavern\s+)?Candles?|\d+\s+(?:Vigil|Tavern)\s+Candles)/i);
if (candleMatch && typeof meta.candles !== 'number') {
add('candle', candleMatch[1].replace(/bonus |Vigil |Tavern /gi, ''));
}
const rewindMatch = s.match(/(\+\d+\s*Rewinds?)/i);
if (rewindMatch && typeof meta.rewinds !== 'number') {
add('rewind', rewindMatch[1]);
}
const emberMatch = s.match(/(\+\d+%\s*(?:more\s+)?(?:Hearth\s+)?Embers)/i);
if (emberMatch) {
add('ember', emberMatch[1].replace(/more |Hearth /gi, ''));
}
if (/park\s*slot|twin\s*park|smuggler|saddlebag/i.test(s)) {
add('park', 'PARK Vault');
}
if (/letter|keepsake|scroll|belt pouch|relic slot/i.test(s) && badges.length < 3) {
const slotMatch = s.match(/(\+1\s*(?:Keepsake|Letter|Relic|Scroll)\s*Slot)/i);
if (slotMatch) add('scroll', slotMatch[1].replace(/Relic/i, 'Keepsake').replace(/Scroll/i, 'Letter'));
else if (/letter|scroll/i.test(s)) add('scroll', 'Bonus Letter');
}
return badges.length ? `<div class="herald-badge-row">${badges.join('')}</div>` : '';
}
export function getConcisePitch(fullText = '', maxLen = 74) {
const clean = String(fullText || '').replace(/\s+/g, ' ').trim();
if (clean.length <= maxLen) return clean;
const firstClause = clean.split(/(?:\.\s+|—\s+|;\s+)/)[0];
if (firstClause && firstClause.length >= 22 && firstClause.length <= maxLen) {
return `${firstClause.replace(/\.$/, '')}.`;
}
return `${clean.slice(0, maxLen - 1).replace(/\s+\S*$/, '')}…`;
}
export function renderMiniDemoHtml(id = '') {
const key = String(id || '').toLowerCase();
if (key.includes('fools_bells') || key.includes('jesters_banner') || key.includes('jester')) {
return `
<div class="mini-demo-stage demo-anycolor" aria-hidden="true">
<div class="md-card md-dark">8♣</div>
<div class="md-arrow">←</div>
<div class="md-card md-dark md-mover">7♠</div>
<div class="md-caption">Same-color stacks legal!</div>
</div>
`;
}
if (key.includes('ouroboros')) {
return `
<div class="mini-demo-stage demo-wrap" aria-hidden="true">
<div class="md-card md-red">K♦</div>
<div class="md-arrow">↔</div>
<div class="md-card md-dark md-pulse">A♠</div>
<div class="md-arrow">↔</div>
<div class="md-card md-red">2♥</div>
<div class="md-caption">Kings &amp; Aces wrap seamlessly!</div>
</div>
`;
}
if (key.includes('bridge')) {
return `
<div class="mini-demo-stage demo-bridge" aria-hidden="true">
<div class="md-card md-dark">8♠</div>
<div class="md-card md-ghost">7</div>
<div class="md-card md-red md-mover">6♥</div>
<div class="md-caption">Bridge over 1 missing rank!</div>
</div>
`;
}
if (key.includes('pendulum')) {
return `
<div class="mini-demo-stage demo-pendulum" aria-hidden="true">
<div class="md-card md-dark">6♣</div>
<div class="md-card md-red md-sway">7♦</div>
<div class="md-card md-dark">8♠</div>
<div class="md-caption">Build UP or DOWN (±1)!</div>
</div>
`;
}
if (key.includes('keystone')) {
return `
<div class="mini-demo-stage demo-keystone" aria-hidden="true">
<div class="md-stack">
<div class="md-card md-gold md-pulse">★</div>
<div class="md-card md-dark">9♠</div>
<div class="md-card md-red">8♥</div>
</div>
<div class="md-caption">Tuck at TOP or BOTTOM of any stack!</div>
</div>
`;
}
if (key.includes('smuggler') || key.includes('park')) {
return `
<div class="mini-demo-stage demo-park" aria-hidden="true">
<div class="md-slot">PARK</div>
<div class="md-arrow">←</div>
<div class="md-card md-red md-mover">J♥</div>
<div class="md-caption">Stash a blocker to free buried cards!</div>
</div>
`;
}
if (key.includes('merchant_draw3')) {
return `
<div class="mini-demo-stage demo-slip" aria-hidden="true">
<div class="md-fan">
<div class="md-card md-dark">4♣</div>
<div class="md-card md-red">9♦</div>
<div class="md-card md-gold md-pulse">A♠</div>
</div>
<div class="md-caption">Use Slip-1 to draw 1 &amp; shift the 3-card cycle!</div>
</div>
`;
}
if (key.includes('sovereign_candelabra')) {
return `
<div class="mini-demo-stage demo-magic-candle" aria-hidden="true">
<div class="md-flame-sapphire"></div>
<div class="md-arrow">→</div>
<div class="md-card md-veil"><span>Q♥</span></div>
<div class="md-caption">Sapphire flame burns LAST — peeks top Draw card!</div>
</div>
`;
}
if (key.includes('empty_throne')) {
return `
<div class="mini-demo-stage demo-anycolor" aria-hidden="true">
<div class="md-slot">EMPTY</div>
<div class="md-arrow">←</div>
<div class="md-card md-red md-mover">9♥</div>
<div class="md-caption">Any card can claim an empty column!</div>
</div>
`;
}
return '';
}
export function renderScannableCopy(id, fullText, meta = {}) {
const badgesHtml = extractBonusBadges(fullText, meta);
const pitch = getConcisePitch(fullText, 76);
const demoHtml = renderMiniDemoHtml(id);
const needsDisclosure = Boolean(demoHtml) || String(fullText || '').trim().length > pitch.length + 4;
if (!needsDisclosure) {
return `
${badgesHtml}
<p class="card-concise-pitch">${pitch}</p>
`;
}
return `
${badgesHtml}
<p class="card-concise-pitch">${pitch}</p>
<details class="card-disclosure" onclick="event.stopPropagation()">
<summary>${demoHtml ? 'How it works &amp; visual preview' : 'Full details'}</summary>
<div class="card-disclosure-body">
${demoHtml}
<p>${fullText}</p>
</div>
</details>
`;
}
