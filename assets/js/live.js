/* Shared by the home page, the customer page (try.html), the pocket app (app.html) and the link maker (link.html).
   1. a business in a link   2. words for each business   3. a live line between two devices   4. QR codes   5. a chime */
(() => {
  /* Free public relays, meant for trying things out. Both sides use all of them at once, so one may fail.
     Before heavy use, put the address of your own MQTT relay here. Everything sent is encrypted with a key that stays in the link. */
  const RELAYS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];

  /* ---------- 1. a business in a link: name, kind, colour, sign, parts ---------- */
  const enc = new TextEncoder(), dec = new TextDecoder();
  const to64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const from64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const random = (n) => to64(crypto.getRandomValues(new Uint8Array(n)));
  const tidy = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  const pack = ({ name = '', kind = 0, color = '#14604a', style = 1, parts = [] }) => to64(enc.encode(JSON.stringify([tidy(name, 24), kind, color.slice(1), style, parts.join('')])));
  const unpack = (s) => { // anything odd in a link is refused as a whole
    try {
      const [name, kind, color, style, parts] = JSON.parse(dec.decode(from64(s))); if (!Number.isInteger(kind) || kind < 0 || kind > 5 || !/^[0-9a-f]{6}$/i.test(color)) return null;
      return { name: tidy(name, 24), kind, color: '#' + color.toLowerCase(), style: [0, 1, 2].includes(style) ? style : 1, parts: /^[0-7]{0,8}$/.test(parts) ? [...new Set(parts)].map(Number) : [] };
    } catch { return null; }
  };

  /* ---------- 2. words for each business, in the order of "build your system" ---------- */
  const KINDS = [
    { ask: 'count', ar: { type: 'متجر', sample: 'متجر الواحة', items: ['حقيبة يد', 'عطر', 'شمعة معطّرة'], cta: 'اشترِ الآن', one: 'طلب', list: 'الطلبات', states: ['وصل الطلب', 'نجهّز الشحنة', 'خرجت الشحنة'], moves: ['ابدأ التجهيز', 'خرجت الشحنة'], done: 'شحنتك في الطريق إليك.' }, en: { type: 'Store', sample: 'Oasis Store', items: ['Handbag', 'Perfume', 'Scented candle'], cta: 'Buy now', one: 'Order', list: 'Orders', states: ['Order received', 'Packing it', 'On its way'], moves: ['Start packing', 'It has shipped'], done: 'Your parcel is on its way.' } },
    { ask: 'count', ar: { type: 'مقهى ومطعم', sample: 'مقهى النخلة', items: ['لاتيه', 'كرواسون', 'كعكة اليوم'], cta: 'اطلب الآن', one: 'طلب', list: 'الطلبات', states: ['وصل الطلب', 'قيد التحضير', 'جاهز'], moves: ['ابدأ التحضير', 'الطلب جاهز'], done: 'طلبك جاهز. بالهناء والشفاء.' }, en: { type: 'Café and restaurant', sample: 'Palm Café', items: ['Latte', 'Croissant', 'Cake of the day'], cta: 'Order now', one: 'Order', list: 'Orders', states: ['Order received', 'Being prepared', 'Ready'], moves: ['Start preparing', 'It is ready'], done: 'Your order is ready. Enjoy!' } },
    { ask: 'slot', ar: { type: 'عيادة', sample: 'عيادة النور', items: ['كشف عام', 'متابعة', 'تحاليل'], cta: 'احجز الموعد', one: 'حجز', list: 'المواعيد', states: ['وصل الحجز', 'نراجع الموعد', 'الموعد مؤكّد'], moves: ['راجع الموعد', 'أكّد الموعد'], done: 'موعدك مؤكّد. نراك قريبًا.' }, en: { type: 'Clinic', sample: 'Noor Clinic', items: ['Check-up', 'Follow-up', 'Lab tests'], cta: 'Book the visit', one: 'Booking', list: 'Visits', states: ['Booking received', 'Checking the time', 'Confirmed'], moves: ['Check the time', 'Confirm the visit'], done: 'Your visit is confirmed. See you soon.' } },
    { ask: 'note', ar: { type: 'مصنع', sample: 'مصنع الأفق', items: ['أمر إنتاج', 'عيّنة', 'إعادة طلب'], cta: 'أرسل الأمر', one: 'أمر', list: 'أوامر الإنتاج', states: ['وصل الأمر', 'على خط الإنتاج', 'جاهز للتسليم'], moves: ['ابدأ الإنتاج', 'جاهز للتسليم'], done: 'طلبيتك جاهزة للتسليم.' }, en: { type: 'Factory', sample: 'Horizon Factory', items: ['Production order', 'Sample', 'Repeat order'], cta: 'Send the order', one: 'Order', list: 'Production orders', states: ['Order received', 'In production', 'Ready to deliver'], moves: ['Start production', 'Ready to deliver'], done: 'Your order is ready to deliver.' } },
    { ask: 'note', ar: { type: 'شركة خدمات', sample: 'مكتب الأفق', items: ['استشارة', 'عرض سعر', 'مشروع جديد'], cta: 'أرسل الطلب', one: 'طلب', list: 'الطلبات', states: ['وصل الطلب', 'الفريق يعمل عليه', 'تم'], moves: ['ابدأ العمل', 'انتهى العمل'], done: 'انتهينا من طلبك. شكرًا لثقتك.' }, en: { type: 'Service company', sample: 'Horizon Office', items: ['Consultation', 'Quote', 'New project'], cta: 'Send request', one: 'Request', list: 'Requests', states: ['Request received', 'The team is on it', 'Done'], moves: ['Start the work', 'Finish it'], done: 'Your request is done. Thank you.' } },
    { ask: 'slot', ar: { type: 'مركز تعليمي', sample: 'مركز المعرفة', items: ['دورة لغة', 'دورة تصميم', 'حصة تقوية'], cta: 'سجّل الآن', one: 'تسجيل', list: 'التسجيلات', states: ['وصل التسجيل', 'نراجع المقعد', 'المقعد محجوز'], moves: ['راجع المقعد', 'أكّد المقعد'], done: 'مقعدك محجوز. نراك في أول حصة.' }, en: { type: 'Training centre', sample: 'Knowledge Centre', items: ['Language course', 'Design course', 'Study session'], cta: 'Sign up', one: 'Sign-up', list: 'Sign-ups', states: ['Sign-up received', 'Checking the seat', 'Seat reserved'], moves: ['Check the seat', 'Confirm the seat'], done: 'Your seat is reserved. See you in class.' } },
  ];
  const words = (kind, lang) => ({ ask: KINDS[kind].ask, ...KINDS[kind][lang === 'en' ? 'en' : 'ar'] });

  /* ---------- 3. a live line: this browser, then the relays ---------- */
  // ChaCha20 (RFC 8439); the 128-bit form of the key schedule. It also works on a plain http address, unlike crypto.subtle.
  const chacha = (key, nonce, data, counter = 1) => {
    const word = (b, i) => b[i] | b[i + 1] << 8 | b[i + 2] << 16 | b[i + 3] << 24, c = enc.encode(key.length === 32 ? 'expand 32-byte k' : 'expand 16-byte k'), k = key.length === 32 ? key : Uint8Array.from([...key, ...key]);
    const s = new Uint32Array(16); for (let i = 0; i < 4; i++) s[i] = word(c, i * 4); for (let i = 0; i < 8; i++) s[4 + i] = word(k, i * 4); s[12] = counter; for (let i = 0; i < 3; i++) s[13 + i] = word(nonce, i * 4);
    const out = new Uint8Array(data.length), rot = (v, n) => v << n | v >>> 32 - n;
    for (let at = 0; at < data.length; at += 64, s[12]++) {
      const x = s.slice(), q = (a, b, d, e) => { x[a] += x[b]; x[e] = rot(x[e] ^ x[a], 16); x[d] += x[e]; x[b] = rot(x[b] ^ x[d], 12); x[a] += x[b]; x[e] = rot(x[e] ^ x[a], 8); x[d] += x[e]; x[b] = rot(x[b] ^ x[d], 7); };
      for (let r = 0; r < 10; r++) { q(0, 4, 8, 12); q(1, 5, 9, 13); q(2, 6, 10, 14); q(3, 7, 11, 15); q(0, 5, 10, 15); q(1, 6, 11, 12); q(2, 7, 8, 13); q(3, 4, 9, 14); }
      for (let i = 0; i < 64 && at + i < data.length; i++) out[at + i] = data[at + i] ^ (x[i >> 2] + s[i >> 2] >>> (i & 3) * 8 & 255);
    }
    return out;
  };
  const seal = (key, o) => { const n = crypto.getRandomValues(new Uint8Array(12)), body = chacha(key, n, enc.encode('kodea' + JSON.stringify(o))); return Uint8Array.from([...n, ...body]); };
  const open = (key, bytes) => { try { const t = dec.decode(chacha(key, bytes.slice(0, 12), bytes.slice(12))); return t.startsWith('kodea') ? JSON.parse(t.slice(5)) : null; } catch { return null; } };

  // just enough MQTT 3.1.1 to join a topic and speak on another
  function relay(url, hear, topic, onChange) {
    let ws, ping, again, wait = 1500, up = false, over = false, rest = new Uint8Array(0);
    const text = (s) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; }, frame = (type, body) => { const l = []; let n = body.length; do { l.push(n % 128 | (n > 127 ? 128 : 0)); n = n >> 7; } while (n); return Uint8Array.from([type, ...l, ...body]); };
    const set = (v) => { if (up !== v) { up = v; onChange(); } };
    const start = () => {
      if (over) return; try { ws = new WebSocket(url, 'mqtt'); } catch { return; } const mine = ws; ws.binaryType = 'arraybuffer'; rest = new Uint8Array(0);
      ws.onopen = () => mine.send(frame(0x10, [...text('MQTT'), 4, 2, 0, 50, ...text('k' + random(9))]));
      ws.onmessage = (e) => {
        const add = new Uint8Array(e.data), all = new Uint8Array(rest.length + add.length); all.set(rest); all.set(add, rest.length); rest = all;
        for (;;) {
          let n = 0, at = 1, m = 1, b; if (rest.length < 2) return; do { if (at >= rest.length || at > 4) return; b = rest[at++]; n += (b & 127) * m; m *= 128; } while (b & 128); if (rest.length < at + n) return;
          const type = rest[0] >> 4, body = rest.slice(at, at + n); rest = rest.slice(at + n);
          if (type === 2) { if (body[1]) return mine.close(); mine.send(frame(0x82, [0, 1, ...text(topic), 0])); clearInterval(ping); ping = setInterval(() => { if (mine.readyState === 1) mine.send(Uint8Array.from([0xc0, 0])); }, 25000); }
          if (type === 9) { wait = 1500; set(true); }
          if (type === 3) hear(body.slice(2 + (body[0] << 8 | body[1])));
        }
      };
      ws.onclose = () => { if (mine !== ws) return; clearInterval(ping); set(false); clearTimeout(again); if (!over) again = setTimeout(start, wait = Math.min(wait * 1.7, 30000)); };
    };
    start();
    return { get up() { return up; }, say(where, bytes) { if (up && ws.readyState === 1) ws.send(frame(0x30, [...text(where), ...bytes])); }, wake() { if (!up && !(ws?.readyState < 2)) { clearTimeout(again); wait = 1500; start(); } }, stop() { over = true; clearTimeout(again); clearInterval(ping); ws?.close(); } };
  }

  /* me: 'shop' or 'guest'. What must arrive is sent again until the other side answers for it. */
  function line({ room, key, me, on, state = () => {} }) {
    const other = me === 'shop' ? 'guest' : 'shop', secret = from64(key), seen = new Set(), waiting = new Map(), base = `kodea/${room}/`, box = (who) => `kodea-box-${room}-${who}`; let last = 0, near = false, tab;
    const tell = () => state({ online: relays.some((r) => r.up), near });
    const take = (m) => {
      if (!m || typeof m !== 'object' || typeof m.i !== 'string') return; last = Date.now(); if (!near) { near = true; tell(); if (m.t !== 'bye') push({ t: 'here' }); } // answer at once, so both sides know
      if (m.t === 'ok') { waiting.delete(m.re); return; } if (m.keep) push({ t: 'ok', re: m.i }); if (seen.has(m.i)) return; seen.add(m.i); if (m.t === 'bye') { near = false; tell(); } on(m);
    };
    const drain = () => { try { const list = JSON.parse(localStorage.getItem(box(me)) || '[]'); if (list.length) { localStorage.removeItem(box(me)); list.forEach(take); } } catch {} };
    const push = (m, first = true) => { if (first && !m.i) m.i = random(6); tab?.postMessage({ to: other, m }); const b = seal(secret, m); relays.forEach((r) => r.say(base + other, b)); return m.i; };
    const relays = RELAYS.map((u) => relay(u, (b) => take(open(secret, b)), base + me, () => { tell(); push({ t: 'here' }); waiting.forEach((m) => push(m, false)); }));
    try { tab = new BroadcastChannel('kodea-' + room); tab.onmessage = (e) => { if (e.data?.to === me) take(e.data.m); }; } catch {}
    const beat = setInterval(() => { push({ t: 'here' }); waiting.forEach((m) => push(m, false)); if (near && Date.now() - last > 26000) { near = false; tell(); } }, 8000);
    const wake = () => { if (document.hidden) return; drain(); relays.forEach((r) => r.wake()); push({ t: 'here' }); waiting.forEach((m) => push(m, false)); }, stored = (e) => { if (e.key === box(me)) drain(); };
    document.addEventListener('visibilitychange', wake); addEventListener('pageshow', wake); addEventListener('online', wake); addEventListener('storage', stored); setTimeout(() => { drain(); push({ t: 'here' }); }, 30);
    return {
      send(t, body = {}) { return push({ t, ...body }); },
      sure(t, body = {}) { const m = { t, ...body, keep: 1, i: random(6) }; waiting.set(m.i, m); try { const l = JSON.parse(localStorage.getItem(box(other)) || '[]'); l.push(m); localStorage.setItem(box(other), JSON.stringify(l.slice(-20))); } catch {} push(m, false); return m.i; },
      get near() { return near; }, get online() { return relays.some((r) => r.up); }, get waiting() { return waiting.size; },
      stop() { push({ t: 'bye' }); clearInterval(beat); document.removeEventListener('visibilitychange', wake); removeEventListener('pageshow', wake); removeEventListener('online', wake); removeEventListener('storage', stored); setTimeout(() => { tab?.close(); tab = null; relays.forEach((r) => r.stop()); }, 150); },
    };
  }

  // an order as it arrives from outside: trimmed and checked before anyone sees it
  const order = (o) => (!o || typeof o !== 'object' ? null : { id: tidy(o.id, 16), name: tidy(o.name, 24), note: tidy(o.note, 140), slot: tidy(o.slot, 24), phone: tidy(o.phone, 18).replace(/[^\d+]/g, ''), items: (Array.isArray(o.items) ? o.items : []).slice(0, 12).map((x) => [tidy(x?.[0], 40), Math.min(99, Math.max(1, x?.[1] | 0))]).filter((x) => x[0]) });

  /* ---------- 4. a small QR encoder: bytes, error correction M, versions 1 to 20 ---------- */
  const qr = (() => {
    const ECC = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26], BLOCKS = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];
    const raw = (v) => { let r = (16 * v + 128) * v + 64; if (v > 1) { const a = (v / 7 | 0) + 2; r -= (25 * a - 10) * a - 55; if (v > 6) r -= 36; } return r >> 3; };
    const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
    const divisor = (n) => { const r = Array(n - 1).fill(0).concat(1); let root = 1; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { r[j] = mul(r[j], root); if (j + 1 < n) r[j] ^= r[j + 1]; } root = mul(root, 2); } return r; };
    const rest = (data, div) => { const r = div.map(() => 0); for (const b of data) { const f = b ^ r.shift(); r.push(0); div.forEach((d, i) => { r[i] ^= mul(d, f); }); } return r; };
    return (text) => {
      const bytes = [...new TextEncoder().encode(text)]; let v = 1, room; for (; ; v++) { if (v > 20) return null; room = raw(v) - ECC[v - 1] * BLOCKS[v - 1]; if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= room * 8) break; }
      const bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >>> i) & 1); }; put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach((b) => put(b, 8)); put(0, Math.min(4, room * 8 - bits.length)); put(0, (8 - bits.length % 8) % 8); for (let p = 0xec; bits.length < room * 8; p ^= 0xec ^ 0x11) put(p, 8);
      const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
      const n = BLOCKS[v - 1], e = ECC[v - 1], total = raw(v), short = n - total % n, len = (total / n | 0), div = divisor(e), blocks = []; for (let i = 0, k = 0; i < n; i++) { const d = data.slice(k, k + len - e + (i < short ? 0 : 1)); k += d.length; const c = rest(d, div); if (i < short) d.push(null); blocks.push(d.concat(c)); }
      const code = []; for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b) => { if (b[i] !== null) code.push(b[i]); });
      const size = v * 4 + 17, m = Array.from({ length: size }, () => Array(size).fill(false)), fixed = m.map((r) => r.slice()), set = (x, y, d) => { m[y][x] = !!d; fixed[y][x] = true; };
      for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
      [[3, 3], [size - 4, 3], [3, size - 4]].forEach(([cx, cy]) => { for (let dy = -4; dy < 5; dy++) for (let dx = -4; dx < 5; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4); } });
      const at = []; if (v > 1) { const c = (v / 7 | 0) + 2, step = Math.ceil((size - 13) / (c * 2 - 2)) * 2; for (let p = size - 7; at.length < c - 1; p -= step) at.unshift(p); at.unshift(6); }
      at.forEach((a, i) => at.forEach((b, j) => { if ((!i && !j) || (!i && j === at.length - 1) || (i === at.length - 1 && !j)) return; for (let dy = -2; dy < 3; dy++) for (let dx = -2; dx < 3; dx++) set(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
      const format = (mask) => { let r = mask; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const b = ((mask << 10) | r) ^ 0x5412, q = (i) => (b >>> i) & 1; for (let i = 0; i < 6; i++) set(8, i, q(i)); set(8, 7, q(6)); set(8, 8, q(7)); set(7, 8, q(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, q(i)); for (let i = 0; i < 8; i++) set(size - 1 - i, 8, q(i)); for (let i = 8; i < 15; i++) set(8, size - 15 + i, q(i)); set(8, size - 8, 1); }; format(0);
      if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const b = (v << 12) | r; for (let i = 0; i < 18; i++) { const d = (b >>> i) & 1, a = size - 11 + i % 3, c = i / 3 | 0; set(a, c, d); set(c, a, d); } }
      let k = 0; for (let right = size - 1; right > 0; right -= 2) { if (right === 6) right = 5; for (let s = 0; s < size; s++) for (let j = 0; j < 2; j++) { const x = right - j, y = (right + 1) & 2 ? s : size - 1 - s; if (!fixed[y][x] && k < code.length * 8) { m[y][x] = !!((code[k >> 3] >>> (7 - (k & 7))) & 1); k++; } } }
      const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => ((x / 3 | 0) + (y / 2 | 0)) % 2, (x, y) => (x * y) % 2 + (x * y) % 3, (x, y) => ((x * y) % 2 + (x * y) % 3) % 2, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2];
      const flip = (i) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y][x] && !MASKS[i](x, y)) m[y][x] = !m[y][x]; };
      const cost = () => { let c = 0, dark = 0; for (let pass = 0; pass < 2; pass++) for (let y = 0; y < size; y++) { let run = 0, was = null, line = ''; for (let x = 0; x < size; x++) { const d = pass ? m[x][y] : m[y][x]; line += d ? 1 : 0; if (d === was) { run++; if (run === 5) c += 3; else if (run > 5) c++; } else { was = d; run = 1; } if (!pass && d) dark++; } for (let i = 0; i < size - 10; i++) { const s = line.slice(i, i + 11); if (s === '10111010000' || s === '00001011101') c += 40; } } for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) if (m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) c += 3; return c + (Math.ceil(Math.abs(dark * 20 - size * size * 10) / (size * size)) - 1) * 10; };
      let best = 0, low = Infinity; for (let i = 0; i < 8; i++) { flip(i); format(i); const c = cost(); if (c < low) { low = c; best = i; } flip(i); } flip(best); format(best); return m;
    };
  })();
  function drawQr(canvas, text, dark = '#111111', light = '#ffffff') {
    const m = qr(text); if (!m) return false; const n = m.length + 8, k = Math.max(4, Math.round(720 / n)), g = canvas.getContext('2d'); canvas.width = canvas.height = n * k; g.fillStyle = light; g.fillRect(0, 0, n * k, n * k); g.fillStyle = dark;
    m.forEach((row, y) => row.forEach((on, x) => { if (on) g.fillRect((x + 4) * k, (y + 4) * k, k, k); })); return true;
  }

  /* ---------- 5. a chime, made on the spot; it needs one tap on the page first ---------- */
  let audio; const chime = (up = true) => { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); (up ? [659, 988] : [784, 1175, 1568]).forEach((f, i) => { const t = audio.currentTime + i * .11, o = audio.createOscillator(), g = audio.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .015); g.gain.exponentialRampToValueAtTime(.0008, t + .7); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .75); }); } catch {} };

  const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }, inkOn = (h) => (lum(h) > .179 ? '#111111' : '#f7f5f0');
  // a page beside this one, reachable by someone else: a file on this computer is not
  const beside = (file) => new URL((/\/en\/[^/]*$/.test(location.pathname) ? '../' : '') + file, location.href.split(/[?#]/)[0]).href, reachable = /^https?:$/.test(location.protocol) && !/^(localhost|127\.|\[::1\])/.test(location.hostname);

  const api = { pack, unpack, words, line, order, random, tidy, qr, drawQr, chime, lum, inkOn, beside, reachable, KINDS, _: { chacha } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.KodeaLive = api;
})();
