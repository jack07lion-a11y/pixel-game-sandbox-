// Камера: инерсия, зум (логарифмӣ), панорама, парвози равон ба ҷисм, парвози қаҳрамон
import * as THREE from 'three';
import {S,B,list,H,AY,keys,joy} from './state.js';
import {scene,placeNow} from './world.js';

export const hooks={selected:()=>{},arrive:()=>{},near:()=>{},changed:()=>{},mode:()=>{}};
const cl=(x,a,b)=>x<a?a:x>b?b:x;
const ease=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
const tmp=new THREE.Vector3(),tmp2=new THREE.Vector3();
export const MAXD=1e23;
import * as flight from './flight.js';
import {musicSwell} from './audio.js';
export {heroScene,skyScene,heroCam,KH,HERO_SCALE} from './flight.js';
export {keys,joy} from './state.js';
export const LV=[1];
export const focusDistFor=o=>{const t=o.d.type;if(o.id==='sun')return o.R*9;if(o.d.fk)return o.R*o.d.fk;if(t==='region')return o.d.dist;
  if(t==='comet')return Math.max(o.R*8,Math.min((o.tailL||0)*.5,1.5e4));return Math.max((o.ringR||o.R)*3.4,o.R*4.2)};
export const minDistFor=o=>o.d.type==='region'?1e5:o.R*1.08+1e-6;

// ---------- фокус ва парвози камера ----------
export function select(o){S.prev=null;S.cardId=o.id;S.hl={id:o.id,t0:performance.now()/1000,dir:o.dir||null};hooks.selected(o)}
export function focus(id,instant){S.prev=null;S.cardId=null;S.hl=null;const o=B[id];if(!o)return;
  if(S.mode==='fly'){flight.setWaypoint(id);S.focus=id;hooks.changed(o);return}
  if(o.hidden)placeNow(o);
  const eff=tmp.copy(S.tgt).add(S.pan),dist1=focusDistFor(o);S.focus=id;S.auto=o.d.type!=='region'&&id!=='sun';S.vyaw=S.vpitch=0;
  if(instant){S.dist=S.distGoal=dist1;S.tgt.copy(o.pos);S.pan.set(0,0,0);S.tw=null;hooks.changed(o);return}
  startCine(o,dist1);S.pan.set(0,0,0);S.distGoal=dist1;hooks.changed(o)}

// ---------- кинематографии гузариш: аввал нигоҳ → чорчӯби сурх → парвоз бо роҳи гирдгардӣ аз назди объектҳои мобайнӣ ----------
const _q0=new THREE.Quaternion(),_qa=new THREE.Quaternion(),_qb=new THREE.Quaternion(),_mm=new THREE.Matrix4(),_up=new THREE.Vector3(0,1,0);
let retEl=null,stkEl=null,stkCtx=null,stkSeed=null;
function startCine(o,dist1){const cam=hooks.camera,p0=cam.position.clone(),dEnd=p0.distanceTo(o.pos);
  let off=p0.clone().sub(o.pos);if(off.lengthSq()<1e-24)off.set(0,.4,1);off.normalize();off.y=cl(off.y,-.5,.5);off.normalize();
  const p1=o.pos.clone().addScaledVector(off,dist1),d=p1.clone().sub(p0),L2=d.lengthSq();let Q=null;
  if(L2>0){let bestScore=1e9,bb=null,bt=0,bperp=0,brv=0,bn=null;
    for(const b of list){if(b===o||b.d.type==='region'||b.d.type==='probe'||b.hidden&&b.d.type==='moon')continue;
      const rv=(b.R*Math.max(b.s||1,1)*1.3+(b.ringR||0)*1.1)||0;if(rv<=0)continue;
      const t=tmp.copy(b.pos).sub(p0).dot(d)/L2;if(t<.02||t>.98)continue;
      const proj=tmp2.copy(p0).addScaledVector(d,t),perpV=proj.clone().sub(b.pos),dp=perpV.length();if(dp>rv*1.7)continue;
      if(p0.distanceTo(b.pos)<rv*1.05)continue;
      const sc=dp/rv;if(sc<bestScore){bestScore=sc;bb=b;bt=t;bperp=dp;brv=rv;bn=dp>1e-12*Math.max(1,rv)?perpV.clone().divideScalar(dp):new THREE.Vector3().crossVectors(d,_up).normalize()}}
    if(bb){const dev=Math.max(brv*2.1-bperp,0),w=Math.max(bt*(1-bt),.06)*2;Q=p0.clone().addScaledVector(d,bt).addScaledVector(bn,dev/w)}}
  const dB=cl(1.15+.19*Math.log10(1+dEnd/dist1),1.15,2.2);
  S.tw={k:'cine',t0:performance.now()/1000,dA:.75,dB,p0,q0:cam.quaternion.clone(),off,Q,d1:dist1,id:o.id};
  if(!retEl){retEl=document.getElementById('reticle');stkEl=document.getElementById('streak');if(stkEl){stkCtx=stkEl.getContext('2d');stkSeed=[];for(let i=0;i<90;i++)stkSeed.push([Math.random()*6.2832,.12+Math.random()*.55,.6+Math.random()*.8])}}}
