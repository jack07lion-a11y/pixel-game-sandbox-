// Камера: инерсия, зум (логарифмӣ), панорама, парвози равон ба ҷисм, парвози қаҳрамон
import * as THREE from 'three';
import {S,B,list,H,AY} from './state.js';
import {scene,placeNow} from './world.js';
import {toon,glowTex} from './bodies.js';

export const hooks={arrive:()=>{},near:()=>{},changed:()=>{},mode:()=>{}};
export const keys={},joy={x:0,y:0};
const cl=(x,a,b)=>x<a?a:x>b?b:x;
const ease=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
const tmp=new THREE.Vector3(),tmp2=new THREE.Vector3();
export const MAXD=1e23;
// қаҳрамон бо андозаи ҳақиқӣ: ≈1,9 метр (1 воҳид = 1000 км) — дар саҳнаи алоҳида бо масштаби KH кашида мешавад
export const HERO_SCALE=1.4e-6,KH=1/HERO_SCALE;
export const heroScene=new THREE.Scene(),heroCam=new THREE.PerspectiveCamera(50,1,.02,1e5);heroScene.add(heroCam);heroScene.add(new THREE.AmbientLight(0x9a98d8,1.1));
const heroSun=new THREE.DirectionalLight(0xfff0d0,3.2);heroScene.add(heroSun);
export const LV=[.1,.4,1.5,6,25];
export const focusDistFor=o=>{const t=o.d.type;if(o.id==='sun')return o.R*9;if(o.d.fk)return o.R*o.d.fk;if(t==='region')return o.d.dist;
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
    const to=tmp.copy(o.pos).sub(H.pos);H.yaw=Math.atan2(-to.x,-to.z);H.pitch=Math.asin(cl(to.y/(to.length()||1),-1,1));hero.visible=true;H.scale=HERO_SCALE;S.tw=null}
  else{hero.visible=false;if(heroX.trail)heroX.trail.visible=false;if(heroX.lines)heroX.lines.visible=false}hooks.mode(m)}

// ---------- ҳар кадр ----------
let _lines=false;
export function updateHeroPass(camera){if(!hero.visible)return;heroCam.aspect=camera.aspect;heroCam.quaternion.copy(camera.quaternion);heroCam.position.set(0,0,0);heroCam.updateMatrixWorld();heroCam.matrixWorldInverse.copy(heroCam.matrixWorld).invert();
  hero.position.copy(H.pos).sub(camera.position).multiplyScalar(KH);hero.scale.setScalar(1);hero.updateMatrixWorld(true);heroX.trail.position.copy(hero.position);
  heroSun.position.copy(B.sun.pos).sub(H.pos).normalize().multiplyScalar(10);heroScene.updateMatrixWorld(true)}
export function update(dt,camera){if(!_lines&&heroX.lines){heroCam.add(heroX.lines);_lines=true}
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
  for(const o of list){if(o.d.type==='region'||o.d.nonsolid||!o.anchor.visible)continue;const dd=H.pos.distanceTo(o.pos)-o.R;if(dd<bd){bd=dd;best=o}}
  const dN=Math.max(bd,1e-5);H.scale=HERO_SCALE;
  const base=Math.max(dN,1e-4)*.9,sp=base*LV[H.lvl]*(keys.Shift?3:1),
    f=new THREE.Vector3(-Math.sin(H.yaw)*Math.cos(H.pitch),Math.sin(H.pitch),-Math.cos(H.yaw)*Math.cos(H.pitch)),r=new THREE.Vector3(Math.cos(H.yaw),0,-Math.sin(H.yaw));
  const mz=(keys.w?1:0)-(keys.s?1:0)+joy.y,mxx=(keys.d?1:0)-(keys.a?1:0)+joy.x,my=(keys.e?1:0)-(keys.q?1:0);
  const want=f.clone().multiplyScalar(mz*sp).addScaledVector(r,mxx*sp).addScaledVector(AY,my*sp);H.vel.lerp(want,1-Math.exp(-dt*5));H.pos.addScaledVector(H.vel,dt);
  // планеты ҳаракаткунанда: қаҳрамон бо ҷисми наздик мерасад (ба он «часпидан» бе тапиш)
  if(best&&bd<best.R*6)H.pos.add(tmp2.copy(best.pos).sub(best.prevPos||best.pos));
  for(const o of list){if(o.d.type==='region'||o.d.nonsolid||o.d.type==='probe'||!o.anchor.visible)continue;const dv=tmp.copy(H.pos).sub(o.pos),l=dv.length(),m=o.R+H.scale*3;if(l<m){H.pos.copy(o.pos).addScaledVector(dv.normalize(),m);H.vel.multiplyScalar(.6)}}
  hero.quaternion.setFromEuler(new THREE.Euler(H.pitch,H.yaw,0,'YXZ'));
  const spd=H.vel.length();heroAnim(dt,spd,sp,camera);
  camera.position.copy(H.pos).addScaledVector(f,-4.5*H.scale).addScaledVector(AY,1.1*H.scale);camera.lookAt(tmp.copy(H.pos).addScaledVector(f,5*H.scale));
  if(best){hooks.near(best,bd)}H.speedKms=spd*1000;H.nearest=best;H.dN=bd}
