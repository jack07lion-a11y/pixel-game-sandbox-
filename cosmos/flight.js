// Парвоз бо киштӣ, баромадан ба кайҳон (кайҳоннавард), нишастан ва қадам задан, нишонаи роҳ (waypoint), телепорт (warp)
import * as THREE from 'three';
import {S,B,list,H,AY,keys,joy} from './state.js';
import {V,loadVehicles,loadAstro,poseAstro,shipFx} from './vehicles.js';
import {glowTex} from './bodies.js';
import {initSurface,updateSurface,hideSurface,atmOf,setLamp,surfaceH,prewarmEarth} from './surface.js';
import {setVegVisible} from './vegetation.js';
import {L,U,fmt} from './i18n.js';
import {musicSwell,musicGate} from './audio.js';
import {sfxCharge,sfxJump,sfxArrive,sfxEngine,sfxThud} from './sfx.js';
import {isLand} from './earthmap.js';
import {E,isWater,cloudAt,demAt} from './earthdata.js';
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
const _ea=new V3(),_eb=new V3(),_a=new V3(),_b=new V3(),_c=new V3(),_sp=new V3(),_ss=new V3(),_q=new Q(),_q2=new Q(),_m=new THREE.Matrix4(),_e=new THREE.Euler(0,0,0,'YXZ');
export const F={form:'ship',thr:0,vel:new V3(),q:new Q(),camQ:new Q(),roll:0,landed:null,hd:new V3(1,0,0),warp:null,wp:null,
  eva:{p:new V3(),v:new V3(),hd:new V3(0,0,-1),face:new V3(0,0,-1),ph:0,gnd:null,sp:0,lastYaw:0,vu:0},spin:new Map(),speedKms:0,dN:0,nearest:null,alt:0,brake:false,camR:6.5,shake:0,aim:0,camRel:new V3(),lo:new V3(),ap:null,cine:null,landedOnce:false,landReq:false,canLand:false,heat:0,camBlend:0,camLast:new V3(),msg:'',msgT:0,flash:0,fade:0};
let loadStarted=false,loadErr=null;
let loadP=null;
export function preload(){if(loadStarted)return loadP;loadStarted=true;loadP=loadVehicles().then(()=>{heroScene.add(V.ship,V.astro);mkLamps();V.ship.visible=V.astro.visible=false;toast0()}).catch(e=>{loadErr=e;console.error(e)});return loadP}
function toast0(){}
let lampS,lampA;
let plasma=null;
function mkPlasma(){const g=new THREE.Group();const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xff8a30,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));sp.position.set(0,0,-9);g.add(sp);
  const geo=new THREE.ConeGeometry(1,1,18,1,true);geo.rotateX(-Math.PI/2);geo.translate(0,0,.5);
  const mk=(col,op)=>{const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));m.position.set(0,0,3);m.frustumCulled=false;g.add(m);return m};
  plasma={g,sp,c1:mk(0xff7a28),c2:mk(0xffe0a0)};V.ship.add(g);g.visible=false}
function mkLamps(){mkPlasma();const mk=(parent,pos,tp)=>{const l=new THREE.SpotLight(0xfff2dc,0,0,.62,.55,1.6);l.position.copy(pos);const t=new THREE.Object3D();t.position.copy(tp);parent.add(l,t);l.target=t;l.visible=false;return l};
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
export {REG,OCN,CNT};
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
export function leave(){{const eo=B.earth;if(eo&&eo.mesh){eo.mesh.visible=true;if(eo.clouds)eo.clouds.visible=true;eo.hideGlobe=false;F.capEarth=false}}musicGate(1);F.cine=null;F.ap=null;sfxEngine(false,.4);document.body.dataset.cine='0';F.flash=0;hideSurface();if(V.ship)V.ship.visible=false;if(V.astro)V.astro.visible=false;$('#fade')&&($('#fade').style.opacity=0);F.warp=null}

export const canExit=()=>H.pos.length()<1e8&&(!!F.landed||!F.nearest||F.dN>F.nearest.R*20);
export function toggleEva(){if(!V.ready||!V.ctl){loadAstro();toast(L(UIX.loading));return}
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
  }else{startReturn()}}   // ба киштӣ бозгаштан: роҳ рафтан (≤3 с) + торикӣ, агар дур бошад
function boardNow(){F.form='ship';F.eva.gnd=null;F.ret=null;if(V.astro)V.astro.scale.setScalar(1);toast(L(UIX.evaIn));if(!F.landed){F.camQ.copy(F.q)}}
export function startReturn(){if(F.form!=='eva'||F.ret||F.warp||!V.ready)return;
  const e=F.eva,o=e.gnd,to=new V3().copy(H.pos).sub(e.p);if(o){const up=upAt(o,e.p);to.addScaledVector(up,-to.dot(up))}
  const D=to.length()/M,T=3,v=cl(D/2.6,2.4,16);F.ret={t:0,ph:'walk',v,T:D>(v*T)?T:99,dist:D}}
function realTime(){if(S.mul!==1||S.paused){S.mul=1;S.paused=false;window.dispatchEvent(new Event('cosmos:time'))}}
export function jump(){const e=F.eva;if(F.form==='eva'&&e.gnd&&e.grounded){e.vu=4.6*M;e.grounded=false}}
export function setWaypoint(id){F.wp=id;const o=B[id];if(o)toast('◎ '+L(o.d.n)+' — '+L(UIX.wpSet));syncBtn()}
export function clearWaypoint(){F.wp=null;if(F.ap)cancelAP();syncBtn()}
export function aim(){if(F.form!=='ship'||!F.wp)return;F.aim=1}

