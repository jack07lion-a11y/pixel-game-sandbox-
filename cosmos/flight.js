// Парвоз бо киштӣ, баромадан ба кайҳон (кайҳоннавард), нишастан ва қадам задан, нишонаи роҳ (waypoint), телепорт (warp)
import * as THREE from 'three';
import {S,B,list,H,AY,keys,joy} from './state.js';
import {V,loadVehicles,poseAstro,shipFx} from './vehicles.js';
import {initSurface,updateSurface,hideSurface,atmOf,setLamp,surfaceH} from './surface.js';
import {L,U,fmt} from './i18n.js';
import {musicSwell,musicGate} from './audio.js';
import {sfxCharge,sfxJump,sfxArrive} from './sfx.js';
import {isLand} from './earthmap.js';
import {E,isWater,cloudAt} from './earthdata.js';
import {initVeg,updateVeg} from './vegetation.js';
import {EPOCH_MS} from './world.js';

export const HERO_SCALE=1e-6,KH=1/HERO_SCALE,M=1e-6;   // 1 метр = 1e-6 воҳид (воҳид = 1000 км)
export const C_U=299.792458;                             // суръати рӯшноӣ дар воҳид/сония (299 792,458 км/с)
export const heroScene=new THREE.Scene(),heroCam=new THREE.PerspectiveCamera(50,1,.05,3e5);heroScene.add(heroCam);
const amb=new THREE.AmbientLight(0x9a98d8,.9),heroSun=new THREE.DirectionalLight(0xfff0d0,3.0);heroScene.add(amb,heroSun,heroSun.target);
export const skyScene=new THREE.Scene();initSurface(heroScene,skyScene);initVeg(heroScene);
const $=s=>document.querySelector(s);
const cl=(x,a,b)=>x<a?a:x>b?b:x;
const V3=THREE.Vector3,Q=THREE.Quaternion;
const _a=new V3(),_b=new V3(),_c=new V3(),_sp=new V3(),_ss=new V3(),_q=new Q(),_q2=new Q(),_m=new THREE.Matrix4(),_e=new THREE.Euler(0,0,0,'YXZ');
export const F={form:'ship',thr:0,vel:new V3(),q:new Q(),camQ:new Q(),roll:0,landed:null,hd:new V3(1,0,0),warp:null,wp:null,
  eva:{p:new V3(),v:new V3(),hd:new V3(0,0,-1),face:new V3(0,0,-1),ph:0,gnd:null,sp:0,lastYaw:0,vu:0},spin:new Map(),speedKms:0,dN:0,nearest:null,alt:0,brake:false,camR:6.5,shake:0,aim:0,camRel:new V3(),lo:new V3(),msg:'',msgT:0,flash:0,fade:0};
let loadStarted=false,loadErr=null;
export function preload(){if(loadStarted)return;loadStarted=true;loadVehicles().then(()=>{heroScene.add(V.ship,V.astro);mkLamps();V.ship.visible=V.astro.visible=false;toast0()}).catch(e=>{loadErr=e;console.error(e)})}
function toast0(){}
let lampS,lampA;
function mkLamps(){const mk=(parent,pos,tp)=>{const l=new THREE.SpotLight(0xfff2dc,0,0,.62,.55,1.6);l.position.copy(pos);const t=new THREE.Object3D();t.position.copy(tp);parent.add(l,t);l.target=t;l.visible=false;return l};
  lampS=mk(V.ship,new V3(0,-.6,-7.2),new V3(0,-6,-40));lampA=mk(V.astro,new V3(0,1.35,-.35),new V3(0,.2,-12))}
const toast=m=>{F.msg=m;F.msgT=3.2;const t=$('#toast');if(t){t.textContent=m;t.classList.add('on');clearTimeout(toast._t);toast._t=setTimeout(()=>t.classList.remove('on'),3200)}};

// ---------- ёрирасонҳо ----------
export const landable=o=>!o.far&&['planet','moon','dwarf','asteroid','comet'].includes(o.d.type)&&!['jupiter','saturn','uranus','neptune'].includes(o.id);
const solid=o=>!(o.d.type==='region'||o.d.nonsolid||!o.anchor.visible);
export const gOf=o=>{const g=o.d.f&&o.d.f.grav;return g>0?g:8.39e-7*o.R*1e6};   // м/с²
const focusDist=o=>{const t=o.d.type;if(o.id==='sun')return o.R*9;if(o.d.fk)return o.R*o.d.fk;if(t==='region')return o.d.dist;return Math.max((o.ringR||o.R)*3.4,o.R*4.2)};
export const vKms=thr=>thr<.003?0:Math.pow(10,-3+thr*(Math.log10(299792.458)+3));
function spinQ(o,out){o.spinG.matrixWorld.decompose(_sp,out,_ss);return out}
function frameDelta(o){ // гардиши сайёра дар ин кадр (кватернион)
  let rec=F.spin.get(o.id);const cur=spinQ(o,new Q());
  if(!rec||rec.n!==F.n-1){rec={q:cur.clone(),n:F.n};F.spin.set(o.id,rec);return new Q()}
  const d=cur.clone().multiply(rec.q.clone().invert());rec.q.copy(cur);rec.n=F.n;return d}
function moveWith(o,p,rot,dq){_a.copy(p).sub(o.prevPos);if(rot)_a.applyQuaternion(dq);p.copy(o.pos).add(_a)}
export const upAt=(o,p)=>new V3().copy(p).sub(o.pos).normalize();
const REG=[ // [номҳо tg|uz|ru, lon0,lon1,lat0,lat1]
 ['Тоҷикистон|Tojikiston|Таджикистан',67.3,75.2,36.6,41.1],['Ӯзбекистон|O\'zbekiston|Узбекистан',56,73.2,37.2,45.6],['Афғонистон|Afg\'oniston|Афганистан',60.5,75,29.4,38.5],['Қирғизистон|Qirg\'iziston|Киргизия',69.2,80.3,39.1,43.3],['Туркманистон|Turkmaniston|Туркменистан',52.4,66.7,35.1,42.8],
 ['Қазоқистон|Qozog\'iston|Казахстан',46.5,87.3,40.6,55.4],['Эрон|Eron|Иран',44,63.3,25,39.8],['Туркия|Turkiya|Турция',26,44.8,36,42],['Ҳиндустон|Hindiston|Индия',68,97,8,35],['Чин|Xitoy|Китай',73.5,135,18,53.5],['Русия|Rossiya|Россия',27,180,50,77],
 ['Миср|Misr|Египет',25,35,22,31.7],['ИМА|AQSh|США',-125,-67,25,49.5],['Бразилия|Braziliya|Бразилия',-74,-34,-33.7,5.3],['Австралия|Avstraliya|Австралия',113,154,-39,-11]];
