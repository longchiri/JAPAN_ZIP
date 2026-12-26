/* JAPAN ZIP — 첫 화면 계절 효과 + 이 시기 볼거리 (일본 날짜 기준, 외부 라이브러리 없음)
   미리보기: 주소에 ?season=snow|sakura|green|rain|fireworks|autumn */
(()=>{
const box=document.getElementById('jzSeason'),home=document.getElementById('home'),W=window.JZWhen;if(!box||!home||!W)return;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const EV=(window.JZ_EVENTS||[]),today=W.today();
const TYPE={sakura:['🌸','벚꽃'],autumn:['🍁','단풍'],snow:['❄️','눈'],illumination:['✨','일루미네이션'],festival:['🏮','축제'],fireworks:['🎆','불꽃놀이'],flower:['💐','꽃'],newyear:['🎍','연말연시']};
const SEASON={snow:['❄️','겨울','눈 축제와 설경, 온천의 계절이에요'],sakura:['🌸','봄','벚꽃이 남쪽부터 차례로 피는 계절이에요'],green:['🌿','초여름','신록과 등나무꽃이 예쁜 계절이에요'],rain:['☔','장마철','수국이 피는 계절이에요. 우산을 챙기세요'],fireworks:['🎆','여름','불꽃놀이와 여름 축제의 계절이에요'],autumn:['🍁','가을','단풍이 북쪽부터 차례로 물드는 계절이에요']};
const seasonOf=m=>m===12||m<=2?'snow':m<=4?'sakura':m===5?'green':m===6?'rain':m<=8?'fireworks':'autumn';
const q=new URLSearchParams(location.search).get('season');let forced=SEASON[q]?q:'';
const KEY='jz-season-off';let off=false;try{off=localStorage.getItem(KEY)==='1'}catch(e){}
const still=matchMedia('(prefers-reduced-motion: reduce)');
let sel='now',limit=6;

/* ---------- 이 시기 볼거리 ---------- */
const lastDay=ym=>{const [y,m]=ym.split('-').map(Number);return ym+'-'+String(new Date(Date.UTC(y,m,0)).getUTCDate()).padStart(2,'0')};
const months=[];{let [y,m]=today.split('-').map(Number);for(let i=0;i<12;i++){months.push(y+'-'+String(m).padStart(2,'0'));if(++m>12){m=1;y++}}}
const tripRange=()=>{const s=W.start.get();if(!s)return null;let n=4;try{n=Math.max(1,(JSON.parse(localStorage.getItem('jz-trip-v10'))||[]).length||4)}catch(e){}return [s,W.addDays(s,n-1)]};
function range(){if(sel==='trip'){const t=tripRange();if(t)return t;sel='now'}return sel==='now'?[today,W.addDays(today,45)]:[sel+'-01',lastDay(sel)]}
const days=(a,b)=>Math.round((W.toUTC(b)-W.toUTC(a))/864e5);
const when=e=>today>e.end?['지난 일정','past']:today>=e.start?[e.end===today?'오늘까지':'지금 진행 중','on']:[`${days(today,e.start)}일 뒤 시작`,''];
function busyIn(a,b){for(let d=a,i=0;d<=b&&i<62;d=W.addDays(d,1),i++){const x=W.busy(d);if(x)return x}return null}
function render(){
  const [a,b]=range();const s=SEASON[forced||seasonOf(+a.slice(5,7))];
  const list=EV.filter(e=>e.start<=b&&e.end>=a&&e.end>=today).sort((x,y)=>(x.start>today)-(y.start>today)||(x.start<=today?x.end.localeCompare(y.end):x.start.localeCompare(y.start)));
  const bz=busyIn(a,b),trip=tripRange();
  box.innerHTML=`<div class="jz-season-head"><div><span class="zip-section-label">THIS SEASON IN JAPAN</span><h2>${s[0]} ${sel==='now'?'지금 이 시기 볼거리':sel==='trip'?'내 여행 기간 볼거리':+a.slice(5,7)+'월 볼거리'}</h2><p>일본은 ${s[1]}. ${s[2]}.</p></div>
   <div class="jz-season-ctl"><label>시기 <select id="jzSeasonSel"><option value="now">지금 ~ 45일</option>${trip?`<option value="trip">내 여행 (${esc(W.label(trip[0]))}~)</option>`:''}${months.map(m=>`<option value="${m}">${m.slice(0,4)}년 ${+m.slice(5)}월</option>`).join('')}</select></label><button type="button" class="btn" id="jzSeasonFx" aria-pressed="${!off}">${off?'계절 효과 켜기':'계절 효과 끄기'}</button></div></div>
   ${bz?`<div class="jz-when warn">❗ 이 기간에 ${esc(bz.name)}가 있어요. ${esc(bz.text)} 식당 휴무일을 꼭 확인하세요.</div>`:''}
   ${list.length?`<div class="jz-ev-grid">${list.slice(0,limit).map(e=>{const w=when(e),t=TYPE[e.type]||['📍',''];return `<article class="jz-ev"><div class="jz-ev-top"><span class="tag">${t[0]} ${esc(t[1])}</span><span class="jz-ev-when ${w[1]}">${esc(w[0])}</span></div><h3>${esc(e.name)}</h3><div class="tiny">📍 ${esc(e.pref)} · ${esc(e.area)}</div><div class="jz-ev-date">📅 ${esc(W.label(e.start))}${e.end!==e.start?' ~ '+esc(W.label(e.end)):''}${/예년|평년|미발표|추정/.test(e.dateNote)?' <span class="jz-ev-est">예상</span>':''}</div><p>${esc(e.desc)}</p>${e.tip?`<p class="tiny">💡 ${esc(e.tip)}</p>`:''}<div class="tiny jz-ev-note">${esc(e.dateNote||'')}</div><div class="v12-actions"><a class="btn dark" href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">공식 안내 ↗</a><button type="button" class="btn" data-ev-pref="${esc(e.pref)}">${esc(e.pref)} 맛집·명소</button></div></article>`}).join('')}</div>${list.length>limit?`<div class="fz-more"><button type="button" class="btn dark" id="jzEvMore">볼거리 더 보기 (${limit} / ${list.length})</button></div>`:''}`:'<p class="tiny">이 기간에 조사된 행사가 아직 없어요. 다른 달을 골라 보세요.</p>'}`;
  box.querySelector('#jzSeasonSel').value=sel;
  fx(forced||seasonOf(+a.slice(5,7)));
}
box.addEventListener('change',e=>{if(e.target.id==='jzSeasonSel'){sel=e.target.value;forced='';limit=6;render()}});
box.addEventListener('click',e=>{
  if(e.target.id==='jzEvMore'){limit+=12;render()}
  if(e.target.id==='jzSeasonFx'){off=!off;try{localStorage.setItem(KEY,off?'1':'0')}catch(x){}render()}
  const b=e.target.closest('[data-ev-pref]');if(b){location.hash='find';window.jzFindPref?.(b.dataset.evPref)}
});
document.addEventListener('jz:start',render);

/* ---------- 계절 효과 (첫 화면에서만, 클릭을 막지 않음) ---------- */
const cv=document.createElement('canvas');cv.className='jz-fx';cv.setAttribute('aria-hidden','true');document.body.append(cv);
const c=cv.getContext('2d');let kind='',ps=[],raf=0,last=0,vw=0,vh=0,nextBoom=0;
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const COLOR={sakura:['#f7b6cb','#f9cbd9','#f29bb8'],autumn:['#d4502a','#e2882d','#c23b2b','#e0ab3a'],green:['#7fb069','#9cc77f','#5f9a56']};
function size(){const d=Math.min(devicePixelRatio||1,2);vw=innerWidth;vh=innerHeight;cv.width=vw*d;cv.height=vh*d;c.setTransform(d,0,0,d,0,0)}
function make(first){const p={x:rnd(-20,vw+20),y:first?rnd(-vh,vh):rnd(-60,-10),a:rnd(0,6.28),s:rnd(.6,1.4),w:rnd(0,6.28)};
  if(kind==='snow')Object.assign(p,{r:rnd(1.6,4.6),vy:rnd(26,62)});
  else if(kind==='rain')Object.assign(p,{vy:rnd(420,620),l:rnd(9,17)});
  else Object.assign(p,{r:rnd(6,11),vy:rnd(34,72),col:pick(COLOR[kind]||COLOR.green)});
  return p}
function leaf(r){ // 단풍잎(뾰족한 다섯 갈래)
  c.beginPath();for(let i=0;i<10;i++){const k=i%2?r*.42:r*(i===0?1.15:1),t=-Math.PI/2+i*Math.PI/5;c[i?'lineTo':'moveTo'](Math.cos(t)*k,Math.sin(t)*k)}c.closePath();c.fill();c.fillRect(-.7,r*.3,1.4,r)}
function petal(r){c.beginPath();c.moveTo(0,-r);c.bezierCurveTo(r,-r*.7,r*.7,r*.7,0,r);c.bezierCurveTo(-r*.7,r*.7,-r,-r*.7,0,-r);c.fill()}
function boom(){const x=rnd(vw*.1,vw*.9),y=rnd(vh*.12,vh*.45),col=pick(['#ffb03a','#ff6f91','#5fb4ff','#8bd450','#c58bff']),n=vw<700?26:40;
  for(let i=0;i<n;i++){const t=i/n*6.283,v=rnd(70,130);ps.push({x,y,vx:Math.cos(t)*v,vy:Math.sin(t)*v,life:1,col,r:rnd(1.6,2.8)})}}
function frame(t){
  raf=requestAnimationFrame(frame);const dt=Math.min((t-last)/1000,.05);last=t;c.clearRect(0,0,vw,vh);
  if(kind==='fireworks'){if(t>nextBoom){boom();nextBoom=t+rnd(1300,2800)}
    ps=ps.filter(p=>p.life>0);for(const p of ps){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.985;p.vy=p.vy*.985+26*dt;p.life-=dt*.62;c.globalAlpha=Math.max(p.life,0)*.85;c.fillStyle=p.col;c.beginPath();c.arc(p.x,p.y,p.r,0,6.283);c.fill()}
    c.globalAlpha=1;return}
  for(let i=0;i<ps.length;i++){const p=ps[i];p.w+=dt*p.s;p.y+=p.vy*dt;
    if(p.y>vh+20){ps[i]=make(false);continue}
    if(kind==='rain'){p.x-=60*dt;c.globalAlpha=.4;c.strokeStyle='#6f9fc4';c.lineWidth=1.2;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-1.6,p.y+p.l);c.stroke();continue}
    p.x+=Math.sin(p.w)*(kind==='snow'?14:34)*dt;
    if(kind==='snow'){c.globalAlpha=.8;c.fillStyle='#c0dbf3';c.beginPath();c.arc(p.x,p.y,p.r,0,6.283);c.fill();continue}
    p.a+=dt*p.s;c.save();c.globalAlpha=.8;c.translate(p.x,p.y);c.rotate(p.a);c.scale(1,.55+.45*Math.abs(Math.cos(p.w)));c.fillStyle=p.col;kind==='autumn'?leaf(p.r):petal(p.r);c.restore()}
  c.globalAlpha=1}
const canRun=()=>!off&&!still.matches&&!home.hidden&&!document.hidden&&kind;
function sync(){const run=canRun();cv.hidden=!run;if(run&&!raf){size();last=performance.now();raf=requestAnimationFrame(frame)}else if(!run&&raf){cancelAnimationFrame(raf);raf=0;c.clearRect(0,0,vw,vh)}}
function fx(k){if(k!==kind){kind=k;size();const n=vw<700?26:52;ps=k==='fireworks'?[]:Array.from({length:k==='snow'||k==='rain'?Math.round(n*1.3):Math.round(n*.6)},()=>make(true));nextBoom=0}sync()}
addEventListener('resize',()=>{if(raf)size()});document.addEventListener('visibilitychange',sync);still.addEventListener?.('change',sync);
new MutationObserver(sync).observe(home,{attributes:true,attributeFilter:['hidden']});
render();
})();
