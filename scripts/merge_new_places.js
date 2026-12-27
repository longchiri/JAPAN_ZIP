#!/usr/bin/env node
/* data/new/<slug>.json (조사 결과) → data/places.js 에 검증 후 추가.
   사용: node scripts/merge_new_places.js [--dry]   (--dry: 검사만 하고 파일은 안 바꿈) */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const DRY = process.argv.includes('--dry');
const placesPath = path.join(ROOT, 'data/places.js');
const src = fs.readFileSync(placesPath, 'utf8');
const head = src.slice(0, src.indexOf('['));
const RAW = JSON.parse(src.slice(src.indexOf('['), src.lastIndexOf(']') + 1));
const DATA = RAW.filter(d => !String(d.id).startsWith('kr26_')); // 다시 돌려도 같은 결과
const idx = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/osm/index.json'), 'utf8')).prefs;

const regionOf = {}; DATA.forEach(d => { if (d.pref && d.region) regionOf[d.pref] = d.region; });
const norm = s => String(s || '').replace(/[\s　・·()（）「」]/g, '').toLowerCase();
// 검증 메타데이터(창업연도·노포·흡연·타베로그 평점/백명점 등)는 다시 합쳐도 유지
const ENR_KEYS = ['areaDetail', 'foundedYear', 'historicTag', 'historicNote', 'smoking', 'smokingLabel', 'tabelogRating', 'award', 'tabelogUrl', 'priceLabel', 'lateNight', 'lateNightNote'];
const ENR = new Map(RAW.map(d => [d.pref + '|' + norm(d.jp), d]));
const enrOf = (pref, jp) => { const o = ENR.get(pref + '|' + norm(jp)); if (!o) return {}; const r = {}; for (const k of ENR_KEYS) if (o[k] !== undefined) r[k] = o[k]; return r; };
const seen = new Set(DATA.map(d => d.pref + '|' + norm(d.jp)));
const CATS = new Set(['food', 'cafe', 'izakaya', 'bakery', 'spot', 'mart']);
const AUD = new Set(['한국인 인기', '현지 단골']);
const REQ = ['name', 'jp', 'pref', 'area', 'cat', 'genre', 'sub', 'audience', 'desc', 'menu', 'price', 'hours', 'closed', 'hoursType', 'hoursSource', 'hoursCheckedAt'];
// 세부 메뉴 이름을 기존 필터 항목으로 맞춤 (드롭다운이 비슷한 이름으로 늘어나지 않게)
const SUB_MAP = {
  '시장·상점가': '상점가·시장', '온천·료칸': '온천',
  '화과자': '화과자·떡', '디저트·화과자': '화과자·떡', '화과자·아마미': '화과자·떡', '화과자·간식': '화과자·떡',
  '카페': '커피·카페', '카페·커피': '커피·카페', '카페·킷사텐': '커피·킷사텐', '찻집': '커피·킷사텐',
  '이자카야': '이자카야·혼술', '향토요리·이자카야': '이자카야·혼술', '오뎅': '오뎅·타치노미',
  '해산물·덮밥': '해산물·사시미', '해산물': '해산물·사시미', '해산물·해산물덮밥': '해산물·사시미', '해산물·굴': '해산물·사시미', '게·해산물': '해산물·사시미', '해산물·복어': '해산물·사시미',
  '덮밥·정식': '정식·백반', '식당·정식': '정식·백반', '장어·히츠마부시': '장어',
  '교자': '교자·만두', '돈카츠·튀김': '돈카츠', '돈카쓰·가쓰동': '돈카츠', '돈가스': '돈카츠',
  '디저트·간식': '케이크·달콤한 간식', '디저트·케이크': '케이크·달콤한 간식',
  '베이커리': '베이커리·빵', '빵·베이커리': '베이커리·빵',
  '공원·자연': '자연·산책', '정원·공원': '정원·산책',
  '카레': '카레·스파이스', '경양식': '양식 정식', '야키니쿠·스테이크': '야키니쿠·호르몬', '스테이크·철판구이': '철판요리',
};
const isUrl = u => /^https?:\/\/[^\s]+\.[^\s]+/.test(String(u || ''));