const OCN=[['Уқёнуси Атлантик|Atlantika okeani|Атлантический океан',-70,20,-60,65],['Уқёнуси Ором|Tinch okean|Тихий океан',120,-70,-60,65],['Уқёнуси Ҳинд|Hind okeani|Индийский океан',20,120,-60,25],['Уқёнуси Яхбастаи Шимолӣ|Shimoliy Muz okeani|Северный Ледовитый океан',-180,180,66,90],['Уқёнуси Ҷанубӣ|Janubiy okean|Южный океан',-180,180,-90,-60]];
const CNT=[['Африқо|Afrika|Африка',-18,52,-35,37],['Аврупо|Yevropa|Европа',-10,40,36,70],['Осиё|Osiyo|Азия',26,180,-10,78],['Амрикои Шимолӣ|Shimoliy Amerika|Северная Америка',-170,-50,7,83],['Амрикои Ҷанубӣ|Janubiy Amerika|Южная Америка',-82,-34,-56,13],['Австралия|Avstraliya|Австралия',112,154,-45,-10],['Антарктида|Antarktida|Антарктида',-180,180,-90,-60]];
const inB=(r,lo,la)=>{const [,a,b,c,d]=r;return la>=c&&la<=d&&(a<=b?lo>=a&&lo<=b:(lo>=a||lo<=b))};
export function geoAt(o,P,sq){const v=new V3().copy(P).sub(o.pos).applyQuaternion(sq.clone().invert()).normalize();const lat=Math.asin(cl(v.y,-1,1))*180/Math.PI,lon=Math.atan2(v.x,v.z)*180/Math.PI;let land=true,place='';
  if(o.id==='earth'){land=E.ready?!isWater(lat,lon):!!isLand(lat,lon);const T=land?[REG,CNT]:[OCN];for(const tb of T){const r=tb.find(r=>inB(r,lon,lat));if(r){place=r[0];break}}}
  return{lat,lon,land,place}}
export function localHours(o,P,sq,sd){const ax=new V3(0,1,0).applyQuaternion(sq),up=new V3().copy(P).sub(o.pos).normalize(),m=up.clone().addScaledVector(ax,-up.dot(ax)),se=sd.clone().addScaledVector(ax,-sd.dot(ax));if(m.lengthSq()<1e-9||se.lengthSq()<1e-9)return 12;m.normalize();se.normalize();
  const ang=Math.atan2(new V3().crossVectors(m,se).dot(ax),m.dot(se));return(((12-ang/(2*Math.PI)*24)%24)+24)%24}
function advance(v,dt){const L=F.lo,P=H.pos;L.x+=v.x*dt;L.y+=v.y*dt;L.z+=v.z*dt;
  for(const k of['x','y','z']){const a=Math.abs(P[k]);if(a<1e5){P[k]+=L[k];L[k]=0}else{const u=Math.pow(2,Math.floor(Math.log2(a))-52),n=Math.round(L[k]/u)*u;if(n){P[k]+=n;L[k]-=n}}}}
function nearestSolid(p){let best=null,bd=1e30;for(const o of list){if(!solid(o))continue;const dd=p.distanceTo(o.pos)-o.R;if(dd<bd){bd=dd;best=o}}return[best,bd]}
const basis=(right,up,back,q)=>q.setFromRotationMatrix(_m.makeBasis(right,up,back));
function shipQuat(out){ // самт: yaw/pitch/roll → кватернион (рӯй ба -Z)
  _e.set(H.pitch,H.yaw,F.roll,'YXZ');return out.setFromEuler(_e)}

// ---------- воридшавӣ / баромадан ----------
export function enter(camera){const o=B[S.focus]||B.earth;F.form='ship';F.landed=null;F.warp=null;F.thr=0;F.vel.set(0,0,0);F.eva.gnd=null;F.lo.set(0,0,0);
  const dir=_a.copy(camera.position).sub(o.pos);if(dir.lengthSq()<1e-12)dir.set(0,.4,1);dir.normalize();
  const d=Math.max(focusDist(o),o.R*2.6);H.pos.copy(o.pos).addScaledVector(dir,d);
  const to=_b.copy(o.pos).sub(H.pos).normalize();H.yaw=Math.atan2(-to.x,-to.z);H.pitch=Math.asin(cl(to.y,-1,1));F.roll=0;shipQuat(F.q);F.camQ.copy(F.q);S.tw=null;
  F.wp=null;preload();$('#wp')&&($('#wp').style.display='none')}
export function leave(){musicGate(1);F.flash=0;hideSurface();if(V.ship)V.ship.visible=false;if(V.astro)V.astro.visible=false;$('#fade')&&($('#fade').style.opacity=0);F.warp=null}

