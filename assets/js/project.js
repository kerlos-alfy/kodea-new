/* One project, one page: the client's site printed on a long strip that runs over a brass bar as you scroll. */
(() => {
'use strict';
const P = window.PROJECT, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], root = document.documentElement;
const lang = root.lang === 'en' ? 'en' : 'ar', DIR = root.dir === 'rtl' ? 1 : -1, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (t) => t * t * (3 - 2 * t);

/* ---------- the parts that work without 3D ---------- */
const btn = $('.menu-btn'), openMenu = (v) => { document.body.classList.toggle('menu-open', v); btn.setAttribute('aria-expanded', String(v)); $('main').inert = v; root.style.overflow = v ? 'hidden' : ''; };
btn.addEventListener('click', () => openMenu(btn.getAttribute('aria-expanded') !== 'true')); $('#menu').addEventListener('click', (e) => { if (e.target.closest('a')) openMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { openMenu(false); btn.focus(); } });

const top = $('.top'), zones = [['#walk', 'light'], ['#hands', 'gold'], ['#files', 'files'], ['#start', 'light'], ['#contact', 'fire'], ['#next', 'dark'], ['.end', 'dark']].map(([s, t]) => [$(s), t]);
const rolls = $$('.roll'), hands = $('#hands'), files = $('#files'), lay = $('.lay');
function sections() {
  const line = 42, edge = innerWidth * .07; let tone = 'light', zone = null, joint = false; zones.forEach(([el, t], i) => { const y = el.getBoundingClientRect().top, cut = el.id === 'walk' || el.id === 'next' || el.className === 'end' ? 0 : edge; if (y + cut / 2 <= line) { tone = t; zone = el; } if (i && y < 84 && y + cut * .55 > 0) joint = true; });
  if (document.body.dataset.tone !== tone) document.body.dataset.tone = tone; top.classList.toggle('has-back', !joint && !!zone && (zone.id !== 'walk' || !root.classList.contains('has-3d')) && scrollY > 30);
  const go = (el) => { const r = el.getBoundingClientRect(); return clamp((innerHeight - r.top) / (innerHeight + r.height)); };
  if (!calm) { const h = smooth(clamp((go(hands) - .22) / .6)); rolls.forEach((r, i) => { const free = r.scrollHeight - r.parentElement.clientHeight; if (free > 0) r.style.transform = `translateY(${-(free * h * [.62, .8, .9][i]).toFixed(1)}px)`; });
    lay.style.setProperty('--slide', ((.5 - go(files)) * innerHeight * (innerWidth < 900 ? .1 : .5)).toFixed(1) + 'px'); }
}
let asked = false; const later = () => { if (!asked) { asked = true; requestAnimationFrame(() => { asked = false; sections(); }); } }; addEventListener('scroll', later, { passive: true }); addEventListener('resize', later); addEventListener('load', later); sections();

const names = $$('.names button'), warm = new Set(); let photo = $('#photo');
const src = (n) => `${P.base}assets/img/${P.name}/${n}.webp`;
names.forEach((b) => { const ready = () => { if (!warm.has(b)) { warm.add(b); new Image().src = src(b.dataset.pic); } }; b.addEventListener('pointerenter', ready); b.addEventListener('focus', ready);
  b.addEventListener('click', async () => { if (b.getAttribute('aria-pressed') === 'true') return; names.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); if (b.parentElement.scrollWidth > b.parentElement.clientWidth) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm ? 'auto' : 'smooth' });
    const next = new Image(); next.alt = photo.alt; next.src = src(b.dataset.pic); try { await next.decode(); } catch { return; } if (b.getAttribute('aria-pressed') !== 'true') return; $$('.lay img').slice(0, -1).forEach((i) => i.remove()); next.className = 'is-new'; next.id = 'photo'; photo.id = ''; const old = photo; photo = next; lay.append(next); setTimeout(() => { old.remove(); next.className = ''; }, calm ? 0 : 850); }); });