function cineStop(){if(retEl)retEl.style.display='none';if(stkCtx)stkCtx.clearRect(0,0,stkEl.width,stkEl.height)}
function cineUpdate(dt,camera,now){const tw=S.tw,o=B[tw.id],el=now-tw.t0,p1=tmp2.copy(o.pos).addScaledVector(tw.off,tw.d1);let u2=0;
  if(el<tw.dA){camera.position.copy(tw.p0);_mm.lookAt(tw.p0,o.pos,_up);_qb.setFromRotationMatrix(_mm);camera.quaternion.slerpQuaternions(tw.q0,_qb,ease(el/tw.dA))}
  else{u2=cl((el-tw.dA)/tw.dB,0,1);const e=ease(u2),a=1-e;
    if(tw.Q){camera.position.set(a*a*tw.p0.x+2*a*e*tw.Q.x+e*e*p1.x,a*a*tw.p0.y+2*a*e*tw.Q.y+e*e*p1.y,a*a*tw.p0.z+2*a*e*tw.Q.z+e*e*p1.z)}else camera.position.lerpVectors(tw.p0,p1,e);
    camera.lookAt(o.pos)}
  // чорчӯби сурх + хатҳои нур
  const w=innerWidth,h=innerHeight;
  if(retEl){const v=tmp.copy(o.pos).sub(camera.position),dist=v.length();v.applyQuaternion(_qa.copy(camera.quaternion).invert());const th=Math.tan(camera.fov*Math.PI/360),sx=(v.x/-v.z)/(th*camera.aspect),sy=(v.y/-v.z)/th;
    if(v.z<0&&Math.abs(sx)<1.4&&Math.abs(sy)<1.4){const k=h/(2*th),px=o.R*Math.max(o.s||1,1)/Math.max(dist,1e-12)*k,sz=Math.max(64,Math.min(w*.9,px*2+36));retEl.style.display='block';retEl.style.width=retEl.style.height=sz+'px';retEl.style.transform=`translate(${((sx*.5+.5)*w)|0}px,${((-sy*.5+.5)*h)|0}px) translate(-50%,-50%) scale(${u2>0?1+u2*.25:1})`;retEl.style.opacity=u2>0?String(1-u2):'1';retEl.classList.toggle('blink',u2===0)}else retEl.style.display='none'}
  if(stkCtx){if(stkEl.width!==w||stkEl.height!==h){stkEl.width=w;stkEl.height=h}stkCtx.clearRect(0,0,w,h);
    if(u2>0){const s=Math.pow(Math.sin(Math.PI*u2),1.1),cx=w/2,cy=h/2,R=Math.hypot(cx,cy);stkCtx.lineCap='round';for(const [a,r0,sp] of stkSeed){const r1=R*(r0+.25*s*sp),r2=R*(r0+(.45+.5*s)*sp*s);stkCtx.strokeStyle=`rgba(200,225,255,${(.55*s*sp).toFixed(3)})`;stkCtx.lineWidth=1+2*s*sp;stkCtx.beginPath();stkCtx.moveTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);stkCtx.lineTo(cx+Math.cos(a)*r2,cy+Math.sin(a)*r2);stkCtx.stroke()}}}
  if(u2>=1){const off=tmp.copy(camera.position).sub(o.pos),len=off.length()||1;S.tgt.copy(o.pos);S.pan.set(0,0,0);S.dist=S.distGoal=tw.d1;S.yaw=Math.atan2(off.x,off.z);S.pitch=cl(Math.asin(cl(off.y/len,-1,1)),-1.4,1.4);S.tw=null;cineStop();
    hooks.arrive(o);if(['planet','star','dwarf'].includes(o.d.type))musicSwell();}}
