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
const P = D.places.map(p => ({ ...p, s: slug(p.n), land: p.r ? R[p.r].c : p.c }));
const bySlug = new Map(P.map(p => [p.s, p]));
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };

const ll = (x, y) => L.latLng(-y, x);
const map = L.map('map', { crs: L.CRS.Simple, zoomControl: false, zoomSnap: 0.25, zoomDelta: 0.75, wheelPxPerZoomLevel: 110, maxBoundsViscosity: 0.7, attributionControl: false, zoomAnimation: !calm, fadeAnimation: !calm, inertia: !calm });
L.control.zoom({ position: 'bottomright', zoomInTitle: 'ซูมเข้า', zoomOutTitle: 'ซูมออก' }).addTo(map);
map.createPane('names').style.zIndex = 560;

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
    L.rectangle([ll(a, d), ll(c, b)], { color: '#b8481a', weight: 2, dashArray: '6 5', fillColor: '#b8481a', fillOpacity: .05 }).on('click', () => { if (!measuring) location.hash = 'reach'; }).addTo(layer);
    const k = L.marker(ll((a + c) / 2, b), { pane: 'names', interactive: false, keyboard: false, icon: L.divIcon({ className: 'name box', html: '<b style="transform:translateY(-10px)">The Thundermere Reach กดเพื่อเปิด</b>', iconSize: [0, 0] }) }).addTo(layer);
    names.push({ k, t: '', from: 3.2, to: 99, size: 14, w: 230 });
  } else {
    L.circle(ll(1026.5, 518.6), { radius: 50 / m.mi, color: '#b8481a', weight: 1.6, dashArray: '3 6', fill: false, interactive: false }).addTo(layer);
    addName('รัศมี 50 ไมล์', 1026.5, 518.6 + 50 / m.mi, 'geo', .7, 99, 14);
  }
  for (const p of P) {
    const c = p[m.key]; if (!c) continue;
    const from = id === 'reach' ? (p.t === 'S' ? 1 : 0) : ({ C: .5, M: 1.8, T: 2.4, R: 3, S: 2.8 }[p.t]);
    const k = L.marker(ll(...c), { title: '', alt: p.n, zIndexOffset: (5 - RANK[p.t]) * 100, riseOnHover: true, icon: L.divIcon({ className: 'pin ' + p.t, html: svg(p.t) + `<span>${esc(p.n)}</span>`, iconSize: [0, 0] }) });
    k.on('click', () => measuring ? point(k.getLatLng(), p.n) : (location.hash === '#' + p.s ? show(p) : location.hash = p.s));
    k.on('add', () => { const e = k.getElement(); e.setAttribute('aria-label', `${p.n} ${KIND[p.t]}`); e.classList.toggle('on', p === on); });
    const font = (RANK[p.t] < 2 ? '700 16px' : '600 13.5px') + ' "IBM Plex Sans Thai", sans-serif';
    pins.push({ p, k, from, font, w: width(p.n, font) });
  }
  pins.sort((a, b) => RANK[a.p.t] - RANK[b.p.t]);
  if (!keep) mark(null);
  drawTiles(); tidy(); list();
}
map.on('moveend zoomend', () => { if (cur) { drawTiles(); tidy(); } });

/* ---------- แผงข้อมูล ---------- */
function mark(p) { on = p; for (const x of pins) x.k.getElement()?.classList.toggle('on', x.p === p); }
const row = p => `<li><button data-go="${p.s}">${svg(p.t)}<span>${esc(p.n)}${p.th ? `<small>${esc(p.th)}</small>` : ''}</span></button></li>`;
const notion = id => `https://app.notion.com/p/${id}`;