/* ---------- the strip ---------- */
const THREE = window.KodeaThree, stage = $('#stage'), walk = $('#walk'), intro = $('#intro'), asks = $('#asks'), items = $$('#asks li'), flips = $$('.flip button');
let gl; try { if (!THREE) throw 0; gl = new THREE.WebGLRenderer({ canvas: $('#scene'), antialias: true, powerPreference: 'high-performance' }); } catch { root.classList.remove('has-3d'); sections(); return; }
gl.autoClear = false;
const scene = new THREE.Scene(), shade = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 40), world = new THREE.Group(), under = new THREE.Group(); scene.add(world); shade.add(under);
const R = .062, Q = .13, BACK = .95, TAN = Math.tan(Math.PI / 12), U = { a: { value: .35 }, b: { value: .35 }, fold: { value: 1 }, wave: { value: 0 }, side: { value: DIR }, eye: { value: new THREE.Vector3(0, 0, 3) }, dark: { value: null }, view: { value: new THREE.Vector2(1, 1) } };

// the road the paper takes: down the wall side, over the bar, down in front of you, then out along the floor (or round a second bar on a phone).
// "wave" turns it over, row after row, to the other language printed on its back; what lies on the floor turns in its own plane
const ROAD = `
uniform float a, b, fold, wave, side; const float PI = 3.14159265, R = ${R}, Q = ${Q};
void road(float s, out vec3 P, out vec3 T) {
  if (s > a) { float t = (s - a) / R; if (t < PI) { P = vec3(0., a + R * sin(t), -R + R * cos(t)); T = vec3(0., cos(t), -sin(t)); } else { P = vec3(0., a - (t - PI) * R, -2. * R); T = vec3(0., -1., 0.); } }
  else if (s < -b) { float t = (-b - s) / Q;
    if (fold > 0.) { if (t < PI * .5) { P = vec3(0., -b - Q * sin(t), Q - Q * cos(t)); T = vec3(0., cos(t), -sin(t)); } else { P = vec3(0., -b - Q, Q + (t - PI * .5) * Q); T = vec3(0., 0., -1.); } }
    else { if (t < PI) { P = vec3(0., -b - Q * sin(t), -Q + Q * cos(t)); T = vec3(0., cos(t), sin(t)); } else { P = vec3(0., -b + (t - PI) * Q, -2. * Q); T = vec3(0., -1., 0.); } } }
  else { P = vec3(0., s, 0.); T = vec3(0., 1., 0.); }
}
void strip(float x, float s, float turn, out vec3 p, out vec3 n) {
  vec3 P, T; road(s, P, T); vec3 N = vec3(0., -T.z, T.y), X = vec3(1., 0., 0.);
  float k = clamp(wave * 3.4 - 2.4 * clamp((a + .9 - s) / (a + b + 2.2), 0., 1.), 0., 1.); k = k * k * (3. - 2. * k);
  float th = (PI * k + turn) * side, g = smoothstep(-b - Q, -b + .42, s); vec3 across = cos(th) * X + sin(th) * N * g; p = P + N * abs(sin(PI * k)) * .46 * g + across * x; n = cos(th) * N - sin(th) * X;
}`;
// light from a tall window, up and to the side. it slides over the paper where the paper bends
const WINDOW = 'uniform vec3 eye; float pane(vec3 n, vec3 p) { vec3 r = reflect(normalize(p - eye), n); if (r.z < .02) return 0.; vec2 q = r.xy / r.z - vec2(-.5 * side, 1.9); vec2 e = smoothstep(vec2(1.25, 1.35), vec2(.75, .8), abs(q)); return e.x * e.y * (.55 + .45 * smoothstep(.03, .09, abs(q.x))) * (.6 + .4 * smoothstep(.03, .09, abs(q.y))); }';
const paper = (turn, extra) => new THREE.ShaderMaterial({ uniforms: { ...U, turn: { value: turn }, off: turn ? offs[1] : offs[0], ...extra },
  vertexShader: `${ROAD} uniform float turn, off, at, tall; varying vec2 q; varying vec3 n, w; void main() { q = uv; vec3 p; strip(position.x, off - at - (1. - uv.y) * tall, turn, p, n); w = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
  fragmentShader: `uniform sampler2D map; uniform float have, side; uniform vec3 base; varying vec2 q; varying vec3 n, w; ${WINDOW} void main() { vec3 N = normalize(n), c = mix(base, texture2D(map, q).rgb, have); float d = dot(N, normalize(vec3(-.35 * side, .55, .8))); c = c * mix(.42, 1.03, smoothstep(-.4, .72, d)) + vec3(1., .95, .86) * (pane(N, w) * .2 + .018 * smoothstep(.2, 1., N.y)); gl_FragColor = vec4(c, 1.); }` });
const offs = [{ value: .35 }, { value: .35 }];

const blank = new THREE.DataTexture(new Uint8Array([12, 11, 11, 255]), 1, 1); blank.needsUpdate = true;
let set = null, strips = [], queue = [];
// one language on each face. a phone gets the client's phone pages, a computer the wide ones
function lay3(small) {
  strips.flat().forEach((s) => { world.remove(s.m); s.m.geometry.dispose(); s.m.material.dispose(); if (s.map.value !== blank) s.map.value.dispose(); }); queue = []; set = small;
  strips = [lang, lang === 'ar' ? 'en' : 'ar'].map((l, side) => { const key = l + (small ? '-m' : ''), d = P.sets[key], parts = d.cuts.slice(0, -1).map((y, i) => ({ n: `${key}-${i}`, at: y / d.w, tall: (d.cuts[i + 1] - y) / d.w }));
    parts.unshift({ at: -3, tall: 3, plain: P.leader }); parts.push({ at: d.cuts.at(-1) / d.w, tall: 3, plain: P.tail || [.045, .043, .043] });
    return parts.map((t) => { const map = { value: blank }, have = { value: 0 }, m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 2, Math.ceil(t.tall * 46)), paper(side ? Math.PI : 0, { map, have, base: { value: new THREE.Vector3(...(t.plain || P.tail || [.047, .043, .043])) }, at: { value: t.at }, tall: { value: t.tall } })); m.frustumCulled = false; world.add(m); return { ...t, m, map, have, side }; }); });
  stops = [lang, lang === 'ar' ? 'en' : 'ar'].map((l) => { const d = P.sets[l + (small ? '-m' : '')]; return d.stops.map((y) => y / d.w); });
}
let stops = [[], []], spare = null;
const copies = () => spare || (spare = new Promise((ok, no) => { const s = document.createElement('script'); s.src = `${P.base}assets/js/${P.name}-images.js`; s.onload = () => ok(window.KODEA_PROJECT); s.onerror = no; document.head.append(s); })), loader = new THREE.TextureLoader();
function fetchPart(s) { if (s.asked || s.plain) return; s.asked = true; const mine = strips, use = (t) => { if (mine !== strips) return t.dispose(); t.colorSpace = THREE.NoColorSpace; t.anisotropy = Math.min(touch ? 6 : 12, gl.capabilities.getMaxAnisotropy()); queue.push([s, t]); }, copy = () => copies().then((all) => all[s.n] && loader.load(all[s.n], use)).catch(() => {}); // the copies hold the wide pages only
  if (location.protocol === 'file:') copy(); else loader.load(src(s.n), use, undefined, copy); }

// the stand: a brass bar on two posts, and the paper backdrop that curves from wall to floor
const brass = (geo) => { const m = new THREE.Mesh(geo); m.material = new THREE.ShaderMaterial({ uniforms: { ...U, place: { value: m.position } }, vertexShader: 'uniform vec3 place; varying vec3 n, w; void main() { w = position + place; n = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float side; varying vec3 n, w; ${WINDOW} void main() { vec3 N = normalize(n); vec3 V = normalize(w - eye), r = reflect(V, N); float grain = fract(sin(dot(floor(vec2(w.x * 7., (N.y + N.x) * 160.)), vec2(12.9, 78.2))) * 43758.5) - .5, h = r.y + grain * .035 + r.x * .12 * side; float room = mix(.16, .34, smoothstep(-.95, -.35, h)); room = mix(room, .78, smoothstep(-.3, .05, h)); room = mix(room, .52, smoothstep(.2, .42, h)); room = mix(room, 1.12, smoothstep(.5, .62, h) * smoothstep(.96, .8, h)); vec3 c = vec3(.98, .74, .36) * room + vec3(.02, .008, 0.); c += vec3(1., .94, .82) * (pow(1. - abs(dot(V, N)), 4.) * .35 + smoothstep(.62, .7, h) * smoothstep(.84, .76, h) * .3); gl_FragColor = vec4(c, 1.); }` }); return m; };
const rod = (r, long, flat) => { const g = new THREE.CylinderGeometry(r, r, long, 40); if (flat) g.rotateZ(Math.PI / 2); return g; };
const bars = [0, 1].map(() => brass(rod(R - .004, 1.24, true))), posts = [-1, 1].map((x) => { const m = brass(rod(.013, 1, false)); m.position.x = x * .6; return m; }); world.add(...bars, ...posts);
const DROP = 'vec3 drop(vec3 p, vec3 l) { float t = min((-BACK - p.z) / l.z, (-b - Q - .004 - p.y) / l.y); return p + l * max(t, 0.); }'.replace('BACK', BACK);
const room = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 70), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U,
  vertexShader: `uniform float b; varying vec2 p; varying float f; void main() { float s = uv.y * 11. - 5., r = .55, y0 = -b - ${Q} - .006, z0 = -${BACK} - .004, L = r * 1.5708; vec3 v; if (s > 0.) v = vec3(0., y0 + r + s, z0); else if (s > -L) { float t = -s / r; v = vec3(0., y0 + r - r * sin(t), z0 + r - r * cos(t)); } else v = vec3(0., y0, z0 + r - s - L); v.x = position.x * 16.; p = vec2(v.x, s); f = s; gl_Position = projectionMatrix * modelViewMatrix * vec4(v, 1.); }`,
  fragmentShader: 'uniform sampler2D dark; uniform vec2 view; uniform float side; varying vec2 p; varying float f; void main() { vec2 q = vec2(p.x * side * .9 + p.y * .42, p.y * .8 - p.x * side * .3) * .55 + vec2(.42, .2); vec2 e = abs(fract(q) - .5); float bars = smoothstep(.02, .15, .5 - max(e.x, e.y)), near = smoothstep(-3.4, .4, f); vec3 c = vec3(.945, .932, .908) * mix(1., mix(.93, 1.018, bars), .9 * near) * mix(.93, 1., smoothstep(-4., .3, f)); vec2 at = gl_FragCoord.xy / view, px = vec2(view.y / view.x, 1.) * .02; float s = 0., k = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.283; for (int i = 0; i < 16; i++) { float r = sqrt((float(i) + .5) / 16.), t = float(i) * 2.39996 + k; s += min(1., texture2D(dark, at + vec2(cos(t), sin(t)) * r * px).r); } s /= 16.; c *= 1. - s * vec3(.40, .46, .53); gl_FragColor = vec4(c, 1.); }' })); room.frustumCulled = false; world.add(room);

