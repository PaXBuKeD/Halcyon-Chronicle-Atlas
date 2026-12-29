{
const D = window.ATLAS, R = D.regions, $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// แผนที่แต่ละแผ่น: พื้นที่ 1600×900 หน่วย, mi = ไมล์ต่อหน่วย, levels = [พิกเซลต่อหน่วยของภาพ, จำนวนช่องแต่ละด้าน]
const MAPS = {
  world: { key: 'w', mi: 8.78, max: 4.5, levels: [[1.5, 1], [4, 4], [8, 8]], title: 'Telluria' },
  reach: { key: 'm', mi: 0.37, max: 3.5, levels: [[1.5, 1], [4, 4]], title: 'The Thundermere Reach' }
};
const REACH_BOX = [670.56, 671.35, 738.83, 709.75]; // กรอบของ The Thundermere Reach บนแผนที่โลก
const HOME = { world: innerWidth > 760 ? [70, 45, 1520, 780] : [540, 590, 920, 800], reach: [790, 300, 1260, 720] };
const LANDS = [['Hesperia', 285, 192], ['Orientia', 985, 215], ['Calidora', 190, 470], ['Novia', 705, 652], ['Primordia', 1385, 616]];
const KIND = { C: 'เมืองหลวง', M: 'เมืองเอก', T: 'เมือง', R: 'ถิ่นฐาน Ruunkai', S: 'สถานที่สำคัญ' };
const RANK = { C: 0, M: 1, T: 3, R: 3, S: 4 };
const ICON = {
  C: '<circle cx="10" cy="10" r="9" fill="#e0a94a" stroke="#1d2b2e" stroke-width="1.6"/><path d="M10 3.6l1.8 4.3 4.6.4-3.5 3 1.1 4.5-4-2.4-4 2.4 1.1-4.5-3.5-3 4.6-.4z" fill="#1d2b2e"/>',
  M: '<rect x="3" y="3" width="14" height="14" rx="1.5" fill="#e0a94a" stroke="#1d2b2e" stroke-width="1.8"/><rect x="7.4" y="7.4" width="5.2" height="5.2" fill="#1d2b2e"/>',
  T: '<circle cx="10" cy="10" r="6.6" fill="#fffaf0" stroke="#1d2b2e" stroke-width="2.6"/>',
  R: '<path d="M10 2.6l7.8 14H2.2z" fill="#c4552f" stroke="#1d2b2e" stroke-width="1.7" stroke-linejoin="round"/><path d="M10 9.6l3.1 7H6.9z" fill="#1d2b2e"/>',
  S: '<path d="M10 2l8 8-8 8-8-8z" fill="#2b7f92" stroke="#1d2b2e" stroke-width="1.7" stroke-linejoin="round"/><circle cx="10" cy="10" r="2.3" fill="#fffaf0"/>'
};
const svg = t => `<svg viewBox="0 0 20 20" aria-hidden="true">${ICON[t]}</svg>`;
const slug = n => n.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const API = 'https://halcyon-desk.momlalalove.workers.dev'; // ล็อกอินและฐานข้อมูลใช้ระบบหลังบ้านของ Halcyon Desk
const NOTES = 'https://paxbuked.github.io/halcyon-dmtools/notes/'; // โน้ตของ DM ทุกอันอยู่ในสมุดบันทึก DM ที่นี่แสดงของที่เชื่อมกับสถานที่นี้และเขียนต่อท้ายได้ (เฉพาะ DM)
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/[-\s]+/g, ' ').trim(), near = (t, q) => t.includes(q) || t.replace(/ /g, '').includes(q.replace(/ /g, ''));
const regKey = new Map(Object.entries(R).map(([k, r]) => [r.id, k])), BASE = new Map(D.places.filter(p => p.id).map(p => [p.id, p]));
const fixed = p => regKey.has(p.id); // Automarath: หน้าใน Notion คือหน้าดินแดน ไม่ใช่แถวในฐานข้อมูลสถานที่
let P = [], bySlug = new Map();
function fill(list) {
  P = list.map(p => { const n = slug(p.n), s = n === 'world' || n === 'reach' ? n + '-place' : n, land = p.r ? R[p.r].c : p.c; return { ...p, s, land, find: norm([p.n, p.th].join(' ')), deep: norm([p.d, p.r ? R[p.r].n + ' ' + R[p.r].th : land].join(' ')) }; });
  bySlug = new Map(P.map(p => [p.s, p]));
}
fill(D.places);
/** ข้อมูลสดจาก Notion ทับสำเนาใน places.js / พิกัด: null = ใช้ของเดิม, false = ไม่มีหมุด */
function merge(live) {
  const at = (v, old) => v === false ? undefined : v || old, names = new Set(live.map(v => slug(v.n))), pins = new Map(D.places.filter(p => !p.id).map(p => [slug(p.n), p]));
  fill([...live.map(v => { const b = BASE.get(v.id) || pins.get(slug(v.n)); return { o: v.o, id: v.id, rev: v.rev, raw: { w: v.w, m: v.m }, n: v.n, th: v.th, t: v.t, r: regKey.get(v.reg) || '', c: v.c, d: v.d, img: v.img, w: at(v.w, b?.w), m: at(v.m, b?.m) }; }),
    ...D.places.filter(p => (!p.id || fixed(p)) && !names.has(slug(p.n)))].sort((a, b) => a.o - b.o));
}
const regSlug = new Map(Object.entries(R).map(([k, r]) => ['r-' + slug(r.n), k])), slugReg = k => 'r-' + slug(R[k].n);
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };

const ll = (x, y) => L.latLng(-y, x);
const map = L.map('map', { crs: L.CRS.Simple, zoomControl: false, zoomSnap: 0.25, zoomDelta: 0.75, wheelPxPerZoomLevel: 110, maxBoundsViscosity: 0.7, attributionControl: false, zoomAnimation: !calm, fadeAnimation: !calm, inertia: !calm });
L.control.zoom({ position: 'bottomright', zoomInTitle: 'ซูมเข้า', zoomOutTitle: 'ซูมออก' }).addTo(map);
map.createPane('names').style.zIndex = 560;

let view = '', me = null, F = null; // F = ฟอร์มเพิ่มหรือแก้สถานที่ที่เปิดอยู่
let cur = '', on = null, layer = L.layerGroup().addTo(map), tiles = {}, pins = [], names = [];
let off = new Set((store.get('atlas-off') || '').split('').filter(k => KIND[k]));
const wide = () => innerWidth > 760;
const pad = () => wide() ? { paddingTopLeft: [392, 20], paddingBottomRight: [20, 20] } : { paddingTopLeft: [10, 10], paddingBottomRight: [10, Math.min($('side').offsetHeight, innerHeight * .62) + 10] };

