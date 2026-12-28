/* JAPAN ZIP — 휴무일·영업 중 판정 (한국어로 적힌 hours/closed 해석)
   원칙: 확실할 때만 단정한다. 애매하면 maybe(확인 필요) 또는 null(판단 불가). */
(function(root){
const WD='일월화수목금토';
const pad=n=>String(n).padStart(2,'0');
const toUTC=iso=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||'');if(!m)return null;const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));return d.getUTCMonth()===+m[2]-1?d:null};
const isoOf=d=>d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate());
const addDays=(iso,n)=>{const d=toUTC(iso);if(!d)return '';d.setUTCDate(d.getUTCDate()+n);return isoOf(d)};
const label=iso=>{const d=toUTC(iso);return d?`${d.getUTCMonth()+1}/${d.getUTCDate()}(${WD[d.getUTCDay()]})`:''};
const jstNow=()=>new Date(Date.now()+9*3600e3);
const today=()=>isoOf(jstNow());
// 일본 공휴일 (대체휴일 포함). 2028년까지
const HOL=new Set(('2027-01-01 2027-01-11 2027-02-11 2027-02-23 2027-03-21 2027-03-22 2027-04-29 2027-05-03 2027-05-04 2027-05-05 2027-07-19 2027-08-11 2027-09-20 2027-09-23 2027-10-11 2027-11-03 2027-11-23 '+
 '2028-01-01 2028-01-10 2028-02-11 2028-02-23 2028-03-20 2028-04-29 2028-05-03 2028-05-04 2028-05-05 2028-07-17 2028-08-11 2028-09-18 2028-09-22 2028-10-09 2028-11-03 2028-11-23').split(' '));
const isHol=iso=>HOL.has(iso);
// 가게 휴무·혼잡이 몰리는 시기
function busy(iso){const md=(iso||'').slice(5);
  if(md>='12-29'||(md&&md<='01-03'))return {name:'연말연시',text:'쉬는 가게가 많고 영업시간이 평소와 달라요.'};
  if(md>='04-29'&&md<='05-05')return {name:'골든위크',text:'일본 최대 연휴라 숙소·열차·관광지가 매우 붐벼요.'};
  if(md>='08-13'&&md<='08-16')return {name:'오봉',text:'귀성 연휴라 쉬는 가게가 있고 교통이 붐벼요.'};
  return null}

const NEG=/영업|개관|개방|개원|운영|무휴|제외/;          // 이 말이 붙은 기간은 '쉬는 기간'이 아님
const PART=/저녁|점심|런치|디너|오전|오후|아침|밤|레스토랑|매점|찻집|카페|식당|숍|상점|체험|박물관|자료관|일부/;
const ordOf=s=>{const o=new Set();const w={'첫째':1,'둘째':2,'셋째':3,'넷째':4,'다섯째':5};for(const k in w)if(s.includes(k))o.add(w[k]);
  for(const m of s.matchAll(/제?\s*(\d(?:\s*[·,・]\s*제?\d)*)\s*(?:번째|주)?\s*(?=[일월화수목금토])/g))m[1].match(/\d/g).forEach(x=>o.add(+x));return o};
const mdNum=(m,d)=>m*100+d;
const inWrap=(x,a,b)=>a<=b?x>=a&&x<=b:x>=a||x<=b;
// 'n월 상순/중순/하순/초/말' → 대략 날짜
const part=(w,end)=>/상순|초/.test(w||'')?(end?10:1):/중순/.test(w||'')?(end?20:11):/하순|말/.test(w||'')?(end?31:21):(end?31:1);

