/* Reads an .xlsx or .csv file on the visitor's device and works out what its columns are.
   Nothing here talks to the network. Used by excel.html.  KodeaSheet.read(file) -> [{ name, raw, cols, rows, cut }] */
(() => {
  const MAX = 20000, DAY = 864e5;
  const latin = (s) => String(s).replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 1632).replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 1776);
  const fail = (code) => Object.assign(new Error(code), { code });

  /* ---------- xlsx: a zip of xml files ---------- */
  function unzip(buf) {
    const v = new DataView(buf), end = Math.max(0, buf.byteLength - 65557); let at = buf.byteLength - 22; while (at >= end && v.getUint32(at, true) !== 0x06054b50) at--; if (at < end) throw fail('read');
    const n = v.getUint16(at + 10, true), files = new Map(); let p = v.getUint32(at + 16, true), total = 0;
    for (let i = 0; i < n; i++) {
      if (v.getUint32(p, true) !== 0x02014b50) throw fail('read'); const how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), full = v.getUint32(p + 24, true), a = v.getUint16(p + 28, true), b = v.getUint16(p + 30, true), c = v.getUint16(p + 32, true), head = v.getUint32(p + 42, true);
      const name = new TextDecoder().decode(new Uint8Array(buf, p + 46, a)); if (/\.(xml|rels)$/.test(name)) { total += full; files.set(name.replace(/^\//, '').toLowerCase(), { how, size, head, full }); } p += 46 + a + b + c;
    }
    if (total > 160e6) throw fail('big'); // a small file can unpack into an enormous one
    return async (name) => {
      const f = files.get(name.toLowerCase()); if (!f) return null; const from = f.head + 30 + v.getUint16(f.head + 26, true) + v.getUint16(f.head + 28, true), bytes = new Uint8Array(buf, from, f.size);
      if (f.how === 0) return new TextDecoder().decode(bytes); if (f.how !== 8) throw fail('read');
      const parts = [], reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(); let got = 0; for (;;) { const { done, value } = await reader.read(); if (done) break; got += value.length; if (got > 160e6) throw fail('big'); parts.push(value); }
      return new Blob(parts).text();
    };
  }
  const xml = (s) => { const d = new DOMParser().parseFromString(s, 'application/xml'); if (d.getElementsByTagName('parsererror').length) throw fail('read'); return d; }, all = (n, t) => [...n.getElementsByTagNameNS('*', t)], kid = (n, t) => { for (let c = n.firstElementChild; c; c = c.nextElementSibling) if (c.localName === t) return c; return null; };
  const words = (n) => all(n, 't').filter((t) => t.parentNode.localName !== 'rPh').map((t) => t.textContent).join('');
  const isDateFormat = (id, own) => (id >= 14 && id <= 22) || (id >= 27 && id <= 36) || (id >= 45 && id <= 47) || (id >= 50 && id <= 58) || (own !== undefined && /[dmyh]/i.test(own.replace(/"[^"]*"|\\.|\[[^\]]*\]/g, '')) && !/general/i.test(own));
  const colOf = (ref) => { let n = 0; for (const ch of ref) { const c = ch.charCodeAt(0); if (c < 65 || c > 90) break; n = n * 26 + c - 64; } return n - 1; };

  async function xlsx(buf) {
    const get = unzip(buf), book = await get('xl/workbook.xml'); if (!book) throw fail('read'); const b = xml(book), base = all(b, 'workbookPr')[0]?.getAttribute('date1904'), shift = base === '1' || base === 'true' ? 1462 : 0;
    const rels = new Map(all(xml(await get('xl/_rels/workbook.xml.rels') || '<a/>'), 'Relationship').map((r) => [r.getAttribute('Id'), r.getAttribute('Target')]));
    const shared = await get('xl/sharedStrings.xml'), texts = shared ? all(xml(shared), 'si').map(words) : [], styles = await get('xl/styles.xml'), dates = [];
    if (styles) { const s = xml(styles), own = new Map(all(s, 'numFmt').map((f) => [+f.getAttribute('numFmtId'), f.getAttribute('formatCode')])), xfs = all(s, 'cellXfs')[0]; if (xfs) all(xfs, 'xf').forEach((x) => { const id = +x.getAttribute('numFmtId'); dates.push(isDateFormat(id, own.get(id))); }); }
    const out = [];
    for (const s of all(b, 'sheet').slice(0, 12)) {
      if ((s.getAttribute('state') || 'visible') !== 'visible') continue; const id = [...s.attributes].find((a) => a.localName === 'id' && a.name !== 'sheetId')?.value, target = rels.get(id); if (!target) continue;
      const text = await get(target.startsWith('/') ? target.slice(1) : 'xl/' + target.replace(/^\.\//, '')); if (!text) continue; const rows = []; let r = -1;
      for (const row of all(xml(text), 'row')) {
        r = row.getAttribute('r') ? +row.getAttribute('r') - 1 : r + 1; if (r > MAX + 40) break; const line = []; let c = -1;
        for (const cell of row.children) {
          if (cell.localName !== 'c') continue; const ref = cell.getAttribute('r'); c = ref ? colOf(ref) : c + 1; if (c > 80) continue; const type = cell.getAttribute('t') || 'n', v = kid(cell, 'v')?.textContent; let x = '';
          if (type === 's') x = texts[+v] ?? ''; else if (type === 'inlineStr') x = words(cell); else if (type === 'str') x = v ?? ''; else if (type === 'b') x = v === '1' ? '✓' : ''; else if (type === 'e') x = ''; else if (type === 'd') x = v ? new Date(v.length > 10 ? v + (/[zZ]|[+-]\d\d:/.test(v) ? '' : 'Z') : v + 'T00:00:00Z') : '';
          else if (v !== undefined && v !== '') { const n = +v; x = dates[+(cell.getAttribute('s') || 0)] && n > 0 ? new Date(Math.round((n + shift - 25569) * DAY / 1000) * 1000) : n; } line[c] = x;
        } rows[r] = line;
      } out.push({ name: s.getAttribute('name') || '', grid: Array.from(rows, (l) => Array.from(l || [], (x) => x ?? '')) });
    } return out;
  }

  /* ---------- csv ---------- */
  function csv(buf, name) {
    let t; const b = new Uint8Array(buf); if (b[0] === 0xff && b[1] === 0xfe) t = new TextDecoder('utf-16le').decode(buf); else try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { t = new TextDecoder('windows-1256').decode(buf); } // Arabic Excel often saves in this older alphabet
    t = t.replace(/^\ufeff/, ''); let cutBy = ','; const first = t.slice(0, 4000).split(/\r?\n/).slice(0, 6).join('\n'); cutBy = [',', ';', '\t', '|', '؛'].map((d) => [d, first.split(d).length]).sort((x, y) => y[1] - x[1])[0][0];
    const grid = []; let row = [], cell = '', inside = false; for (let i = 0; i < t.length; i++) { const c = t[i]; if (inside) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else inside = false; } else cell += c; } else if (c === '"' && !cell) inside = true; else if (c === cutBy) { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell.replace(/\r$/, '')); grid.push(row); row = []; cell = ''; if (grid.length > MAX + 40) break; } else cell += c; } if (cell || row.length) { row.push(cell); grid.push(row); }
    return [{ name: name.replace(/\.[^.]+$/, ''), grid }];
  }

  /* ---------- what a value is ---------- */
  const MONEY = /(ر\.?\s?س\.?|ريال|درهم|د\.?\s?إ\.?|جنيه|ج\.?\s?م\.?|دينار|د\.?\s?ك\.?|\$|€|£|\b(?:sar|aed|egp|kwd|qar|bhd|omr|usd|eur|gbp|le)\b)/gi;
  function num(x) { if (typeof x === 'number') return x; if (typeof x !== 'string') return null; let s = latin(x).trim(); if (!s || (/^[+0]\d{6,}$/.test(s.replace(/[\s-]/g, '')))) return null; s = s.replace(MONEY, '').replace(/٫/g, '.').replace(/[٬\s]/g, '').replace(/%$/, ''); if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, ''); return /^-?\d+(\.\d+)?$/.test(s) ? +s : null; }
  function date(x) {
    if (x instanceof Date) return isNaN(x) ? null : x; if (typeof x !== 'string') return null; const s = latin(x).trim(); let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/), y, a, d; if (m) [, y, a, d] = m.map(Number); else { m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})(?!\d)/); if (!m) return null; [, d, a, y] = m.map(Number); if (a > 12) [a, d] = [d, a]; }
    if (y < 1900 || y > 2200 || a < 1 || a > 12 || d < 1 || d > 31) return null; return new Date(Date.UTC(y, a - 1, d));
  }
  const RX = {
    id: /^(م|#|رقم|كود|الرقم|مسلسل|ت|id|no\.?|code|sku|serial|ref)$|^(رقم|كود)\s|(\bid|\bno\.?|number|code)$/i, phone: /هاتف|جوال|موبايل|تليفون|تلفون|واتس|phone|mobile|whats|\btel/i, total: /إجمال|اجمال|المبلغ|مبلغ|القيمة|قيمة|مبيعات|المدفوع|total|amount|value|sales|paid|revenue/i, money: /سعر|تكلفة|رصيد|راتب|دفع|ثمن|خصم|ضريبة|price|cost|balance|salary|fee|discount|tax/i,
    unit: /سعر|ثمن|نسبة|معدل|العمر|عمر|تقييم|price|rate|ratio|percent|%|\bage|score|year|سنة/i, state: /حالة|الحاله|المرحلة|status|state|stage/i, title: /اسم|عميل|زبون|مريض|طالب|موظف|منتج|صنف|مشروع|name|customer|client|patient|student|employee|product|item|project|title/i, sum: /^(ال)?(إجمالي|اجمالي|مجموع|total|sum|grand total)(\s|:|$)/i,
  };
  const filled = (x) => x !== '' && x !== null && x !== undefined && !(typeof x === 'string' && !x.trim());

  function table({ name, grid }, W) {
    let best = -1, score = 0; for (let r = 0; r < Math.min(15, grid.length); r++) { const cells = (grid[r] || []).filter((x) => typeof x === 'string' && x.trim() && x.trim().length < 60 && num(x) === null && !date(x)), n = new Set(cells.map((c) => c.trim())).size, under = (grid[r + 1] || []).filter(filled).length; if (n > score && under >= Math.min(2, n)) { score = n; best = r; } }
    if (best < 0 || score < 2) return null; const head = grid[best], body = []; let wide = 0; for (let r = best + 1; r < grid.length && body.length <= MAX; r++) { const l = grid[r] || []; const have = l.filter(filled); if (!have.length) continue; if (typeof have[0] === 'string' && RX.sum.test(have[0].trim()) && have.length <= Math.max(3, score - 1)) continue; body.push(l); wide = Math.max(wide, l.length); }
    const cut = body.length > MAX; body.length = Math.min(body.length, MAX); if (body.length < 2) return null; const cols = [], used = new Map();
    for (let c = 0; c < Math.min(40, Math.max(head.length, wide)); c++) {
      const vals = body.map((l) => l[c]).filter(filled); if (!vals.length) continue; let label = filled(head[c]) ? (head[c] instanceof Date ? head[c].toISOString().slice(0, 10) : String(head[c]).replace(/\s+/g, ' ').trim()) : `${W.column} ${c + 1}`; const k = used.get(label) || 0; used.set(label, k + 1); if (k) label += ` ${k + 1}`;
      const share = (f) => vals.filter((v) => f(v) !== null).length / vals.length, texts = new Set(vals.map((v) => String(v).trim())), o = { at: c, name: label, kind: 'text', distinct: texts.size, filled: vals.length };
      const isPhone = (v) => { const s = latin(v).replace(/[\s()-]/g, ''); return /^\+?\d{8,15}$/.test(s) ? 1 : null; };
      if (share(date) > .85) o.kind = 'date'; else if ((RX.phone.test(label) && share(isPhone) > .6) || (vals.every((v) => typeof v === 'string') && share((v) => (/^[+0]/.test(latin(v).trim()) ? isPhone(v) : null)) > .8)) o.kind = 'phone';
      else if (share(num) > .85) { const n = vals.map(num), steps = !RX.unit.test(label) && !RX.money.test(label) && !RX.total.test(label) && n.length > 2 && Number.isInteger(n[0]) && n.every((x, i) => !i || (x !== null && x === n[i - 1] + 1)); o.kind = RX.id.test(label) || steps ? 'id' : 'num'; o.total = RX.total.test(label) && !RX.unit.test(label); o.money = o.total || RX.money.test(label); o.unit = RX.unit.test(label); }
      else if (RX.id.test(label) && texts.size > vals.length * .9) o.kind = 'id'; else if ((texts.size >= 2 && texts.size <= 12 && texts.size <= Math.max(2, vals.length * .5) && vals.length >= 4) || (RX.state.test(label) && texts.size <= 12)) { o.kind = 'cat'; o.state = RX.state.test(label); }
      cols.push(o);
    }
    if (cols.length < 2) return null; const rows = body.map((l) => cols.map((c) => { const v = l[c.at]; if (!filled(v)) return ''; if (c.kind === 'num') return num(v) ?? String(v).trim(); if (c.kind === 'date') return date(v) ?? String(v).trim(); return v instanceof Date ? v.toISOString().slice(0, 10) : String(v).trim(); }));
    const names = cols.filter((c) => c.kind === 'text' || c.kind === 'cat'), title = names.find((c) => RX.title.test(c.name) && c.kind === 'text') || names.find((c) => RX.title.test(c.name)) || [...names].sort((a, b) => b.distinct - a.distinct)[0] || cols[0]; cols.forEach((c, i) => { c.i = i; c.title = c === title; });
    return { name, raw: grid.slice(best, best + 40).map((l) => l || []), cols, rows, cut };
  }

  function tables(sheets, W) { const t = sheets.map((s) => table(s, W)).filter(Boolean); if (!t.length) throw fail('shape'); return t.slice(0, 6); }
  async function read(file, W) {
    const ext = (file.name.match(/\.([^.]+)$/)?.[1] || '').toLowerCase(); if (ext === 'xls') throw fail('old'); if (!['xlsx', 'xlsm', 'csv', 'tsv', 'txt'].includes(ext)) throw fail('type'); if (file.size > 8 * 1024 * 1024) throw fail('big');
    const buf = await file.arrayBuffer(); let sheets; try { sheets = ext.startsWith('xls') ? await xlsx(buf) : csv(buf, file.name); } catch (e) { throw e.code ? e : fail('read'); } return tables(sheets, W);
  }
  window.KodeaSheet = { read, tables, num, date, latin };
})();