// ---------- телепорт ----------
export function startWarp(){if(F.form!=='ship'||F.warp||!F.wp)return;if(!V.ready){toast(L(UIX.loading));return}const o=B[F.wp];if(!o)return;
  const d=H.pos.distanceTo(o.pos),dArr=Math.max(300,focusDist(o)*1.3);
  if(d<dArr*1.6){toast(L(UIX.alreadyNear));return}
  F.landed=null;F.warp={t:0,ph:'aim',o,dArr};F.aim=1;F.aimK=6}   // аввал ба нишон рӯ мегардем, баъд заряд
function endWarp(){musicGate(1);F.warp=null;F.fade=0;F.flash=0;const f=$('#fade');if(f)f.style.opacity=0;if(V.ship){V.ship.scale.set(1,1,1);V.ship.visible=true}}

// ---------- ҳар кадр ----------
const fwdOf=(q,o)=>o.set(0,0,-1).applyQuaternion(q);
export function update(dt,camera,hooks){
  if(!V.ready){camera.position.copy(H.pos).addScaledVector(AY,40*M);F.camRel.set(0,40*M,0);if(!F.loadToast||F.loadToast<performance.now()-4000){F.loadToast=performance.now();toast(L(UIX.loading))}_m.lookAt(F.camRel,_b.set(0,0,0),AY);camera.quaternion.setFromRotationMatrix(_m);return}
  const ship=V.ship,astro=V.astro;
  // ---- дар чаҳорчӯбаи сайёра (гардиш ва ҳаракати орбиталии он): аввал ҷойивазкунӣ, баъд ҷисми наздик ----
  {const eo=B.earth;if(eo&&eo.mesh){const hide=!!F.capEarth&&S.mode==='fly';if(eo.mesh.visible===hide){eo.mesh.visible=!hide;if(eo.clouds)eo.clouds.visible=!hide;eo.hideGlobe=hide}}}
  if(F.fin>0){F.fin-=dt;const f=$('#fade');if(f)f.style.opacity=Math.max(0,F.fin/.7)}
  F.n=(F.n||0)+1;const pv=F.nearest,pdN=F.dN;
  const cin=F.cine&&F.cine.o,low=pv&&landable(pv)&&pdN<.1;     // <100 км: атмосфера бо сайёра ҳамгардиш мекунад
  const fb=F.landed||F.eva.gnd||cin||(pv&&pdN<pv.R*6?pv:null);
  if(fb){const rot=(fb===F.landed||fb===F.eva.gnd||fb===cin||(fb===pv&&low)),dq=rot?frameDelta(fb):null;
    moveWith(fb,H.pos,rot&&(fb===F.landed||fb===cin||(fb===pv&&low&&F.form==='ship')),dq);if(F.form==='eva')moveWith(fb,F.eva.p,rot&&fb===F.eva.gnd,dq);
    if(rot){F.hd.applyQuaternion(dq);F.eva.hd.applyQuaternion(dq);F.eva.face.applyQuaternion(dq);if(fb===pv&&low&&F.form==='ship'&&!F.landed&&!cin){F.vel.applyQuaternion(dq);const ff=new V3(0,0,-1).applyQuaternion(F.q).applyQuaternion(dq);H.yaw=Math.atan2(-ff.x,-ff.z);H.pitch=Math.asin(cl(ff.y,-1,1))}}}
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
  if(F.aim&&F.wp&&!land){const o=B[F.wp],to=_a.copy(o.pos).sub(H.pos).normalize(),ty=Math.atan2(-to.x,-to.z),tp=Math.asin(cl(to.y,-1,1));let dy=ty-H.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));const k=1-Math.exp(-dt*(F.aimK||3.2));H.yaw+=dy*k;H.pitch+=(tp-H.pitch)*k;if(Math.abs(dy)<.004&&Math.abs(tp-H.pitch)<.004)F.aim=0}
  if((steerX||steerY)&&!W)F.aim=0;
  // ---- суръат ----
  const HOV=25*M,lnd=best&&landable(best),gH=(F.geoO===best?F.geoH:0)*M,ground=best?Math.max(bd-gH,0):1e30;F.alt=best?ground:1e30;
  const A=best&&atmOf(best.id),hm=ground/M;
  let want=vKms(F.thr)/1000;let cap=Math.min(1.6*Math.max(ground-1*M,.5*M),C_U);
  let vAtm=1e9;if(A&&hm<A.h){vAtm=(100+300*Math.pow(hm/A.h,1.6))/1000;cap=Math.min(cap,vAtm)}      // кашиши атмосфера: суръат аз баландӣ вобаста
  F.brake=want>cap*1.02&&!!best;want=Math.min(want,cap);
  if(W&&(W.ph==='charge'||W.ph==='aim')||land)want=0;
  F.canLand=false;
  if(F.cine){}
  else if(land){ // нишастааст: гардиш бо болои сатҳ (ва ҳам шино дар об)
    const o=land,up=upAt(o,H.pos);F.hd.addScaledVector(up,-F.hd.dot(up));if(F.hd.lengthSq()<1e-6)F.hd.set(1,0,0);F.hd.normalize();
    if(steerX)F.hd.applyAxisAngle(up,-steerX*dt*.9);
    const right=_b.crossVectors(F.hd,up).normalize(),tt=performance.now()/1000,bob=F.water?(.35*Math.sin(tt*1.3)+.15*Math.sin(tt*2.3))*M:0;
    H.pos.copy(o.pos).addScaledVector(up,o.R+(o===F.geoO?F.geoH*M:0)+(F.water?1.1:2)*M+bob);basis(right,up,_a.copy(F.hd).negate(),_q);
    if(F.water)_q.multiply(_q2.setFromEuler(_e.set(Math.sin(tt*1.1)*.035,0,Math.sin(tt*.9+1)*.05,'XYZ')));
    F.q.slerp(_q,1-Math.exp(-dt*3));F.vel.set(0,0,0);F.roll=0;F.thr=0}
  else if(W&&W.ph==='arrive'&&W.arr){const a=W.arr,u=cl(W.t/a.T,0,1),r=Math.pow(1-u,3);   // бо суръати азим омада, оҳиста (ease-out) меистад
    H.pos.copy(a.o.pos).addScaledVector(a.dir,a.dArr+a.D0*r);F.vel.copy(a.dir).multiplyScalar(-3*a.D0*(1-u)*(1-u)/a.T);F.roll=0;shipQuat(F.q);if(u>=1)F.vel.set(0,0,0)}
  else if(F.ap&&best&&F.ap.o===best&&!W){apStep(dt,best,steerX,steerY)}
  else{const k=W&&W.ph==='arrive'?1.2:2.4;shipQuat(_q2);const f2=fwdOf(_q2,_a);F.ap=null;
    _c.copy(f2).multiplyScalar(want);F.vel.lerp(_c,1-Math.exp(-dt*k));
    const sp=F.vel.length(),hard=Math.max(3*ground,.5*M);if(sp>hard&&best&&!(W&&W.ph==='arrive'))F.vel.multiplyScalar(hard/sp);
    advance(F.vel,dt);
    // фарши парвоз: дар баландии 25 м аз замин нигоҳ дошта мешавад (ба замин намеафтад, то тугмаи «Нишастан»)
    for(const o of list){if(!solid(o)||o.d.type==='probe')continue;const dv=_b.copy(H.pos).sub(o.pos),l=dv.length(),m=o.R+(landable(o)?HOV:2*M)+(o===F.geoO?F.geoH*M:0);if(l<m){
      H.pos.copy(o.pos).addScaledVector(dv.normalize(),m);const un=dv,vn=F.vel.dot(un);if(vn<0)F.vel.addScaledVector(un,-vn);
      if(!landable(o)){F.vel.multiplyScalar(.5);if(!F.warnT||performance.now()-F.warnT>4000){F.warnT=performance.now();toast(L(UIX.noLand))}}}}
    // наздикии замин: нишастан — аввалин бор худкор; баъд тугма (танҳо «ҳа»)
    if(lnd&&!W&&ground<HOV+3*M&&F.vel.length()<30*M){if(F.landReq||!F.landedOnce)startLandCine(best);else F.canLand=true}
    // самти киштӣ + банк
    {const dyaw=steerX;F.roll+=((-dyaw*.5)-F.roll)*(1-Math.exp(-dt*3));shipQuat(F.q)}}
  if(F.landReq&&!F.cine&&!lnd)F.landReq=false;
  if(F.cine)cineStep(dt,camera);
  // ---- рақамҳо ----
  F.speedKms=F.vel.length()*1000;
  // ---- телепорт ----
  let shipOff=0,stretch=1,scl=1;if(W)warpStep(dt,camera);
  if(W&&F.warp){const w=F.warp;if(w.ph==='jump'){const u=cl(w.t/.5,0,1);shipOff=9000*u*u*u;scl=Math.max(.0005,Math.pow(1-u,2));ship.visible=u<1}else if(w.ph==='black'){shipOff=1e7;ship.visible=false}}   // тез кӯчак шуда ба пеш меравад
  // ---- камера: пайгирӣ аз қафо ----
  const spN=cl(Math.log10(Math.max(F.speedKms,1)/20)/4.3,0,1);
  _q.copy(F.q);_e.set(H.pitch,H.yaw,0,'YXZ');_q2.setFromEuler(_e);   // бе роллу бонк
  if(land)_q2.copy(F.q);
  F.camQ.slerp(_q2,1-Math.exp(-dt*(land?3:5.5)));
  const back=36+12*spN+(W?(W.ph==='charge'?-W.t*.8:0):0),upo=9+2.5*spN;
  _a.set(0,upo,back).applyQuaternion(F.camQ);
  let sh=(F.warp&&F.warp.ph==='charge'?Math.min(1,F.warp.t/3.4)*.35:0)+(F.warp&&F.warp.ph==='jump'?.8:0)+(F.thr>.9?.04:0)+F.heat*.5;if(F.cine)sh=F.shake||0;
  F.shake=sh;
  // ҷойгиршавии камера НИСБАТ ба киштӣ (дақиқ): дар координатаҳои азим (ситораҳо ~1e12) H.pos−camera.position аз даст меравад
  F.camRel.copy(_a).multiplyScalar(M);
  if(sh>0){const t=performance.now()/1000;_b.set(Math.sin(t*61)*sh,Math.sin(t*47+1)*sh,0).applyQuaternion(F.camQ);F.camRel.addScaledVector(_b,M)}
  if(F.camBlend>0&&!F.cine){F.camBlend=Math.max(0,F.camBlend-dt/1.3);const bw=sm01(F.camBlend);F.camRel.lerp(F.camLast,bw)}
  camera.position.copy(H.pos).add(F.camRel);
  if(F.cine){const c=F.cine;camera.up.copy(c.upv);_m.lookAt(F.camRel,c.lookRel,c.upv);camera.quaternion.setFromRotationMatrix(_m)}
  else{_c.set(0,1,0).applyQuaternion(F.camQ);camera.up.copy(_c);_b.set(0,3.4,-40).applyQuaternion(F.camQ).multiplyScalar(M);_m.lookAt(F.camRel,_b,_c);camera.quaternion.setFromRotationMatrix(_m)}
  // ---- ширкат кардани киштӣ дар саҳнаи hero ----
  ship.quaternion.copy(F.q);ship.scale.set(scl,scl,scl*stretch);
  F.shipOff=(F.shipOff||new V3()).set(0,0,-shipOff).applyQuaternion(F.q);
  // плазмаи воридшавӣ ба атмосфера
  {const s=F.speedKms,sc=A&&hm<A.h?Math.min(1,s/3):0,ht=A?Math.min(1,s/Math.max(vAtm*1000,.02))*sc*Math.min(1,Math.max(0,1-hm/A.h)*3):0;F.heat+=(ht-F.heat)*Math.min(1,dt*3);
   if(plasma){const hh=F.heat;plasma.g.visible=hh>.02;if(hh>.02){const t=performance.now()/1000,fl=1+.14*Math.sin(t*40)+.08*Math.sin(t*73);plasma.sp.material.opacity=Math.min(.8,hh*1.0);plasma.sp.scale.setScalar((9+20*hh)*fl);
     plasma.c1.scale.set(2.4+1.6*hh,2.4+1.6*hh,16+38*hh*fl);plasma.c1.material.opacity=.3*hh;plasma.c2.scale.set(1.2+.8*hh,1.2+.8*hh,9+20*hh*fl);plasma.c2.material.opacity=.5*hh}}}
  shipFx(performance.now()/1000,F.cine?F.cine.fl:land?0:Math.max(F.thr,W&&W.ph==='charge'?.7*Math.min(1,W.t/3):0,W&&W.ph==='arrive'?cl(1.05-W.t/3.4,0,1):0),spN+(W?1:0)+(F.cine?.2:0));
  F.spN=spN;
  bigNear(best,bd);if(best)hooks&&hooks.near(best,bd)}