// ---------- модели қаҳрамон (Ҷасурбек): сабки мултфилмӣ, парвози Супермен ----------
const heroX={};
(function(){const gm=toon({vertexColors:false}).gradientMap,M=(c,o={})=>new THREE.MeshToonMaterial(Object.assign({color:c,gradientMap:gm},o));
  const g=new THREE.Group(),add=(m,x,y,z,sx=1,sy=1,sz=1)=>{m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m};
  const cyl=(r1,r2,h,mat,seg=10)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg),mat);m.rotation.x=Math.PI/2;return m};
  const sph=(r,mat,d=2)=>new THREE.Mesh(new THREE.IcosahedronGeometry(r,d),mat);
  const blue=M(0x2a62ff),red=M(0xc81e3a),gold=M(0xffc928),skin=M(0xffcfa6),hair=M(0x2a1a12);
  add(cyl(.115,.085,.42,blue),0,0,.02);                       // тана
  add(cyl(.12,.12,.05,gold,12),0,0,.13);                      // камарбанд
  add(cyl(.085,.07,.12,blue),0,0,-.22);                       // гардан
  add(sph(.085,skin),0,.005,-.31);                             // сар
  const h2=add(sph(.092,hair,1),0,.03,-.29,1,.85,1.05);        // мӯй
  for(const x of[-.032,.032])add(sph(.014,M(0x1b1b2a),1),x,-.012,-.385);   // чашмҳо
  add(new THREE.Mesh(new THREE.IcosahedronGeometry(.135,2),M(0x9fe0ff,{transparent:true,opacity:.22,depthWrite:false})),0,.005,-.31); // кулоҳи шаффоф
  for(const x of[-.13,.13]){const arm=cyl(.032,.028,.34,blue,7);add(arm,x,-.015,-.46);add(sph(.04,red,1),x,-.015,-.65);} // дастҳо (пеш)
  for(const x of[-.04,.04]){add(cyl(.045,.035,.36,blue,8),x,0,.42);add(cyl(.05,.05,.12,gold,8),x,0,.64)}  // пойҳо ва мӯзаҳо
  // дум (плащ): тур бо мавҷи динамикӣ
  const capeG=new THREE.PlaneGeometry(.36,.78,7,12);capeG.rotateX(-Math.PI/2);const base=capeG.attributes.position.array.slice();
  const cape=new THREE.Mesh(capeG,M(0xc81e3a,{side:THREE.DoubleSide}));cape.position.set(0,.06,-.14);g.add(cape);
  // ⚡ дар дум
  const bs=new THREE.Shape();bs.moveTo(.02,.14);bs.lineTo(-.06,.01);bs.lineTo(-.01,.01);bs.lineTo(-.04,-.12);bs.lineTo(.07,.02);bs.lineTo(.02,.02);bs.closePath();
  const bolt=new THREE.Mesh(new THREE.ShapeGeometry(bs),new THREE.MeshBasicMaterial({color:0xffe14a,side:THREE.DoubleSide}));bolt.rotation.x=-Math.PI/2;bolt.position.set(0,.065,.2);g.add(bolt);
  // нури гирдогирд
  const aura=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0x6ab0ff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.55}));aura.scale.set(1.4,1.4,1);aura.position.z=.5;g.add(aura);
  hero.add(g);hero.visible=false;heroScene.add(hero);heroX.g=g;heroX.cape=cape;heroX.base=base;heroX.aura=aura;
  // думи нурӣ (нуқтаҳо бо кӯҳна шудан хира мешаванд)
  const N=90,tp=new Float32Array(N*3),tc=new Float32Array(N*3);const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.BufferAttribute(tp,3));tg.setAttribute('color',new THREE.BufferAttribute(tc,3));
  const trail=new THREE.Points(tg,new THREE.PointsMaterial({size:3.2,sizeAttenuation:false,vertexColors:true,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));trail.frustumCulled=false;heroScene.add(trail);heroX.trail=trail;heroX.hist=new Float64Array(N*3);heroX.N=N;heroX.acc=0;
  // хатҳои суръат (дар назди камера)
  const L=70,lp=new Float32Array(L*6),seed=[];for(let i=0;i<L;i++){const a=Math.random()*6.2832,r=.5+Math.random()*4.5;seed.push([Math.cos(a)*r,Math.sin(a)*r,Math.random()])}
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(lp,3));
  const lines=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0xcfe4ff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));lines.frustumCulled=false;heroX.lines=lines;heroX.seed=seed;heroX.L=L})();
