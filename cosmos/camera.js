// Камера: инерсия, зум (логарифмӣ), панорама, парвози равон ба ҷисм, парвози қаҳрамон
import * as THREE from 'three';
import {S,B,list,H,AY} from './state.js';
import {scene,placeNow} from './world.js';
import {toon} from './bodies.js';

export const hooks={arrive:()=>{},near:()=>{},changed:()=>{},mode:()=>{}};
export const keys={},joy={x:0,y:0};
const cl=(x,a,b)=>x<a?a:x>b?b:x;
const ease=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
const tmp=new THREE.Vector3(),tmp2=new THREE.Vector3();
export const MAXD=4e10;
export const LV=[.1,.4,1.5,6,25];
export const focusDistFor=o=>{const t=o.d.type;if(o.id==='sun')return o.R*9;if(t==='region')return o.d.dist;
  if(t==='comet')return Math.max(o.R*8,Math.min((o.tailL||0)*.5,1.5e4));return Math.max((o.ringR||o.R)*3.4,o.R*4.2)};
export const minDistFor=o=>o.d.type==='region'?1e5:o.R*1.08+1e-6;

// ---------- фокус ва парвози камера ----------
export function focus(id,instant){const o=B[id];if(!o)return;
  const prevMode=S.mode;if(S.mode==='fly')setMode('look');if(o.hidden)placeNow(o);
  const eff=tmp.copy(S.tgt).add(S.pan),dist1=focusDistFor(o);S.focus=id;S.auto=o.d.type!=='region'&&id!=='sun';S.vyaw=S.vpitch=0;
  if(instant){S.dist=S.distGoal=dist1;S.tgt.copy(o.pos);S.pan.set(0,0,0);S.tw=null;hooks.changed(o);return}
  const dEnd=eff.distanceTo(o.pos),dur=cl(.9+.22*Math.log(1+dEnd/dist1),1,3.6);
  S.tw={t0:performance.now()/1000,dur,from:eff.clone(),d0:S.dist,d1:dist1,id};S.pan.set(0,0,0);S.distGoal=dist1;hooks.changed(o)}
export function overview(){const sun=B.sun;S.focus='sun';S.auto=false;if(S.mode==='fly')setMode('look');
  const eff=S.tgt.clone().add(S.pan);S.tw={t0:performance.now()/1000,dur:2.6,from:eff,d0:S.dist,d1:1.5e7,id:'sun'};S.pan.set(0,0,0);S.distGoal=1.5e7;S.pitch=.62;hooks.changed(sun)}
export function zoom(f){const o=B[S.focus];S.distGoal=cl(S.distGoal*f,minDistFor(o),MAXD);if(S.tw)S.tw.d1=cl(S.tw.d1*f,minDistFor(o),MAXD)}
export function setMode(m){if(S.mode===m)return;S.mode=m;document.body.dataset.mode=m;
  if(m==='fly'){const o=B[S.focus],cam=hooks.camera;H.pos.copy(cam.position);H.vel.set(0,0,0);
    const to=tmp.copy(o.pos).sub(H.pos);H.yaw=Math.atan2(-to.x,-to.z);H.pitch=Math.asin(cl(to.y/(to.length()||1),-1,1));hero.visible=true;H.scale=Math.max(1e-3,to.length()*.03);S.tw=null}
  else hero.visible=false;hooks.mode(m)}

// ---------- ҳар кадр ----------
export function update(dt,camera){
  if(S.mode==='look'){const o=B[S.focus];const now=performance.now()/1000;
    if(S.tw){const tw=S.tw,u=cl((now-tw.t0)/tw.dur,0,1),e=ease(u);S.tgt.copy(tw.from).lerp(B[tw.id].pos,e);S.dist=Math.exp(Math.log(tw.d0)+(Math.log(tw.d1)-Math.log(tw.d0))*e);
      if(S.auto&&S.focus!=='sun')autoAlign(o,dt,3.2);if(u>=1){S.tw=null;S.dist=tw.d1;hooks.arrive(o)}}
    else{S.tgt.copy(o.pos);S.dist=Math.exp(Math.log(S.dist)+(Math.log(S.distGoal)-Math.log(S.dist))*(1-Math.exp(-dt*10)));
      if(S.auto&&S.focus!=='sun'&&!dragging&&Math.abs(S.vyaw)<.05)autoAlign(o,dt,1.2)}
    if(!dragging){S.yaw+=S.vyaw*dt;S.pitch=cl(S.pitch+S.vpitch*dt,-1.5,1.5);const k=Math.exp(-dt*3.2);S.vyaw*=k;S.vpitch*=k}
    const cp=Math.cos(S.pitch),d=S.dist;camera.position.set(S.tgt.x+S.pan.x+Math.sin(S.yaw)*cp*d,S.tgt.y+S.pan.y+Math.sin(S.pitch)*d,S.tgt.z+S.pan.z+Math.cos(S.yaw)*cp*d);
    camera.lookAt(tmp.copy(S.tgt).add(S.pan))}
  else flyUpdate(dt,camera)}