export function overview(){const sun=B.sun;S.noCard=true;S.focus='sun';S.auto=false;if(S.mode==='fly')setMode('look',true);
  const eff=S.tgt.clone().add(S.pan);S.tw={t0:performance.now()/1000,dur:2.6,from:eff,d0:S.dist,d1:2.4e6*1.15*Math.max(1,.9/(innerWidth/innerHeight)),id:'sun'};S.pan.set(0,0,0);S.distGoal=2.4e6*1.15*Math.max(1,.9/(innerWidth/innerHeight));S.pitch=.75;hooks.changed(sun)}
export function zoom(f){S.prev=null;const o=B[S.focus];S.distGoal=cl(S.distGoal*f,minDistFor(o),MAXD);if(S.tw&&S.tw.d1!=null)S.tw.d1=cl(S.tw.d1*f,minDistFor(o),MAXD)}
export function setMode(m,toSun){if(S.mode===m)return;cineStop();const prev=S.mode;S.mode=m;document.body.dataset.mode=m;
  if(m==='fly'){flight.enter(hooks.camera);S.tw=null}
  else{const nb=flight.F.nearest;flight.leave();if(prev==='fly'&&!toSun&&nb){S.focus=nb.id;S.tgt.copy(nb.pos);S.pan.set(0,0,0);S.dist=S.distGoal=Math.max(focusDistFor(nb),flight.F.dN*1.2+nb.R);S.tw=null;S.auto=false}}
  hooks.mode(m)}

// ---------- ҳар кадр ----------
export function updateHeroPass(camera){flight.heroPass(camera)}
export const updateHUD=camera=>flight.hud(camera);
export const initHUD=()=>flight.initHUD();
export const flightApi=flight;
export const startWarp=()=>flight.startWarp();
export const preload=()=>flight.preload();
export const prewarm=r=>flight.prewarm(r);
export function update(dt,camera){
  if(S.mode==='look'){const o=B[S.focus];const now=performance.now()/1000;
    if(S.tw&&S.tw.k==='cine'){cineUpdate(dt,camera,now);return}
    if(S.tw){const tw=S.tw,u=cl((now-tw.t0)/tw.dur,0,1),e=ease(u);S.tgt.copy(tw.from).lerp(B[tw.id].pos,e);S.dist=Math.exp(Math.log(tw.d0)+(Math.log(tw.d1)-Math.log(tw.d0))*e);
      if(S.auto&&S.focus!=='sun')autoAlign(o,dt,3.2);if(u>=1){S.tw=null;S.dist=tw.d1;hooks.arrive(o);if(['planet','star','dwarf'].includes(o.d.type))musicSwell();}}
    else{S.tgt.copy(o.pos);S.dist=Math.exp(Math.log(S.dist)+(Math.log(S.distGoal)-Math.log(S.dist))*(1-Math.exp(-dt*10)));
      if(S.prev){const p=S.prev,u=(now-p.t0)/p.dur;if(dragging||u>=1)S.prev=null;else{const e=ease(u);S.yaw=p.y0+p.tot*e;S.pitch=cl(p.p0+Math.sin(u*Math.PI)*.16,-1.4,1.4);S.vyaw=S.vpitch=0}}
      else if(S.auto&&S.focus!=='sun'&&!dragging&&Math.abs(S.vyaw)<.05)autoAlign(o,dt,1.2);
      if(!S.prev&&!dragging&&Math.abs(S.vyaw)<.05)S.yaw+=.012*dt}
    if(!dragging){S.yaw+=S.vyaw*dt;S.pitch=cl(S.pitch+S.vpitch*dt,-1.5,1.5);const k=Math.exp(-dt*3.2);S.vyaw*=k;S.vpitch*=k}
    const cp=Math.cos(S.pitch),d=S.dist;camera.position.set(S.tgt.x+S.pan.x+Math.sin(S.yaw)*cp*d,S.tgt.y+S.pan.y+Math.sin(S.pitch)*d,S.tgt.z+S.pan.z+Math.cos(S.yaw)*cp*d);
    camera.lookAt(tmp.copy(S.tgt).add(S.pan))}
  else flight.update(dt,camera,hooks)}
function autoAlign(o,dt,rate){const dx=B.sun.pos.x-o.pos.x,dz=B.sun.pos.z-o.pos.z;let dy=Math.atan2(dx,dz)+.35-S.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));const k=1-Math.exp(-dt*rate);S.yaw+=dy*k;S.pitch+=(.32-S.pitch)*k}