/* ---------- ภาพพื้นหลัง: โหลดเฉพาะช่องที่เห็น ---------- */
function drawTiles() {
  const m = MAPS[cur], need = map.getZoomScale(map.getZoom(), 0) * Math.min(devicePixelRatio || 1, 2), b = map.getBounds().pad(.15);
  let lv = m.levels.findIndex(l => l[0] >= need * .8); if (lv < 0) lv = m.levels.length - 1;
  const [sc, n] = m.levels[lv], w = 1600 / n, h = 900 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const k = `${sc}_${i}_${j}`; if (tiles[k]) continue;
    const box = L.latLngBounds(ll(i * w, (j + 1) * h), ll((i + 1) * w, j * h));
    if (box.intersects(b)) tiles[k] = L.imageOverlay(`img/${cur}/${k}.webp`, box, { zIndex: lv + 1, alt: '' }).addTo(layer);
  }
}

/* ---------- ชื่อบนแผนที่ ---------- */
const pen = document.createElement('canvas').getContext('2d');
function width(t, font) { pen.font = font; return pen.measureText(t).width; }
function addName(t, x, y, cls, from, to, size) {
  const k = L.marker(ll(x, y), { pane: 'names', interactive: false, keyboard: false, icon: L.divIcon({ className: 'name ' + cls, html: `<b>${esc(t)}</b>`, iconSize: [0, 0] }) }).addTo(layer);
  names.push({ k, t, from, to, size, land: cls === 'land', font: `${size}px ${/geo|sea/.test(cls) ? "'IBM Plex Sans Thai', sans-serif" : 'Chonburi, serif'}`, w: 0 });
  names.at(-1).w = width(t, names.at(-1).font) + 6;
}
function tidy() { // ซ่อนชื่อที่ทับกัน ชื่อที่สำคัญกว่าได้ที่ก่อน
  const s = map.getZoomScale(map.getZoom(), 0), used = [], hit = b => used.some(u => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1]);
  const shown = pins.filter(p => {
    const show = !off.has(p.p.t) && (s >= p.from || p.p === on);
    if (show !== map.hasLayer(p.k)) show ? p.k.addTo(layer) : layer.removeLayer(p.k);
    return show;
  });
  for (const p of shown) { p.pt = map.latLngToContainerPoint(p.k.getLatLng()); if (s >= 1.5) used.push([p.pt.x - 7, p.pt.y - 7, p.pt.x + 7, p.pt.y + 7]); }
  const label = p => {
    const e = p.k.getElement(); if (!e) return;
    const b = [p.pt.x + 9, p.pt.y - 8, p.pt.x + 16 + p.w, p.pt.y + 8], quiet = p.p !== on && hit(b);
    e.classList.toggle('quiet', quiet); if (!quiet) used.push(b);
  };
  const put = list => { for (const n of list) {
    const c = map.latLngToContainerPoint(n.k.getLatLng()), b = [c.x - n.w / 2, c.y - n.size / 2, c.x + n.w / 2, c.y + n.size / 2];
    const quiet = s < n.from || s >= n.to || hit(b);
    n.k.getElement().classList.toggle('quiet', quiet); if (!quiet) used.push(b);
  } };
  put(names.filter(n => n.land));
  shown.filter(p => RANK[p.p.t] < 2 || p.p === on).forEach(label);
  put(names.filter(n => !n.land));
  shown.filter(p => RANK[p.p.t] >= 2 && p.p !== on).forEach(label);
  bar(s);
}
function bar(s) {
  const mi = MAPS[cur].mi, max = 130 * mi / s, p = 10 ** Math.floor(Math.log10(max)), v = [5, 2, 1].map(k => k * p).find(k => k <= max);
  $('scale').firstElementChild.style.width = v / mi * s + 'px';
  $('scale').lastElementChild.textContent = v.toLocaleString('th-TH') + ' ไมล์';
}