// ---------- автопилот: парвоз бо сатҳи сайёра ба нуқтаи интихобшуда (харита) ----------
const _u=new V3(),_tg=new V3(),_ax=new V3(),_qi=new Q();
const sm01=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
const unitLL=(la,lo,out)=>out.set(Math.cos(la)*Math.sin(lo),Math.sin(la),Math.cos(la)*Math.cos(lo));
export function startAP(latDeg,lonDeg){const o=B.earth;if(F.form!=='ship'||!o||F.landed||F.cine||F.warp)return false;
  const sq=spinQ(o,new Q()),u=new V3().copy(H.pos).sub(o.pos).normalize().applyQuaternion(_qi.copy(sq).invert());
  const la=latDeg*Math.PI/180,lo=lonDeg*Math.PI/180,tg=unitLL(la,lo,new V3()),th=Math.acos(cl(u.dot(tg),-1,1)),Rm=o.R*1e6,d0=th*Rm,A0=Math.max(0,(H.pos.distanceTo(o.pos)-o.R)*1e6-(F.geoH||0));
  const hc=d0>3e5?130e3:cl(d0*.08,40,25e3),vmax=Math.min(C_U,Math.max(d0/22,30)*M);
  F.ap={o,la,lo,d0,A0,hc,vmax,gs:F.geoH||0,t:0};F.thr=cl((Math.log10(Math.max(vmax*1000,1e-3))+3)/(Math.log10(299792.458)+3),0,1);F.landReq=false;
  toast('◎ '+fmt(latDeg,1)+'°, '+fmt(lonDeg,1)+'° — '+L(UIX.apSet));return true}