function checkClosed(closed,iso){
  const d=toUTC(iso);const src=String(closed||'').trim();
  if(!d||!src)return {level:'unknown',text:''};
  const y=d.getUTCFullYear(),mo=d.getUTCMonth()+1,da=d.getUTCDate(),wd=d.getUTCDay(),x=mdNum(mo,da);
  let maybe='',known=false;let rest=src;
  // 1) 날짜 구간
  const near=(i,len)=>{const before=src.slice(0,i),after=src.slice(i+len);const a=(before.split(/[,(（)）/]|\s\/\s/).pop()||'')+' '+(after.split(/[,(（)）/]/)[0]||'');return a};
  const R=/(?:(\d{4})[\/.])?(\d{1,2})\/(\d{1,2})\s*[~～〜-]\s*(?:(?:(\d{4})[\/.])?(\d{1,2})\/)?(\d{1,2})(?![\d:])(?!\s*월)/g;
  for(const m of src.matchAll(R)){
    rest=rest.replace(m[0],' ');const ctx=near(m.index,m[0].length);if(NEG.test(ctx))continue;
    const m2=+(m[5]||m[2]),a=mdNum(+m[2],+m[3]),b=mdNum(m2,+m[6]);let hit;
    if(m[1]||m[4]){const y1=+(m[1]||(a<=b?m[4]:m[4]-1)),y2=+(m[4]||(a<=b?y1:y1+1));const n=y*10000+x;hit=n>=y1*10000+a&&n<=y2*10000+b}
    else hit=inWrap(x,a,b);
    if(/요일/.test(ctx)){if(hit){const w=[...((ctx.match(/((?:[일월화수목금토][·,・\s]*)+)요일/)||[])[1]||'')].filter(c=>WD.includes(c));if(!w.length||PART.test(ctx))maybe='이 기간의 정기 휴무일일 수 있음';else if(w.includes(WD[wd]))return {level:'closed',text:`이 기간 정기 휴무 (${w.join('·')}요일)`}}known=true;continue}
    if(hit){if(PART.test(ctx)||/많음|있음/.test(ctx)||/경|예년|예정|단축|변경|변동/.test(ctx))maybe='이 기간은 쉬거나 단축 영업할 수 있음';else return {level:'closed',text:`휴무 기간 (${m[0].trim()})`}}
  }
  // 'M월(순) ~ M월(순)' · '12/26~2월 말'
  const S=/(?:(\d{4})년\s*)?(\d{1,2})(?:월\s*(\d{1,2}일|상순|중순|하순|초|말)?|\/(\d{1,2}))?\s*[~～〜-]\s*(?:다음\s*해\s*|이듬해\s*)?(?:(\d{4})년\s*)?(\d{1,2})월\s*(\d{1,2}일|상순|중순|하순|초|말)?/g;
  for(const m of rest.matchAll(S)){
    if(+m[2]>12||+m[6]>12)continue;
    const i=src.indexOf(m[0]);const ctx=i>=0?near(i,m[0].length):'';rest=rest.replace(m[0],' §');
    if(NEG.test(ctx))continue;
    const day=(w,e)=>/\d/.test(w||'')?parseInt(w):part(w,e);
    if(inWrap(x,mdNum(+m[2],m[4]?+m[4]:day(m[3],false)),mdNum(+m[6],day(m[7],true)))){
      if(m[5]&&(y>+m[5]||(y===+m[5]&&x>mdNum(+m[6],day(m[7],true)))))continue;
      maybe=`계절 휴무 기간일 수 있음 (${m[0].trim()})`}
  }
  // 하루짜리 날짜
  for(const m of rest.matchAll(/(?<![\d\/])(?:(\d{4})\/)?(\d{1,2})\/(\d{1,2})((?:\s*[·,・]\s*\d{1,2}(?![\/\d월:]))*)(?![\/\d])/g)){
    const ctx=near(Math.max(0,src.indexOf(m[0])),m[0].length);if(NEG.test(ctx)||(m[1]&&+m[1]!==y))continue;
    const ds=[+m[3],...(m[4].match(/\d+/g)||[]).map(Number)];
    if(+m[2]===mo&&ds.includes(da)){if(PART.test(ctx)||/변경|단축|공지/.test(ctx))maybe='이 날은 쉬거나 단축 영업할 수 있음';else return {level:'closed',text:`${mo}/${da} 휴무`}}
  }
  if(/연말연시|연말|정월|신정/.test(src)&&(x>=1229||x<=103)){const seg=src.split(/[,(（)）/]/).find(s=>/연말|정월|신정/.test(s))||'';if(!/영업|무휴/.test(seg)||/제외/.test(seg))maybe=maybe||'연말연시 휴무일 수 있음'}
  if(/동계|겨울|동절기/.test(src)&&(mo===12||mo<=3)&&!maybe){const seg=src.split(/[,(（)）/]/).find(s=>/동계|겨울|동절기/.test(s))||'';if(/휴|폐/.test(seg)&&!NEG.test(seg)&&!/\d/.test(seg))maybe='겨울철 휴업일 수 있음'}
  // 2) 요일 — 괄호 밖 본문만
  const holNote=/공휴일|휴일이면|경축일/.test(src);
  let main=src.replace(/(?:\d{4}\/)?\d{1,2}\/\d{1,2}\s*[~～]\s*(?:\d{4}\/)?\d{1,2}\/\d{1,2}\s+[일월화수목금토·,\s]+요일/g,' ').replace(/토\s*·\s*일\s*·\s*공휴일/g,'토·일요일, 공휴일').replace(/(?<!\d)([월화수목금토일](?:·[월화수목금토일])+)(?=\s*(?:[(,]|$))/g,'$1요일').replace(/[(（][^)）]*[)）]?/g,' ').replace(/(?<!요)([일월화수목금토])\s*,\s*(?=[일월화수목금토](?:[·,・\s일월화수목금토]*)요일)/g,'$1·');
  let weekly=false;
  for(const seg of main.split(/[,/;]|\s및\s/)){
    if(NEG.test(seg)&&!/휴/.test(seg.replace(/무휴/g,'')))continue;
    const m=seg.match(/((?:[일월화수목금토](?:요일)?\s*[·・~～]\s*)*[일월화수목금토])요일/);if(!m)continue;
    const raw=m[1].replace(/요일/g,'');const set=new Set();const rg=raw.match(/([일월화수목금토])\s*[~～]\s*([일월화수목금토])/);
    if(rg){for(let k=WD.indexOf(rg[1]);;k=(k+1)%7){set.add(k);if(k===WD.indexOf(rg[2]))break}}else for(const c of raw)if(WD.includes(c))set.add(WD.indexOf(c));
    const nth=ordOf(seg.slice(0,m.index)+m[1]);const vague=/격주|부정기|월\s*\d\s*회|마지막|최종|경우|가끔|\d+\s*월|철|§/.test(seg)||PART.test(seg);
    if(!nth.size&&!vague)weekly=true;if(nth.size&&!vague)known=true;
    const name=[...set].map(k=>WD[k]).join('·')+'요일';
    if(set.has(wd)){
      if(nth.size){if(nth.has(Math.ceil(da/7))){if(vague)maybe=maybe||`${seg.trim()} 휴무`;else if(isHol(iso)&&holNote)maybe='정기 휴무일이지만 공휴일이라 영업할 수 있음';else return {level:'closed',text:`정기 휴무 (${seg.trim()})`}}}
      else if(vague)maybe=maybe||`${seg.trim()} 휴무일 수 있음`;
      else if(isHol(iso)&&holNote)maybe='정기 휴무일이지만 공휴일이라 영업할 수 있음';
      else return {level:'closed',text:`정기 휴무 (${name})`};
    }else if(holNote&&!nth.size&&!vague){const p=addDays(iso,-1);if(isHol(p)&&set.has(toUTC(p).getUTCDay()))maybe=maybe||'전날이 공휴일이라 대신 쉴 수 있음'}
  }
  if(maybe)return {level:'maybe',text:maybe};
  if(/부정기|임시|격주/.test(src)&&!weekly)return {level:'irregular',text:'휴무일이 일정하지 않음'};
  if(weekly||known||/무휴/.test(src)||/^\d{1,2}\/\d/.test(src))return {level:'ok',text:''};
  return {level:'unknown',text:'휴무일 정보 없음'};
}