/* ---------- เปิดแผนที่ ---------- */
function open(id, keep) {
  if (cur === id) return;
  cur = id; const m = MAPS[id]; stopMeasure();
  layer.clearLayers(); tiles = {}; pins = []; names = [];
  for (const b of document.querySelectorAll('[data-map]')) b.setAttribute('aria-pressed', b.dataset.map === id);
  map.setMaxBounds(null); map.setMinZoom(-3); map.setMaxZoom(m.max);
  const all = L.latLngBounds(ll(0, 900), ll(1600, 0)), h = HOME[id];
  map.fitBounds(h ? L.latLngBounds(ll(h[0], h[3]), ll(h[2], h[1])) : all, { ...pad(), animate: false });
  map.setMinZoom(Math.min(map.getBoundsZoom(all, false) - .25, map.getZoom())); map.setMaxBounds(all.pad(.35));
  tiles.base = L.imageOverlay(`img/${id}/1.5_0_0.webp`, all, { zIndex: 0, alt: '' }).addTo(layer);
  if (id === 'world') {
    LANDS.forEach(([t, x, y]) => addName(t, x, y, 'land', 0, 1.5, 27));
    D.states.forEach(s => s.n !== 'Novia' && addName(s.n, ...s.p, 'state', 1.5, 7, 19));
    D.provinces.forEach(s => addName(s.n === 'Automarath' ? 'เขตเมืองหลวง' : s.n, ...s.p, 'prov', 4, 12, 15.5));
    D.geo.world.forEach(g => addName(g.n, ...g.p, g.n.includes('Ocean') ? 'sea' : 'geo', g.n === 'Primordia' ? 99 : g.n.includes('Ocean') ? 0 : 2.6, g.n.includes('Ocean') ? 4 : 99, g.n.includes('Ocean') ? 18 : 14));
    const [a, b, c, d] = REACH_BOX;
    L.rectangle([ll(a, d), ll(c, b)], { color: '#b8481a', weight: 2, dashArray: '6 5', fillColor: '#b8481a', fillOpacity: .05 }).on('click', () => { if (!measuring && !F) location.hash = 'reach'; }).addTo(layer);
    const k = L.marker(ll((a + c) / 2, b), { pane: 'names', interactive: false, keyboard: false, icon: L.divIcon({ className: 'name box', html: '<b style="transform:translateY(-10px)">The Thundermere Reach กดเพื่อเปิด</b>', iconSize: [0, 0] }) }).addTo(layer);
    names.push({ k, t: '', from: 3.2, to: 99, size: 14, w: 230 });
  } else {
    L.circle(ll(1026.5, 518.6), { radius: 50 / m.mi, color: '#b8481a', weight: 1.6, dashArray: '3 6', fill: false, interactive: false }).addTo(layer);
    addName('รัศมี 50 ไมล์', 1026.5, 518.6 + 50 / m.mi, 'geo', .7, 99, 14);
  }
  drawPins();
  if (!keep) mark(null);
  drawTiles(); tidy(); list();
}
/** Leaflet ให้หมุดรับโฟกัสได้แต่ไม่รับ Enter กับ Space เอง */
function keys(k) { k.on('keydown', e => { const o = e.originalEvent; if (o.key === 'Enter' || o.key === ' ') { o.preventDefault(); k.fire('click', { originalEvent: o, key: true }); } }); }
/* ---------- ฐานของผู้เล่น: อ่านจาก Halcyon Bastion ปักหมุดตามที่ตั้งของฐาน ---------- */
const HB = 'https://halcyon-bastion.momlalalove.workers.dev', BASTION = 'https://paxbuked.github.io/halcyon-bastion/#/b/';
// ที่ตั้งในเว็บ Bastion ที่ใน Atlas ไม่มีหมุดของตัวเอง ให้ไปอยู่ที่หมุดของเมืองหลวง
const NEAR = { 'habitation-rings': 'automarath', 'old-leadendrift': 'automarath', 'engine-underbelly': 'automarath', anchorage: 'automarath', 'meridian-yards': 'automarath', 'corkscrew-junction': 'automarath' };
const siteOf = b => slug(String(b.location || '').split(' (')[0]);
let bases = null, homes = [], showBases = store.get('atlas-bases') !== '0';
const basesAt = p => (bases || []).filter(b => NEAR[b.place] === p.s || siteOf(b) === p.s);
const basePart = p => { const l = basesAt(p); return l.length ? `<h3>ฐานของผู้เล่น (${l.length})</h3><ul class="rows bases">${l.map(b => `<li><a href="${BASTION}${encodeURIComponent(b.id)}">${HOUSE}<span>${esc(b.name)}<small>${esc([(b.members || []).map(m => m.char).join(', '), siteOf(b) !== p.s ? b.location : ''].filter(Boolean).join(' · '))}</small></span></a></li>`).join('')}</ul>` : ''; };
const HOUSE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 18V5h3v2.4h2.5V5h3v2.4H14V5h3v13h-4.6v-4.4H7.6V18z" fill="#7a3fa0" stroke="#fffaf0" stroke-width="1.5" stroke-linejoin="round"/></svg>';
async function loadBases() {
  try { const r = await fetch(HB + '/bastions'), j = await r.json(); if (!r.ok || !Array.isArray(j.list)) throw 0; bases = j.list.filter(b => b.id !== 'sampleelm'); /* ฐานตัวอย่างไม่ใช่ฐานของผู้เล่น */ } catch { bases = null; $('t-base').hidden = true; return; }
  $('t-base').hidden = !bases.length; drawBases(); if (view === 'place' && on && !F && basesAt(on).length) { const e = $('homes'); if (e) e.innerHTML = basePart(on); }
}
function drawBases() {
  for (const k of homes) layer.removeLayer(k); homes = []; $('t-base').setAttribute('aria-pressed', showBases); if (!showBases || !bases || !cur) return;
  for (const p of P) {
    const c = p[MAPS[cur].key], l = c ? basesAt(p) : []; if (!l.length) continue;
    const t = `ฐานของผู้เล่นที่ ${p.n}: ${l.map(b => b.name).join(', ')}`;
    const k = L.marker(ll(...c), { alt: t, zIndexOffset: 3000, riseOnHover: true, icon: L.divIcon({ className: 'home', html: HOUSE + (l.length > 1 ? `<i>${l.length}</i>` : ''), iconSize: [0, 0] }) });
    k.on('add', () => { const e = k.getElement(); e.setAttribute('aria-label', t); e.title = t; });
    keys(k); k.on('click', e => F ? place(e.key ? k.getLatLng() : map.mouseEventToLatLng(e.originalEvent)) : measuring ? point(k.getLatLng(), p.n) : go(p.s));
    homes.push(k.addTo(layer));
  }
}
function drawPins() {
  const id = cur, m = MAPS[id]; for (const x of pins) layer.removeLayer(x.k); pins = [];
  for (const p of P) {
    const c = p[m.key]; if (!c) continue;
    const from = id === 'reach' ? (p.t === 'S' ? 1 : 0) : ({ C: .5, M: 1.8, T: 2.4, R: 3, S: 2.8 }[p.t]);
    const k = L.marker(ll(...c), { title: '', alt: p.n, zIndexOffset: (5 - RANK[p.t]) * 100, riseOnHover: true, icon: L.divIcon({ className: 'pin ' + p.t, html: svg(p.t) + `<span>${esc(p.n)}</span>`, iconSize: [0, 0] }) });
    keys(k); k.on('click', e => F ? place(e.key ? k.getLatLng() : map.mouseEventToLatLng(e.originalEvent)) : measuring ? point(k.getLatLng(), p.n) : (location.hash === '#' + p.s ? show(p) : location.hash = p.s));
    k.on('add', () => { const e = k.getElement(); e.setAttribute('aria-label', `${p.n} ${KIND[p.t]}`); e.classList.toggle('on', p === on); });
    const font = (RANK[p.t] < 2 ? '700 16px' : '600 13.5px') + ' "IBM Plex Sans Thai", sans-serif';
    pins.push({ p, k, from, font, w: width(p.n, font) });
  }
  pins.sort((a, b) => RANK[a.p.t] - RANK[b.p.t]); drawBases();
}
map.on('moveend zoomend', () => { if (cur) { drawTiles(); tidy(); } });

/* ---------- แผงข้อมูล ---------- */
function mark(p) { on = p; for (const x of pins) x.k.getElement()?.classList.toggle('on', x.p === p); }
const row = p => `<li><button data-go="${p.s}">${svg(p.t)}<span>${esc(p.n)}${p.th ? `<small>${esc(p.th)}</small>` : ''}</span></button></li>`;
const notion = id => `https://app.notion.com/p/${id}`;

