// Интерфейс: тамғаҳо (label), корт, меню, номи пайдошаванда, интихоби ҷисм бо ламс
import * as THREE from 'three';
import {S,B,list,H} from './state.js';
import {L,U,UI,fmt,getLang,setLang,LANG_LIST,personL} from './i18n.js';
import * as cam from './camera.js';
import {regionObjs} from './pickx.js';

const $=s=>document.querySelector(s);
export const ICON={
 sys:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/><ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-28 12 12)"/><ellipse cx="12" cy="12" rx="6.5" ry="2.6" transform="rotate(30 12 12)"/></svg>',
 ship:'<svg viewBox="0 0 24 24"><path d="M12 2c3 2.6 4.6 6.2 4.2 10.2l2.3 3.4-3.4-.5L12 22l-3.1-6.9-3.4.5 2.3-3.4C7.4 8.2 9 4.6 12 2z"/><circle cx="12" cy="9" r="1.6"/></svg>',
 look:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 2.6 15.4 0 18M12 3c-2.6 2.6-2.6 15.4 0 18"/></svg>',
 menu:'<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10"/></svg>',
 clock:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
 snd:['<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>','<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 10.5a3 3 0 010 3"/></svg>','<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 9a4.5 4.5 0 010 6"/></svg>','<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8a6 6 0 010 8M19.5 5.5a10 10 0 010 13"/></svg>'],
 out:'<svg viewBox="0 0 24 24"><path d="M12 4v16M6 14l6 6 6-6"/></svg>',inn:'<svg viewBox="0 0 24 24"><path d="M12 20V4M6 10l6-6 6 6"/></svg>'};
const btn=(ic,t)=>ic+'<span class="l">'+t+'</span>';
const tmpV=new THREE.Vector3(),labels={};
let camera;
const PRI={planet:0,star:0,galaxy:1,bh:1,dwarf:1,region:2,probe:3,hypo:3,nebula:3,cluster:3,pulsar:3,quasar:3,asteroid:4,comet:4,moon:5,exo:5};
export function initUI(c){camera=c;
  for(const o of list){const el=document.createElement('button');el.className='lb t-'+o.d.type;el.dataset.id=o.id;el.addEventListener('click',()=>cam.focus(o.id));$('#labels').appendChild(el);labels[o.id]=el;o.lbW=60;o.labelMax=labelMax(o)}
  $('#langs').innerHTML=LANG_LIST.map(([c,t])=>`<button class="lg" data-l="${c}">${t}</button>`).join('');
  document.querySelectorAll('.lg').forEach(b=>b.onclick=()=>{setLang(b.dataset.l);applyLang()});
  $('#menuBtn').onclick=()=>$('#drawer').classList.toggle('open');$('#closeD').onclick=()=>$('#drawer').classList.remove('open');
  $('#ov').onclick=cam.overview;$('#fly').onclick=()=>cam.setMode(S.mode==='fly'?'look':'fly');
  $('#tm').onclick=()=>{let i=S.paused?TIMES.length:TIMES.findIndex(t=>t[0]===S.mul);i=(i+1)%(TIMES.length+1);if(i===TIMES.length){S.paused=true}else{S.paused=false;S.mul=TIMES[i][0]}syncUI()};
  addEventListener('cosmos:time',()=>syncUI());
  $('#info').onclick=()=>{S.cardOpen=!S.cardOpen;showCard()};
  cam.hooks.changed=o=>{refreshCard();buildMenu();markLabels();S.cardOpen=false;showCard()};
  cam.hooks.arrive=o=>{announce(o);if(S.noCard){S.noCard=false;return}const id=o.id;setTimeout(()=>{if(S.focus===id&&S.mode==='look'&&!S.tw){S.cardOpen=true;showCard()}},700)};
  cam.hooks.selected=o=>{refreshCard();S.cardOpen=true;showCard()};
  cam.hooks.mode=m=>{$('#hint').textContent=L(m==='fly'?UI.hintFly:UI.hint);syncUI();refreshCard();showCard()};
  cam.hooks.near=(o,d)=>{if(d<o.R*2.5&&annLast!==o.id)announce(o);else if(d>o.R*14&&annLast===o.id)annLast=''};
  applyLang()}