function autoAlign(o,dt,rate){const dx=B.sun.pos.x-o.pos.x,dz=B.sun.pos.z-o.pos.z;let dy=Math.atan2(dx,dz)+.35-S.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));const k=1-Math.exp(-dt*rate);S.yaw+=dy*k;S.pitch+=(.32-S.pitch)*k}

// ---------- парвози қаҳрамон (суръат аз масофа то наздиктарин ҷисм вобаста) ----------
export const hero=new THREE.Group();
function flyUpdate(dt,camera){let best=null,bd=1e30;
  for(const o of list){if(o.d.type==='region'||!o.anchor.visible)continue;const dd=H.pos.distanceTo(o.pos)-o.R;if(dd<bd){bd=dd;best=o}}
  const dN=Math.max(bd,1e-5),hs=cl(dN*.04,2e-4,2e6);H.scale+=(hs-H.scale)*(1-Math.exp(-dt*4));
  const base=Math.max(dN,1e-4)*.9,sp=base*LV[H.lvl]*(keys.Shift?3:1),
    f=new THREE.Vector3(-Math.sin(H.yaw)*Math.cos(H.pitch),Math.sin(H.pitch),-Math.cos(H.yaw)*Math.cos(H.pitch)),r=new THREE.Vector3(Math.cos(H.yaw),0,-Math.sin(H.yaw));
  const mz=(keys.w?1:0)-(keys.s?1:0)+joy.y,mxx=(keys.d?1:0)-(keys.a?1:0)+joy.x,my=(keys.e?1:0)-(keys.q?1:0);
  const want=f.clone().multiplyScalar(mz*sp).addScaledVector(r,mxx*sp).addScaledVector(AY,my*sp);H.vel.lerp(want,1-Math.exp(-dt*5));H.pos.addScaledVector(H.vel,dt);
  // планеты ҳаракаткунанда: қаҳрамон бо ҷисми наздик мерасад (ба он «часпидан» бе тапиш)
  if(best&&bd<best.R*6)H.pos.add(tmp2.copy(best.pos).sub(best.prevPos||best.pos));
  for(const o of list){if(o.d.type==='region'||o.d.type==='probe'||!o.anchor.visible)continue;const dv=tmp.copy(H.pos).sub(o.pos),l=dv.length(),m=o.R*1.003+H.scale*.35;if(l<m){H.pos.copy(o.pos).addScaledVector(dv.normalize(),m);H.vel.multiplyScalar(.6)}}
  hero.position.copy(H.pos);hero.scale.setScalar(H.scale);hero.quaternion.setFromEuler(new THREE.Euler(H.pitch,H.yaw,0,'YXZ'));
  const spd=H.vel.length();hero.userData.cape.rotation.x=.15+Math.min(.9,spd/(sp*1.2+1e-9))*.5+Math.sin(performance.now()/160)*.07;
  camera.position.copy(H.pos).addScaledVector(f,-1.9*H.scale).addScaledVector(AY,.55*H.scale);camera.lookAt(tmp.copy(H.pos).addScaledVector(f,3*H.scale));
  if(best){hooks.near(best,bd)}H.speedKms=spd*1000;H.nearest=best;H.dN=bd}