function show(p, still, say) {
  view = 'place';
  const here = MAPS[cur].key, other = cur === 'world' ? 'reach' : 'world';
  if (p.w || p.m) { if (!p[here]) open(other, true); }
  mark(p); $('side').classList.add('open');
  const c = p[MAPS[cur].key], alt = cur === 'world' ? 'reach' : 'world', reg = R[p.r];
  const [txt, ...more] = p.d.split(/\s*ข่าวลือ:\s*/), rumor = more.filter(Boolean), copy = `<button data-copy="${p.s}">คัดลอกลิงก์</button>`;
  $('body').innerHTML = `<button class="back" data-back>← รายชื่อ</button><h2>${esc(p.n)}</h2>${p.th ? `<p class="th">${esc(p.th)}</p>` : ''}${p.img ? `<img class="pic" src="${esc(p.img)}" alt="ภาพของ ${esc(p.n)}" loading="lazy" referrerpolicy="no-referrer">` : ''}
    <p class="meta">${svg(p.t)} ${KIND[p.t]}${reg ? ` ${p.r === '51' && p.t === 'C' ? 'ของสหพันธรัฐ Novia' : `ใน <button class="link" data-reg="${p.r}">${+p.r > 51 && +p.r < 57 ? 'รัฐ ' : p.r === '51' ? 'เขตเมืองหลวง ' : ''}${esc(reg.n)}</button>`}` : p.land ? ` ใน ${esc(p.land)}` : ''}</p>
    <p class="txt">${esc(txt)}</p>${rumor.map(x => `<p class="rumor"><b>ข่าวลือ</b> ${esc(x)}</p>`).join('')}
    ${c ? '' : '<p class="none">ที่นี่ยังไม่มีตำแหน่งบนแผนที่</p>'}
    <div class="act">${p.id ? `<a class="btn main" href="${notion(p.id)}" target="_blank" rel="noopener">อ่านใน Notion</a>` : ''}
    ${p[MAPS[alt].key] && c ? `<button data-alt="${alt}">ดูบนแผนที่ ${alt === 'world' ? 'Telluria' : 'The Thundermere Reach'}</button>` : ''}
    ${c ? '<button data-from>วัดระยะจากที่นี่</button>' : ''}${copy}</div><div id="homes">${basePart(p)}</div>${me?.dm ? `<section class="dm" id="dm"><p class="say" role="status">${esc(say || '')}</p><p class="none">กำลังโหลดโน้ตของ DM…</p></section>` : ''}`;
  $('body').querySelector('.pic')?.addEventListener('error', e => e.target.remove());
  if (me?.dm) dmBox(p);
  if (still) return tidy(); $('body').scrollTop = 0;
  if (c) { const z = Math.max(map.getZoom(), cur === 'world' ? 2.5 : 1.25); tidy(); fly(ll(...c), z); } else tidy();
}
function fly(at, z) { // เลื่อนให้หมุดอยู่กลางส่วนที่แผงไม่บัง
  const dx = wide() ? -190 : 0, dy = wide() ? 0 : $('side').offsetHeight / 2;
  const to = map.unproject(map.project(at, z).add([dx, dy]), z);
  calm || document.hidden ? map.setView(to, z, { animate: false }) : map.flyTo(to, z, { duration: .7 });
}
function region(k) {
  view = 'region';
  const r = R[k], ps = P.filter(p => p.r === k); $('side').classList.add('open'); mark(null);
  const fact = (a, b) => b ? `<dt>${a}</dt><dd>${esc(b)}</dd>` : '';
  $('body').innerHTML = `<button class="back" data-back>← รายชื่อ</button><h2>${esc(r.n)}</h2>${r.th ? `<p class="th">${esc(r.th)}</p>` : ''}<p class="meta">ทวีป ${esc(r.c)}</p>
    <dl>${fact('การปกครอง', r.gov)}${fact('ผู้นำ', r.lead)}${fact('เมืองหลวง', r.cap)}${fact('เศรษฐกิจ', r.eco)}${fact('รถไฟจาก Automarath', r.rail)}</dl>
    <div class="act"><a class="btn main" href="${notion(r.id)}" target="_blank" rel="noopener">อ่านใน Notion</a><button data-copy="${slugReg(k)}">คัดลอกลิงก์</button></div><h3>เมืองและสถานที่ (${ps.length})</h3><ul class="rows">${ps.map(row).join('')}</ul>`;
  $('body').scrollTop = 0;
  const key = ps.some(p => p[MAPS[cur].key]) ? MAPS[cur].key : 'w'; if (MAPS[cur].key !== key) open('world', true);
  const at = ps.filter(p => p[key]).map(p => ll(...p[key])); if (at.length) map.fitBounds(L.latLngBounds(at).pad(.2), { ...pad(), maxZoom: 4, animate: !calm });
}
function list() {
  if (F) return; view = 'list';
  const q = norm($('q').value), key = MAPS[cur].key; let html = '';
  if (q) {
    const regs = Object.entries(R).filter(([, r]) => near(norm(r.n + ' ' + r.th), q));
    const a = P.filter(p => near(p.find, q)).sort((x, y) => y.find.startsWith(q) - x.find.startsWith(q) || RANK[x.t] - RANK[y.t]);
    const b = P.filter(p => !near(p.find, q) && p.deep.includes(q)).slice(0, 40);
    html = (regs.length ? `<h3>ดินแดน</h3><ul class="rows">${regs.map(([k, r]) => `<li><button data-reg="${k}"><span>${esc(r.n)}<small>${esc(r.c)}</small></span></button></li>`).join('')}</ul>` : '')
      + (a.length ? `<h3>ชื่อที่ตรงกัน</h3><ul class="rows">${a.map(row).join('')}</ul>` : '')
      + (b.length ? `<h3>มีคำนี้ในคำอธิบาย</h3><ul class="rows">${b.map(row).join('')}</ul>` : '');
    if (!html) html = `<p class="none">ไม่พบ "${esc($('q').value)}" ลองพิมพ์ชื่อภาษาอังกฤษหรือคำที่สั้นลง</p>`;
  } else if (cur === 'reach') {
    const ps = P.filter(p => p.m && !off.has(p.t)), t = ps.filter(p => p.t !== 'S'), s = ps.filter(p => p.t === 'S');
    html = '<p class="txt">พื้นที่รอบเมืองหลวง Automarath วงประคือรัศมี 50 ไมล์ เส้นประสีน้ำตาลเข้มคือรถไฟ The Meridian Line</p>' + (t.length ? `<h3>เมืองและหมู่บ้าน</h3><ul class="rows">${t.map(row).join('')}</ul>` : '') + (s.length ? `<h3>สถานที่สำคัญ</h3><ul class="rows">${s.map(row).join('')}</ul>` : '');
  } else {
    html = '<p class="txt">กดหมุดเพื่ออ่านเรื่องของที่นั่น หรือเลือกดินแดนจากรายชื่อ ซูมเข้าเพื่อดูเมืองเพิ่ม</p>' + ['Novia', 'Hesperia', 'Orientia', 'Calidora'].map(c => `<h3>${c}</h3><ul class="rows">${Object.entries(R).filter(([, r]) => r.c === c).map(([k, r]) => `<li><button data-reg="${k}"><span>${esc(r.n)}${r.th ? `<small>${esc(r.th)}</small>` : ''}</span></button></li>`).join('')}</ul>`).join('')
      + `<h3>Primordia</h3><ul class="rows">${P.filter(p => p.land === 'Primordia').map(row).join('')}</ul>`;
  }
  $('body').innerHTML = html + dmRow(); $('body').scrollTop = 0;
}

