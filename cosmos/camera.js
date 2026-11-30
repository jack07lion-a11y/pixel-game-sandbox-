// Камера: инерсия, зум (логарифмӣ), панорама, парвози равон ба ҷисм, парвози қаҳрамон
import * as THREE from 'three';
import {S,B,list,H,AY,keys,joy} from './state.js';
import {scene,placeNow} from './world.js';

export const hooks={arrive:()=>{},near:()=>{},changed:()=>{},mode:()=>{}};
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
export function focus(id,instant){S.prev=null;const o=B[id];if(!o)return;
  if(S.mode==='fly'){flight.setWaypoint(id);S.focus=id;hooks.changed(o);return}
  if(o.hidden)placeNow(o);
  const eff=tmp.copy(S.tgt).add(S.pan),dist1=focusDistFor(o);S.focus=id;S.auto=o.d.type!=='region'&&id!=='sun';S.vyaw=S.vpitch=0;
  if(instant){S.dist=S.distGoal=dist1;S.tgt.copy(o.pos);S.pan.set(0,0,0);S.tw=null;hooks.changed(o);return}
  const dEnd=eff.distanceTo(o.pos),dur=cl(.9+.22*Math.log(1+dEnd/dist1),1,3.6);
  S.tw={t0:performance.now()/1000,dur,from:eff.clone(),d0:S.dist,d1:dist1,id};S.pan.set(0,0,0);S.distGoal=dist1;hooks.changed(o)}
export function overview(){const sun=B.sun;S.focus='sun';S.auto=false;if(S.mode==='fly')setMode('look',true);
  const eff=S.tgt.clone().add(S.pan);S.tw={t0:performance.now()/1000,dur:2.6,from:eff,d0:S.dist,d1:1.5e7,id:'sun'};S.pan.set(0,0,0);S.distGoal=1.5e7;S.pitch=.62;hooks.changed(sun)}
export function zoom(f){S.prev=null;const o=B[S.focus];S.distGoal=cl(S.distGoal*f,minDistFor(o),MAXD);if(S.tw)S.tw.d1=cl(S.tw.d1*f,minDistFor(o),MAXD)}
export function setMode(m,toSun){if(S.mode===m)return;const prev=S.mode;S.mode=m;document.body.dataset.mode=m;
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
export function update(dt,camera){
  if(S.mode==='look'){const o=B[S.focus];const now=performance.now()/1000;
    if(S.tw){const tw=S.tw,u=cl((now-tw.t0)/tw.dur,0,1),e=ease(u);S.tgt.copy(tw.from).lerp(B[tw.id].pos,e);S.dist=Math.exp(Math.log(tw.d0)+(Math.log(tw.d1)-Math.log(tw.d0))*e);
      if(S.auto&&S.focus!=='sun')autoAlign(o,dt,3.2);if(u>=1){S.tw=null;S.dist=tw.d1;hooks.arrive(o);if(['planet','star','dwarf'].includes(o.d.type))musicSwell();if(o.d.type!=='region'){S.prev={t0:now,dur:Math.min(9,5+Math.log10(1+o.R)*.5),y0:S.yaw,p0:S.pitch,tot:-Math.PI*2};S.vyaw=S.vpitch=0}}}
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
    else{H.yaw-=dx*.005;H.pitch=cl(H.pitch-dy*.005,-1.5,1.5)}});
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