export const canExit=()=>H.pos.length()<1e8&&(!!F.landed||!F.nearest||F.dN>F.nearest.R*20);
export function toggleEva(){if(!V.ready){toast(L(UIX.loading));return}
  if(F.warp)return;
  if(F.form==='ship'){ // ба берун баромадан
    if(!canExit()){toast(L(UIX.landFirst));return}
    const e=F.eva;F.vel.set(0,0,0);F.thr=0;
    if(F.landed){const o=F.landed,up=upAt(o,H.pos),hd=F.hd.clone().addScaledVector(up,-F.hd.dot(up)).normalize(),right=_b.crossVectors(hd,up).normalize();
      e.p.copy(o.pos).addScaledVector(up,o.R+0).addScaledVector(_c.copy(H.pos).sub(o.pos).normalize(),0);
      // ҷои нишаст: паҳлуи киштӣ
      e.p.copy(H.pos).addScaledVector(right,5.5*M);const rel=_c.copy(e.p).sub(o.pos);e.p.copy(o.pos).addScaledVector(rel.normalize(),o.R+F.geoH*M);e.gnd=o;e.hd.copy(hd);e.face.copy(hd)}
    else{const fq=F.q,nb=F.nearest&&F.dN<F.nearest.R*4?F.nearest:null,upv=nb?upAt(nb,H.pos):AY.clone(),right=new V3(1,0,0).applyQuaternion(fq),fw=new V3(0,0,-1).applyQuaternion(fq);right.addScaledVector(upv,-right.dot(upv)).normalize();e.p.copy(H.pos).addScaledVector(right,6*M).addScaledVector(upv,3*M);e.gnd=null;e.hd.copy(fw).addScaledVector(upv,-fw.dot(upv));if(e.hd.lengthSq()<.01)e.hd.copy(right);e.hd.normalize();e.face.copy(e.hd)}
    e.v.set(0,0,0);e.vu=0;e.ph=0;e.grounded=!!e.gnd;e.lastYaw=H.yaw;H.pitch=.28;F.form='eva';toast(L(UIX.evaOut));
    // ҳолати киштӣ: истода
  }else{ // ба киштӣ бозгаштан
    const dd=F.eva.p.distanceTo(H.pos)/M;if(dd>25){toast(L(UIX.farShip));return}
    F.form='ship';F.eva.gnd=null;toast(L(UIX.evaIn));
    if(!F.landed){F.camQ.copy(F.q)}}}
function realTime(){if(S.mul!==1||S.paused){S.mul=1;S.paused=false;window.dispatchEvent(new Event('cosmos:time'))}}
export function jump(){const e=F.eva;if(F.form==='eva'&&e.gnd&&e.grounded){e.vu=4.6*M;e.grounded=false}}
export function setWaypoint(id){F.wp=id;const o=B[id];if(o)toast('◎ '+L(o.d.n)+' — '+L(UIX.wpSet));syncBtn()}
export function clearWaypoint(){F.wp=null;syncBtn()}
export function aim(){if(F.form!=='ship'||!F.wp)return;F.aim=1}

// ---------- телепорт ----------
export function startWarp(){if(F.form!=='ship'||F.warp||!F.wp)return;if(!V.ready){toast(L(UIX.loading));return}const o=B[F.wp];if(!o)return;
  const d=H.pos.distanceTo(o.pos),dArr=Math.max(300,focusDist(o)*1.3);
  if(d<dArr*1.6){toast(L(UIX.alreadyNear));return}
  F.landed=null;F.warp={t:0,ph:'charge',o,dArr};sfxCharge(3.4)}
function endWarp(){musicGate(1);F.warp=null;F.fade=0;F.flash=0;const f=$('#fade');if(f)f.style.opacity=0;if(V.ship){V.ship.scale.set(1,1,1);V.ship.visible=true}}

// ---------- ҳар кадр ----------
const fwdOf=(q,o)=>o.set(0,0,-1).applyQuaternion(q);
export function update(dt,camera,hooks){
  if(!V.ready){camera.position.copy(H.pos).addScaledVector(AY,40*M);F.camRel.set(0,40*M,0);if(!F.loadToast||F.loadToast<performance.now()-4000){F.loadToast=performance.now();toast(L(UIX.loading))}_m.lookAt(F.camRel,_b.set(0,0,0),AY);camera.quaternion.setFromRotationMatrix(_m);return}
  const ship=V.ship,astro=V.astro;
  // ---- дар чаҳорчӯбаи сайёра (гардиш ва ҳаракати орбиталии он): аввал ҷойивазкунӣ, баъд ҷисми наздик ----
  F.n=(F.n||0)+1;const pv=F.nearest,pdN=F.dN;
  const fb=F.landed||F.eva.gnd||(pv&&pdN<pv.R*6?pv:null);
  if(fb){const rot=(fb===F.landed||fb===F.eva.gnd),dq=rot?frameDelta(fb):null;
    moveWith(fb,H.pos,rot&&fb===F.landed,dq);if(F.form==='eva')moveWith(fb,F.eva.p,rot&&fb===F.eva.gnd,dq);
    if(rot){F.hd.applyQuaternion(dq);F.eva.hd.applyQuaternion(dq);F.eva.face.applyQuaternion(dq)}}
  const [best,bd]=nearestSolid(F.form==='eva'?F.eva.p:H.pos);F.nearest=best;F.dN=Math.max(bd,0);H.nearest=best;H.dN=F.dN;
  F.geo=null;F.water=false;F.geoH=F.geoH||0;if(best&&landable(best)&&bd<2e-1){const pp=F.form==='eva'?F.eva.p:H.pos,sq=spinQ(best,new Q());const g=geoAt(best,pp,sq);F.geo=g;F.geoH=surfaceH(best,pp,sq);F.water=best.id==='earth'&&!g.land&&bd<.02;F.geoQ=sq;F.geoO=best}else F.geoH=0;
  if(F.form==='ship')shipUpdate(dt,camera,hooks,best,bd);else evaUpdate(dt,camera,hooks,best,bd);
  if(F.msgT>0)F.msgT-=dt;
}