// ---- тамғаҳо ----
// ҳар тамға танҳо вақте намоён мешавад, ки камера аз ҷисм ба масофаи labelMax наздик бошад
const INF=new Set(['sun','oort','lic','localbubble','hills']);
function labelMax(o){const d=o.d,t=d.type;if(INF.has(o.id)||d.lmInf)return Infinity;if(d.lm)return d.lm;
  const a=d.a>0?d.a*149597.87:(d.orb||1e5);
  if(t==='region')return(d.dist||1e7)*3;
  if(t==='planet')return 25*a;if(t==='dwarf'||t==='hypo')return 12*Math.min(a,4e7);if(t==='probe')return 10*Math.min(a,3e7);
  if(t==='asteroid'||t==='comet')return 8*Math.min(a,2e7);return Infinity}
function isVisLabel(o,dist){const f=B[S.focus],t=o.d.type;if(o===f)return true;
  if(S.mode!=='fly'){const cd=camera.position.length();if(o.far&&cd<3e8)return false;if(t==='region'&&dist>(o.d.dist||1e7)*1.3)return false;if(t==='probe'&&cd>8e5&&!o.parent)return false}if(o.tier>0&&o.dustF<.6&&S.mode!=='fly')return false;
  if(t==='moon'||t==='exo'||(t==='probe'&&o.parent))return S.mode==='fly'?dist<o.parent.R*60:(o.parent===f||(f.parent&&o.parent===f.parent));
  if(dist>o.labelMax)return false;
  if(S.mode==='fly'){const n=H.nearest,fw=cam.flightApi.F.wp;return o.id===fw||o.id==='sun'&&dist<5e6||(n&&(o===n||o.parent===n||(n.parent===o&&dist<n.R*80)))||(t==='planet'&&dist<3e5)}
  return true}
function markLabels(){for(const o of list)labels[o.id].classList.toggle('on',o.id===S.focus);updateLineVis()}
function updateLineVis(){const f=B[S.focus];for(const o of list){const l=o.orbitLine;if(!l)continue;const t=o.d.type;
  if(t==='planet'||t==='dwarf')l.visible=true;else if(t==='moon'||t==='exo'||(t==='probe'&&o.parent))l.visible=o===f||o.parent===f;else l.visible=o===f}}
const placed=[];let frameN=0,ordFocus='',ord=null;
export function updateLabels(){if((frameN++&1)&&!S.tw&&S.mode==='look')return;const w=innerWidth,h=innerHeight;placed.length=0;
  if(ordFocus!==S.focus||!ord){ordFocus=S.focus;ord=list.slice().sort((a,b)=>(b.id===S.focus)-(a.id===S.focus)||PRI[a.d.type]-PRI[b.d.type])}const order=ord;
  for(const o of order){const el=labels[o.id],dist=camera.position.distanceTo(o.pos);let vis=o.anchor.visible&&isVisLabel(o,dist);
    if(vis){tmpV.copy(o.pos);tmpV.y+=o.R*(o.s||1)*1.1;tmpV.applyMatrix4(camera.matrixWorldInverse);if(tmpV.z>-1e-9)vis=false;else{tmpV.applyMatrix4(camera.projectionMatrix);if(Math.abs(tmpV.x)>1.05||Math.abs(tmpV.y)>1.05)vis=false}}
    if(vis){const px=(tmpV.x*.5+.5)*w,py=(-tmpV.y*.5+.5)*h,lw=o.lbW+4,lh=22;for(const r of placed)if(Math.abs(r[0]-px)<(r[2]+lw)/2&&Math.abs(r[1]-py)<(r[3]+lh)/2){vis=o.id===S.focus;break}
      if(vis){placed.push([px,py,lw,lh]);el.style.transform=`translate(${px|0}px,${py|0}px) translate(-50%,-100%)`}}
    if(o._v!==vis){o._v=vis;el.style.display=vis?'':'none'}}
  updateAnn();updateHL()}
function fmtDist(km){return km>=1e6?fmt(km/1e6,1)+' '+U('uMkm'):fmt(km,km<10?2:0)+' '+U('uKm')}
function fmtSpeed(kms){return kms>=299792?fmt(kms/299792,1)+' c':fmt(kms,kms<10?1:0)+' '+U('uKm')+'/s'}
// ---- номи пайдошаванда ----
let annEl,annLast='',annT=0,annObj=null;
function announce(o){annLast=o.id;annObj=o;annT=performance.now();annEl=annEl||$('#ann');annEl.textContent=L(o.d.n);annEl.classList.remove('go');void annEl.offsetWidth;annEl.classList.add('go')}
function updateAnn(){if(!annObj||!annEl)return;if(performance.now()-annT>3400){annEl.classList.remove('go');annObj=null;return}
  tmpV.copy(annObj.pos);tmpV.y+=annObj.R*(annObj.s||1)*1.35;tmpV.applyMatrix4(camera.matrixWorldInverse);if(tmpV.z>-1e-9){annEl.style.visibility='hidden';return}
  tmpV.applyMatrix4(camera.projectionMatrix);const x=(tmpV.x*.5+.5)*innerWidth,y=Math.max(70,(-tmpV.y*.5+.5)*innerHeight-20);annEl.style.visibility='';annEl.style.transform=`translate(${Math.max(80,Math.min(innerWidth-80,x))|0}px,${y|0}px) translate(-50%,-100%)`}
