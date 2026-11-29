// Интерфейс: тамғаҳо (label), корт, меню, номи пайдошаванда, интихоби ҷисм бо ламс
import * as THREE from 'three';
import {S,B,list,H} from './state.js';
import {L,U,UI,fmt,getLang,setLang,LANG_LIST,personL} from './i18n.js';
import * as cam from './camera.js';

const $=s=>document.querySelector(s);
const tmpV=new THREE.Vector3(),labels={};
let camera;
const PRI={planet:0,star:0,dwarf:1,region:2,probe:3,hypo:3,asteroid:4,comet:4,moon:5};
export function initUI(c){camera=c;
  for(const o of list){const el=document.createElement('button');el.className='lb t-'+o.d.type;el.dataset.id=o.id;el.addEventListener('click',()=>cam.focus(o.id));$('#labels').appendChild(el);labels[o.id]=el;o.lbW=60}
  $('#langs').innerHTML=LANG_LIST.map(([c,t])=>`<button class="lg" data-l="${c}">${t}</button>`).join('');
  document.querySelectorAll('.lg').forEach(b=>b.onclick=()=>{setLang(b.dataset.l);applyLang()});
  $('#menuBtn').onclick=()=>$('#drawer').classList.toggle('open');$('#closeD').onclick=()=>$('#drawer').classList.remove('open');
  $('#ov').onclick=cam.overview;$('#fly').onclick=()=>cam.setMode(S.mode==='fly'?'look':'fly');
  $('#tm').onclick=()=>{const M=[0,1,4,16,64,256];let i=M.indexOf(S.paused?0:S.mul);i=(i+1)%M.length;S.mul=M[i];S.paused=S.mul===0;syncUI()};
  $('#up').onclick=()=>H.lvl=Math.min(cam.LV.length-1,H.lvl+1);$('#dn').onclick=()=>H.lvl=Math.max(0,H.lvl-1);
  $('#info').onclick=()=>{S.cardOpen=!S.cardOpen;showCard()};
  cam.hooks.changed=o=>{refreshCard();buildMenu();markLabels();S.cardOpen=true;showCard()};
  cam.hooks.arrive=o=>announce(o);
  cam.hooks.mode=m=>{$('#hint').textContent=L(m==='fly'?UI.hintFly:UI.hint);syncUI();showCard()};
  cam.hooks.near=(o,d)=>{if(d<o.R*2.5&&annLast!==o.id)announce(o);else if(d>o.R*14&&annLast===o.id)annLast=''};
  applyLang()}
// ---- тамғаҳо ----
function isVisLabel(o,dist){const f=B[S.focus],t=o.d.type;if(o===f)return true;
  if(S.mode==='fly'){const n=H.nearest;return t==='planet'||t==='star'||(n&&(o===n||o.parent===n||n.parent===o.parent&&o.parent))}
  if(t==='moon'||(t==='probe'&&o.parent))return o.parent===f||(f.parent&&o.parent===f.parent);
  if(t==='asteroid'||t==='comet'||t==='probe')return S.dist<4e6&&dist<S.dist*3;
  if(t==='dwarf')return S.dist>2e6;return true}
function markLabels(){for(const o of list)labels[o.id].classList.toggle('on',o.id===S.focus);updateLineVis()}
function updateLineVis(){const f=B[S.focus];for(const o of list){const l=o.orbitLine;if(!l)continue;const t=o.d.type;
  if(t==='planet'||t==='dwarf')l.visible=true;else if(t==='moon'||(t==='probe'&&o.parent))l.visible=o===f||o.parent===f;else l.visible=o===f}}