function shipUpdate(dt,camera,hooks,best,bd){const ship=V.ship,astro=V.astro,W=F.warp;ship.visible=true;astro.visible=false;
  // ---- идоракунӣ ----
  const steerX=((keys.d||keys.ArrowRight)?1:0)-((keys.a||keys.ArrowLeft)?1:0)+joy.x,steerY=((keys.ArrowUp)?1:0)-((keys.ArrowDown)?1:0)+joy.y;
  const tk=(keys.w?1:0)-(keys.s?1:0);if(!W){F.thr=cl(F.thr+tk*dt*.45,0,1);if(keys.x)F.thr=0;if(keys.Shift&&tk>0)F.thr=cl(F.thr+dt*.5,0,1)}
  const land=F.landed;
  if(!land&&!W){H.yaw-=steerX*dt*1.1;H.pitch=cl(H.pitch+steerY*dt*.9,-1.5,1.5)}
  if(F.aim&&F.wp&&!land){const o=B[F.wp],to=_a.copy(o.pos).sub(H.pos).normalize(),ty=Math.atan2(-to.x,-to.z),tp=Math.asin(cl(to.y,-1,1));let dy=ty-H.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));const k=1-Math.exp(-dt*3.2);H.yaw+=dy*k;H.pitch+=(tp-H.pitch)*k;if(Math.abs(dy)<.004&&Math.abs(tp-H.pitch)<.004)F.aim=0}
  if(steerX||steerY)F.aim=0;
  // ---- суръат ----
  const gH=(F.geoO===best?F.geoH:0)*M,alt=best?Math.max(bd-gH-2*M,1.2*M):1e30;F.alt=alt;
  let want=vKms(F.thr)/1000;const cap=Math.min(.9*alt,C_U);F.brake=want>cap*1.02&&best;want=Math.min(want,cap);
  if(W&&W.ph==='charge'||land)want=0;
  if(land){ // нишастааст: гардиш бо болои сатҳ
    const o=land,up=upAt(o,H.pos);F.hd.addScaledVector(up,-F.hd.dot(up));if(F.hd.lengthSq()<1e-6)F.hd.set(1,0,0);F.hd.normalize();
    if(steerX)F.hd.applyAxisAngle(up,-steerX*dt*.9);
    const right=_b.crossVectors(F.hd,up).normalize(),tt=performance.now()/1000,bob=F.water?(.35*Math.sin(tt*1.3)+.15*Math.sin(tt*2.3))*M:0;
    H.pos.copy(o.pos).addScaledVector(up,o.R+(o===F.geoO?F.geoH*M:0)+(F.water?1.1:2)*M+bob);basis(right,up,_a.copy(F.hd).negate(),_q);
    if(F.water)_q.multiply(_q2.setFromEuler(_e.set(Math.sin(tt*1.1)*.035,0,Math.sin(tt*.9+1)*.05,'XYZ')));
    F.q.slerp(_q,1-Math.exp(-dt*3));F.vel.set(0,0,0);F.roll=0;F.autoland=false;
    // парвози аз нав: тросс аз 6%
    if(F.thr>.06&&!W){F.landed=null;const fw=F.hd.clone().multiplyScalar(.35).addScaledVector(up,.94).normalize();H.yaw=Math.atan2(-fw.x,-fw.z);H.pitch=Math.asin(cl(fw.y,-1,1));F.vel.copy(up).multiplyScalar(2*M);toast(L(UIX.takeoff))}}
  else{const k=W&&W.ph==='arrive'?1.2:2.4;shipQuat(_q2);const f2=fwdOf(_q2,_a);
    F.autoland=!!(best&&landable(best)&&!W&&alt<400*M&&F.thr<.08&&!F.noAuto);
    if(F.autoland){const up=upAt(best,H.pos);_c.copy(up).multiplyScalar(-Math.max(1.2*M,.5*alt));
      const hd=f2.clone().addScaledVector(up,-f2.dot(up));if(hd.lengthSq()<1e-6)hd.copy(F.hd);hd.normalize();_q.setFromRotationMatrix(_m.makeBasis(new V3().crossVectors(hd,up).normalize(),up,hd.clone().negate()));
      F.q.slerp(_q,1-Math.exp(-dt*2.5));const ff=new V3(0,0,-1).applyQuaternion(F.q);H.yaw=Math.atan2(-ff.x,-ff.z);H.pitch=Math.asin(cl(ff.y,-1,1));F.roll=0;if(!F.alToast){F.alToast=1;toast(L(UIX.autoland))}}
    else{F.alToast=0;_c.copy(f2).multiplyScalar(want)}
    F.vel.lerp(_c,1-Math.exp(-dt*k));
    // сарҳади сахти суръат: аз 3*баландӣ дар сония зиёд нашавад (тунель нашудан)
    const sp=F.vel.length(),hard=Math.max(3*alt,.5*M);if(sp>hard&&best&&!(W&&W.ph==='arrive'))F.vel.multiplyScalar(hard/sp);
    advance(F.vel,dt);
    // бархӯрд/нишаст
    for(const o of list){if(!solid(o)||o.d.type==='probe')continue;const dv=_b.copy(H.pos).sub(o.pos),l=dv.length(),m=o.R+2*M+(o===F.geoO?F.geoH*M:0);if(l<m){
      if(landable(o)){F.landed=o;F.hd.copy(f2).addScaledVector(dv.normalize(),-f2.dot(dv)).normalize();if(F.hd.lengthSq()<.1)F.hd.set(1,0,0);F.vel.set(0,0,0);F.thr=0;toast(L(UIX.landed)+' · '+L(o.d.n));realTime();const nr=new V3();spinQ(o,new Q());F.spin.delete(o.id);F.spin.set(o.id,{q:spinQ(o,new Q())});
        H.pos.copy(o.pos).addScaledVector(dv.length()?dv:_c.set(0,1,0),m)}
      else{H.pos.copy(o.pos).addScaledVector(dv.normalize(),m);F.vel.multiplyScalar(.5);if(!F.warnT||performance.now()-F.warnT>4000){F.warnT=performance.now();toast(L(UIX.noLand))}}}}
    // самти киштӣ + банк
    if(!F.autoland){const dyaw=steerX;F.roll+=((-dyaw*.5)-F.roll)*(1-Math.exp(-dt*3));shipQuat(F.q)}}
  // ---- рақамҳо ----
  F.speedKms=F.vel.length()*1000;
  // ---- телепорт ----
  let shipOff=0,stretch=1;if(W)warpStep(dt,camera);
  if(W&&F.warp){const w=F.warp;if(w.ph==='jump'){const t=w.t,vOff=4e5*t*t*.5;shipOff=vOff;stretch=1+t*t*60}else if(w.ph==='black'){shipOff=1e7}else if(w.ph==='arrive'){stretch=1+Math.max(0,1-w.t/1.4)*30}}
  // ---- камера: пайгирӣ аз қафо ----
  const spN=cl(Math.log10(Math.max(F.speedKms,1)/20)/4.3,0,1);
  _q.copy(F.q);_e.set(H.pitch,H.yaw,0,'YXZ');_q2.setFromEuler(_e);   // бе роллу бонк
  if(land)_q2.copy(F.q);
  F.camQ.slerp(_q2,1-Math.exp(-dt*(land?3:5.5)));
  const back=36+12*spN+(W?(W.ph==='charge'?-W.t*.8:0):0),upo=9+2.5*spN;
  _a.set(0,upo,back).applyQuaternion(F.camQ);
  const sh=(F.warp&&F.warp.ph==='charge'?Math.min(1,F.warp.t/3.4)*.35:0)+(F.warp&&F.warp.ph==='jump'?.8:0)+(F.thr>.9?.04:0);
  F.shake=sh;
  // ҷойгиршавии камера НИСБАТ ба киштӣ (дақиқ): дар координатаҳои азим (ситораҳо ~1e12) H.pos−camera.position аз даст меравад
  F.camRel.copy(_a).multiplyScalar(M);
  if(sh>0){const t=performance.now()/1000;_b.set(Math.sin(t*61)*sh,Math.sin(t*47+1)*sh,0).applyQuaternion(F.camQ);F.camRel.addScaledVector(_b,M)}
  camera.position.copy(H.pos).add(F.camRel);
  _c.set(0,1,0).applyQuaternion(F.camQ);camera.up.copy(_c);
  _b.set(0,3.4,-40).applyQuaternion(F.camQ).multiplyScalar(M);
  _m.lookAt(F.camRel,_b,_c);camera.quaternion.setFromRotationMatrix(_m);
  // ---- ширкат кардани киштӣ дар саҳнаи hero ----
  ship.quaternion.copy(F.q);ship.scale.set(1,1,stretch);
  F.shipOff=(F.shipOff||new V3()).set(0,0,-shipOff).applyQuaternion(F.q);
  shipFx(performance.now()/1000,land?0:Math.max(F.thr,W&&W.ph==='charge'?.7*Math.min(1,W.t/3):0,W&&W.ph==='arrive'?1:0),spN+(W?1:0));
  F.spN=spN;
  bigNear(best,bd);if(best)hooks&&hooks.near(best,bd)}