function show(p) {
  const here = MAPS[cur].key, other = cur === 'world' ? 'reach' : 'world';
  if (p.w || p.m) { if (!p[here]) open(other, true); }
  mark(p); $('side').classList.add('open');
  const c = p[MAPS[cur].key], alt = cur === 'world' ? 'reach' : 'world', reg = R[p.r];
  const [txt, rumor] = p.d.split(/\s*ข่าวลือ:\s*/), copy = `<button data-copy="${p.s}">คัดลอกลิงก์</button>`;
  $('body').innerHTML = `<button class="back" data-back>← รายชื่อ</button><h2>${esc(p.n)}</h2>${p.th ? `<p class="th">${esc(p.th)}</p>` : ''}
    <p class="meta">${svg(p.t)} ${KIND[p.t]}${reg ? ` ${p.r === '51' && p.t === 'C' ? 'ของสหพันธรัฐ Novia' : `ใน <button class="link" data-reg="${p.r}">${+p.r > 51 && +p.r < 57 ? 'รัฐ ' : p.r === '51' ? 'เขตเมืองหลวง ' : ''}${esc(reg.n)}</button>`}` : p.land ? ` ใน ${esc(p.land)}` : ''}</p>
    <p class="txt">${esc(txt)}</p>${rumor ? `<p class="rumor"><b>ข่าวลือ</b> ${esc(rumor)}</p>` : ''}
    ${c ? '' : '<p class="none">ที่นี่ยังไม่มีตำแหน่งบนแผนที่</p>'}
    <div class="act">${p.id ? `<a class="btn main" href="${notion(p.id)}" target="_blank" rel="noopener">อ่านใน Notion</a>` : ''}
    ${p[MAPS[alt].key] && c ? `<button data-alt="${alt}">ดูบนแผนที่ ${alt === 'world' ? 'Telluria' : 'The Thundermere Reach'}</button>` : ''}
    ${c ? '<button data-from>วัดระยะจากที่นี่</button>' : ''}${copy}</div>`;
  $('body').scrollTop = 0;
  if (c) { const z = Math.max(map.getZoom(), cur === 'world' ? 2.5 : 1.25); tidy(); fly(ll(...c), z); } else tidy();
}
function fly(at, z) { // เลื่อนให้หมุดอยู่กลางส่วนที่แผงไม่บัง
  const dx = wide() ? -190 : 0, dy = wide() ? 0 : $('side').offsetHeight / 2;
  const to = map.unproject(map.project(at, z).add([dx, dy]), z);
  calm || document.hidden ? map.setView(to, z, { animate: false }) : map.flyTo(to, z, { duration: .7 });
}
function region(k) {
  const r = R[k], ps = P.filter(p => p.r === k); $('side').classList.add('open'); mark(null);
  const fact = (a, b) => b ? `<dt>${a}</dt><dd>${esc(b)}</dd>` : '';
  $('body').innerHTML = `<button class="back" data-back>← รายชื่อ</button><h2>${esc(r.n)}</h2>${r.th ? `<p class="th">${esc(r.th)}</p>` : ''}<p class="meta">ทวีป ${esc(r.c)}</p>
    <dl>${fact('การปกครอง', r.gov)}${fact('ผู้นำ', r.lead)}${fact('เมืองหลวง', r.cap)}${fact('เศรษฐกิจ', r.eco)}${fact('รถไฟจาก Automarath', r.rail)}</dl>
    <div class="act"><a class="btn main" href="${notion(r.id)}" target="_blank" rel="noopener">อ่านใน Notion</a></div><h3>เมืองและสถานที่ (${ps.length})</h3><ul class="rows">${ps.map(row).join('')}</ul>`;
  $('body').scrollTop = 0;
  const key = ps.some(p => p[MAPS[cur].key]) ? MAPS[cur].key : 'w'; if (MAPS[cur].key !== key) open('world', true);
  const at = ps.filter(p => p[key]).map(p => ll(...p[key])); if (at.length) map.fitBounds(L.latLngBounds(at).pad(.2), { ...pad(), maxZoom: 4, animate: !calm });
}
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’-]/g, '').trim();
P.forEach(p => { p.find = norm([p.n, p.th].join(' ')); p.deep = norm([p.d, p.r ? R[p.r].n + ' ' + R[p.r].th : p.land].join(' ')); });
function list() {
  const q = norm($('q').value), key = MAPS[cur].key; let html = '';
  if (q) {
    const regs = Object.entries(R).filter(([, r]) => norm(r.n + ' ' + r.th).includes(q));
    const a = P.filter(p => p.find.includes(q)).sort((x, y) => y.find.startsWith(q) - x.find.startsWith(q) || RANK[x.t] - RANK[y.t]);
    const b = P.filter(p => !p.find.includes(q) && p.deep.includes(q)).slice(0, 40);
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
  $('body').innerHTML = html; $('body').scrollTop = 0;
}

/* ---------- วัดระยะ: วางจุดต่อกันได้เรื่อย ๆ ลากจุดเพื่อปรับ ลากวงเล็กกลางเส้นเพื่อเพิ่มจุดเลี้ยว ---------- */
let measuring = false, pts = [], line = null, mark2 = L.layerGroup().addTo(map);
function hint(h, acts) { $('hint-t').innerHTML = h; $('hint-a').hidden = !acts; $('hint').hidden = !h; }
function startMeasure() { measuring = true; pts = []; map.doubleClickZoom.disable(); $('t-measure').setAttribute('aria-pressed', true); path(); }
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
function undo() { pts.pop(); path(); }
$('m-undo').addEventListener('click', undo);
$('m-clear').addEventListener('click', () => { pts = []; path(); });
map.on('zoomend', () => { if (measuring) path(); });
map.on('click', e => { if (measuring) point(e.latlng); else if (!wide()) $('side').classList.remove('open'); });

/* ---------- ปุ่มและลิงก์ ---------- */
$('kinds').innerHTML = Object.entries(KIND).map(([k, t]) => `<button data-kind="${k}" aria-pressed="${!off.has(k)}">${svg(k)}${t}</button>`).join('');
$('kinds').addEventListener('click', e => {
  const b = e.target.closest('[data-kind]'); if (!b) return; const k = b.dataset.kind;
  off.has(k) ? off.delete(k) : off.add(k); b.setAttribute('aria-pressed', !off.has(k)); store.set('atlas-off', [...off].join('')); tidy(); if (!on && cur === 'reach') list();
});
$('q').addEventListener('input', () => { $('side').classList.add('open'); mark(null); list(); tidy(); });
$('q').addEventListener('focus', () => $('side').classList.add('open'));
$('t-home').addEventListener('click', () => map.fitBounds(L.latLngBounds(ll(0, 900), ll(1600, 0)), { ...pad(), animate: !calm }));
$('t-measure').addEventListener('click', () => measuring ? stopMeasure() : startMeasure());
document.querySelector('.seg').addEventListener('click', e => { const b = e.target.closest('[data-map]'); if (b) { $('q').value = ''; go(b.dataset.map); } });
$('body').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.go) location.hash === '#' + d.go ? show(bySlug.get(d.go)) : go(d.go);
  else if (d.reg) region(d.reg);
  else if ('back' in d) { mark(null); history.replaceState(null, '', '#' + cur); list(); tidy(); }
  else if (d.alt) { const p = on; open(d.alt, true); show(p); }
  else if ('from' in d) { const p = on; startMeasure(); point(ll(...p[MAPS[cur].key]), p.n); if (!wide()) $('side').classList.remove('open'); }
  else if (d.copy) { try { await navigator.clipboard.writeText(location.href.split('#')[0] + '#' + d.copy); b.textContent = 'คัดลอกแล้ว'; } catch { b.textContent = 'คัดลอกไม่ได้'; } }
});
addEventListener('keydown', e => { if (e.key === 'Escape') measuring ? stopMeasure() : on && document.querySelector('[data-back]')?.click(); if (e.key === 'Backspace' && measuring && pts.length && !/INPUT/.test(document.activeElement.tagName)) { e.preventDefault(); undo(); } if (e.key === '/' && document.activeElement !== $('q')) { e.preventDefault(); $('q').focus(); } });
function go(h) { if (location.hash === '#' + h) route(); else location.hash = h; }
function route() {
  const h = location.hash.slice(1), p = bySlug.get(h);
  if (p) { open(cur || (p.w ? 'world' : 'reach'), true); show(p); }
  else { mark(null); const id = h === 'reach' ? 'reach' : 'world'; if (cur === id) { list(); tidy(); } else open(id); }
}
addEventListener('hashchange', route);
route();
document.fonts?.ready.then(() => { for (const p of pins) p.w = width(p.p.n, p.font); for (const n of names) if (n.font) n.w = width(n.t, n.font) + 6; tidy(); });
}
