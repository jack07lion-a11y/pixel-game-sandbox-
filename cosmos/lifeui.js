// Лавҳаи «Ҳаёти Замин»: даври тамаддун, санаи тамаддун, аҳолӣ, воқеаҳо, ҷонварони атроф, парвоз ба қабила
import {LIFE,lifeHours} from './life.js';
import * as LC from './lifeclock.js';
import {SPECIES} from './creatures.js';
import {L,getLang} from './i18n.js';
const T={
  life:'Ҳаёти Замин|Yerdagi hayot|Жизнь Земли',era:'Давр|Davr|Эпоха',civ:'Тақвими тамаддун|Sivilizatsiya taqvimi|Календарь цивилизации',
  yd:'{y}-сол, {d}-рӯз|{y}-yil, {d}-kun|{y}-й год, {d}-й день',pop:'Аҳолии қабила|Qabila aholisi|Население племени',vill:'Деҳаҳо|Qishloqlar|Деревни',
  local:'Вақти маҳаллӣ (ҳақиқӣ)|Mahalliy vaqt (haqiqiy)|Местное время (реальное)',near:'Дар атроф|Atrofda|Вокруг',none:'Ҳоло касе нест…|Hozircha hech kim yo\'q…|Пока никого…',
  ev:'Воқеаҳо|Voqealar|События',go:'Парвоз ба қабила|Qabilaga uchish|Лететь к племени',people:'Одамон|Odamlar|Люди',
  rate:'Дар Замин тамаддун 60× тезтар зиндагӣ мекунад: 24 дақиқа = 1 рӯзи онҳо. Шабу рӯз ва Офтоб — ҳақиқӣ.|Yerda sivilizatsiya 60× tezroq yashaydi: 24 daqiqa = ularning 1 kuni. Kun-tun va Quyosh — haqiqiy.|На Земле цивилизация живёт в 60× быстрее: 24 минуты = 1 их день. День, ночь и Солнце — настоящие.',
  dino:'Динозаврҳо|Dinozavrlar|Динозавры',seen:'Дидашуда|Ko\'rilgan|Встречено',start:'Ҳаёт оғоз ёфт! Одамон аз динозаврҳо мегурезанд ва зиёд мешаванд.|Hayot boshlandi! Odamlar dinozavrlardan qochib, ko\'paymoqda.|Жизнь началась! Люди бегут от динозавров и растут числом.',
  far:'То қабила: {k} км|Qabilagacha: {k} km|До племени: {k} км'};