// soft shadow: the strip and its stand dropped onto the backdrop from many points of the window, into a small picture the backdrop reads
const SOFT = touch ? 10 : 16, dim = new THREE.WebGLRenderTarget(8, 8, { depthBuffer: true, generateMipmaps: false }); U.dark.value = dim.texture;
const spots = Array.from({ length: SOFT }, (_, i) => { const r = Math.sqrt((i + .5) / SOFT), t = i * 2.39996; return new THREE.Vector3(DIR * (.42 + Math.cos(t) * r * .24), -.62 + Math.sin(t) * r * .2, -.72).normalize(); });
const drop = (vertex) => ({ uniforms: { ...U, l: { value: spots[0] }, deep: { value: 0 }, off: offs[0] }, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthFunc: THREE.LessDepth, vertexShader: `${ROAD} ${DROP} uniform vec3 l; uniform float deep; ${vertex}`, fragmentShader: `void main() { gl_FragColor = vec4(${(1 / SOFT).toFixed(4)}, 0., 0., 1.); }` });
const FALL = 'gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(drop(p, l), 1.); gl_Position.z = deep * gl_Position.w; }';
const shadows = spots.map((l, i) => { const own = { l: { value: l }, deep: { value: .92 - i * .11 } }, strip = new THREE.ShaderMaterial(drop(`void main() { vec3 p, n; strip(position.x, mix(-b - 3., a + .4, uv.y), 0., p, n); ${FALL}`)), solid = new THREE.ShaderMaterial(drop(`uniform vec3 place, size; void main() { vec3 p = position * size + place; ${FALL}`));
  Object.assign(strip.uniforms, own); const all = [new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 2, 110), strip)];
  const thing = (geo, place, size) => { const m = solid.clone(); m.uniforms = { ...strip.uniforms, place: { value: place }, size: { value: size } }; const x = new THREE.Mesh(geo, m); all.push(x); return m.uniforms; };
  const barU = thing(bars[0].geometry, new THREE.Vector3(), new THREE.Vector3(1, 1, 1)), postU = posts.map((p) => thing(p.geometry, new THREE.Vector3(p.position.x, 0, 0), new THREE.Vector3(1, 1, 1))); all.forEach((m) => { m.frustumCulled = false; m.renderOrder = i; under.add(m); }); return { barU, postU }; });