let swId='';
function bigNear(o,d){if(!o)return;const big=['planet','star','dwarf'].includes(o.d.type)||o.R>1500;if(!big)return;if(swId!==o.id&&d<o.R*5){swId=o.id;musicSwell()}else if(swId===o.id&&d>o.R*25)swId=''}
function warpStep(dt,camera){const w=F.warp;w.t+=dt;const fade=$('#fade'),chg=$('#chg');
  if(w.ph==='charge'){const u=w.t/3.4;if(chg){chg.style.display='block';chg.firstElementChild.style.width=(u*100|0)+'%'}F.flash=0;
    if(u>=1){w.ph='jump';w.t=0;if(chg)chg.style.display='none';sfxJump()}}
  else if(w.ph==='jump'){F.flash=w.t<.12?w.t/.12:Math.max(0,1-(w.t-.12)/.5);const fa=cl((w.t-.3)/1.5,0,1);if(fade)fade.style.opacity=fa;musicGate(1-fa);
    if(w.t>=1.9){w.ph='black';w.t=0;teleport(w.o,w.dArr)}}
  else if(w.ph==='black'){musicGate(0);if(fade)fade.style.opacity=1;if(w.t>.7){w.ph='arrive';w.t=0;musicSwell();sfxArrive()}}
  else if(w.ph==='arrive'){const fa=1-cl(w.t/2.2,0,1);if(fade)fade.style.opacity=fa*fa;musicGate(1-fa*fa);F.flash=0;if(w.t>5.5)endWarp()}}
function teleport(o,dArr){const dir=_a.copy(H.pos).sub(o.pos);if(dir.lengthSq()<1e-12)dir.set(0,0,1);dir.normalize();
  H.pos.copy(o.pos).addScaledVector(dir,dArr);const to=dir.clone().negate();H.yaw=Math.atan2(-to.x,-to.z);H.pitch=Math.asin(cl(to.y,-1,1));F.roll=0;shipQuat(F.q);F.camQ.copy(F.q);
  F.vel.copy(to).multiplyScalar(C_U*.99);F.thr=0;F.lo.set(0,0,0);F.spin.clear();if(V.ship)V.ship.visible=true}