// 가게 이용 정보(한국어 메뉴·결제·예약·혼밥): data/new/attrs/<slug>.json, 키 = jp
const ATTR = { koMenu: ['있음', '없음'], payment: ['카드 가능', '간편결제만', '간편결제 확인', '현금만'], reserve: ['필수', '권장', '불필요', '불가'], solo: ['좋음', '보통'] };
const FIX = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/new/_attrs_fix.json'), 'utf8')); // 검수에서 바로잡은 값
const attrsOf = slug => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'data/new/attrs', slug + '.json'), 'utf8')); } catch (e) { if (e.code !== 'ENOENT') report.push(`✗ attrs/${slug}.json: ${e.message}`); return {}; } };
let attrN = 0;
function attrFields(a) {
  const o = {}; const src = (a?.src || []).filter(u => isUrl(u) && !/tabelog\.com|retty\.me/.test(u)); // 직접 열어 확인하지 못한 사이트는 근거로 치지 않음
  if (!a || !src.length) return o;   // 근거 없는 정보는 넣지 않음
  for (const k in ATTR) if (ATTR[k].includes(a[k])) o[k] = a[k];
  if (!Object.keys(o).length && !a.note) return o;
  if (a.note) o.attrNote = String(a.note).slice(0, 120); o.attrSrc = src.slice(0, 3); attrN++; return o;
}
const report = []; const added = []; let rejected = 0;
const files = fs.readdirSync(path.join(ROOT, 'data/new')).filter(f => f.endsWith('.json') && !f.startsWith('_') && !/^(events_|emergency)/.test(f)).sort();
for (const f of files) {
  const slug = f.replace('.json', '');
  const info = idx[slug];
  if (!info) { report.push(`✗ ${f}: 알 수 없는 슬러그`); continue; }
  let arr;
  try { arr = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/new', f), 'utf8')); }
  catch (e) { report.push(`✗ ${f}: JSON 오류 ${e.message}`); continue; }
  let ok = 0, n = 0; const errs = []; const AT = attrsOf(slug); const jps = new Set(arr.map(p => p.jp));
  for (const k in AT) if (!jps.has(k)) errs.push(`  - attrs 이름 불일치: ${k}`);
  arr.forEach((p, i) => {
    const miss = REQ.filter(k => !String(p[k] ?? '').trim());
    const why = [];
    if (miss.length) why.push('빈 칸 ' + miss.join(','));
    if (p.pref !== info.ko) why.push(`pref "${p.pref}"≠"${info.ko}"`);
    if (!CATS.has(p.cat)) why.push('cat ' + p.cat);
    if (!AUD.has(p.audience)) why.push('audience ' + p.audience);
    if (!['official', 'reported'].includes(p.hoursType)) why.push('hoursType ' + p.hoursType);
    if (!isUrl(p.hoursSource)) why.push('hoursSource URL 아님');
    const key = info.ko + '|' + norm(p.jp);
    if (seen.has(key)) why.push('중복');
    if (why.length) { rejected++; errs.push(`  - ${p.name || i}: ${why.join(' / ')}`); return; }
    seen.add(key); n++;
    if (p.skip) { errs.push(`  - ${p.name}: 제외 (${p.skip})`); return; } // 번호는 유지해 다른 장소의 id가 바뀌지 않게 함
    const low = Number.isFinite(+p.low) ? Math.max(0, Math.round(+p.low)) : 0;
    added.push({
      id: `kr26_${slug}_${String(n).padStart(2, '0')}`,
      name: p.name, jp: p.jp, pref: info.ko, region: regionOf[info.ko] || '', area: p.area, zone: `${info.ko} 전체`,
      cat: p.cat, kind: p.audience === '한국인 인기' ? '한국인 인기' : '현지 단골',
      desc: p.desc, menu: p.menu, price: p.price, low,
      map: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.jp + ' ' + info.jp),
      warning: '', genre: p.genre, sub: SUB_MAP[p.sub] || p.sub, audience: p.audience,
      vibe: p.audience === '한국인 인기' ? '한국인 인기' : '현지 로컬',
      origin: '2026-12 한국인 인기·현지 단골 조사 · 영업시간 확인',
      exact: '1인 예상 예산', priceCheck: 'estimate', priceCheckedAt: '', priceEvidence: '', priceItems: [], priceCaveat: '', priceEvidenceType: '',
      menuExplain: '영업시간은 확인일 기준이며 연말연시·임시휴업은 방문 전 다시 확인하세요.',
      photo: '', photoCredit: '', photoLabel: '', photoPage: '',
      source: isUrl(p.evidence) ? p.evidence : p.hoursSource,
      hours: p.hours, closed: p.closed, hoursType: p.hoursType, hoursSource: p.hoursSource, hoursCheckedAt: p.hoursCheckedAt, ...attrFields(AT[p.jp] && { ...AT[p.jp], ...FIX[slug]?.[p.jp] }), ...enrOf(info.ko, p.jp),
    });
    ok++;
  });
  const off = arr.filter(p => p.hoursType === 'official').length;
  const kr = arr.filter(p => p.audience === '한국인 인기').length;
  report.push(`${ok === arr.length ? '✓' : '△'} ${info.ko}(${slug}): ${ok}/${arr.length}곳 통과 · 한국인 ${kr} / 현지 ${arr.length - kr} · 공식 ${off}`);
  report.push(...errs);
}
console.log(report.join('\n'));
console.log(`\n이용 정보 ${attrN}곳`);
console.log(`합계: 추가 ${added.length}곳, 제외 ${rejected}곳, 기존 ${DATA.length}곳 → ${DATA.length + added.length}곳`);
if (!DRY && added.length) {
  fs.writeFileSync(placesPath, head + JSON.stringify(DATA.concat(added)) + ';\n');
  console.log('data/places.js 저장 완료');
}