/* ---------- วัดระยะ: วางจุดต่อกันได้เรื่อย ๆ ลากจุดเพื่อปรับ ลากวงเล็กกลางเส้นเพื่อเพิ่มจุดเลี้ยว ---------- */
let measuring = false, pts = [], line = null, mark2 = L.layerGroup().addTo(map);
function hint(h, acts) { $('hint-t').innerHTML = h; $('hint-a').hidden = !acts; $('m-link').hidden = pts.length < 2; $('hint').hidden = !h; }
function startMeasure() { measuring = true; pts = []; if (!wide()) $('side').classList.remove('open'); map.doubleClickZoom.disable(); $('t-measure').setAttribute('aria-pressed', true); path(); }
function stopMeasure() { measuring = false; pts = []; map.doubleClickZoom.enable(); mark2.clearLayers(); $('t-measure').setAttribute('aria-pressed', false); hint(''); }
function point(at, n) {
  const last = pts[pts.length - 1];
  if (last && map.latLngToContainerPoint(last.at).distanceTo(map.latLngToContainerPoint(at)) < 4) return; // กดซ้ำที่เดิม
  pts.push({ at, n }); path();
}
const far = (a, b) => Math.hypot(a.lng - b.lng, a.lat - b.lat) * MAPS[cur].mi;
const sum = a => a.slice(1).reduce((t, p, i) => t + far(a[i].at, p.at), 0);
const miles = v => v < 10 ? v.toFixed(1) : Math.round(v).toLocaleString('th-TH');
const days = v => v < 1 ? 'ไม่ถึง 1 วัน' : `ราว ${Math.round(v).toLocaleString('th-TH')} วัน`;
function tell() {
  const a = pts[0], z = pts[pts.length - 1];
  if (!a) return hint('กดจุดเริ่มต้นบนแผนที่ หรือกดหมุด');
  if (pts.length < 2) return hint(`${a.n ? `เริ่มจาก ${esc(a.n)} ` : ''}กดจุดถัดไป`, true);
  const mi = sum(pts), novia = cur === 'reach' || pts.every(({ at }) => at.lng > 530 && at.lng < 920 && -at.lat > 600 && -at.lat < 790);
  // 270 ไมล์ต่อวันของรถไฟคิดจากเส้นตรงระหว่างเมืองและรวมทางอ้อมของรางแล้ว จึงไม่นับจุดเลี้ยวที่ไม่ใช่หมุด
  const rail = sum(pts.filter((p, i) => p.n || !i || i === pts.length - 1));
  hint(`<b>${miles(mi)} ไมล์</b>${a.n && z.n ? `${esc(a.n)} ถึง ${esc(z.n)}<br>` : ''}${pts.length > 2 ? `${pts.length - 1} ช่วง ช่วงล่าสุด ${miles(far(pts[pts.length - 2].at, z.at))} ไมล์<br>` : ''}เดินเท้า ${days(mi / 24)} (24 ไมล์ต่อวัน)${novia && rail > .1 ? `<br>รถไฟ ${days(rail / 270)} ถ้ามีรางผ่าน` : ''}<br><small>กดเพิ่มจุดเพื่อเลี้ยวหรือไปต่อ ลากจุดเพื่อปรับเส้น</small>`, true);
}
function path() {
  mark2.clearLayers(); tell();
  line = L.polyline(pts.map(p => p.at), { color: '#b8481a', weight: 4, dashArray: '2 8', interactive: false }).addTo(mark2);
  const px = pts.map(p => map.latLngToContainerPoint(p.at));
  for (let i = 1; i < pts.length; i++) if (px[i].distanceTo(px[i - 1]) > 70) grip(L.latLngBounds([pts[i - 1].at, pts[i].at]).getCenter(), i, true);
  pts.forEach((p, i) => grip(p.at, i));
}
function grip(at, i, mid) {
  const k = L.marker(at, { draggable: true, keyboard: false, zIndexOffset: mid ? 20000 : 21000, icon: L.divIcon({ className: mid ? 'grip mid' : 'grip', iconSize: [0, 0] }) }).addTo(mark2);
  k.on('dragstart', () => { if (mid) pts.splice(i, 0, { at }); else pts[i].n = ''; });
  k.on('drag', () => { pts[i].at = k.getLatLng(); line.setLatLngs(pts.map(p => p.at)); tell(); });
  k.on('dragend', path);
  k.on('click', () => { if (!mid) point(at, pts[i].n); });
}
/* ลิงก์ของเส้นทาง: #way/<แผนที่>/<จุด>/<จุด>… จุดเป็นชื่อหมุด หรือ x,y บนภาพ 1600×900 */
const wayLink = () => ['way', cur, ...pts.map(({ at, n }) => { const p = n && P.find(q => q.n === n && q[MAPS[cur].key]); return p ? p.s : `${+at.lng.toFixed(1)},${+(-at.lat).toFixed(1)}`; })].join('/');
let missed = false; // ลิงก์มีหมุดที่สำเนาในเว็บยังไม่รู้จัก รอข้อมูลสดแล้วเปิดใหม่
function way(h) {
  const [, id, ...q] = h.split('/'), m = Object.hasOwn(MAPS, id) && MAPS[id];
  const L2 = m ? q.slice(0, 60).map(t => { const c = /^(\d{1,4}(?:\.\d)?),(\d{1,3}(?:\.\d)?)$/.exec(t), p = !c && bySlug.get(t); return c ? { at: ll(Math.min(1600, +c[1]), Math.min(900, +c[2])) } : p && p[m.key] ? { at: ll(...p[m.key]), n: p.n } : null; }).filter(Boolean) : [];
  missed = !!m && L2.length < Math.min(q.length, 60); mark(null); open(m ? id : 'world', true); list();
  if (L2.length < 2) return tidy();
  startMeasure(); pts = L2; map.fitBounds(L.latLngBounds(pts.map(p => p.at)).pad(.25), { ...pad(), ...(wide() ? {} : { paddingTopLeft: [10, Math.min(330, innerHeight * .45)] }), animate: false }); path(); tidy(); // จอเล็ก: เว้นที่ให้กล่องผลวัด
}
function undo() { pts.pop(); path(); }
$('m-undo').addEventListener('click', undo);
$('m-link').addEventListener('click', async e => {
  const b = e.currentTarget; let t = 'คัดลอกแล้ว'; try { await navigator.clipboard.writeText(location.href.split('#')[0] + '#' + wayLink()); } catch { t = 'คัดลอกไม่ได้'; }
  b.textContent = t; setTimeout(() => { b.textContent = 'คัดลอกลิงก์เส้นทาง'; }, 1600);
});
$('m-clear').addEventListener('click', () => { pts = []; path(); });
map.on('zoomend', () => { if (measuring) path(); });
map.on('click', e => { if (F) place(e.latlng); else if (measuring) point(e.latlng); else if (!wide()) $('side').classList.remove('open'); });

