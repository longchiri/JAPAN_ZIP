/* JAPAN ZIP — 가게 이용 정보(한국어 메뉴·결제·예약·혼밥) 표시 + 비상 정보 화면 */
(()=>{
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=u=>/^https?:\/\//.test(u||'')?esc(u):'';
const known=v=>v&&v!=='미확인';
function attrs(p,full){
  if(!p)return '';const t=[];
  if(p.koMenu==='있음')t.push('🇰🇷 한국어 메뉴');else if(full&&p.koMenu==='없음')t.push('한국어 메뉴 없음');
  if(known(p.payment))t.push({'현금만':'💴 현금만','간편결제만':'📱 간편결제·현금 (신용카드 불가)','간편결제 확인':'📱 간편결제 가능 · 카드 미확인','카드 가능':'💳 카드 가능'}[p.payment]);
  if(full&&p.reserveNote)t.push('📅 '+p.reserveNote);
  if(p.solo==='좋음')t.push('🙋 혼밥 좋음');else if(full&&p.solo==='보통')t.push('혼밥 보통');
  const tags=t.filter(Boolean).map(x=>`<span class="jz-attr">${esc(x)}</span>`).join('');
  if(!full)return tags?`<div class="jz-attrs">${tags}</div>`:'';
  if(!tags&&!p.attrNote)return '';
  const src=(p.attrSrc||[]).map(link).filter(Boolean).map((u,i)=>`<a href="${u}" target="_blank" rel="noopener noreferrer">근거${i+1} ↗</a>`).join(' · ');
  return `<div><b>🙋 이용 정보</b><div class="jz-attrs">${tags}</div>${p.attrNote?`<p>${esc(p.attrNote)}</p>`:''}<small>표시가 없는 항목은 확인하지 못한 내용이에요.${src?' '+src:''}</small></div>`;
}
function smokeText(p){
  if(!p||!p.smoking)return '';
  const label=p.smokingLabel||(p.smoking==='room'?'흡연실 있음':p.smoking==='no'?'금연':'흡연 가능');
  return (p.smoking==='no'?'🚭 ':'🚬 ')+label;
}
function badges(p){
  if(!p)return '';const b=[];
  if(p.tabelogRating!=null&&Number.isFinite(Number(p.tabelogRating)))b.push(`<span class="jz-badge jz-badge-rating">⭐ ${esc(Number(p.tabelogRating).toFixed(2))}</span>`);
  if(p.award)b.push(`<span class="jz-badge jz-badge-award">🏆 ${esc(p.award)}</span>`);
  if(p.historicTag)b.push(`<span class="jz-badge jz-badge-historic">${String(p.historicTag).indexOf('100')>=0?'🏯':'🏮'} ${esc(p.historicTag)}${p.foundedYear?' · '+esc(p.foundedYear)+'년':''}</span>`);
  else if(p.foundedYear)b.push(`<span class="jz-badge jz-badge-founded">🏮 창업 ${esc(p.foundedYear)}년</span>`);
  if(p.reserve){const rl={'가능':'📅 예약 가능','필수':'📅 예약 필수','권장':'📅 예약 권장','불필요':'🚶 예약 없이 입장','불가':'🚶 예약 불가(현장 대기)'}[p.reserve];if(rl)b.push(`<span class="jz-badge ${p.reserve==='불가'||p.reserve==='불필요'?'jz-badge-reserve-no':'jz-badge-reserve-on'}">${rl}</span>`)}
  if(p.smoking)b.push(`<span class="jz-badge ${p.smoking==='no'?'jz-badge-smokefree':'jz-badge-smoke'}">${esc(smokeText(p))}</span>`);
  if(p.priceLabel)b.push(`<span class="jz-badge jz-badge-price">💴 ${esc(p.priceLabel)}</span>`);
  if(p.lateNight)b.push(`<span class="jz-badge jz-badge-late">🌙 ${esc(p.lateNightNote||'심야 영업')}</span>`);
  return b.length?`<div class="jz-badges">${b.join('')}</div>`:'';
}
function reserveChip(p){
  if(!p||p.reserveUrl||!p.reserve)return '';
  if(p.reserve==='불가')return '<span class="btn btn-reserve-off" title="온라인 예약 없음 · 현장 대기">🚶 예약 불가</span>';
  if(p.reserve==='불필요')return '<span class="btn btn-reserve-off" title="예약 없이 입장">🚶 예약 없이 입장</span>';
  const note=p.reserveNote?esc(p.reserveNote):'전화 예약 문의';
  return `<span class="btn btn-reserve-alt" title="온라인 예약 링크는 확인되지 않음">☎️ ${note}</span>`;
}
window.JZInfo={attrs,badges,smokeText,reserveChip};
// 전화번호는 눌러서 바로 걸 수 있게
const tel=v=>esc(v).replace(/(\+?\d[\d-]{7,}\d)|^(\d{3})$/g,m=>`<a href="tel:${m.replace(/-/g,'')}">${m}</a>`);
const root=document.getElementById('jzEmergency'),E=window.JZ_EMERGENCY;if(!root)return;
if(!E||!E.sections){root.innerHTML='<div class="placeholder"><b>비상 정보를 불러오지 못했어요.</b><p>일본에서 급할 때는 경찰 110, 구급·소방 119로 전화하세요.</p></div>';return}
root.innerHTML=`<div class="jz-em-jump">${E.sections.map(s=>`<button type="button" class="btn" data-em="${esc(s.id)}">${esc(s.icon)} ${esc(s.title)}</button>`).join('')}</div>`+
 E.sections.map(s=>`<section class="card jz-em" id="em-${esc(s.id)}"><h2>${esc(s.icon)} ${esc(s.title)}</h2><div class="jz-em-list">${s.items.map(i=>`<div class="jz-em-item"><b>${esc(i.name)}</b>${i.value?`<div class="jz-em-val">${tel(i.value)}</div>`:''}<p>${tel(i.desc||'')}</p>${link(i.url||i.src)?`<a class="tiny" href="${link(i.url||i.src)}" target="_blank" rel="noopener noreferrer">공식 안내 ↗</a>`:''}</div>`).join('')}</div>${(s.tips||[]).length?`<ul class="jz-em-tips">${s.tips.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''}</section>`).join('')+
 `<p class="tiny">${esc(E.checkedAt)} 공식 페이지에서 확인한 내용이에요. 번호와 운영시간은 바뀔 수 있습니다.</p>`;
root.addEventListener('click',e=>{const b=e.target.closest('[data-em]');if(b)document.getElementById('em-'+b.dataset.em)?.scrollIntoView({behavior:'smooth',block:'start'})});
})();