export function cancelAP(){if(F.ap){F.ap=null;toast(L(UIX.apCancel))}}
function apStep(dt,o,steerX,steerY){const a=F.ap,sq=spinQ(o,new Q()),inv=_qi.copy(sq).invert(),Rm=o.R*1e6;
  if(steerX||steerY||keys.x){cancelAP();return}
  _u.copy(H.pos).sub(o.pos).normalize().applyQuaternion(inv);unitLL(a.la,a.lo,_tg);
  const cs=cl(_u.dot(_tg),-1,1),th=Math.acos(cs),d=th*Rm;                        // масофа дар сатҳ (метр)
  const bw=a.d0>0?cl((a.d0-d)/Math.max(Math.min(a.d0*.45,a.hc*6),1),0,1):1;
  const prof=25+(a.hc-25)*sm01(d/Math.max(a.hc*8,1)),alt=a.A0*(1-sm01(bw))+prof*sm01(bw);   // m
  // суръат: аз газ (ё ба сарбаста), кашиши атмосфера, ва ором шудан дар наздикӣ
  const vUser=F.thr>.003?vKms(F.thr)/1000:a.vmax,hmAlt=alt,Aa=atmOf(o.id);let vAtm=Aa&&hmAlt<Aa.h?(100+300*Math.pow(hmAlt/Aa.h,1.6))/1000:1e9;
  const v=Math.min(vUser,a.vmax*2,Math.max(vAtm,.45*d*M+3*M),C_U);
  const step=Math.min(th,v*dt/(o.R+alt*M));a.dbg={d:Math.round(d),alt:Math.round(alt),v:+(v*1000).toFixed(3),vAtm:+(vAtm*1000).toFixed(3),th};
  if(th>1e-9){_ax.crossVectors(_u,_tg);if(_ax.lengthSq()<1e-18)_ax.set(0,1,0).cross(_u);_ax.normalize();_u.applyAxisAngle(_ax,step)}
  a.gs=(F.geoH||0)>a.gs?(F.geoH||0):a.gs+((F.geoH||0)-a.gs)*Math.min(1,dt*1.4);
  const prev=_a.copy(H.pos);H.pos.copy(o.pos).addScaledVector(_c.copy(_u).applyQuaternion(sq),o.R+(a.gs+alt)*M);
  const dv=_b.copy(H.pos).sub(prev);if(dt>0)F.vel.copy(dv).multiplyScalar(1/dt);
  // самт: ба нуқтаи пешоянда нигоҳ мекунад
  const th2=Math.min(th,Math.max(v*2.5/(o.R),1e-7)),u2=_u.clone();if(th>1e-9){u2.applyAxisAngle(_ax,th2)}
  const look=_c.copy(o.pos).addScaledVector(u2.applyQuaternion(sq),o.R+(a.gs+Math.max(25,alt*.5))*M).sub(H.pos);if(look.lengthSq()>1e-30){look.normalize();H.yaw=Math.atan2(-look.x,-look.z);H.pitch=Math.asin(cl(look.y,-1,1))}
  F.roll+=(0-F.roll)*(1-Math.exp(-dt*3));shipQuat(F.q);
  if(d<40&&Math.abs(alt-25)<8){F.ap=null;F.landReq=true;F.vel.set(0,0,0);startLandCine(o)}}