const T='(?:翌|익일\\s*|다음\\s*날\\s*)?\\d{1,2}:\\d{2}';
const RANGE=new RegExp(`^(${T})\\s*[~～〜-]\\s*(${T})$`);
function dayLabel(s){ // → {days:Set, months:[a,b]|null, hol:bool} | null
  const o={days:null,months:null,hol:false};let r=s.trim();
  const mm=r.match(/^(\d{1,2})\s*월?\s*[~～]\s*(\d{1,2})\s*월\s*/);if(mm){o.months=[+mm[1],+mm[2]];r=r.slice(mm[0].length)}
  r=r.replace(/요일/g,'').trim();if(!r)return o;
  if(r==='매일')return o;
  const set=new Set();
  for(let t of r.split(/\s*[·・,]\s*/)){
    if(t==='평일')[1,2,3,4,5].forEach(k=>set.add(k));else if(t==='주말')[0,6].forEach(k=>set.add(k));
    else if(t==='공휴일'||t==='공휴')o.hol=true;
    else{const g=t.match(/^([일월화수목금토])(?:\s*[~～]\s*([일월화수목금토]))?$/);if(!g)return null;
      const a=WD.indexOf(g[1]),b=g[2]?WD.indexOf(g[2]):a;for(let k=a;;k=(k+1)%7){set.add(k);if(k===b)break}}
  }
  o.days=set;return o}