/* ---------- ปุ่มและลิงก์ ---------- */
$('kinds').innerHTML = Object.entries(KIND).map(([k, t]) => `<button data-kind="${k}" aria-pressed="${!off.has(k)}">${svg(k)}${t}</button>`).join('');
$('kinds').addEventListener('click', e => {
  const b = e.target.closest('[data-kind]'); if (!b) return; const k = b.dataset.kind;
  off.has(k) ? off.delete(k) : off.add(k); b.setAttribute('aria-pressed', !off.has(k)); store.set('atlas-off', [...off].join('')); tidy(); if (!on && cur === 'reach') list();
});
$('q').addEventListener('input', () => { $('side').classList.add('open'); mark(null); list(); tidy(); });
$('q').addEventListener('focus', () => $('side').classList.add('open'));
$('t-home').addEventListener('click', () => map.fitBounds(L.latLngBounds(ll(0, 900), ll(1600, 0)), { ...pad(), animate: !calm }));
$('t-base').addEventListener('click', () => { showBases = !showBases; store.set('atlas-bases', showBases ? '1' : '0'); drawBases(); });
$('t-measure').addEventListener('click', () => F ? 0 : measuring ? stopMeasure() : startMeasure());
document.querySelector('.seg').addEventListener('click', e => { const b = e.target.closest('[data-map]'); if (b && F) { open(b.dataset.map, true); drawEdit(); } else if (b) { $('q').value = ''; go(b.dataset.map); } });
$('body').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.do) return DO[d.do]?.(b);
  if (d.go) location.hash === '#' + d.go ? show(bySlug.get(d.go)) : go(d.go);
  else if (d.reg) { const h = slugReg(d.reg); location.hash === '#' + h ? region(d.reg) : go(h); }
  else if ('back' in d) { mark(null); history.replaceState(null, '', '#' + cur); list(); tidy(); }
  else if (d.alt) { const p = on; open(d.alt, true); show(p); }
  else if ('from' in d) { const p = on; startMeasure(); point(ll(...p[MAPS[cur].key]), p.n); if (!wide()) $('side').classList.remove('open'); }
  else if (d.copy) { try { await navigator.clipboard.writeText(location.href.split('#')[0] + '#' + d.copy); b.textContent = 'คัดลอกแล้ว'; } catch { b.textContent = 'คัดลอกไม่ได้'; } }
});
addEventListener('keydown', e => { if (F || /TEXTAREA|SELECT/.test(document.activeElement.tagName)) return; if (e.key === 'Escape') measuring ? stopMeasure() : on && document.querySelector('[data-back]')?.click(); if (e.key === 'Backspace' && measuring && pts.length && !/INPUT/.test(document.activeElement.tagName)) { e.preventDefault(); undo(); } if (e.key === '/' && document.activeElement !== $('q')) { e.preventDefault(); $('q').focus(); } });
function go(h) { if (location.hash === '#' + h) route(); else location.hash = h; }
function route() {
  if (F && !closeForm()) return;
  const h = location.hash.slice(1), p = bySlug.get(h);
  if (p) { open(cur || (p.w ? 'world' : 'reach'), true); show(p); }
  else if (regSlug.has(h)) { open(cur || 'world', true); region(regSlug.get(h)); }
  else if (h.startsWith('way/')) way(h);
  else { mark(null); const id = h === 'reach' ? 'reach' : 'world'; if (cur === id) { list(); tidy(); } else open(id); }
}
/* ---------- DM: ล็อกอิน เพิ่ม และแก้สถานที่ ---------- */
const MSG = {
  login: 'หมดเวลาเข้าสู่ระบบ ที่กรอกไว้ยังอยู่ เข้าสู่ระบบใหม่แล้วกดบันทึกอีกครั้ง', forbidden: 'บัญชีนี้ไม่มี role Halcyon DM', changed: 'มี DM คนอื่นแก้ที่นี่ไปแล้วระหว่างที่คุณกรอก คัดลอกข้อความของคุณไว้ก่อน แล้วกดยกเลิกและเปิดแก้ใหม่',
  dup: 'มีสถานที่ชื่อนี้อยู่แล้ว ลองค้นหาแล้วแก้ของเดิม', bad_name: 'ใส่ชื่อภาษาอังกฤษ และไม่ต้องใส่วงเล็บ', bad_img: 'ลิงก์ภาพต้องขึ้นต้นด้วย https://', img_discord: 'ลิงก์ภาพจาก Discord หมดอายุเอง ใช้ที่ฝากภาพอื่น เช่น postimg', too_long: 'ข้อความยาวเกินไป',
  gone: 'ที่นี่ถูกลบไปแล้ว', not_mine: 'ลบได้เฉพาะที่คุณเพิ่มเอง ที่อื่นให้ลบใน Notion', atlas_access: 'Tally เข้าฐานข้อมูลใน Notion ไม่ได้ แจ้ง Pax', atlas_notes: 'ต่อกับที่เก็บโน้ตของ DM ไม่ได้', codex_db: 'ต่อกับสมุดบันทึก DM ไม่ได้ ลองใหม่อีกครั้ง', busy: 'Notion รับคำขอไม่ทัน รอสักครู่แล้วลองใหม่', refused: 'Notion ไม่รับข้อมูลนี้ ลองเลือกดินแดนใหม่'
};
const ses = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch {} } };
async function call(path, body) {
  const t = store.get('hd_token'), h = t ? { Authorization: 'Bearer ' + t } : {}; let r, j;
  try { r = await fetch(API + path, { method: body ? 'POST' : 'GET', headers: h, body: body && JSON.stringify(body) }); j = await r.json(); } catch { throw Object.assign(new Error('เชื่อมต่อไม่ได้ ลองใหม่อีกครั้ง'), { code: 'network' }); }
  if (!r.ok) throw Object.assign(new Error(MSG[j.error] || 'บันทึกไม่ได้ ลองใหม่อีกครั้ง'), { code: j.error });
  return j;
}
function login() {
  const n = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  ses.set('atlas_n', n); ses.set('atlas_back', location.hash); location.href = `${API}/auth/login?n=${n}&to=atlas`;
}
function takeLogin() { // Discord พากลับมาพร้อม #token=…&n=…
  const q = new URLSearchParams(location.hash.slice(1)), token = q.get('token'), err = q.get('err'); if (!token && !err) return;
  const n = ses.get('atlas_n'), back = ses.get('atlas_back') || ''; ses.set('atlas_n', null);
  history.replaceState(null, '', location.pathname + (/^#[a-z0-9\/.,-]*$/.test(back) ? back : ''));
  if (token && n && q.get('n') === n) store.set('hd_token', token);
}
const dmRow = () => `<p class="dmrow">${me?.dm ? `เข้าสู่ระบบเป็น DM: ${esc(me.name)}` : me ? 'บัญชีนี้ไม่มี role Halcyon DM ถ้าเพิ่งได้ role <button class="link" data-do="login">เข้าสู่ระบบใหม่</button>' : 'สำหรับ DM: <button class="link" data-do="login">เข้าสู่ระบบเพื่อเพิ่มสถานที่</button>'}</p>`;
const keyOf = p => p.id || 's:' + p.s;
const when = t => new Date(t).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });
let LIVE = null;
function refresh(list) { // วาดหมุดใหม่โดยไม่ขยับแผนที่
  LIVE = list; const was = on; merge(list); drawPins(); on = was && (P.find(p => p.id && p.id === was.id) || bySlug.get(was.s)) || null; tidy();
}
async function load() {
  let j; try { j = await call('/atlas'); } catch { return; } // โหลดสดไม่ได้ ใช้สำเนาในเว็บ
  const seen = view, was = on, y = $('body').scrollTop; refresh(j.list);
  const h = location.hash.slice(1);
  if (!F && seen === 'list' && !on && (h && !MAPS[h] && bySlug.has(h) || h.startsWith('way/') && missed)) return route(); // ลิงก์ตรงของที่เพิ่งเพิ่ม
  if (seen === 'list') list(); else if (seen === 'place' && was) on ? show(on, true) : route();
  $('body').scrollTop = y;
}
async function dmBox(p) {
  let x; try { x = await call('/atlas/dm?key=' + encodeURIComponent(keyOf(p))); } catch (e) { x = { err: e }; }
  const box = $('dm'), wait = box?.querySelector('.none'); if (!wait || on !== p || F || $('nf')) return; // หน้าเดียวกันอาจถูกวาดซ้ำตอนข้อมูลสดมาถึง
  const ACT = { add: 'เพิ่ม', edit: 'แก้', drop: 'ลบ' };
  const ref = p.id ? 'n:' + p.id : 's:' + p.s, key = 'atlas-note-' + ref, plain = t => esc(t.replace(/^#{1,3}\s+/gm, '').replace(/\*\*(.+?)\*\*/g, '$1')), pics = n => n ? ` · มีรูป ${n} รูป ดูในสมุดบันทึก` : '';
  const adds = x.adds || [], posts = x.posts || [];
  wait.outerHTML = `<h3>โน้ตของ DM</h3>${x.err ? `<p class="none">${esc(x.err.message)}</p>` : `
    ${x.bookError ? '<p class="none">ดึงสมุดบันทึก DM ไม่ได้ ลองเปิดที่นี่ใหม่อีกครั้ง</p>' : ''}
    ${posts.map(q => `<details class="post"><summary><b>${esc(q.title)}</b> <small>${esc(q.tags.join(', '))}</small></summary>${q.body ? `<p class="note">${plain(q.body)}</p>` : ''}<p class="by">${esc(q.who)} ${when(q.edited)}${pics(q.pics)} <a href="${NOTES}#p-${esc(q.id)}" target="_blank" rel="noopener">เปิดในสมุดบันทึก</a></p></details>`).join('')}
    ${adds.map(a => `<div class="add">${a.body ? `<p class="note">${plain(a.body)}</p>` : ''}<p class="by">${esc(a.who)} ${when(a.edited)}${pics(a.pics)}</p></div>`).join('')}
    ${x.note ? `<p class="note">${esc(x.note)}</p>` : ''}${!x.bookError && !x.note && !adds.length && !posts.length ? '<p class="none">ยังไม่มีโน้ต ผู้เล่นมองไม่เห็นส่วนนี้</p>' : ''}
    <form id="nf"><label>เพิ่มโน้ต<textarea rows="3" maxlength="6000">${esc(ses.get(key) || '')}</textarea></label><p class="err" role="alert"></p><div class="act"><button class="btn main">บันทึก</button><a class="btn" href="${NOTES}#${ref.replace(':', '-')}" target="_blank" rel="noopener">เปิดในสมุดบันทึก DM</a></div><small>เห็นเฉพาะ DM ใส่รูป แก้ หรือลบได้ในสมุดบันทึก</small></form>`}
    <div class="act">${x.err?.code === 'login' ? '<button data-do="login">เข้าสู่ระบบใหม่</button>' : fixed(p) ? '' : '<button data-do="edit">แก้ข้อมูลสถานที่</button>'}${x.mine && p.rev ? '<button data-do="drop" class="bad">ลบที่นี่</button>' : ''}</div>
    ${x.log?.length ? `<p class="log">${x.log.map(l => `${ACT[l.act] || ''}โดย ${esc(l.who)} ${when(l.at)}`).join('<br>')}</p>` : ''}`;
  const f = $('nf'); if (!f) return; const t = f.querySelector('textarea'), ok = f.querySelector('button'), err = f.querySelector('.err');
  t.oninput = () => ses.set(key, t.value.trim() ? t.value : null);
  f.onsubmit = async e => {
    e.preventDefault(); if (!t.value.trim()) return t.focus(); ok.disabled = true; err.textContent = '';
    try { await call('/codex/add', { ref, body: t.value, imgs: [] }); ses.set(key, null); if (on === p && !F) { box.innerHTML = '<p class="say" role="status">บันทึกในสมุดบันทึก DM แล้ว</p><p class="none">กำลังโหลดโน้ตของ DM…</p>'; dmBox(p); } }
    catch (x) { ok.disabled = false; err.innerHTML = esc(x.message) + (x.code === 'login' ? ' <button type="button" data-do="login">เข้าสู่ระบบ</button>' : ''); }
  };
}

/* ฟอร์ม: กดแผนที่เพื่อวางหมุด */
const inReach = ([x, y]) => x >= REACH_BOX[0] && x <= REACH_BOX[2] && y >= REACH_BOX[1] && y <= REACH_BOX[3], r1 = v => Math.round(v * 10) / 10;
const toReach = ([x, y]) => [r1((x - REACH_BOX[0]) / (REACH_BOX[2] - REACH_BOX[0]) * 1600), r1((y - REACH_BOX[1]) / (REACH_BOX[3] - REACH_BOX[1]) * 900)];
const toWorld = ([x, y]) => [r1(REACH_BOX[0] + x / 1600 * (REACH_BOX[2] - REACH_BOX[0])), r1(REACH_BOX[1] + y / 900 * (REACH_BOX[3] - REACH_BOX[1]))];
const editLayer = L.layerGroup().addTo(map);
function place(at) {
  if (!F) return; const c = [r1(Math.min(1600, Math.max(0, at.lng))), r1(Math.min(900, Math.max(0, -at.lat)))];
  if (cur === 'world') { F.w = c; F.m = inReach(c) ? toReach(c) : null; } else { F.m = c; if (F.w) F.w = toWorld(c); }
  F.moved = true; keep(); drawEdit();
}
function drawEdit() {
  editLayer.clearLayers(); if (!F) return; const c = F[MAPS[cur].key];
  if (c) { const k = L.marker(ll(...c), { draggable: true, keyboard: false, zIndexOffset: 22000, icon: L.divIcon({ className: 'grip here', iconSize: [0, 0] }) }).addTo(editLayer); k.on('dragend', () => place(k.getLatLng())); }
  const has = Object.values(MAPS).filter(m => F[m.key]).map(m => m.title), alt = cur === 'world' ? 'reach' : 'world';
  $('f-pos').innerHTML = `${has.length ? `หมุดอยู่บนแผนที่ ${has.join(' และ ')}` : 'ยังไม่ได้วางหมุด'}<span class="act"><button type="button" data-do="alt" data-to="${alt}">ไปแผนที่ ${MAPS[alt].title}</button>${has.length ? '<button type="button" data-do="nopin">เอาหมุดออก</button>' : ''}</span>`;
  hint(c ? 'ลากหมุดหรือกดที่ใหม่เพื่อย้าย' : 'กดแผนที่ตรงที่จะวางหมุด');
}
function form(p, draft) {
  if (measuring) stopMeasure(); const pinned = !!p && D.places.some(x => !x.id && slug(x.n) === p.s); // ชื่อหมุดในไฟล์แผนที่ใช้จับคู่ เปลี่ยนแล้วจะขึ้นสองที่
  F = { p, w: p?.w || null, m: p?.m || null, moved: false, rev: p?.rev, ...(draft?.pos || {}) }; view = 'form';
  const orig = { n: p?.n || '', th: p?.th || '', t: p?.t || 'S', land: p ? (p.r ? 'r' + p.r : 'c' + p.land) : cur === 'reach' ? 'r51' : '', d: p?.d || '', img: p?.img || '' }, v = draft?.v || orig;
  const opt = (val, t) => `<option value="${val}"${val === v.land ? ' selected' : ''}>${esc(t)}</option>`;
  $('side').classList.add('open', 'editing');
  $('body').innerHTML = `<form id="f"><h2>${p ? `แก้ ${esc(p.n)}` : 'เพิ่มสถานที่'}</h2>
    <div id="f-pos" class="pos"></div>
    <label>ชื่ออังกฤษ<input name="n" required maxlength="80" value="${esc(v.n)}"${pinned ? ' readonly' : ''}></label>${pinned ? '<small>ชื่อนี้ผูกกับหมุดในไฟล์แผนที่ เปลี่ยนที่นี่ไม่ได้</small>' : ''}
    <label>ชื่อไทย<input name="th" maxlength="80" value="${esc(v.th)}"></label>
    <label>ประเภท<select name="t">${Object.entries(KIND).map(([k, t]) => `<option value="${k}"${k === v.t ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
    <label>ดินแดน<select name="land" required><option value="">เลือกดินแดน</option>${['Novia', 'Hesperia', 'Orientia', 'Calidora', 'Primordia'].map(c => `<optgroup label="${c}">${Object.entries(R).filter(([, r]) => r.c === c).map(([k, r]) => opt('r' + k, r.n + (r.th ? ` (${r.th})` : ''))).join('')}${opt('c' + c, `${c} (ไม่ขึ้นกับดินแดนไหน)`)}</optgroup>`).join('')}</select></label>
    <label>คำอธิบาย<textarea name="d" rows="6" maxlength="1900">${esc(v.d)}</textarea></label><small>ผู้เล่นเห็นข้อความนี้ ถ้ามีข่าวลือ พิมพ์ต่อท้ายว่า ข่าวลือ: แล้วตามด้วยเนื้อหา</small>
    <label>ลิงก์ภาพ<input name="img" type="url" maxlength="1000" placeholder="https://" value="${esc(v.img)}"></label>
    <p id="f-err" class="err" role="alert"></p><div class="act"><button class="btn main" id="f-ok">${p ? 'บันทึก' : 'เพิ่มลงแผนที่'}</button><button type="button" data-do="cancel">ยกเลิก</button></div></form>`;
  $('body').scrollTop = 0; F.start = JSON.stringify(orig); F.dirty = !!draft; drawEdit();
  $('f').addEventListener('input', keep); $('f').addEventListener('submit', e => { e.preventDefault(); save(); });
}
const values = () => Object.fromEntries(['n', 'th', 't', 'land', 'd', 'img'].map(k => [k, $('f').elements[k]?.value ?? '']));
function keep() { const v = values(); F.dirty = F.moved || JSON.stringify(v) !== F.start; ses.set('atlas-draft', F.dirty ? JSON.stringify({ s: F.p?.s || '', map: cur, v, pos: { w: F.w, m: F.m, moved: F.moved, rev: F.rev } }) /* rev ตอนเริ่มกรอก กันทับของ DM คนอื่น */ : null); }
function closeForm(force) {
  if (!force && F.dirty && !confirm('ทิ้งที่กรอกไว้ไหม')) return false;
  ses.set('atlas-draft', null); F = null; editLayer.clearLayers(); hint(''); $('side').classList.remove('editing'); return true;
}
async function save() {
  const f = F, p = f.p, v = values(), err = $('f-err'), ok = $('f-ok'), body = { key: p ? keyOf(p) : '', rev: f.rev }; err.textContent = '';
  if (!f.w && !f.m && !p) { err.textContent = 'กดบนแผนที่เพื่อวางหมุดก่อน'; return; }
  if (v.img && /discordapp\.(com|net)/.test(v.img)) { err.textContent = MSG.img_discord; return; }
  if (p && !f.moved && JSON.stringify(v) === f.start) { closeForm(true); return show(p); }
  const r = v.land[0] === 'r' ? R[v.land.slice(1)] : null, live = !!p?.rev, at = k => !f.moved && live ? p.raw[k] : f[k] || (live ? false : null);
  body.place = { n: v.n, th: v.th, t: v.t, reg: r?.id || '', c: r ? r.c : v.land.slice(1), d: v.d, img: v.img, w: at('w'), m: at('m') };
  ok.disabled = true; ok.textContent = 'กำลังบันทึก…';
  try {
    const j = await call('/atlas/save', body); if (F !== f) return;
    if (!LIVE) LIVE = await call('/atlas').then(x => x.list, () => []); // บันทึกไปแล้ว โหลดรายการไม่ได้ก็ไม่ใช่บันทึกพลาด
    if (j.place) refresh([...LIVE.filter(x => x.id !== j.place.id), j.place]);
    closeForm(true); const q = j.place ? P.find(x => x.id === j.place.id) : bySlug.get(p.s);
    history.replaceState(null, '', '#' + q.s); show(q, false, 'บันทึกแล้ว ผู้เล่นที่โหลดหน้าใหม่จะเห็น ช้าสุดราว 1 นาที');
  } catch (e) {
    if (F !== f) return; err.innerHTML = esc(e.message) + (e.code === 'login' ? ' <button type="button" data-do="login">เข้าสู่ระบบ</button>' : ''); ok.disabled = false; ok.textContent = p ? 'บันทึก' : 'เพิ่มลงแผนที่';
    if (e.code === 'changed' || e.code === 'gone') call('/atlas').then(j => { if (F === f) refresh(j.list); }).catch(() => {});
  }
}
const DO = {
  login, edit: () => on && form(on), cancel: () => { const p = F.p; if (!closeForm()) return; const q = p && (P.find(x => x.id && x.id === p.id) || bySlug.get(p.s)); q ? show(q) : list(); },
  alt: b => { open(b.dataset.to, true); drawEdit(); const c = F[MAPS[cur].key]; if (c) fly(ll(...c), Math.max(map.getZoom(), cur === 'world' ? 2.5 : .5)); }, nopin: () => { F.w = F.m = null; F.moved = true; keep(); drawEdit(); },
  async drop(b) {
    const p = on; if (!confirm(`ลบ ${p.n} ออกจากแผนที่และ Notion ไหม กู้คืนได้จากถังขยะของ Notion`)) return; b.disabled = true;
    try { await call('/atlas/drop', { key: p.id, rev: p.rev }); refresh((LIVE || []).filter(x => x.id !== p.id)); mark(null); history.replaceState(null, '', '#' + cur); list(); } catch (e) { b.disabled = false; $('dm').querySelector('.say').textContent = e.message; }
  }
};
$('t-add').addEventListener('click', () => { if (!F) { mark(null); form(null); } });

addEventListener('hashchange', route);
takeLogin(); route(); loadBases();
const loaded = load();
if (store.get('hd_token')) call('/me').then(async j => {
  me = j.user; await loaded; if (F) return; $('t-add').hidden = !me?.dm;
  let x = null; try { x = JSON.parse(ses.get('atlas-draft')); } catch {}
  if (me?.dm && x) { if (MAPS[x.map]) open(x.map, true); const p = x.s ? bySlug.get(x.s) : null; if (p || !x.s) { form(p, x); return; } }
  if (view === 'place' && on) show(on, true); else if (view === 'list') { const y = $('body').scrollTop; list(); $('body').scrollTop = y; }
}).catch(() => {});
document.fonts?.ready.then(() => { for (const p of pins) p.w = width(p.p.n, p.font); for (const n of names) if (n.font) n.w = width(n.t, n.font) + 6; tidy(); });
}