// ---------- кайҳоннавард ----------
function evaUpdate(dt,camera,hooks,best,bd){const e=F.eva,ship=V.ship,astro=V.astro;ship.visible=true;astro.visible=true;
  const o=e.gnd,P=e.p;let up;
  const dYaw=H.yaw-e.lastYaw;e.lastYaw=H.yaw;
  // ҳолати нигоҳ
  if(o){up=upAt(o,P)}else up=(best&&bd<best.R*4)?upAt(best,P):AY.clone();
  e.hd.addScaledVector(up,-e.hd.dot(up));if(e.hd.lengthSq()<1e-8)e.hd.set(1,0,0).addScaledVector(up,-up.x);e.hd.normalize();
  if(dYaw)e.hd.applyAxisAngle(up,dYaw);
  const mz=(keys.w?1:0)-(keys.s?1:0)+joy.y,mx=(keys.d?1:0)-(keys.a?1:0)+joy.x,my=(keys.e?1:0)-(keys.q?1:0);
  const right=new V3().crossVectors(e.hd,up).normalize();
  const mv=new V3().addScaledVector(e.hd,mz).addScaledVector(right,mx);const ml=Math.min(1,mv.length());if(mv.lengthSq()>1e-6)mv.normalize();
  let speedMS=0;
  if(o){ // замин: вазн + қадам
    const g=gOf(o),gh=(o===F.geoO?F.geoH:0)*M;let alt=P.distanceTo(o.pos)-o.R-gh;
    const water=F.water&&o.id==='earth',tt=performance.now()/1000,floor=water?-.55*M+Math.sin(tt*1.4)*.05*M:0;e.water=water;
    const run=!water&&(keys.Shift||ml>.88),sp=(water?1.4:run?5.2:2.1)*ml;e.sp=sp;
    // ҳаракати уфуқӣ
    P.addScaledVector(mv,sp*M*dt);
    // амудӣ
    if(keys[' ']&&e.grounded&&!water)jump();
    e.vu-=g*M*dt;alt+=e.vu*dt;if(alt<=floor){alt=floor;if(e.vu<0)e.vu=0;e.grounded=true}else e.grounded=alt<floor+.02*M;
    _a.copy(P).sub(o.pos).normalize();P.copy(o.pos).addScaledVector(_a,o.R+gh+alt);speedMS=sp;
    if(mv.lengthSq()>1e-6)e.face.lerp(mv,1-Math.exp(-dt*9)).normalize();
  }else{ // бе вазнӣ: аз китфи рокет-чанта
    const boost=keys.Shift?9:1,tgt=_a.set(0,0,0).addScaledVector(mv,ml).addScaledVector(up,my).multiplyScalar(6*boost*M);
    if(tgt.lengthSq()>0)e.v.lerp(tgt,1-Math.exp(-dt*2.6));else e.v.multiplyScalar(Math.exp(-dt*.25));
    // вазн дар наздикии сайёра (<200 км)
    if(best&&best.d&&landable(best)&&bd<.2){const dd=_b.copy(P).sub(best.pos).normalize();if(tgt.lengthSq()===0)e.v.addScaledVector(dd,-gOf(best)*M*dt)}
    P.addScaledVector(e.v,dt);speedMS=e.v.length()/M;e.sp=Math.min(speedMS,3);
    if(mv.lengthSq()>1e-6)e.face.lerp(mv,1-Math.exp(-dt*5)).normalize();else e.face.lerp(e.hd,1-Math.exp(-dt*2)).normalize();
    // барои сайёраҳо: бархӯрд ва «нишастан»
    if(best&&solid(best)){const dv=_b.copy(P).sub(best.pos),l=dv.length();if(l<=best.R+(best===F.geoO?F.geoH*M:0)+.05*M){if(landable(best)){e.gnd=best;F.spin.set(best.id,{q:spinQ(best,new Q())});e.vu=0;e.v.set(0,0,0);e.grounded=true;toast(L(UIX.footDown)+' · '+L(best.d.n))}else{P.copy(best.pos).addScaledVector(dv.normalize(),best.R+.05*M);e.v.set(0,0,0)}}}
  }
  // гардиши кайҳоннавард (рӯй ба самти ҳаракат)
  const fc=e.face.clone().addScaledVector(up,-e.face.dot(up));if(fc.lengthSq()<1e-8)fc.copy(e.hd);fc.normalize();
  const rE=new V3().crossVectors(fc,up).normalize(),bk=fc.clone().negate();
  const zg=!o,lean=zg?cl(speedMS/12,0,.5):0;
  basis(rE,up,bk,astro.quaternion);
  if(zg){// ҳамвор шудан ба самти ҳаракат
    const tiltQ=new Q().setFromAxisAngle(new V3(1,0,0),-1.0*cl(speedMS/6,0,1)*Math.min(1,mv.length()>0?1:0));astro.quaternion.multiply(tiltQ)}
  const wat=!!(o&&e.water),airb=o&&!e.grounded&&!wat;
  e.ph+=wat?dt*(1.2+speedMS*2.2):dt*speedMS*2.7;
  poseAstro(performance.now()/1000,{mode:zg?'zg':wat?'swim':airb?'air':'walk',sp:o?(wat?e.sp/1.4:e.sp/2.1):0,ph:e.ph,vy:e.vu,lean});
  // камера
  const pitch=cl(H.pitch,-1.0,1.35);H.pitch=pitch;const R=F.camR;
  const cp=Math.cos(pitch),sp=Math.sin(pitch);
  _a.copy(P).addScaledVector(up,1.5*M).addScaledVector(e.hd,-cp*R*M).addScaledVector(up,sp*R*M);
  if(o){ // зери замин нарав
    const rel=_b.copy(_a).sub(o.pos);const l=rel.length();const gh2=(o===F.geoO?F.geoH:0)*M;if(l<o.R+gh2+.4*M)_a.copy(o.pos).addScaledVector(rel.normalize(),o.R+gh2+.4*M)}
  camera.position.copy(_a);camera.up.copy(up);camera.lookAt(_c.copy(P).addScaledVector(up,1.2*M));
  F.speedKms=speedMS/1000;F.alt=o?P.distanceTo(o.pos)-o.R:(best?bd:1e30);
  if(F.landed){const su=upAt(F.landed,H.pos).clone();F.hd.addScaledVector(su,-F.hd.dot(su)).normalize();basis(new V3().crossVectors(F.hd,su).normalize(),su,F.hd.clone().negate(),F.q)}
  ship.quaternion.copy(F.q);ship.scale.set(1,1,1);F.shipOff=new V3();
  shipFx(performance.now()/1000,0,0);
  bigNear(best,bd);if(best)hooks&&hooks.near(best,bd)}

// ---------- мавҷудияти саҳнаи hero (ҳар кадр пеш аз кашидан) ----------
const wpEl={};
export function heroPass(camera){
  heroCam.aspect=camera.aspect;heroCam.quaternion.copy(camera.quaternion);heroCam.position.set(0,0,0);heroCam.updateMatrixWorld();heroCam.matrixWorldInverse.copy(heroCam.matrixWorld).invert();
  if(!V.ready)return;
  const sun=B.sun,cp=camera.position;
  // ҷойгоҳи киштӣ
  if(F.form==='ship')V.ship.position.copy(F.camRel).multiplyScalar(-KH);else V.ship.position.copy(H.pos).sub(cp).multiplyScalar(KH);if(F.shipOff)V.ship.position.add(F.shipOff);
  if(F.form==='eva'){V.astro.position.copy(F.eva.p).sub(cp).multiplyScalar(KH)}
  // нур: Офтоб
  const ref=F.form==='eva'?F.eva.p:H.pos,sd=new V3().copy(sun.pos).sub(ref).normalize();heroSun.position.copy(sd).multiplyScalar(10);
  // саҳни замин ва осмон
  const e=F.eva,altM=F.alt/M;let o=null;
  if(F.form==='eva')o=e.gnd||(F.nearest&&landable(F.nearest)&&altM<2e5?F.nearest:null);
  else o=F.landed||(F.nearest&&landable(F.nearest)&&altM<2e5?F.nearest:null);
  if(o&&altM<2e5){
    const P=F.form==='eva'?e.p:H.pos,up=new V3().copy(P).sub(o.pos).normalize(),gp=new V3().copy(o.pos).addScaledVector(up,o.R);
    const fwd=F.form==='eva'?e.hd.clone():(F.landed?F.hd.clone():fwdOf(F.q,new V3()));
    updateSurface(o,up,fwd,gp,cp,spinQ(o,new Q()),sd,Math.max(0,altM),KH,F.water);
    const A=atmOf(o.id),day=up.dot(sd);amb.intensity=A?.9+.6*cl(day+.2,0,1):.9;
    updateVeg(o,P,up,spinQ(o,new Q()),cp,KH,Math.max(0,altM),true);
    // абр: аз миён гузаштан — сафедшавӣ (экран), вобаста ба қабати абр ~2800 м
    if(o.id==='earth'&&F.geo){const cv=cloudAt(F.geo.lat,F.geo.lon),dn=Math.max(0,1-Math.abs(altM+(F.geoH||0)-2800)/550)*cl((cv-.12)*3,0,1);F.whiteout=dn*.8}else F.whiteout=0;
  }else{hideSurface();amb.intensity=.9;updateVeg(null,null,null,null,null,KH,0,false);F.whiteout=0}
  // фанарҳо: шаб (Офтоб дар зери уфуқ) → фанари киштӣ / кайҳоннавард
  {let night=0;if(o&&altM<2e5){const up=new V3().copy(F.form==='eva'?e.p:H.pos).sub(o.pos).normalize();night=1-cl((up.dot(sd)+.12)/.2,0,1)}
   const eva=F.form==='eva',on=night>.02,Ls=lampS,La=lampA;if(Ls){Ls.visible=on&&!eva;La.visible=on&&eva;Ls.intensity=night*5200;La.intensity=night*900;
    if(on){const src=eva?V.astro:V.ship,lp=eva?La:Ls;src.updateMatrixWorld(true);const p=new V3().copy(lp.position).applyMatrix4(src.matrixWorld),d=new V3().subVectors(lp.target.getWorldPosition(new V3()),p).normalize();setLamp(p,d,night)}else setLamp(new V3(),new V3(0,0,-1),0)}}
  // хатҳои суръат
  updateLines(camera)}