// ---------- ворудот: ангушт/муш/клавиатура ----------
let dragging=false;
export function initInput(cv,onTap){
  addEventListener('keydown',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;keys[k]=1;
    if(k==='f')setMode(S.mode==='fly'?'look':'fly');if(k==='Escape'&&S.mode==='fly')setMode('look');
    if(k===' '){if(S.mode==='fly'&&flight.F.form==='eva')flight.jump();else{S.paused=!S.paused;hooks.mode(S.mode)}}
    if(S.mode==='fly'){if(k==='g')flight.toggleEva();if(k==='v')flight.startWarp();if(k==='c')flight.aim()}if(k==='o')overview()});
  addEventListener('keyup',e=>{keys[e.key.length===1?e.key.toLowerCase():e.key]=0});
  for(const ev of['gesturestart','gesturechange','gestureend'])document.addEventListener(ev,e=>e.preventDefault());
  const ptr=new Map();let t0=0,moved=0,last=0,lastTs=0,lastTap={t:0,x:0,y:0},pinch0=0,mid0=null;
  const mid=()=>{const a=[...ptr.values()];return{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}};
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(ptr.size===1){t0=performance.now();moved=0;dragging=true;S.vyaw=S.vpitch=0;S.auto=false}
    if(ptr.size===2){const m=mid();pinch0=m.d;mid0=m;moved=99}});
  cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;const dtp=lastTs?Math.max(4,e.timeStamp-lastTs)/1000:.016;lastTs=e.timeStamp;last=e.timeStamp;
    if(ptr.size>=2){const m=mid();if(S.mode==='look'){if(pinch0>0&&m.d>0)zoom(pinch0/m.d);
        const cam=hooks.camera,sc=S.dist*2*Math.tan(cam.fov*Math.PI/360)/innerHeight,right=tmp.set(1,0,0).applyQuaternion(cam.quaternion),up=tmp2.set(0,1,0).applyQuaternion(cam.quaternion);
        S.pan.addScaledVector(right,-(m.x-mid0.x)*sc).addScaledVector(up,(m.y-mid0.y)*sc)}
      else if(pinch0>0)flight.F.camR=cl(flight.F.camR*pinch0/m.d,1.6,14);
      if(Math.abs(m.d-pinch0)>40&&S.mode!=='look')pinch0=m.d;else pinch0=m.d;mid0=m;return}
    moved+=Math.abs(dx)+Math.abs(dy);
    if(S.mode==='look'){const ay=-dx*.0058,ap=dy*.0058;S.yaw+=ay;S.pitch=cl(S.pitch+ap,-1.5,1.5);S.vyaw=cl(S.vyaw*.5+(ay/dtp)*.5,-9,9);S.vpitch=cl(S.vpitch*.5+(ap/dtp)*.5,-9,9)}
    else{H.yaw+=dx*.005;H.pitch=cl(H.pitch-dy*.005,-1.5,1.5)}});
  const up=e=>{if(!ptr.has(e.pointerId))return;ptr.delete(e.pointerId);
    if(ptr.size===0){dragging=false;if(e.timeStamp-last>120){S.vyaw=S.vpitch=0}lastTs=0;
      if(moved<8&&performance.now()-t0<400){const dbl=performance.now()-lastTap.t<320&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<30;onTap(e.clientX,e.clientY,dbl);lastTap={t:dbl?0:performance.now(),x:e.clientX,y:e.clientY}}}
    else if(ptr.size===1){const r=[...ptr.values()][0];moved=99}};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{e.preventDefault();if(S.mode==='look')zoom(Math.exp(e.deltaY*.0015));else flight.F.camR=cl(flight.F.camR*Math.exp(e.deltaY*.0015),1.6,14)},{passive:false});
  // джойстик
  const j=document.querySelector('#joy'),k=document.querySelector('#joyk');let id=null,c=null;
  const set=(x,y)=>{const R=46,dx=x-c.x,dy=y-c.y,l=Math.hypot(dx,dy)||1,m=Math.min(l,R);k.style.transform=`translate(${dx/l*m}px,${dy/l*m}px)`;joy.x=dx/l*m/R;joy.y=-dy/l*m/R};
  j.addEventListener('pointerdown',e=>{id=e.pointerId;j.setPointerCapture(id);const r=j.getBoundingClientRect();c={x:r.left+r.width/2,y:r.top+r.height/2};set(e.clientX,e.clientY)});
  j.addEventListener('pointermove',e=>{if(e.pointerId===id)set(e.clientX,e.clientY)});
  const end=e=>{if(e.pointerId===id){id=null;joy.x=joy.y=0;k.style.transform='translate(0,0)'}};j.addEventListener('pointerup',end);j.addEventListener('pointercancel',end)}