// ---------- кинематографияи нишастан ва парвоз ----------
const CUR=(arr)=>new THREE.CatmullRomCurve3(arr.map(p=>new V3(p[0],p[1],p[2])),false,'centripetal');
const LAND_KEYS=CUR([[26,15,32],[17,8,-24],[-10,1.8,-19],[-15,3.5,21],[20,6,28]]);
const TAKE_KEYS=CUR([[-14,2.3,16],[12,3.2,-18],[9,15,24],[0,9,36]]);
function startLandCine(o){if(F.cine)return;F.cine={k:'land',o,t:0,dur:8.5,h0:Math.max(2,(H.pos.distanceTo(o.pos)-o.R)*1e6-(o===F.geoO?F.geoH:0)),rel:new V3(),look:new V3()};F.landReq=false;F.ap=null;F.thr=0;F.vel.set(0,0,0);sfxEngine(true,2.2);toast(L(UIX.autoland))}
export function startTake(){if(F.form!=='ship'||!F.landed||F.cine||F.warp)return;const o=F.landed;F.landed=null;
  F.cine={k:'take',o,t:0,dur:7.5,h0:F.water?1.1:2,rel:new V3(),look:new V3()};F.thr=0;sfxEngine(true,3.2);toast(L(UIX.takingOff))}
export function askLand(){if(F.canLand&&!F.cine){F.landReq=true}}
function cineStep(dt,camera){const c=F.cine,o=c.o;c.t+=dt;const u=cl(c.t/c.dur,0,1),up=upAt(o,H.pos),gh=(o===F.geoO?F.geoH:0)*M;
  F.hd.addScaledVector(up,-F.hd.dot(up));if(F.hd.lengthSq()<1e-6)F.hd.set(1,0,0);F.hd.normalize();
  const right=_b.crossVectors(F.hd,up).normalize().clone(),back=F.hd.clone().negate();
  let h,fl;
  if(c.k==='land'){const s=sm01(u*1.04);h=2+(c.h0-2)*(1-s);fl=cl(.55+.4*(1-s)-.0,0,1)*(1-sm01((u-.82)/.18))}
  else{const s=sm01(Math.max(0,(u-.22)/.78));h=c.h0+(25-c.h0)*s;fl=u<.12?u/.12*.35:Math.min(1,.35+(u-.12)*3)*(1-sm01((u-.86)/.14))}
  const bob=F.water&&(c.k==='land'?u>.85:u<.3)?(.35*Math.sin(performance.now()/770)+.15*Math.sin(performance.now()/430))*M:0;
  H.pos.copy(o.pos).addScaledVector(up,o.R+gh+h*M+bob);
  basis(right,up,back,_q);F.q.slerp(_q,1-Math.exp(-dt*4));F.vel.set(0,0,0);F.roll=0;
  const pt=(c.k==='land'?LAND_KEYS:TAKE_KEYS).getPoint(sm01(u*1.0)*.0+u);
  F.camRel.copy(right).multiplyScalar(pt.x*M).addScaledVector(up,Math.max(pt.y,1.6)*M).addScaledVector(back,pt.z*M);
  c.rel.copy(F.camRel);c.fl=fl;
  F.shake=c.k==='take'?.12*Math.sin(Math.PI*cl(u*1.2,0,1)):.05*(1-u);
  c.upv=up.clone();c.lookRel=new V3().copy(up).multiplyScalar(1.6*M);
  if(u>=1){const o2=c.o,k=c.k;F.camLast.copy(F.camRel);F.camBlend=1;F.cine=null;sfxEngine(false,k==='take'?1.6:1.2);
    if(k==='land'){F.landed=o2;F.landedOnce=true;F.landReq=false;F.hd.copy(F.hd);F.spin.set(o2.id,{q:spinQ(o2,new Q()),n:F.n});sfxThud();toast(L(UIX.landed)+' · '+L(o2.d.n));realTime()}
    else{F.landed=null;H.pos.copy(o2.pos).addScaledVector(up,o2.R+gh+25*M);F.vel.set(0,0,0);F.thr=0;const fw=F.hd.clone();H.yaw=Math.atan2(-fw.x,-fw.z);H.pitch=0;shipQuat(F.q);F.camQ.copy(F.q);toast(L(UIX.takeoff))}}}