const placed=[];let frameN=0;
export function updateLabels(){const w=innerWidth,h=innerHeight;placed.length=0;
  const order=list.slice().sort((a,b)=>(b.id===S.focus)-(a.id===S.focus)||PRI[a.d.type]-PRI[b.d.type]);
  for(const o of order){const el=labels[o.id],dist=camera.position.distanceTo(o.pos);let vis=o.anchor.visible&&isVisLabel(o,dist);
    if(vis){tmpV.copy(o.pos);tmpV.y+=o.R*(o.s||1)*1.1;tmpV.applyMatrix4(camera.matrixWorldInverse);if(tmpV.z>-1e-9)vis=false;else{tmpV.applyMatrix4(camera.projectionMatrix);if(Math.abs(tmpV.x)>1.05||Math.abs(tmpV.y)>1.05)vis=false}}
    if(vis){const px=(tmpV.x*.5+.5)*w,py=(-tmpV.y*.5+.5)*h,lw=o.lbW+4,lh=22;for(const r of placed)if(Math.abs(r[0]-px)<(r[2]+lw)/2&&Math.abs(r[1]-py)<(r[3]+lh)/2){vis=o.id===S.focus;break}
      if(vis){placed.push([px,py,lw,lh]);el.style.transform=`translate(${px|0}px,${py|0}px) translate(-50%,-100%)`}}
    if(o._v!==vis){o._v=vis;el.style.display=vis?'':'none'}}
  updateAnn();if(S.mode==='fly'){$('#near').textContent=(H.nearest?L(H.nearest.d.n):'')+' · '+fmtDist((H.dN||0)*1000);$('#spd').textContent='×'+cam.LV[H.lvl]+' · '+fmtSpeed(H.speedKms||0)}}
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
export function refreshCard(){const o=B[S.focus],d=o.d,f=d.f||{},isMoon=d.type==='moon'||(d.type==='probe'&&d.parent);
  const T=d.inter?'tInter':{star:'tStar',planet:'tPlanet',dwarf:'tDwarf',moon:'tMoon',asteroid:'tAst',comet:'tComet',probe:'tProbe',region:'tRegion',hypo:'tHypo'}[d.type];let rows='';
  const SUP={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻'};
  if(f.diam!=null)rows+=fv('fDiam',fmt(f.diam,f.diam<10?2:0)+' '+U('uKm'));
  if(f.dist!=null)rows+=fv(isMoon?'fDistP':'fDist',f.distU==='tkm'?fmt(f.dist,f.dist<100?1:0)+' '+U('uTkm'):f.dist>20000?fmt(f.dist/1000,1)+' '+U('uBkm'):fmt(f.dist,1)+' '+U('uMkm'));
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
  const txt=L(d.d||UI.unk).split('{n}').join(L(d.n)).split('{p}').join(o.parent?L(o.parent.d.n):'');
  $('#card').innerHTML=`<div class="grab"></div><div class="chip">${L(UI[T]||UI.tPlanet)}</div><h2>${L(d.n)}</h2><p>${txt}</p><div class="rows">${rows}</div><button id="goBtn" class="big">🦸 ${U('go')}</button><small>${L(UI.scaleNote)}</small>`;
  $('#goBtn').onclick=()=>{cam.setMode('fly')};$('.grab').onclick=()=>{S.cardOpen=false;showCard()}}
function showCard(){const c=$('#card');c.classList.toggle('open',S.cardOpen&&S.mode!=='fly');$('#info').style.display=(S.cardOpen||S.mode==='fly')?'none':''}
export function buildMenu(){const dr=$('#list');let h='';
  const btn=(o,ind)=>`<button class="it ${o.id===S.focus?'on':''}" data-id="${o.id}" style="padding-left:${14+ind*16}px">${L(o.d.n)}</button>`;
  const withKids=(o,ind)=>{if(!o.children.length)return btn(o,ind);const open=(o.id===S.focus||o.children.some(c=>c.id===S.focus||c.children.some(g=>g.id===S.focus)))?' open':'';
    return btn(o,ind)+`<details${open}><summary style="padding-left:${22+ind*16}px">↳ ${L(UI.moonsW)} (${o.children.length})</summary>${o.children.map(c=>withKids(c,ind+1)).join('')}</details>`};
  const grp=(key,filter)=>{const a=list.filter(o=>!o.parent&&filter(o));if(!a.length)return;h+=`<h4>${L(UI[key])} (${a.length})</h4>`;a.forEach(o=>h+=withKids(o,0))};
  grp('grpSun',o=>o.d.type==='star');grp('grpPlanets',o=>o.d.type==='planet');grp('grpDwarf',o=>o.d.type==='dwarf');grp('grpAst',o=>o.d.type==='asteroid');grp('grpComets',o=>o.d.type==='comet'&&!o.d.inter);grp('grpInter',o=>o.d.inter);grp('grpHypo',o=>o.d.type==='hypo');grp('grpProbes',o=>o.d.type==='probe');grp('grpRegions',o=>o.d.type==='region');
  dr.innerHTML=h;dr.querySelectorAll('.it').forEach(b=>b.onclick=()=>{cam.focus(b.dataset.id);$('#drawer').classList.remove('open')})}
export function syncUI(){$('#fly').classList.toggle('on',S.mode==='fly');$('#fly').textContent='🦸 '+(S.mode==='fly'?L(UI.look):L(UI.fly));
  $('#tm').textContent=S.paused||S.mul===0?'⏸':'×'+S.mul;document.querySelectorAll('.lg').forEach(b=>b.classList.toggle('on',b.dataset.l===getLang()))}
export function applyLang(){$('#t1').textContent=L(UI.title);$('#t2').textContent=L(UI.sub);$('#menuBtn').textContent='☰ '+L(UI.menu);$('#ov').textContent='🌌 '+L(UI.system);
  $('#hint').textContent=L(S.mode==='fly'?UI.hintFly:UI.hint);refreshCard();buildMenu();syncUI();markLabels();showCard();
  for(const o of list){const el=labels[o.id];el.textContent=L(o.d.n);o.lbW=Math.min(200,el.textContent.length*7+18)}}