const $=s=>document.querySelector(s);let pill,pan,open=false,started=false,lastHtml='';
function css(){const s=document.createElement('style');s.textContent=`
#lifePill{position:fixed;bottom:calc(var(--sb,0px) + 12px);left:50%;transform:translateX(-50%) translateY(8px);z-index:30;display:flex;gap:8px;align-items:center;max-width:min(300px,46vw);padding:7px 14px;border-radius:999px;background:var(--glass-bg,rgba(24,16,56,.7));border:1px solid var(--glass-bd,rgba(255,214,150,.24));box-shadow:var(--glow);color:var(--tx,#fff);font:600 12px/1.25 system-ui,sans-serif;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .4s,transform .4s;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
#lifePill.on{opacity:1;pointer-events:auto;transform:translateX(-50%)}#lifePill b{color:var(--ac,#ffcf4a);font-weight:700}#lifePill span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#lifePan{position:fixed;bottom:calc(var(--sb,0px) + 54px);left:50%;transform:translateX(-50%) scale(.96);z-index:31;width:min(380px,calc(100vw - 24px));max-height:min(72vh,calc(100vh - 80px));overflow:auto;padding:12px 16px 14px;border-radius:18px;background:var(--glass-bg,rgba(24,16,56,.8));border:1px solid var(--glass-bd,rgba(255,214,150,.24));box-shadow:var(--glow);color:var(--tx,#fff);font:13px/1.4 system-ui,sans-serif;opacity:0;pointer-events:none;transition:opacity .3s,transform .3s;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
#lifePan.on{opacity:1;pointer-events:auto;transform:translateX(-50%)}#lifePan h3{margin:2px 0 8px;font-size:15px;color:var(--ac,#ffcf4a)}#lifePan .r{display:flex;justify-content:space-between;gap:10px;padding:3px 0;border-bottom:1px solid rgba(255,255,255,.07)}#lifePan .r i{font-style:normal;color:var(--mu,#b9acdf)}
#lifePan .n{font-size:11.5px;color:var(--mu,#b9acdf);margin:8px 0}#lifePan .chips{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0}#lifePan .chips span{background:rgba(255,255,255,.09);border-radius:999px;padding:2px 9px;font-size:12px}
#lifePan .ev{font-size:12px;padding:3px 0;border-bottom:1px dashed rgba(255,255,255,.08)}#lifePan button{margin-top:10px;width:100%;padding:9px;border:0;border-radius:12px;background:linear-gradient(135deg,#ffcf4a,#ff8a3d);color:#2a1606;font-weight:700;font-size:13px;cursor:pointer}`;document.head.appendChild(s)}
export function initLifeUI(api){css();pill=document.createElement('div');pill.id='lifePill';pan=document.createElement('div');pan.id='lifePan';const host=document.getElementById('root')||document.body;host.appendChild(pill);host.appendChild(pan);
  pill.onclick=e=>{e.stopPropagation();open=!open;pan.classList.toggle('on',open);lastHtml='';render(api)};pan.addEventListener('pointerdown',e=>e.stopPropagation());
  pan.addEventListener('click',e=>{if(e.target.id==='lifeGo'){api.goTribe();open=false;pan.classList.remove('on')}});setInterval(()=>render(api),700)}
const fmt=(s,o)=>s.replace(/\{(\w+)\}/g,(_,k)=>o[k]);
function render(api){const on=LIFE.on&&api.active();pill.classList.toggle('on',on);if(!on){if(open){open=false;pan.classList.remove('on')}return}
  if(!started){started=true;if(LC.isFresh())api.toast(L(T.start))}
  const d=LC.civDays(),ymd=LC.civYMD(d),era=LC.ERAS[LC.eraAt(d)],h=lifeHours(),hh=String(Math.floor(h)).padStart(2,'0')+':'+String(Math.floor(h%1*60)).padStart(2,'0');
  pill.innerHTML=`<span>🌍 <b>${fmt(L(T.yd),ymd)}</b> · ${L(era.n).split(':')[0]}</span>`;if(!open)return;
  const st=LC.stats(),near=Object.entries(LIFE.near).map(([k,n])=>`<span>${k==='human'?L(T.people):L(SPECIES[k].n)} ×${n}</span>`).join('')||`<span>${L(T.none)}</span>`;
  const seen=Object.keys(LIFE.seen).length,evs=LC.LOG.slice(-7).reverse().map(e=>`<div class="ev">${LC.eventText(e,getLang())}</div>`).join('');
  const dk=api.tribeKm();
  const html=`<h3>${L(T.life)}</h3><div class="r"><i>${L(T.era)}</i><b>${L(era.n)}</b></div><div class="r"><i>${L(T.civ)}</i><span>${fmt(L(T.yd),ymd)}</span></div><div class="r"><i>${L(T.local)}</i><span>${hh}</span></div>
   <div class="r"><i>${L(T.pop)}</i><span>${st.pop}</span></div><div class="r"><i>${L(T.vill)}</i><span>${st.villages}</span></div><div class="r"><i>${L(T.dino)}</i><span>${Math.round(LC.dinoF(d)*100)}%</span></div>
   <div class="n">${L(T.rate)}</div><div class="r"><i>${L(T.near)}</i><i>${L(T.seen)}: ${seen}</i></div><div class="chips">${near}</div>
   <div class="r"><i>${L(T.ev)}</i><i></i></div>${evs}${dk>1.5?`<div class="n">${fmt(L(T.far),{k:dk.toFixed(0)})}</div><button id="lifeGo">✈ ${L(T.go)}</button>`:''}`;
  if(html!==lastHtml){pan.innerHTML=html;lastHtml=html}}