let swId='';
function bigNear(o,d){if(!o)return;const big=['planet','star','dwarf'].includes(o.d.type)||o.R>1500;if(!big)return;if(swId!==o.id&&d<o.R*5){swId=o.id;musicSwell()}else if(swId===o.id&&d>o.R*25)swId=''}
function warpStep(dt,camera){const w=F.warp;w.t+=dt;const fade=$('#fade'),chg=$('#chg');
  if(w.ph==='aim'){if(!F.aim||w.t>2.2){F.aim=0;F.aimK=0;w.ph='charge';w.t=0;sfxCharge(3.4)}}
  else if(w.ph==='charge'){const u=w.t/3.4;if(chg){chg.style.display='block';chg.firstElementChild.style.width=(u*100|0)+'%'}F.flash=0;
    if(u>=1){w.ph='jump';w.t=0;if(chg)chg.style.display='none';sfxJump()}}
  else if(w.ph==='jump'){F.flash=w.t<.12?w.t/.12:Math.max(0,1-(w.t-.12)/.5);const fa=cl((w.t-.3)/1.5,0,1);if(fade)fade.style.opacity=fa;musicGate(1-fa);
    if(w.t>=1.9){w.ph='black';w.t=0;teleport(w.o,w.dArr)}}
  else if(w.ph==='black'){musicGate(0);if(fade)fade.style.opacity=1;if(w.t>.7){w.ph='arrive';w.t=0;musicSwell();sfxArrive()}}
  else if(w.ph==='arrive'){const fa=1-cl(w.t/1.0,0,1);if(fade)fade.style.opacity=fa*fa;musicGate(1-fa*fa);F.flash=0;if(w.t>4.4)endWarp()}}
