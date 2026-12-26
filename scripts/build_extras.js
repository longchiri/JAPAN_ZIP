#!/usr/bin/env node
/* data/new/events_*.json → data/season.js, data/new/emergency.json → data/emergency.js (검증 후 생성) */
const fs = require('fs'), path = require('path');
const R = (...p) => path.join(__dirname, '..', ...p), J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const prefs = new Set(Object.values(J(R('data/osm/index.json')).prefs).map(p => p.ko));
const TYPES = new Set(['sakura', 'autumn', 'snow', 'illumination', 'festival', 'fireworks', 'flower', 'newyear']);
const isUrl = u => /^https?:\/\/[^\s]+\.[^\s]+/.test(u || '');
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
const out = [], ids = new Set(), names = new Set(); let bad = 0;
for (const f of fs.readdirSync(R('data/new')).filter(f => /^events_.*\.json$/.test(f)).sort()) for (const e of J(R('data/new', f))) {
  const why = [];
  for (const k of ['id', 'name', 'jp', 'pref', 'area', 'desc', 'dateNote']) if (!String(e[k] || '').trim()) why.push('빈 칸 ' + k);
  if (!prefs.has(e.pref)) why.push('pref ' + e.pref); if (!TYPES.has(e.type)) why.push('type ' + e.type);
  if (!isDate(e.start) || !isDate(e.end) || e.start > e.end) why.push(`날짜 ${e.start}~${e.end}`);
  if (!isUrl(e.url)) why.push('url');
  const key = e.pref + '|' + e.jp + '|' + e.start; e.id = ids.has(e.id) ? e.id + '-' + String(e.start).slice(0, 4) : e.id; // 해마다 열리는 행사는 시즌별로 따로 둠
  if (ids.has(e.id) || names.has(key)) why.push('중복');
  if (why.length) { bad++; console.log(`✗ ${f} ${e.name}: ${why.join(' / ')}`); continue; }
  ids.add(e.id); names.add(key); out.push(e);
}
out.sort((a, b) => a.start.localeCompare(b.start));
fs.writeFileSync(R('data/season.js'), 'window.JZ_EVENTS=' + JSON.stringify(out) + ';\n');
console.log(`행사 ${out.length}건 저장, 제외 ${bad}건`);
const E = J(R('data/new/emergency.json')); let n = 0;
for (const s of E.sections) s.items = s.items.filter(i => { const ok = i.name && isUrl(i.src) && (i.value || i.desc) && (!i.url || isUrl(i.url)); if (!ok) console.log('✗ 비상:', s.id, i.name); else n++; return ok; });
fs.writeFileSync(R('data/emergency.js'), 'window.JZ_EMERGENCY=' + JSON.stringify(E) + ';\n');
console.log(`비상 정보 ${E.sections.length}묶음 ${n}개 저장`);