// ---- интихоб бо ламс: наздиктарин ҷисм дар экран ----
export function pick(x,y){let best=null,bs=1e9;const w=innerWidth,h=innerHeight,k=h/(2*Math.tan(camera.fov*Math.PI/360));
  for(const o of list){if(!o.anchor.visible)continue;const t=o.d.type;if(t==='region')continue;
    tmpV.copy(o.pos).applyMatrix4(camera.matrixWorldInverse);if(tmpV.z>-1e-9)continue;const dz=-tmpV.z;tmpV.applyMatrix4(camera.projectionMatrix);const px=(tmpV.x*.5+.5)*w,py=(-tmpV.y*.5+.5)*h,sr=o.R*(o.s||1)/dz*k,d=Math.hypot(px-x,py-y);
    if(d<Math.max(26,sr)+2){const sc=d-sr*.7+(t==='moon'?4:0);if(sc<bs){bs=sc;best=o}}}
  return best}
// ---- корт ва меню ----
const fv=(k,v)=>`<div class="row"><span>${L(UI[k])}</span><b>${v}</b></div>`;
export function refreshCard(){const o=B[S.cardId]||B[S.focus],d=o.d,f=d.f||{},isMoon=d.type==='moon'||(d.type==='probe'&&d.parent);
  const T=d.inter?'tInter':{star:'tStar',planet:'tPlanet',dwarf:'tDwarf',moon:'tMoon',asteroid:'tAst',comet:'tComet',probe:'tProbe',region:'tRegion',hypo:'tHypo',nebula:'tNeb',cluster:'tCluster',galaxy:'tGalaxy',bh:'tBH',pulsar:'tPulsar',quasar:'tQuasar',exo:'tExo'}[d.type];let rows='';
  const LYF=ly=>ly>=1e9?fmt(ly/1e9,1)+' '+U('uBLy'):ly>=1e6?fmt(ly/1e6,ly>=1e7?0:1)+' '+U('uMLy'):fmt(ly,ly<100?1:0)+' '+U('uLy');
  const SUP={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻'};
  if(f.ly!=null)rows+=fv('fDistLy',LYF(f.ly));if(f.sizeLy)rows+=fv('fSizeLy',LYF(f.sizeLy));if(f.spec)rows+=fv('fSpec',f.spec);if(f.tK)rows+=fv('fTemp',fmt(f.tK)+' K');
  if(f.lum!=null)rows+=fv('fLum',(f.lum>=100?fmt(f.lum):fmt(f.lum,f.lum<.01?4:2))+' '+U('uLs'));if(f.rs!=null)rows+=fv('fRs',(f.rs>=10?fmt(f.rs):fmt(f.rs,f.rs<.01?4:2))+' '+U('uRs'));if(f.ms!=null)rows+=fv('fMs',fmt(f.ms,f.ms<.1?3:2)+' '+U('uMs'));if(f.mText)rows+=fv('fMass',f.mText);if(f.re!=null)rows+=fv('fRe',fmt(f.re,2));
  if(f.diam!=null&&!f.spec&&!f.re&&!(f.ly&&!d.parent&&d.type!=='star'))rows+=fv('fDiam',fmt(f.diam,f.diam<10?2:0)+' '+U('uKm'));
  if(f.distU==='au')rows+=fv('fOrbAu',fmt(f.dist,f.dist<1?4:2)+' '+U('uAu'));else if(f.dist!=null)rows+=fv(isMoon?'fDistP':'fDist',f.distU==='tkm'?fmt(f.dist,f.dist<100?1:0)+' '+U('uTkm'):f.dist>20000?fmt(f.dist/1000,1)+' '+U('uBkm'):fmt(f.dist,1)+' '+U('uMkm'));
  if(f.day!=null)rows+=fv('fDay',fmt(f.day,f.day<100?1:0)+' '+U('uH')+(d.spin<0?' '+U('retro'):''));
  if(f.year!=null)rows+=fv('fYear',f.year>=730?fmt(f.year/365.25,f.year/365.25<100?1:0)+' '+U('uY'):fmt(f.year,f.year%1?1:0)+' '+U('uD'));
  if(f.per!=null)rows+=fv('fPer',f.per>=730?fmt(f.per/365.25,1)+' '+U('uY'):fmt(f.per,f.per<10?2:1)+' '+U('uD')+(d.retro?' '+U('retro'):''));
  if(f.ecc!=null)rows+=fv('fEcc',fmt(f.ecc,3));
  if(f.grav!=null)rows+=fv('fGrav',fmt(f.grav,f.grav<10?2:1)+' '+U('uG'));
  if(f.temp!=null)rows+=fv('fTemp',fmt(f.temp)+' °C');
  if(f.moonsTxt)rows+=fv('fMoons',f.moonsTxt);else if(f.moons!=null)rows+=fv('fMoons',fmt(f.moons));
  if(f.mass)rows+=fv('fMass',fmt(f.mass[0],f.mass[0]%1?3:0).replace(/0+$/,'').replace(/[,.]$/,'')+' × 10'+String(f.mass[1]).split('').map(c=>SUP[c]).join('')+' '+U('uKg'));
  if(f.dens!=null)rows+=fv('fDens',fmt(f.dens,2)+' '+U('uDens'));
  if(f.tempR)rows+=fv('fTempR',fmt(f.tempR[0])+' … '+fmt(f.tempR[1])+' °C');
  if(f.atm)rows+=fv('fAtm',f.atm);
  if(f.disc)rows+=fv('fDisc',personL(f.disc[0])+', '+f.disc[1]);
  if(f.mission)rows+=fv('fMission',f.mission);
  if(f.tilt!=null&&!isMoon)rows+=fv('fTilt',fmt(f.tilt,1)+'°');
  if(d.type!=='moon'&&o.children.length&&f.moons==null)rows+=fv('fMoons',fmt(o.children.length));
  if(d.type==='region')rows+=fv('fLoc',U('locSolar'));
  const txt=L(d.d||UI.unk).split('{n}').join(L(d.n)).split('{p}').join(o.parent?L(o.parent.d.n):'');
  $('#card').innerHTML=`<button class="x" id="cardX" aria-label="close">✕</button><div class="grab"></div><div class="chip">${L(UI[T]||UI.tPlanet)}</div><h2>${L(d.n)}</h2><p>${txt}</p><div class="rows">${rows}</div>${(o.virtual||d.type==='region')?'':`<button id="goBtn" class="big">${S.mode==='fly'?'⚡ '+U('bWarp'):'🚀 '+U('go')}</button>`}<small>${L(UI.scaleNote)}</small>`;
  if($('#goBtn'))$('#goBtn').onclick=()=>{if(S.mode==='fly')cam.startWarp();else cam.setMode('fly')};$('.grab').onclick=()=>{S.cardOpen=false;showCard()};$('#cardX').onclick=()=>{S.cardOpen=false;showCard()}}
function showCard(){const c=$('#card');c.classList.toggle('open',S.cardOpen&&S.mode!=='fly');$('#info').style.display=(S.cardOpen||S.mode==='fly')?'none':''}
export function buildMenu(){const dr=$('#list');let h='';
  const btn=(o,ind)=>`<button class="it ${o.id===S.focus?'on':''}" data-id="${o.id}" style="padding-left:${14+ind*16}px">${L(o.d.n)}</button>`;
  const withKids=(o,ind)=>{if(!o.children.length)return btn(o,ind);const open=(o.id===S.focus||o.children.some(c=>c.id===S.focus||c.children.some(g=>g.id===S.focus)))?' open':'';
    return btn(o,ind)+`<details${open}><summary style="padding-left:${22+ind*16}px">↳ ${L(o.d.type==='star'?UI.exoW:UI.moonsW)} (${o.children.length})</summary>${o.children.map(c=>withKids(c,ind+1)).join('')}</details>`};
  const grp=(key,filter)=>{const a=list.filter(o=>!o.parent&&filter(o));if(!a.length)return;h+=`<h4>${L(UI[key])} (${a.length})</h4>`;a.forEach(o=>h+=withKids(o,0))};
  grp('grpSun',o=>o.id==='sun');grp('grpPlanets',o=>o.d.type==='planet');grp('grpDwarf',o=>o.d.type==='dwarf');grp('grpAst',o=>o.d.type==='asteroid');grp('grpComets',o=>o.d.type==='comet'&&!o.d.inter);grp('grpInter',o=>o.d.inter);grp('grpHypo',o=>o.d.type==='hypo');grp('grpProbes',o=>o.d.type==='probe');grp('grpRegions',o=>o.d.type==='region'&&!o.d.cosmic);
  grp('grpStars',o=>o.d.far&&o.d.type==='star');grp('grpNeb',o=>o.d.type==='nebula');grp('grpCl',o=>o.d.type==='cluster');grp('grpBH',o=>['bh','pulsar','quasar'].includes(o.d.type));grp('grpGal',o=>o.d.type==='galaxy');grp('grpMW',o=>o.d.type==='region'&&o.d.cosmic&&/^(arm|orionspur|mw|fermi|darkhalo)/.test(o.id));grp('grpStruct',o=>o.d.type==='region'&&o.d.cosmic&&!/^(arm|orionspur|mw|fermi|darkhalo)/.test(o.id));
  dr.innerHTML=h;dr.querySelectorAll('.it').forEach(b=>b.onclick=()=>{cam.focus(b.dataset.id);$('#drawer').classList.remove('open')})}
const TIMES=[[1,'tm0'],[60,'tm1'],[3600,'tm2'],[86400,'tm3'],[604800,'tm4'],[2629800,'tm5'],[31557600,'tm6']];
export function syncUI(){$('#fly').classList.toggle('on',S.mode==='fly');$('#fly').innerHTML=btn(S.mode==='fly'?ICON.look:ICON.ship,S.mode==='fly'?L(UI.look):L(UI.fly));
  {const T=TIMES.find(t=>t[0]===S.mul);$('#tm').innerHTML=ICON.clock+'<span>'+(S.paused||!T?L(UI.tmP):L(UI[T[1]]))+'</span>'}document.querySelectorAll('.lg').forEach(b=>b.classList.toggle('on',b.dataset.l===getLang()))}
export function applyLang(){$('#t1').textContent=L(UI.title);$('#t2').textContent=L(UI.sub);$('#menuBtn').innerHTML=btn(ICON.menu,L(UI.menu));$('#ov').innerHTML=btn(ICON.sys,L(UI.system));
  $('#hint').textContent=L(S.mode==='fly'?UI.hintFly:UI.hint);refreshCard();buildMenu();syncUI();markLabels();showCard();
  for(const o of list){const el=labels[o.id];el.textContent=L(o.d.n);o.lbW=Math.min(200,el.textContent.length*7+18)}}

// ---- нишондиҳии интихоб: ҳалқаи милмил (ситора) / набзи минтақа (бе парвоз) ----
let hlEl=null,hlBase=new Map();
export function updateHL(){const h=S.hl;if(!hlEl)hlEl=document.getElementById('hl');if(!hlEl)return;const now=performance.now()/1000;
  if(!h||now-h.t0>4.5){if(hlEl.style.display!=='none')hlEl.style.display='none';if(h&&!h.done){h.done=true;restoreHL(h.id)}return}
  const u=now-h.t0,pulse=.5+.5*Math.sin(u*9);
  if(h.dir){const v=tmpV.copy(h.dir).applyQuaternion(camera.quaternion.clone().invert());if(v.z<0){const th=Math.tan(camera.fov*Math.PI/360),sx=(v.x/-v.z)/(th*camera.aspect),sy=(v.y/-v.z)/th;hlEl.style.display='block';hlEl.style.transform=`translate(${((sx*.5+.5)*innerWidth)|0}px,${((-sy*.5+.5)*innerHeight)|0}px) translate(-50%,-50%) scale(${.8+.5*pulse})`;hlEl.style.opacity=String(1-u/4.5)}else hlEl.style.display='none'}
  else{hlEl.style.display='none';
    if(!h.objs)h.objs=regionObjs(h.id);for(const o of h.objs){const m=o.material;if(!m)continue;if(!hlBase.has(m))hlBase.set(m,{o:m.opacity,s:m.size,c:m.color?m.color.clone():null});const b=hlBase.get(m);
      if(o.isPoints){m.size=(b.s||1.5)*(1.4+1.2*pulse);m.opacity=Math.min(1,(b.o||.7)+.35*pulse);if(m.color)m.color.copy(b.c).lerp(new THREE.Color(1,1,1),.6*pulse)}
      else{m.opacity=Math.min(1,(b.o||.08)+.35*pulse);if(m.color)m.color.copy(b.c).lerp(new THREE.Color(1,1,1),.5*pulse)}}}}
function restoreHL(id){for(const [m,b] of hlBase){if(b.s!=null&&m.size!=null)m.size=b.s;m.opacity=b.o;if(b.c&&m.color)m.color.copy(b.c)}hlBase.clear()}