// ---------- хатҳои суръат ----------
let lines,seed,LN=70;
function updateLines(camera){if(!lines){const lp=new Float32Array(LN*6),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(lp,3));seed=[];for(let i=0;i<LN;i++){const a=Math.random()*6.2832,r=1.8+Math.random()*9;seed.push([Math.cos(a)*r,Math.sin(a)*r,Math.random()])}
    lines=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xcfe4ff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));lines.frustumCulled=false;heroCam.add(lines)}
  const v=F.form==='ship'?(F.spN||0):0,t=performance.now()/1000;lines.visible=v>.1;if(!lines.visible)return;lines.material.opacity=.55*cl((v-.1)*2.2,0,1);
  const lp=lines.geometry.attributes.position.array,len=2+90*v*v;for(let i=0;i<LN;i++){const z=-4-((seed[i][2]*60+t*(14+v*220))%60);lp[i*6]=seed[i][0];lp[i*6+1]=seed[i][1];lp[i*6+2]=z;lp[i*6+3]=seed[i][0];lp[i*6+4]=seed[i][1];lp[i*6+5]=z-len}
  lines.geometry.attributes.position.needsUpdate=true}

// ---------- матнҳои HUD ----------
export const UIX={
  evaOut:'Кайҳоннавард баромад|Kosmonavt chiqdi|Космонавт вышел',evaIn:'Бозгашт ба киштӣ|Kemaga qaytildi|Вернулись на корабль',farShip:'Киштӣ дур аст — наздиктар равед|Kema uzoqda — yaqinroq boring|Корабль далеко — подойдите ближе',
  wpSet:'нишона гузошта шуд|nishon qo\'yildi|метка поставлена',alreadyNear:'Шумо аллакай наздик ҳастед|Siz allaqachon yaqinsiz|Вы уже рядом',landed:'Нишастем|Qo\'ndik|Посадка',takeoff:'Парвоз!|Uchish!|Взлёт!',
  landFirst:'Аввал ба замин нишинед|Avval yerga qo\'nib oling|Сначала посадите корабль',autoland:'Фуруди худкор…|Avto-qo\'nish…|Автопосадка…',loading:'Киштӣ бор мешавад…|Kema yuklanmoqda…|Корабль загружается…',noLand:'Дар ин ҷисм нишастан мумкин нест|Bu jismga qo\'nib bo\'lmaydi|Здесь посадка невозможна',footDown:'Пойи замин|Yerga tushdi|Ступил на поверхность',
  bExit:'Баромадан|Chiqish|Выйти',bBoard:'Ба киштӣ|Kemaga|В корабль',bWarp:'Телепорт|Teleport|Телепорт',bAim:'Ба нишона|Nishonga|К метке',bJump:'Ҷаҳидан|Sakrash|Прыжок',bWpX:'Нишонаро бекор|Nishonni bekor|Снять метку',
  chg:'Заряд…|Zaryad…|Зарядка…',thr:'Газ|Gaz|Тяга',spd:'км/с|km/s|км/с',brake:'Тормози худкор|Avto-tormoz|Автоторможение',hintShip:'W/S — газ · A/D — гардиш · Кашед — самт · G — баромадан|W/S — gaz · A/D — burilish · Suring — yo\'nalish · G — chiqish|W/S — тяга · A/D — поворот · Тяните — курс · G — выйти',
  hintEva:'WASD — қадам · Space — ҷаҳидан · Shift — давидан · G — ба киштӣ|WASD — yurish · Space — sakrash · Shift — yugurish · G — kemaga|WASD — шаг · Space — прыжок · Shift — бег · G — в корабль'};
const fmtD=u=>{const km=u*1000;if(km<1e4)return fmt(km,km<10?1:0)+' '+U('uKm');if(km<1e7)return fmt(km/1e3,km<1e6?0:1)+' '+U('uTkm');if(km<1.5e9)return fmt(km/1e6,0)+' '+U('uMkm');const au=u/149597.87;if(au<6e4)return fmt(au,au<100?1:0)+' '+U('uAu');const ly=u*1000/9.4607e12;return fmt(ly,ly<100?1:0)+' '+U(ly>1e6?'uMLy':'uLy')};
function syncBtn(){const w=$('#wpx');if(w)w.style.display=F.wp?'':'none'}
export function initHUD(){
  const g=id=>document.getElementById(id);
  g('bEva').onclick=toggleEva;g('bWarp').onclick=startWarp;g('bAim').onclick=aim;g('bJump').onclick=jump;g('wpx').onclick=clearWaypoint;
  // слайдери газ
  const th=g('thr');let id=null;const set=e=>{const r=th.getBoundingClientRect();F.thr=cl(1-(e.clientY-r.top)/r.height,0,1)};
  th.addEventListener('pointerdown',e=>{id=e.pointerId;th.setPointerCapture(id);set(e);e.stopPropagation()});th.addEventListener('pointermove',e=>{if(e.pointerId===id)set(e)});
  const end=e=>{if(e.pointerId===id)id=null};th.addEventListener('pointerup',end);th.addEventListener('pointercancel',end);
  g('thrcut').onclick=()=>{F.thr=0};
  wpEl.root=g('wp');wpEl.name=g('wpn');wpEl.dist=g('wpd');wpEl.arr=document.querySelector('#wp .arr');}