// ---------- модели қаҳрамон ----------
(function(){const g=new THREE.Group(),gm=toon({vertexColors:false}).gradientMap,m=c=>new THREE.MeshToonMaterial({color:c,gradientMap:gm});
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.11,.22,2,6),m(0x2f6bff));body.rotation.x=Math.PI/2;g.add(body);
  const head=new THREE.Mesh(new THREE.IcosahedronGeometry(.12,1),m(0xffd2a8));head.position.set(0,.02,-.26);g.add(head);
  const helm=new THREE.Mesh(new THREE.IcosahedronGeometry(.16,1),new THREE.MeshToonMaterial({color:0x9fe0ff,gradientMap:gm,transparent:true,opacity:.35}));helm.position.copy(head.position);g.add(helm);
  const bolt=new THREE.Mesh(new THREE.ConeGeometry(.05,.09,3),new THREE.MeshBasicMaterial({color:0xffe14a}));bolt.position.set(0,.115,-.08);g.add(bolt);
  for(const s of[-1,1]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.035,.16,2,5),m(0x2f6bff));arm.position.set(s*.05,0,-.42);arm.rotation.x=Math.PI/2;g.add(arm);
    const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.04,.16,2,5),m(0xffc928));leg.position.set(s*.06,-.02,.3);leg.rotation.x=Math.PI/2;g.add(leg)}
  const cape=new THREE.Mesh(new THREE.PlaneGeometry(.4,.62,3,4),new THREE.MeshToonMaterial({color:0xff3b4e,gradientMap:gm,side:THREE.DoubleSide}));
  const cg=new THREE.Group();cg.position.set(0,.08,-.12);cape.position.set(0,0,.3);cape.rotation.x=Math.PI/2;cg.add(cape);g.add(cg);hero.userData.cape=cg;
  hero.add(g);hero.visible=false;scene.add(hero)})();

// ---------- ворудот: ангушт/муш/клавиатура ----------
let dragging=false;
export function initInput(cv,onTap){
  addEventListener('keydown',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;keys[k]=1;
    if(k==='f')setMode(S.mode==='fly'?'look':'fly');if(k==='Escape'&&S.mode==='fly')setMode('look');if(k===' '){S.paused=!S.paused;hooks.mode(S.mode)}
    if(k==='[')H.lvl=Math.max(0,H.lvl-1);if(k===']')H.lvl=Math.min(LV.length-1,H.lvl+1);if(k==='o')overview()});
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
      else if(pinch0>0)H.lvl=cl(H.lvl+(m.d>pinch0*1.2?1:m.d<pinch0/1.2?-1:0),0,LV.length-1);
      if(Math.abs(m.d-pinch0)>40&&S.mode!=='look')pinch0=m.d;else pinch0=m.d;mid0=m;return}
    moved+=Math.abs(dx)+Math.abs(dy);
    if(S.mode==='look'){const ay=-dx*.0058,ap=dy*.0058;S.yaw+=ay;S.pitch=cl(S.pitch+ap,-1.5,1.5);S.vyaw=cl(S.vyaw*.5+(ay/dtp)*.5,-9,9);S.vpitch=cl(S.vpitch*.5+(ap/dtp)*.5,-9,9)}
    else{H.yaw-=dx*.005;H.pitch=cl(H.pitch-dy*.005,-1.5,1.5)}});
  const up=e=>{if(!ptr.has(e.pointerId))return;ptr.delete(e.pointerId);
    if(ptr.size===0){dragging=false;if(e.timeStamp-last>120){S.vyaw=S.vpitch=0}lastTs=0;
      if(moved<8&&performance.now()-t0<400){const dbl=performance.now()-lastTap.t<320&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<30;onTap(e.clientX,e.clientY,dbl);lastTap={t:dbl?0:performance.now(),x:e.clientX,y:e.clientY}}}
    else if(ptr.size===1){const r=[...ptr.values()][0];moved=99}};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{e.preventDefault();if(S.mode==='look')zoom(Math.exp(e.deltaY*.0015));else H.lvl=cl(H.lvl+(e.deltaY<0?1:-1),0,LV.length-1)},{passive:false});
  // джойстик
  const j=document.querySelector('#joy'),k=document.querySelector('#joyk');let id=null,c=null;
  const set=(x,y)=>{const R=46,dx=x-c.x,dy=y-c.y,l=Math.hypot(dx,dy)||1,m=Math.min(l,R);k.style.transform=`translate(${dx/l*m}px,${dy/l*m}px)`;joy.x=dx/l*m/R;joy.y=-dy/l*m/R};
  j.addEventListener('pointerdown',e=>{id=e.pointerId;j.setPointerCapture(id);const r=j.getBoundingClientRect();c={x:r.left+r.width/2,y:r.top+r.height/2};set(e.clientX,e.clientY)});
  j.addEventListener('pointermove',e=>{if(e.pointerId===id)set(e.clientX,e.clientY)});
  const end=e=>{if(e.pointerId===id){id=null;joy.x=joy.y=0;k.style.transform='translate(0,0)'}};j.addEventListener('pointerup',end);j.addEventListener('pointercancel',end)}