function heroAnim(dt,spd,sp,camera){const t=performance.now()/1000,v=cl(Math.log10(Math.max(spd*1000,1)/5)/6,0,1),amp=.05+.16*v;
  const pa=heroX.cape.geometry.attributes.position,b=heroX.base;
  for(let i=0;i<pa.count;i++){const x=b[i*3],z=b[i*3+2],k=(z+.4)/.78;pa.array[i*3+1]=Math.sin(k*9-t*10)*amp*k+Math.sin(x*14+t*6)*.012*k;pa.array[i*3]=x*(1+.25*k*(1-v*.6));pa.array[i*3+2]=z*(1+v*.35)}
  pa.needsUpdate=true;heroX.g.position.y=Math.sin(t*1.6)*.012;heroX.aura.material.opacity=.08+.3*v;heroX.aura.scale.setScalar(.9+v*1.4);
  // думи нурӣ
  heroX.acc+=dt;const h=heroX.hist,N=heroX.N;if(heroX.acc>.03){heroX.acc=0;h.copyWithin(3,0,(N-1)*3);h[0]=H.pos.x;h[1]=H.pos.y;h[2]=H.pos.z}
  const tp=heroX.trail.geometry.attributes.position.array,tc=heroX.trail.geometry.attributes.color.array;  for(let i=0;i<N;i++){tp[i*3]=(h[i*3]-H.pos.x)*KH;tp[i*3+1]=(h[i*3+1]-H.pos.y)*KH;tp[i*3+2]=(h[i*3+2]-H.pos.z)*KH;const f=(1-i/N)*v;tc[i*3]=f*1;tc[i*3+1]=f*.75;tc[i*3+2]=f*.4+(i/N)*.2*v}
  heroX.trail.geometry.attributes.position.needsUpdate=true;heroX.trail.geometry.attributes.color.needsUpdate=true;heroX.trail.visible=hero.visible&&v>.03;
  // хатҳои суръат
  const lp=heroX.lines.geometry.attributes.position.array,sd=heroX.seed,len=.5+5*v,sc=1;heroX.lines.material.opacity=.4*v*cl((v-.15)*3,0,1);heroX.lines.visible=hero.visible&&v>.15;
  for(let i=0;i<heroX.L;i++){const z=-1.5-((sd[i][2]*30+t*(6+v*40))%30);lp.set([sd[i][0]*sc,sd[i][1]*sc,z*sc,sd[i][0]*sc,sd[i][1]*sc,(z-len)*sc],i*6)}
  heroX.lines.geometry.attributes.position.needsUpdate=true}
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
