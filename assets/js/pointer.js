/* KODEA's own mouse pointer: the orange arrow from the clients section, with the orange dot of the logo following it.
   The arrow is a real system cursor, so it never lags. Loaded only where there is a mouse; phones never download it. */
(() => {
'use strict';
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const O = '#ff4b2b', arrow = `<path d="M9 8l20 9-9 3.200L16.500 29z" fill="${O}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`;
const line = (d, w, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, both = (d) => line(d, 4.4, '#fff') + line(d, 2, '#111');
// name: [drawing, the point that clicks, what to use if the drawing cannot be made]
const ART = {
  arrow: [arrow, 9, 8, 'auto'],
  hand: [both('M3 8H5M4.600 3.600L6 5M9 2V4') + arrow, 9, 8, 'pointer'],
  grab: [`<circle cx="16" cy="16" r="6" fill="${O}" stroke="#fff" stroke-width="2"/>` + both('M6 12L2.600 16L6 20M26 12L29.400 16L26 20'), 16, 16, 'grab'],
  grabbing: [`<circle cx="16" cy="16" r="8.500" fill="${O}" stroke="#fff" stroke-width="2"/>`, 16, 16, 'grabbing'],
};
const draw = (art, size) => new Promise((done, no) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d').drawImage(i, 0, 0, size, size); try { done(c.toDataURL()); } catch (e) { no(e); } }; i.onerror = no; i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32">${art}</svg>`); });

Promise.all(Object.entries(ART).map(async ([name, [art, x, y, or]]) => { const [a, b] = await Promise.all([draw(art, 32), draw(art, 64)]); const v = `image-set(url("${a}") 1x, url("${b}") 2x) ${x} ${y}, ${or}`; return [name, CSS.supports('cursor', v) ? v : `url("${a}") ${x} ${y}, ${or}`]; })).then((all) => {
  all.forEach(([name, v]) => root.style.setProperty('--' + name, v));
  const s = document.createElement('style'); s.textContent = 'html { cursor: var(--arrow, auto); } :where(a[href], button, summary, select, label[for], [role="button"], input:is([type="checkbox"], [type="radio"], [type="range"], [type="file"], [type="color"], [type="submit"])) { cursor: var(--hand, pointer); } :where(:disabled) { cursor: var(--arrow, default); }'
    + '.k-dot { position: fixed; z-index: 2147483000; left: -20px; top: -20px; width: 40px; height: 40px; pointer-events: none; opacity: 0; transition: opacity .25s; } .k-dot.is-on { opacity: 1; } .k-dot i { position: absolute; inset: 0; border-radius: 50%; background: #ff4b2b; box-shadow: 0 0 0 5px rgba(255, 255, 255, .75); transform: scale(.2); transition: transform .3s cubic-bezier(.2, .9, .2, 1), background-color .2s, box-shadow .2s; } .k-dot.is-link i { transform: scale(1); background: transparent; box-shadow: inset 0 0 0 2px #ff4b2b, 0 0 0 1px rgba(255, 255, 255, .6); } .k-dot.is-down i { transform: scale(.72); }';
  document.head.append(s); if (!calm) follow();
}).catch(() => {}); // the ordinary pointer stays

function follow() {
  const dot = document.createElement('div'); dot.className = 'k-dot'; dot.setAttribute('aria-hidden', 'true'); dot.append(document.createElement('i')); document.body.append(dot);
  let x = 0, y = 0, tx = 0, ty = 0, link = false, moving = false, last = 0, known = false;
  // it rests under the arrow's tail, and closes around the point of the arrow over anything that can be pressed
  const aim = () => [tx + (link ? 0 : 22), ty + (link ? 0 : 24)];
  const step = (t) => { const dt = Math.min(.05, (t - last) / 1000 || .016), k = 1 - Math.exp(-dt * (link ? 20 : 11)), [ax, ay] = aim(); last = t; x += (ax - x) * k; y += (ay - y) * k; dot.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`; if (Math.abs(ax - x) + Math.abs(ay - y) > .3) requestAnimationFrame(step); else moving = false; };
  const wake = () => { if (!moving) { moving = true; last = performance.now(); requestAnimationFrame(step); } };
  const over = (e) => { const n = e.target instanceof Element ? e.target : null, now = !!n?.closest('a[href], button:not(:disabled), summary, select, label[for], [role="button"]'), text = !!n?.closest('input:not([type="checkbox"], [type="radio"], [type="range"], [type="file"], [type="color"]), textarea, dialog, iframe'); dot.classList.toggle('is-on', !text); if (now !== link) { link = now; dot.classList.toggle('is-link', link); } };
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') { dot.classList.remove('is-on'); return; } tx = e.clientX; ty = e.clientY; if (!known) { known = true; [x, y] = aim(); } over(e); wake(); }, { passive: true });
  let after = 0; addEventListener('scroll', () => { if (!known) return; clearTimeout(after); after = setTimeout(() => { over({ target: document.elementFromPoint(tx, ty) }); wake(); }, 120); }, { passive: true }); // the page moved under a still mouse
  addEventListener('pointerdown', () => dot.classList.add('is-down'), { passive: true }); ['pointerup', 'pointercancel'].forEach((n) => addEventListener(n, () => dot.classList.remove('is-down'), { passive: true }));
  root.addEventListener('pointerleave', () => { dot.classList.remove('is-on'); known = false; });
}
})();