/* ---------- moving ---------- */
let W = 0, H = 0, ratio = Math.min(devicePixelRatio || 1, touch ? 2 : 2), at = -1, sideNow = 0, sideGoal = 0, picked = null, pos = null, last = 0, sign = '', poseNow = null, slow = 0, count = 0; const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
if (!touch) addEventListener('pointermove', (e) => { mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
const step = () => (walk.offsetHeight - H) / (items.length + .3), when = () => clamp(-walk.getBoundingClientRect().top / Math.max(1, step()), 0, items.length + .3);
items.forEach((li, i) => li.querySelector('h3 button').addEventListener('click', () => scrollTo({ top: walk.getBoundingClientRect().top + scrollY + step() * (i + 1.12), behavior: calm ? 'auto' : 'smooth' })));
flips.forEach((b) => b.addEventListener('click', () => { picked = b.dataset.lang === lang ? 0 : 1; }));

function pose(T) {
  const small = W < 900, near = smooth(clamp(T / .95)), p = small ? { u: mix(W * .64, W * .73, near), yaw: DIR * mix(.34, .13, near), pitch: mix(.1, .05, near), x: 0, top: 88, foot: H * (H < 700 ? mix(.47, .6, near) : mix(.56, .66, near)) } : { u: Math.min(W * mix(.4, .47, near), H * mix(.86, .98, near)), yaw: DIR * mix(.5, .2, near), pitch: mix(.2, .085, near), x: -DIR * mix(.215, .215, near), top: 104, foot: H - mix(120, 64, near) };
  const tall = (p.foot - p.top) / p.u - R - Q; p.half = Math.max(.12, tall / 2); p.y = (p.top + R * p.u + p.foot - Q * p.u) / 2; return p;
}
function frame(now) {
  requestAnimationFrame(frame); const box = walk.getBoundingClientRect(); if (box.top > innerHeight || box.bottom < 0 || document.body.classList.contains('menu-open')) return;
  if (queue.length) { const [s, t] = queue.shift(); gl.initTexture(t); s.map.value = t; s.on = true; stage.classList.add('is-ready'); } // one upload a frame
  if (stage.clientWidth !== W || stage.clientHeight !== H) { W = stage.clientWidth; H = stage.clientHeight; gl.setPixelRatio(ratio); gl.setSize(W, H, false); dim.setSize(Math.ceil(W / 3), Math.ceil(H / 3)); sign = ''; const phone = W < 900 && location.protocol !== 'file:'; if (set !== phone) { lay3(phone); pos = null; } }
  const time = now / 1000, dt = clamp(time - last, 0, .08); last = time; const T = when(), n = items.length;
  // hold on a question, then run to the next
  const p = pose(T), open = p.half - .045, i = Math.min(n, Math.floor(T)), f = i < n ? smooth(clamp((T - i - .38) / .62)) : 0, on = i + (f > .5 ? 1 : 0), spot = (s) => { const c = [open, open, ...stops[s].slice(1, -1), open]; return mix(c[i], c[Math.min(n, i + 1)], f); };
  if (on !== at) { at = on; intro.classList.toggle('is-off', on > 0); asks.classList.toggle('is-off', on === 0); intro.inert = on > 0; asks.inert = on === 0; items.forEach((li, k) => { li.classList.toggle('is-on', k === on - 1); const b = li.querySelector('h3 button'); b.setAttribute('aria-expanded', String(k === on - 1)); li.querySelector('.say').inert = k !== on - 1; }); if (on < n) picked = null; }
  const want = on === n ? picked ?? (T > n - .06 ? 1 : 0) : 0; if (want !== sideGoal) sideGoal = want; flips.forEach((b) => { const v = String((b.dataset.lang === lang) === !sideGoal); if (b.getAttribute('aria-pressed') !== v) b.setAttribute('aria-pressed', v); });
  sideNow = calm ? sideGoal : sideNow + clamp(sideGoal - sideNow, -dt / 1.9, dt / 1.9); U.wave.value = sideNow;
  const goal = [spot(0), spot(1)], k = calm ? 1 : 1 - Math.exp(-dt * 9); pos = pos ? pos.map((v, s) => v + (goal[s] - v) * k) : goal; if (pos.every((v, s) => Math.abs(v - goal[s]) < .0002)) pos = goal; offs[0].value = pos[0]; offs[1].value = pos[1];
  mouse.x += (mouse.tx - mouse.x) * .06; mouse.y += (mouse.ty - mouse.y) * .06; if (Math.abs(mouse.tx - mouse.x) + Math.abs(mouse.ty - mouse.y) < .002) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
  strips.flat().forEach((s) => { const y = s.at - pos[s.side], far = y > 0 ? y : -(y + s.tall); if (!s.asked && (s.side === 0 || at >= n - 2) && far < (time > 4 ? 2.6 : 1.1)) fetchPart(s); if (s.on && s.have.value < 1) s.have.value = calm ? 1 : Math.min(1, s.have.value + dt * 3); s.m.visible = far < 3.2 && (s.side ? sideNow > 0 : sideNow < 1); });
  const key = [p.u, p.yaw, p.pitch, p.y, pos[0], pos[1], sideNow, mouse.x, mouse.y, W, H, strips.flat().reduce((a, s) => a + s.have.value, 0)].map((v) => v.toFixed(4)).join(); if (key === sign) return; sign = key; poseNow = p;
  U.a.value = U.b.value = p.half; U.fold.value = W < 900 ? -1 : 1; const far = H / (2 * TAN * p.u); world.rotation.set(p.pitch + mouse.y * .012, p.yaw + mouse.x * .03, 0, 'XYZ'); under.rotation.copy(world.rotation);
  cam.aspect = W / H; cam.position.set(0, 0, far); cam.setViewOffset(W, H, -p.x * W, H / 2 - p.y, W, H); world.updateMatrixWorld(true); U.eye.value.copy(world.worldToLocal(cam.position.clone())); gl.getDrawingBufferSize(U.view.value);
  const floor = -p.half - Q, second = W < 900; bars[0].position.set(0, p.half, -R); bars[1].position.set(0, -p.half, -Q); bars[1].scale.set(1, Q / R, Q / R); bars[1].visible = second; const low = second ? -p.half : floor, tall = p.half - low, mid = (p.half + low) / 2; posts.forEach((m) => { m.scale.y = tall; m.position.y = mid; m.position.z = -R; });
  shadows.forEach((s) => { s.barU.place.value.set(0, p.half, -R); s.postU.forEach((u, j) => { u.place.value.set(posts[j].position.x, mid, -R); u.size.value.set(1, tall, 1); }); });
  gl.setRenderTarget(dim); gl.setClearColor(0, 1); gl.clear(); gl.render(shade, cam); gl.setRenderTarget(null); gl.setClearColor(0xefece6, 1); gl.clear(); gl.render(scene, cam);
}
requestAnimationFrame(frame); sections();
window.kodeaStrip = { get at() { return at; }, get pos() { return pos; }, get pose() { return poseNow; }, get side() { return sideNow; }, get strips() { return strips; }, step, gl };
})();