/* 그날의 영업 시간대(분) 배열. 해석이 불확실하면 null */
function rangesFor(hours,iso){
  let s=String(hours||'').trim();const d=toUTC(iso);if(!s||!d)return null;
  if(/^(24시간|상시 개방|상시개방|연중 24시간)( 영업)?$/.test(s))return [[0,1440]];
  for(const m of s.matchAll(/[(（]([^)）]*)[)）]/g))if(/\d:\d\d\s*[~～〜-]|\d\s*월|계절|변동|요일|동계|하계|평일|주말|토|시즌|예약|공지|캘린더|\d\/\d/.test(m[1]))return null;
  s=s.replace(/[(（][^)）]*[)）]/g,' ').replace(/\s+/g,' ').trim();if(/[※()（）]/.test(s))return null;
  const wd=d.getUTCDay(),mo=d.getUTCMonth()+1,hol=isHol(iso);const rules=[];
  for(const seg of s.split(/\s\/\s|\s*;\s*/)){
    const i=seg.search(new RegExp(T));if(i<0){return null}
    const lb=dayLabel(seg.slice(0,i));if(!lb)return null;const rs=[];
    for(const t of seg.slice(i).split(/\s*,\s*/)){const m=t.trim().match(RANGE);if(!m)return null;
      const min=v=>{const q=v.match(/(\d{1,2}):(\d{2})/);return +q[1]*60+ +q[2]+(/翌|익일|다음/.test(v)?1440:0)};
      let a=min(m[1]),b=min(m[2]);if(b<=a)b+=1440;rs.push([a,b])}
    rules.push({...lb,rs})}
  const ok=rules.filter(r=>!r.months||inWrap(mo,r.months[0],r.months[1]));
  if(hol){const h=ok.filter(r=>r.hol);if(h.length)return h.flatMap(r=>r.rs);if(ok.some(r=>r.days))return null}
  const hit=ok.filter(r=>!r.days||r.days.has(wd));
  // 같은 날에 규칙이 여러 개면(층·시설별일 수 있음) 판단하지 않음
  if(hit.length>1)return null;
  return hit.length?hit[0].rs:null}