function teleport(o,dArr){const dir=_a.copy(H.pos).sub(o.pos);if(dir.lengthSq()<1e-12)dir.set(0,0,1);dir.normalize();
  const D0=dArr*2.2;F.warp.arr={o,dir:dir.clone(),dArr,D0,T:3.4};H.pos.copy(o.pos).addScaledVector(dir,dArr+D0);const to=dir.clone().negate();H.yaw=Math.atan2(-to.x,-to.z);H.pitch=Math.asin(cl(to.y,-1,1));F.roll=0;shipQuat(F.q);F.camQ.copy(F.q);
  F.vel.set(0,0,0);F.thr=0;F.lo.set(0,0,0);F.spin.clear();if(V.ship)V.ship.visible=true}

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
  const mv=new V3().addScaledVector(e.hd,mz).addScaledVector(right,mx);let ml=Math.min(1,mv.length());if(mv.lengthSq()>1e-6)mv.normalize();
  let speedMS=0,retV=0,tgt0=false;
  if(F.ret){const r=F.ret;r.t+=dt;
    const rto=_b.copy(H.pos).sub(P);if(o)rto.addScaledVector(up,-rto.dot(up));const rd=rto.length()/M;r.dist=rd;
    if(r.ph==='walk'){
      if(rd>2.5){rto.normalize();mv.copy(rto);ml=1;retV=r.v;
        const ang=Math.atan2(_c.crossVectors(e.hd,rto).dot(up),e.hd.dot(rto));H.yaw+=ang*(1-Math.exp(-dt*3.5))}
      else{r.ph='board';r.t=0}
      if(r.ph==='walk'&&r.t>r.T){r.ph='fade';r.t=0}
    }
    if(r.ph==='board'){mv.set(0,0,0);ml=0;astro.scale.setScalar(Math.max(.001,1-r.t/.45));if(r.t>=.45)boardNow()}
    else if(r.ph==='fade'){mv.set(0,0,0);ml=0;const f=$('#fade');if(f)f.style.opacity=Math.min(1,r.t/.55);if(r.t>=.6){boardNow();F.fin=.7;return}}
  }
  if(o){ // замин: вазн + қадам
    const g=gOf(o);let gh=(o===F.geoO?F.geoH:0)*M;let alt=P.distanceTo(o.pos)-o.R-gh;
    const water=F.water&&o.id==='earth',tt=performance.now()/1000,floor=water?-.55*M+Math.sin(tt*1.4)*.05*M:0;e.water=water;
    const run=!water&&(keys.Shift||ml>.88),sp=retV?retV:(water?1.4:run?5.2:2.1)*ml;e.sp=Math.min(sp,6.5);
    // ҳаракати уфуқӣ
    P.addScaledVector(mv,sp*M*dt);
    if(o===F.geoO&&o.id==='earth'&&F.geoQ){const nh=surfaceH(o,P,F.geoQ)*M;alt+=gh-nh;gh=nh}   // баландии замин дар ҷои НАВ (то ки «парида» нашавад)
    // амудӣ
    if(keys[' ']&&e.grounded&&!water)jump();
    e.vu-=g*M*dt;if(e.grounded&&e.vu>-.5*M&&alt>0&&alt<.7*M&&!water)alt=0;alt+=e.vu*dt;if(alt<=floor){alt=floor;if(e.vu<0)e.vu=0;e.grounded=true}else e.grounded=alt<floor+.02*M;
    _a.copy(P).sub(o.pos).normalize();P.copy(o.pos).addScaledVector(_a,o.R+gh+alt);speedMS=Math.min(sp,6.5);
    if(mv.lengthSq()>1e-6)e.face.lerp(mv,1-Math.exp(-dt*9)).normalize();
  }else{ // бе вазнӣ: аз китфи рокет-чанта
    const boost=keys.Shift?9:1,tgt=_a.set(0,0,0).addScaledVector(mv,ml).addScaledVector(up,my).multiplyScalar(6*boost*M);tgt0=tgt.lengthSq()>0;
    if(retV)tgt.copy(mv).multiplyScalar(retV*M);if(tgt.lengthSq()>0)e.v.lerp(tgt,1-Math.exp(-dt*(retV?6:2.6)));else e.v.multiplyScalar(Math.exp(-dt*.25));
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
  {const vv=zg?_ea.copy(e.v).multiplyScalar(1/M):_ea.copy(mv).multiplyScalar(speedMS),gk=(o&&gOf(o))||0,eth=o===F.geoO&&o&&o.id==='earth'&&F.geoQ?(l,f)=>surfaceH(o,_eb.copy(P).addScaledVector(fc,f*M).addScaledVector(rE,-l*M),F.geoQ):null;
   const lab=V.lab||{};const pp={mode:zg?'zg':wat?'swim':'ground',vf:vv.dot(fc),vl:-vv.dot(rE),vy:zg?vv.dot(up):e.vu/M,grounded:!!e.grounded&&!airb||wat,g:zg?0:gk,thrust:zg?(tgt0?cl(ml,.3,1):0):0,under:false,groundAt:eth,fatigue:lab.fatigue||0,state:lab.state||null,turnOnly:false,carry:!!lab.carry,crouch:lab.crouch||0};if(lab.p)Object.assign(pp,lab.p);poseAstro(performance.now()/1000,pp,dt)}
  // камера
  const pitch=cl(H.pitch,-1.0,1.35);H.pitch=pitch;const R=F.camR;
  const cp=Math.cos(pitch),sp=Math.sin(pitch);
  _a.copy(P).addScaledVector(up,1.5*M).addScaledVector(e.hd,-cp*R*M).addScaledVector(up,sp*R*M);
  if(o){ // зери замин нарав
    const rel=_b.copy(_a).sub(o.pos);const l=rel.length();const gh2=(o===F.geoO?F.geoH:0)*M;if(l<o.R+gh2+1.3*M)_a.copy(o.pos).addScaledVector(rel.normalize(),o.R+gh2+1.3*M)}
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
  if(F.form==='eva')o=e.gnd||(F.nearest&&landable(F.nearest)&&altM<(F.nearest.id==='earth'&&E.ready?1.5e6:2e5)?F.nearest:null);
  else o=F.landed||(F.nearest&&landable(F.nearest)&&altM<(F.nearest.id==='earth'&&E.ready?1.5e6:2e5)?F.nearest:null);
  const capLim=o&&o.id==='earth'&&E.ready?1.5e6:2e5;
  if(o&&altM<capLim){
    const P=F.form==='eva'?e.p:H.pos,up=new V3().copy(P).sub(o.pos).normalize(),gp=new V3().copy(o.pos).addScaledVector(up,o.R);
    const fwd=F.form==='eva'?e.hd.clone():(F.landed?F.hd.clone():fwdOf(F.q,new V3()));
    updateSurface(o,up,fwd,gp,cp,spinQ(o,new Q()),sd,Math.max(0,altM),KH,F.water);
    const A=atmOf(o.id),day=up.dot(sd);amb.intensity=A?.9+.6*cl(day+.2,0,1):.9;
    updateVeg(o,P,up,spinQ(o,new Q()),cp,KH,Math.max(0,altM),true);F.capEarth=o.id==='earth'&&altM<1.3e6;
    // абр: аз миён гузаштан — сафедшавӣ (экран), вобаста ба қабати абр ~2800 м
    if(o.id==='earth'&&F.geo){const cv=cloudAt(F.geo.lat,F.geo.lon),dn=Math.max(0,1-Math.abs(altM+(F.geoH||0)-2800)/550)*cl((cv-.12)*3,0,1);F.whiteout=dn*.8}else F.whiteout=0;
  }else{hideSurface();amb.intensity=.9;updateVeg(null,null,null,null,null,KH,0,false);F.whiteout=0;F.capEarth=false}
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
  landFirst:'Аввал ба замин нишинед|Avval yerga qo\'nib oling|Сначала посадите корабль',autoland:'Фуруди худкор…|Avto-qo\'nish…|Автопосадка…',loading:'Киштӣ бор мешавад…|Kema yuklanmoqda…|Корабль загружается…',apSet:'автопилот фаъол|avtopilot yoqildi|автопилот включён',apCancel:'Автопилот хомӯш|Avtopilot o\'chdi|Автопилот выключен',takingOff:'Оғози мотор…|Dvigatel yoqilmoqda…|Запуск двигателя…',bLandYes:'Нишастан|Qo\'nish|Посадка',bTake:'Парвоз|Uchish|Взлёт',bMap:'Харита|Xarita|Карта',mapHint:'Нуқтаро ламс кунед — киштӣ худаш меравад|Nuqtani bosing — kema o\'zi uchadi|Коснитесь точки — корабль полетит сам',noLand:'Дар ин ҷисм нишастан мумкин нест|Bu jismga qo\'nib bo\'lmaydi|Здесь посадка невозможна',footDown:'Пойи замин|Yerga tushdi|Ступил на поверхность',
  bExit:'Баромадан|Chiqish|Выйти',bBoard:'Ба киштӣ|Kemaga|В корабль',bBack:'Бозгашт ба киштӣ|Kemaga qaytish|Вернуться на корабль',bWarp:'Телепорт|Teleport|Телепорт',bAim:'Ба нишона|Nishonga|К метке',bJump:'Ҷаҳидан|Sakrash|Прыжок',bWpX:'Нишонаро бекор|Nishonni bekor|Снять метку',
  chg:'Заряд…|Zaryad…|Зарядка…',thr:'Газ|Gaz|Тяга',spd:'км/с|km/s|км/с',brake:'Тормози худкор|Avto-tormoz|Автоторможение',hintShip:'W/S — газ · A/D — гардиш · Кашед — самт · G — баромадан|W/S — gaz · A/D — burilish · Suring — yo\'nalish · G — chiqish|W/S — тяга · A/D — поворот · Тяните — курс · G — выйти',
  hintEva:'WASD — қадам · Space — ҷаҳидан · Shift — давидан · G — ба киштӣ|WASD — yurish · Space — sakrash · Shift — yugurish · G — kemaga|WASD — шаг · Space — прыжок · Shift — бег · G — в корабль'};
