const FIT_LEVELS = ['rail-fit-1', 'rail-fit-2', 'rail-fit-3'];
let rafId = 0;
let installed = false;
function isMeasurable(el) {
if (!el || !(el instanceof HTMLElement)) return false;
const cs = getComputedStyle(el);
if (cs.display === 'none' || cs.visibility === 'hidden') return false;
if (cs.position === 'fixed' || cs.position === 'absolute') return false;
const r = el.getBoundingClientRect();
return r.width > 1 && r.height > 1;
}
function usesShortLandscapeLayout() {
return window.matchMedia('(max-height: 500px) and (orientation: landscape)').matches;
}
export function topRailOverflows(rail) {
if (!rail) return false;
const railRect = rail.getBoundingClientRect();
const viewportRight = document.documentElement.clientWidth || window.innerWidth;
if (rail.scrollWidth > rail.clientWidth + 1) return true;
const sections = [...rail.children].filter(isMeasurable);
const rects = sections.map((el) => el.getBoundingClientRect());
for (let i = 0; i < sections.length; i += 1) {
const r = rects[i];
if (r.right > Math.min(railRect.right, viewportRight) + 1 || r.left < railRect.left - 1) return true;
if (sections[i].scrollWidth > sections[i].clientWidth + 2) return true;
for (let j = i + 1; j < sections.length; j += 1) {
const o = rects[j];
const overlapW = Math.min(r.right, o.right) - Math.max(r.left, o.left);
const overlapH = Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top);
if (overlapW > 1 && overlapH > 1) return true;
}
}
for (const section of sections) {
const kids = [...section.children].filter(isMeasurable);
const kr = kids.map((k) => k.getBoundingClientRect());
for (let i = 0; i < kids.length; i += 1) {
if (kids[i].scrollWidth > kids[i].clientWidth + 2 && getComputedStyle(kids[i]).overflow !== 'visible') return true;
for (let j = i + 1; j < kids.length; j += 1) {
const w = Math.min(kr[i].right, kr[j].right) - Math.max(kr[i].left, kr[j].left);
const h = Math.min(kr[i].bottom, kr[j].bottom) - Math.max(kr[i].top, kr[j].top);
if (w > 1 && h > 1) return true;
}
}
}
for (const btn of rail.querySelectorAll('button')) {
if (!isMeasurable(btn)) continue;
const b = btn.getBoundingClientRect();
if (b.right > viewportRight + 1 || b.left < -1) return true;
}
return false;
}
export function fitTopRail() {
rafId = 0;
if (typeof document === 'undefined') return;
const rail = document.getElementById('top-rail');
if (!rail) return;
rail.classList.remove(...FIT_LEVELS);
if (window.innerWidth < 681 || usesShortLandscapeLayout()) return;
for (const level of FIT_LEVELS) {
if (!topRailOverflows(rail)) break;
rail.classList.add(level);
}
}
export function scheduleTopRailFit() {
if (typeof window === 'undefined' || rafId) return;
rafId = window.requestAnimationFrame(fitTopRail);
}
export function installTopRailFit() {
if (installed || typeof window === 'undefined') return;
installed = true;
window.addEventListener('resize', scheduleTopRailFit, { passive: true });
window.addEventListener('orientationchange', () => setTimeout(scheduleTopRailFit, 250), { passive: true });
document.fonts?.ready?.then(scheduleTopRailFit).catch(() => {});
if (window.visualViewport) {
window.visualViewport.addEventListener('resize', scheduleTopRailFit, { passive: true });
}
scheduleTopRailFit();
}