/* 지금 영업 중? true / false / null(판단 불가) */
function openNow(p,at){
  if(!p||!p.hours)return null;const j=at||jstNow();const iso=isoOf(j),min=j.getUTCHours()*60+j.getUTCMinutes();
  const y=addDays(iso,-1),yr=rangesFor(p.hours,y);
  if(yr&&yr.some(([,e])=>e>1440&&min<e-1440)){const c=checkClosed(p.closed,y).level;return c==='closed'?null:c==='maybe'?null:true}
  const c=checkClosed(p.closed,iso).level;if(c==='closed')return false;
  const r=rangesFor(p.hours,iso);if(!r||c==='maybe'||busy(iso)?.name==='연말연시')return null;
  return r.some(([s,e])=>min>=s&&min<e)}
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function openBadge(p){if(!p||!p.hours)return '';const o=openNow(p),c=checkClosed(p.closed,today());
  if(o===true)return '<span class="v12-open">🟢 지금 영업 중(추정)</span>';
  if(c.level==='closed')return `<span class="v12-closed jz-shut">🔴 오늘 휴무${/기간/.test(c.text)?' · '+esc(c.text):''}</span>`;
  if(c.level==='maybe')return `<span class="v12-closed jz-shut">❗ ${esc(c.text)}</span>`;
  return o===false?'<span class="v12-closed">⚪ 지금은 영업시간 아님</span>':''}
/* 일정에 붙일 한 줄 알림 */
function note(p,iso){
  if(!iso||!p||!p.closed)return '';const c=checkClosed(p.closed,iso);
  if(c.level==='closed')return `<div class="jz-when bad">⚠️ ${esc(label(iso))} ${esc(c.text)} — 다른 날로 옮기세요</div>`;
  if(c.level==='maybe')return `<div class="jz-when warn">❗ ${esc(label(iso))} ${esc(c.text)} — 방문 전 확인</div>`;
  if(c.level==='irregular')return `<div class="jz-when info">ℹ️ 휴무일이 일정하지 않아요 — 방문 전 확인</div>`;
  if(c.level==='ok'&&busy(iso)&&busy(iso).name!=='골든위크'&&!/무휴/.test(p.closed))return `<div class="jz-when info">ℹ️ 정기 휴무일은 아니지만 ${busy(iso).name} 기간이라 확인이 필요해요</div>`;
  if(c.level==='ok')return `<div class="jz-when good">✓ ${esc(label(iso))} 정기 휴무일 아님</div>`;
  return `<div class="jz-when info">ℹ️ 휴무일 정보가 없어요 — 방문 전 확인</div>`}
const START='jz-trip-start';
const start={get(){try{const v=localStorage.getItem(START)||'';return toUTC(v)?v:''}catch(e){return ''}},set(v){try{toUTC(v)?localStorage.setItem(START,v):localStorage.removeItem(START)}catch(e){}}};
const setStart=v=>{start.set(v);if(typeof document!=='undefined'){syncStart();document.dispatchEvent(new Event('jz:start'))}};
const syncStart=()=>document.querySelectorAll('.jz-start').forEach(e=>{e.value=start.get()});
if(typeof document!=='undefined'){syncStart();document.addEventListener('change',e=>{if(e.target.matches?.('.jz-start'))setStart(e.target.value)});document.addEventListener('click',e=>{if(e.target.closest?.('.jz-start-clear'))setStart('')})}
const dateFor=i=>{const s=start.get();return s?addDays(s,i):''};
// 연말연시 성수기 휴무·단축 영업 주의 구간 (12/28~1/4)
const yearEnd=iso=>{const md=(iso||'').slice(5);if(!/^\d{2}-\d{2}$/.test(md))return false;return md>='12-28'||md<='01-04'};
const dayHead=i=>{const iso=dateFor(i);if(!iso)return '';const b=busy(iso);const ye=yearEnd(iso);return `<div class="jz-date">📅 ${esc(label(iso))}${isHol(iso)?' <b>일본 공휴일</b>':''}</div>${ye?`<div class="jz-when jz-newyear">🎌 연말연시 휴무 확인 필수 — 12/29~1/3은 휴무·단축 영업이 많아요</div>`:b?`<div class="jz-when warn">❗ ${b.name} 기간 · ${b.text}</div>`:''}`};
const api={checkClosed,rangesFor,openNow,openBadge,note,busy,isHol,label,addDays,today,toUTC,isoOf,start,setStart,dateFor,dayHead,yearEnd};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.JZWhen=api;
})(typeof window!=='undefined'?window:globalThis);