const fmtD=u=>{const km=u*1000;if(km<1e4)return fmt(km,km<10?1:0)+' '+U('uKm');if(km<1e7)return fmt(km/1e3,km<1e6?0:1)+' '+U('uTkm');if(km<1.5e9)return fmt(km/1e6,0)+' '+U('uMkm');const au=u/149597.87;if(au<6e4)return fmt(au,au<100?1:0)+' '+U('uAu');const ly=u*1000/9.4607e12;return fmt(ly,ly<100?1:0)+' '+U(ly>1e6?'uMLy':'uLy')};
function syncBtn(){const w=$('#wpx');if(w)w.style.display=F.wp?'':'none'}
export function initHUD(){
  const g=id=>document.getElementById(id);
  g('bEva').onclick=toggleEva;g('bLand').onclick=askLand;g('bTake').onclick=startTake;g('bMap').onclick=()=>window.dispatchEvent(new Event('cosmos:map'));g('bWarp').onclick=startWarp;g('bAim').onclick=aim;g('bJump').onclick=jump;g('wpx').onclick=clearWaypoint;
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
  const bE=document.getElementById('bEva');bE.style.display=(!W&&!F.ret&&(eva?true:landedOrSlow))?'':'none';bE.classList.toggle('far',eva&&dEva>=25);set('bEva',eva?(dEva>=25?'⟲ '+L(UIX.bBack)+' · '+fmtD(dEva/1e6):L(UIX.bBoard)):L(UIX.bExit));
  const bW=document.getElementById('bWarp');bW.style.display=(!eva&&F.wp&&!W)?'':'none';set('bWarp','⚡ '+L(UIX.bWarp));
  const bA=document.getElementById('bAim');bA.style.display=(!eva&&F.wp&&!W&&!F.landed)?'':'none';set('bAim','◎ '+L(UIX.bAim));
  const ground=!!F.landed&&!eva&&!F.cine;
  {const bL=document.getElementById('bLand');bL.style.display=(F.canLand&&!F.cine&&!eva&&!W)?'':'none';set('bLand','⬇ '+L(UIX.bLandYes));
   const bT=document.getElementById('bTake');bT.style.display=(ground&&!W)?'':'none';set('bTake','⬆ '+L(UIX.bTake));
   const nearE=!!(F.nearest&&F.nearest.id==="earth"&&F.alt<3&&E.ready),bM=document.getElementById('bMap');bM.style.display=(nearE&&!eva&&!F.landed&&!F.cine&&!W)?'':'none';
   if(F.ap){const bx=document.getElementById('wpx');bx.style.display='';}
   document.body.dataset.cine=F.cine?'1':'0';document.getElementById('heat').style.opacity=(F.heat*.55).toFixed(2)}
  const bJ=document.getElementById('bJump');bJ.style.display=(eva&&F.eva.gnd)?'':'none';set('bJump','⤒ '+L(UIX.bJump));
  document.body.dataset.form=eva?'eva':'ship';document.getElementById('thrw').style.display=(eva||F.landed||F.cine)?'none':'';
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
export {V,loadAstro};

export function geoName(lat,lon){const o=B.earth;if(!o)return '';const g=geoAt(o,new V3(Math.cos(lat*Math.PI/180)*Math.sin(lon*Math.PI/180),Math.sin(lat*Math.PI/180),Math.cos(lat*Math.PI/180)*Math.cos(lon*Math.PI/180)).multiplyScalar(o.R).add(o.pos),new Q());return(g.water||!g.land?'🌊 ':'')+(g.place?L(g.place):'')}
export function shipLatLon(){const o=B.earth;if(!o)return null;const sq=spinQ(o,new Q()),v=new V3().copy(F.form==='eva'?F.eva.p:H.pos).sub(o.pos).applyQuaternion(sq.clone().invert()).normalize();return{lat:Math.asin(cl(v.y,-1,1))*180/Math.PI,lon:Math.atan2(v.x,v.z)*180/Math.PI}}
export const getPaused=()=>S.paused;

// гарм кардани GPU: киштӣ, кайҳоннавард, чароғак, замин, осмон, растаниҳо — як бор дар вақти сабук
export async function prewarm(renderer){const wait=ms=>new Promise(r=>setTimeout(r,ms));
  for(let i=0;i<80&&!(V.ready&&E.ready);i++)await wait(250);if(!(V.ready&&E.ready))return;await wait(400);
  await prewarmEarth(renderer,heroScene,heroCam,skyScene,(on,st)=>{if(on){const s={sv:V.ship.visible,av:V.astro.visible,ls:lampS.visible,la:lampA.visible,pg:plasma&&plasma.g.visible};V.ship.visible=V.astro.visible=lampS.visible=lampA.visible=true;lampS.intensity=lampA.intensity=1;if(plasma)plasma.g.visible=true;setVegVisible(true);return s}
     else{V.ship.visible=st.sv;V.astro.visible=st.av;lampS.visible=st.ls;lampA.visible=st.la;lampS.intensity=lampA.intensity=0;if(plasma)plasma.g.visible=st.pg;setVegVisible(false)}})}
export {dbgSurf} from './surface.js';