let hudN=0,last={};
export function hud(camera){
  if(S.mode!=='fly')return;
  document.getElementById('flash').style.opacity=Math.max(F.flash||0,F.whiteout||0);
  const eva=F.form==='eva',W=F.warp,t=(k,v)=>{if(last[k]!==v){last[k]=v;return true}return false};
  const set=(id,txt)=>{if(t(id,txt))document.getElementById(id).textContent=txt};
  // суръат
  if(eva){set('spv',fmt(F.speedKms*1000,1));set('spu','m/s');set('spc','')}
  else{const k=F.speedKms,c=k/299792.458;set('spv',k>=1e4?fmt(k,0):fmt(k,k<10?2:k<100?1:0));set('spu',L(UIX.spd));set('spc',(c>=.001?fmt(c*100,c<.1?2:1):c>0?'<0,1':'0')+' % c')}
  document.getElementById('thrb').style.height=(F.thr*100).toFixed(1)+'%';
  const tv=F.thr>0?fmt(vKms(F.thr),vKms(F.thr)<10?2:0):'0';set('thrv',tv);
  set('near',(F.nearest?L(F.nearest.d.n):'')+' · '+(F.alt<1e29?fmtD(Math.max(0,F.alt)):''));
  {const b=document.getElementById('brk');b.style.display=F.brake&&!eva?'block':'none';if(F.brake&&!eva)set('brk','⛔ '+L(UIX.brake))}
  // ҷойгиршавӣ: арз/тӯл, макон, вақти маҳаллӣ (аз Офтоб дар осмон)
  {const g=F.geo,o2=F.geoO;let txt='';if(g&&o2){const pp=eva?F.eva.p:H.pos,sd=new V3().copy(B.sun.pos).sub(o2.pos).normalize();let hh=localHours(o2,pp,F.geoQ,sd);if(o2.id==='earth'){const d=new Date(EPOCH_MS+S.t*1000);hh=(((d.getUTCHours()+d.getUTCMinutes()/60+d.getUTCSeconds()/3600+g.lon/15)%24)+24)%24}const hm=Math.floor(hh)+':'+String(Math.floor((hh%1)*60)).padStart(2,'0');
    txt=(g.water||(o2.id==='earth'&&!g.land)?'🌊 ':'📍 ')+fmt(Math.abs(g.lat),1)+'°'+(g.lat>=0?'N':'S')+' '+fmt(Math.abs(g.lon),1)+'°'+(g.lon>=0?'E':'W')+(g.place?' · '+L(g.place):'')+(o2.id==='earth'&&!g.water&&g.land?' · ⛰ '+fmt(Math.max(0,F.geoH),0)+' м':'')+' · 🕒 '+hm;}
   set('geo',txt);document.getElementById('geo').style.display=txt?'block':'none'}
  // тугмаҳо
  const dEva=F.eva.p.distanceTo(H.pos)/M,landedOrSlow=F.form==='ship'&&canExit()&&F.speedKms<5;
  const bE=document.getElementById('bEva');bE.style.display=(!W&&(eva?dEva<25:landedOrSlow))?'':'none';set('bEva',L(eva?UIX.bBoard:UIX.bExit));
  const bW=document.getElementById('bWarp');bW.style.display=(!eva&&F.wp&&!W)?'':'none';set('bWarp','⚡ '+L(UIX.bWarp));
  const bA=document.getElementById('bAim');bA.style.display=(!eva&&F.wp&&!W&&!F.landed)?'':'none';set('bAim','◎ '+L(UIX.bAim));
  const bJ=document.getElementById('bJump');bJ.style.display=(eva&&F.eva.gnd)?'':'none';set('bJump','⤒ '+L(UIX.bJump));
  document.body.dataset.form=eva?'eva':'ship';document.getElementById('thrw').style.display=eva?'none':'';
  // нишонаи роҳ (waypoint)
  const o=F.wp?B[F.wp]:null,w=wpEl.root;
  if(!o){w.style.display='none';return}
  const from=eva?F.eva.p:H.pos,dd=Math.max(0,from.distanceTo(o.pos)-(o.d.type==='region'?0:o.R));
  _a.copy(o.pos).sub(camera.position).applyQuaternion(_q.copy(camera.quaternion).invert());
  const th=Math.tan(camera.fov*Math.PI/360),sx=(_a.x/-_a.z)/(th*camera.aspect),sy=(_a.y/-_a.z)/th,front=_a.z<0;
  const wd=innerWidth,hg=innerHeight;let px,py,edge=false,ang=0;const clampXY=()=>{const por=hg>wd;const l=por?20:250,r=wd-(por?20:90),t=por?150:64,b=hg-(por?120:70);px=Math.max(l,Math.min(r,px));py=Math.max(t,Math.min(b,py))};
  if(front&&Math.abs(sx)<.9&&Math.abs(sy)<.82){px=(sx*.5+.5)*wd;py=(-sy*.5+.5)*hg}
  else{edge=true;let dx=front?sx:-_a.x,dy=front?sy:-_a.y;if(!front){const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l}else{}
    const k=Math.max(Math.abs(dx)/.9,Math.abs(dy)/.82)||1;px=((dx/k)*.5+.5)*wd;py=(-(dy/k)*.5+.5)*hg;ang=Math.atan2(-dy,dx)*180/Math.PI}
  clampXY();w.style.display='block';w.classList.toggle('edge',edge);w.style.transform=`translate(${px|0}px,${py|0}px)`;wpEl.arr.style.transform=`rotate(${ang}deg)`;
  const nm=L(o.d.n);set('wpn',nm);set('wpd',fmtD(dd))}
export {dbgSky} from './surface.js';
export {V};
