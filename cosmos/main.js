import * as THREE from 'three';
import {BODIES} from './data.js';
import {buildBody,SPECS,cloudMesh,glow,glowTex,rayTex,ringMesh,toon,lowPoly,dW,D2R} from './bodies.js';
import {fbm,mx,cl,ss,rng} from './noise.js';
import {L,U,UI,fmt,getLang,setLang,LANG_LIST} from './i18n.js';

const $=s=>document.querySelector(s);
const cv=$('#c'),renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,logarithmicDepthBuffer:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0x05030f);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(50,1,.05,30000);
scene.add(new THREE.AmbientLight(0x8d86c8,1.0));
const sunLight=new THREE.PointLight(0xfff0d0,3.5,0,0);scene.add(sunLight);

// ---------- осмон ----------
(function sky(){
  const g=lowPoly(5,d=>{const n=fbm(d.x*1.6+2,d.y*1.6,d.z*1.6,4),m=ss(.55,.8,n),n2=ss(.6,.85,fbm(d.x*2.4+9,d.y*2.4,d.z*2.4,3));
    let c=mx([.016,.01,.05],[.07,.04,.17],ss(.2,.7,n));c=mx(c,[.2,.07,.28],m*.5);return mx(c,[.05,.16,.3],n2*.45)},null,7);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,depthWrite:false}));m.scale.setScalar(9000);m.renderOrder=-10;scene.add(m);
  const r=rng(42),N=3500,pos=new Float32Array(N*3),col=new Float32Array(N*3);
  for(let i=0;i<N;i++){const z=r()*2-1,t=r()*6.2832,q=Math.sqrt(1-z*z),R=8000;pos.set([q*Math.cos(t)*R,z*R,q*Math.sin(t)*R],i*3);
    const k=.55+r()*.45,h=r(),c=h<.15?[1,.82,.6]:h<.3?[.7,.82,1]:[1,1,1];col.set([c[0]*k,c[1]*k,c[2]*k],i*3)}
  const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.BufferAttribute(pos,3));g2.setAttribute('color',new THREE.BufferAttribute(col,3));
  const p=new THREE.Points(g2,new THREE.PointsMaterial({size:2.2,sizeAttenuation:false,vertexColors:true,depthWrite:false}));p.renderOrder=-9;scene.add(p)})();

// ---------- ҷисмҳо ----------
const B={},list=[];
const AX=new THREE.Vector3(1,0,0),AY=new THREE.Vector3(0,1,0),tmpV=new THREE.Vector3();
const lineMat=(c,o)=>new THREE.LineBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false});
function orb3(inc,Om,x,z){return new THREE.Vector3(x,0,z).applyAxisAngle(AX,inc*D2R).applyAxisAngle(AY,Om*D2R)}
function ellPts(d){const pts=[];for(let i=0;i<=256;i++){const nu=i/256*Math.PI*2,r=d.a*(1-d.e*d.e)/(1+d.e*Math.cos(nu)),R=dW(r);pts.push(orb3(d.inc,d.Om||0,R*Math.cos(nu),R*Math.sin(nu)))}return pts}
for(const d of BODIES){
  const o={d,id:d.id,anchor:new THREE.Group(),tilt:new THREE.Group(),spinG:new THREE.Group(),R:d.R,children:[],pos:new THREE.Vector3()};
  const b=buildBody(d.id);o.mesh=b.mesh;o.spinG.add(b.group);o.spinG.scale.setScalar(d.R);o.tilt.rotation.z=(d.tilt||0)*D2R;o.tilt.add(o.spinG);o.anchor.add(o.tilt);
  if(d.atm){const g=glow(d.atm[0],d.atm[1],d.atm[2],d.atm[3]);g.scale.setScalar(d.R*d.atm[1]);o.anchor.add(g)}
  if(d.clouds){o.clouds=cloudMesh();o.clouds.scale.setScalar(d.R);o.tilt.add(o.clouds)}
  if(d.rings===1){const rm=ringMesh(d.R*1.28,d.R*2.4,t=>{const s=.5+.5*Math.sin(t*90),n=.85+.15*Math.sin(t*37+2);
    let a=0,c=[.82,.74,.58];
    if(t<.14){a=.22;c=[.45,.4,.35]}else if(t<.5){a=.95;c=mx([.93,.86,.7],[.78,.68,.5],(Math.sin(t*55)+1)/2)}else if(t<.57){a=0}else if(t<.8){a=.9;c=[.86,.78,.62]}else if(t<.83){a=.1}else if(t<.9){a=.75;c=[.8,.72,.58]}
    if(t>.2&&t<.5)a*=.8+.2*s;return[c[0]*n,c[1]*n,c[2]*n,a]});o.tilt.add(rm);o.ringR=d.R*2.4}
  if(d.rings===2){const rm=ringMesh(d.R*1.5,d.R*2.1,t=>{const a=(t>.3&&t<.34)||(t>.5&&t<.54)||(t>.7&&t<.76)||(t>.9&&t<.93)?.45:.05;return[.6,.75,.8,a]},48,16);o.tilt.add(rm);o.ringR=d.R*2.1}
  scene.add(o.anchor);B[d.id]=o;list.push(o);
}
const orbitLines=new THREE.Group();scene.add(orbitLines);
for(const o of list){const p=o.d.parent;if(p){o.parent=B[p];B[p].children.push(o);B[p].anchor.add(o.anchor)}}
for(const o of list){const d=o.d;
  if(d.a){const l=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ellPts(d)),lineMat(0x9a8cff,.28));o.orbitLine=l;orbitLines.add(l)}
  else if(d.orb){const pts=[];for(let i=0;i<64;i++){const t=i/64*6.2832;pts.push(orb3(d.inc||0,0,d.orb*Math.cos(t),d.orb*Math.sin(t)))}
    const l=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),lineMat(0xb8a8ff,.22));o.orbitLine=l;o.parent.anchor.add(l)}}
// Офтоб: дурахш
{const s=B.sun,mk=(c,o,sc)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:c,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:o}));sp.scale.setScalar(sc);s.anchor.add(sp);return sp};
 mk(0xffb030,1,78);s.glow2=mk(0xff7a18,.55,150);
 const rs=new THREE.Sprite(new THREE.SpriteMaterial({map:rayTex(14),color:0xffd070,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.5}));rs.scale.setScalar(58);s.anchor.add(rs);s.rays=rs}
// камарбанди астероидҳо
const belt=new THREE.Group();belt.userData.vp=90;scene.add(belt);
{const rr=rng(7),N=2600,im=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),toon({vertexColors:false,color:0xffffff}),N),m=new THREE.Matrix4(),q=new THREE.Quaternion(),s=new THREE.Vector3(),p=new THREE.Vector3(),c=new THREE.Color();
  for(let i=0;i<N;i++){const a=rr()*6.2832,r=53.5+rr()*10.5+(rr()-.5)*2,y=(rr()-.5)*(2.2+Math.pow(rr(),2)*3),sz=.06+Math.pow(rr(),3)*.26;
    p.set(Math.cos(a)*r,y,Math.sin(a)*r);q.setFromEuler(new THREE.Euler(rr()*6,rr()*6,rr()*6));s.set(sz*(.8+rr()*.6),sz*(.7+rr()*.5),sz*(.8+rr()*.6));m.compose(p,q,s);im.setMatrixAt(i,m);
    const k=.3+rr()*.32,t=rr();c.setRGB(k*(t<.3?1:.9),k*(t<.3?.72:.78),k*(t<.3?.55:.74));im.setColorAt(i,c)}
  im.instanceMatrix.needsUpdate=true;belt.add(im)}

// ---------- ҳаракат (Кеплер) ----------
const S={auto:true,t:0,mul:1,mode:'look',focus:'sun',yaw:.7,pitch:.5,dist:520,distGoal:520,tgt:new THREE.Vector3(),lastP:new THREE.Vector3(),lastF:'',paused:false};
function kepler(M,e){let E=M+e*Math.sin(M);for(let i=0;i<6;i++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));return E}
function place(o){const d=o.d;
  if(d.a){const M=d.ph+S.t/d.vp*6.2832,E=kepler(((M%6.2832)+6.2832)%6.2832,d.e),nu=2*Math.atan2(Math.sqrt(1+d.e)*Math.sin(E/2),Math.sqrt(1-d.e)*Math.cos(E/2)),r=d.a*(1-d.e*Math.cos(E)),R=dW(r);
    o.anchor.position.copy(orb3(d.inc,d.Om||0,R*Math.cos(nu),R*Math.sin(nu)))}
  else if(d.orb){const th=(d.retro?-1:1)*(d.ph+S.t/d.vp*6.2832);o.anchor.position.copy(orb3(d.inc||0,0,d.orb*Math.cos(th),d.orb*Math.sin(th)));if(d.tidal)o.spinG.rotation.y=th+1.57}
  if(!d.tidal&&d.spin)o.spinG.rotation.y=S.t/d.spin*6.2832}
function updateWorld(){for(const o of list)place(o);scene.updateMatrixWorld(true);for(const o of list)o.anchor.getWorldPosition(o.pos)}

// ---------- қаҳрамон ва камера ----------
const hero=new THREE.Group();
const H={pos:new THREE.Vector3(0,40,260),yaw:0,pitch:0,vel:new THREE.Vector3(),lvl:2};
const SPD=[2,10,45,220,1100],keys={},joy={x:0,y:0};
const focusDistFor=o=>Math.max((o.ringR||o.R)*3.4,o.R*4.2);
function focus(id,noAnim){const o=B[id];if(!o)return;S.focus=id;S.auto=id!=='sun';S.distGoal=id==='sun'?150:focusDistFor(o);if(S.mode==='fly')setMode('look');if(noAnim){S.dist=S.distGoal;S.tgt.copy(o.pos)}refreshCard();buildMenu();updateLabelsVis()}
function overview(){S.focus='sun';S.auto=false;S.distGoal=560;S.pitch=.62;if(S.mode==='fly')setMode('look');refreshCard();buildMenu();updateLabelsVis()}
function setMode(m){S.mode=m;document.body.dataset.mode=m;
  if(m==='fly'){const o=B[S.focus],dir=camera.position.clone().sub(o.pos).normalize();H.pos.copy(o.pos).addScaledVector(dir,Math.max(S.dist,o.R*3));H.vel.set(0,0,0);
    const to=o.pos.clone().sub(H.pos);H.yaw=Math.atan2(-to.x,-to.z);H.pitch=Math.asin(cl(to.y/to.length(),-1,1));hero.visible=true}
  else hero.visible=false;
  $('#hint').textContent=L(m==='fly'?UI.hintFly:UI.hint);syncUI()}
function updateCamera(dt){
  if(S.mode==='look'){const o=B[S.focus];
    if(S.auto&&S.focus!=='sun'){const dx=B.sun.pos.x-o.pos.x,dz=B.sun.pos.z-o.pos.z;let dy=Math.atan2(dx,dz)+.35-S.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));S.yaw+=dy*(1-Math.exp(-dt*2.2));S.pitch+=(.32-S.pitch)*(1-Math.exp(-dt*2.2))}
    if(S.lastF===S.focus)S.tgt.add(tmpV.copy(o.pos).sub(S.lastP));S.lastF=S.focus;S.lastP.copy(o.pos);S.tgt.lerp(o.pos,1-Math.exp(-dt*7));S.dist+=(S.distGoal-S.dist)*(1-Math.exp(-dt*4.5));
    const cp=Math.cos(S.pitch),d=S.dist;camera.position.set(S.tgt.x+Math.sin(S.yaw)*cp*d,S.tgt.y+Math.sin(S.pitch)*d,S.tgt.z+Math.cos(S.yaw)*cp*d);camera.lookAt(S.tgt)}
  else{const sp=SPD[H.lvl]*(keys.Shift?2.5:1),f=new THREE.Vector3(-Math.sin(H.yaw)*Math.cos(H.pitch),Math.sin(H.pitch),-Math.cos(H.yaw)*Math.cos(H.pitch)),r=new THREE.Vector3(Math.cos(H.yaw),0,-Math.sin(H.yaw));
    const mz=(keys.w?1:0)-(keys.s?1:0)+joy.y,mxx=(keys.d?1:0)-(keys.a?1:0)+joy.x,my=(keys.e?1:0)-(keys.q?1:0);
    const want=f.clone().multiplyScalar(mz*sp).addScaledVector(r,mxx*sp).addScaledVector(AY,my*sp);H.vel.lerp(want,1-Math.exp(-dt*4));H.pos.addScaledVector(H.vel,dt);
    for(const o of list){const dv=tmpV.copy(H.pos).sub(o.pos),l=dv.length(),m=o.R*1.12+.4;if(l<m){H.pos.copy(o.pos).addScaledVector(dv.normalize(),m);H.vel.multiplyScalar(.5)}}
    const spd=H.vel.length();hero.position.copy(H.pos);hero.quaternion.setFromEuler(new THREE.Euler(H.pitch,H.yaw,0,'YXZ'));
    hero.userData.cape.rotation.x=.15+Math.min(.9,spd/(sp*1.2))*.5+Math.sin(performance.now()/160)*.07;
    camera.position.copy(H.pos).addScaledVector(f,-1.9).addScaledVector(AY,.55);camera.lookAt(H.pos.clone().addScaledVector(f,3));
    let best=null,bd=1e9;for(const o of list){const dd=H.pos.distanceTo(o.pos)-o.R;if(dd<bd){bd=dd;best=o}}
    $('#near').textContent=L(best.d.n)+' · '+fmt(Math.max(0,bd),bd<10?1:0)+' u';$('#spd').textContent='×'+(H.lvl+1)+(keys.Shift?'+':'')}
  sunLight.position.copy(B.sun.pos)}
(function buildHero(){const g=new THREE.Group(),gm=toon({vertexColors:false}).gradientMap,m=c=>new THREE.MeshToonMaterial({color:c,gradientMap:gm,flatShading:true});
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.11,.22,2,6),m(0x2f6bff));body.rotation.x=Math.PI/2;g.add(body);
  const head=new THREE.Mesh(new THREE.IcosahedronGeometry(.12,1),m(0xffd2a8));head.position.set(0,.02,-.26);g.add(head);
  const helm=new THREE.Mesh(new THREE.IcosahedronGeometry(.16,1),new THREE.MeshToonMaterial({color:0x9fe0ff,gradientMap:gm,transparent:true,opacity:.35,flatShading:true}));helm.position.copy(head.position);g.add(helm);
  const bolt=new THREE.Mesh(new THREE.ConeGeometry(.05,.09,3),new THREE.MeshBasicMaterial({color:0xffe14a}));bolt.position.set(0,.115,-.08);g.add(bolt);
  for(const s of[-1,1]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.035,.16,2,5),m(0x2f6bff));arm.position.set(s*.05,0,-.42);arm.rotation.x=Math.PI/2;g.add(arm);
    const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.04,.16,2,5),m(0xffc928));leg.position.set(s*.06,-.02,.3);leg.rotation.x=Math.PI/2;g.add(leg)}
  const cape=new THREE.Mesh(new THREE.PlaneGeometry(.4,.62,3,4),new THREE.MeshToonMaterial({color:0xff3b4e,gradientMap:gm,side:THREE.DoubleSide,flatShading:true}));
  const cg=new THREE.Group();cg.position.set(0,.08,-.12);cape.position.set(0,0,.3);cape.rotation.x=Math.PI/2;cg.add(cape);g.add(cg);g.userData.cape=cg;
  hero.add(g);hero.visible=false;scene.add(hero)})();

// ---------- ввод ----------
addEventListener('keydown',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;keys[k]=1;
  if(k==='f')setMode(S.mode==='fly'?'look':'fly');if(k==='Escape'&&S.mode==='fly')setMode('look');if(k===' ')S.paused=!S.paused;
  if(k==='[')H.lvl=Math.max(0,H.lvl-1);if(k===']')H.lvl=Math.min(SPD.length-1,H.lvl+1);if(k==='o')overview()});
addEventListener('keyup',e=>{keys[e.key.length===1?e.key.toLowerCase():e.key]=0});
const ptr=new Map();let drag=null,pinch0=0;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});drag={t:performance.now(),moved:0};
  if(ptr.size===2){const a=[...ptr.values()];pinch0=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}});
cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(ptr.size===2){const a=[...ptr.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(S.mode==='look')zoom(pinch0/d);pinch0=d;if(drag)drag.moved+=99;return}
  if(drag)drag.moved+=Math.abs(dx)+Math.abs(dy);
  S.auto=false;if(S.mode==='look'){S.yaw-=dx*.0065;S.pitch=cl(S.pitch+dy*.0065,-1.45,1.45)}else{H.yaw-=dx*.005;H.pitch=cl(H.pitch-dy*.005,-1.5,1.5)}});
cv.addEventListener('pointerup',e=>{ptr.delete(e.pointerId);if(drag&&drag.moved<8&&performance.now()-drag.t<400&&ptr.size===0)pickAt(e.clientX,e.clientY);if(ptr.size===0)drag=null});
cv.addEventListener('pointercancel',e=>{ptr.delete(e.pointerId);drag=null});
cv.addEventListener('wheel',e=>{e.preventDefault();if(S.mode==='look')zoom(Math.exp(e.deltaY*.0012));else H.lvl=cl(H.lvl+(e.deltaY<0?1:-1),0,SPD.length-1)},{passive:false});
function zoom(f){const o=B[S.focus],mn=o.R*1.5+.5;S.distGoal=cl(S.distGoal*f,mn,S.focus==='sun'?900:Math.max(900,o.R*400))}
const ray=new THREE.Raycaster(),nv=new THREE.Vector2();
function pickAt(x,y){nv.set(x/innerWidth*2-1,-(y/innerHeight)*2+1);ray.setFromCamera(nv,camera);const hit=ray.intersectObjects(list.map(o=>o.mesh),false)[0];if(hit){const o=list.find(o=>o.mesh===hit.object);if(o)focus(o.id)}}
(function(){const j=$('#joy'),k=$('#joyk');let id=null,c=null;
  const set=(x,y)=>{const R=46,dx=x-c.x,dy=y-c.y,l=Math.hypot(dx,dy)||1,m=Math.min(l,R);k.style.transform=`translate(${dx/l*m}px,${dy/l*m}px)`;joy.x=dx/l*m/R;joy.y=-dy/l*m/R};
  j.addEventListener('pointerdown',e=>{id=e.pointerId;j.setPointerCapture(id);const r=j.getBoundingClientRect();c={x:r.left+r.width/2,y:r.top+r.height/2};set(e.clientX,e.clientY)});
  j.addEventListener('pointermove',e=>{if(e.pointerId===id)set(e.clientX,e.clientY)});
  const end=e=>{if(e.pointerId===id){id=null;joy.x=joy.y=0;k.style.transform='translate(0,0)'}};j.addEventListener('pointerup',end);j.addEventListener('pointercancel',end)})();

// ---------- UI ----------
const labels={};
for(const o of list){const el=document.createElement('button');el.className='lb t-'+o.d.type;el.addEventListener('click',()=>focus(o.id));$('#labels').appendChild(el);labels[o.id]=el}
function isVisLabel(o){if(S.mode==='fly')return true;const f=B[S.focus];if(o.d.type!=='moon')return true;return o.parent===f||o===f||(f.parent&&o.parent===f.parent)}
function updateLabelsVis(){for(const o of list)labels[o.id].classList.toggle('on',o.id===S.focus)}
function updateLabels(){const w=innerWidth,h=innerHeight,placed=[];
  const order=list.slice().sort((a,b)=>(b.id===S.focus)-(a.id===S.focus)||(a.d.type==='moon')-(b.d.type==='moon'));
  for(const o of order){const el=labels[o.id];let vis=isVisLabel(o);tmpV.copy(o.pos);tmpV.y+=o.R*1.15+.3;if(tmpV.clone().applyMatrix4(camera.matrixWorldInverse).z>-.1)vis=false;tmpV.project(camera);
    if(tmpV.z>1||tmpV.z<-1||Math.abs(tmpV.x)>1.05||Math.abs(tmpV.y)>1.05)vis=false;
    if(vis){const px=(tmpV.x*.5+.5)*w,py=(-tmpV.y*.5+.5)*h,lw=(el.offsetWidth||60)+4,lh=22;for(const r of placed)if(Math.abs(r[0]-px)<(r[2]+lw)/2&&Math.abs(r[1]-py)<(r[3]+lh)/2){vis=o.id===S.focus;break}
    if(vis){placed.push([px,py,lw,lh]);el.style.transform=`translate(${px}px,${py}px) translate(-50%,-100%)`}}
    el.style.display=vis?'':'none'}}
const fv=(k,v)=>`<div class="row"><span>${L(UI[k])}</span><b>${v}</b></div>`;
function refreshCard(){const o=B[S.focus],d=o.d,f=d.f||{},isMoon=d.type==='moon';
  const T={star:'tStar',planet:'tPlanet',dwarf:'tDwarf',moon:'tMoon',belt:'tBelt',comet:'tComet'}[d.type];let rows='';
  if(f.diam!=null)rows+=fv('fDiam',fmt(f.diam)+' '+U('uKm'));
  if(f.dist!=null)rows+=fv(isMoon?'fDistP':'fDist',f.distU==='tkm'?fmt(f.dist,f.dist<100?1:0)+' '+U('uTkm'):fmt(f.dist,1)+' '+U('uMkm'));
  if(f.day!=null)rows+=fv('fDay',fmt(f.day,f.day<100?1:0)+' '+U('uH')+(d.spin<0?' '+U('retro'):''));
  if(f.year!=null)rows+=fv('fYear',fmt(f.year,f.year<1000&&f.year%1?1:0)+' '+U('uD'));
  if(f.per!=null)rows+=fv('fPer',fmt(f.per,f.per<10?2:1)+' '+U('uD')+(d.retro?' '+U('retro'):''));
  if(f.grav!=null)rows+=fv('fGrav',fmt(f.grav,f.grav<10?2:1)+' '+U('uG'));
  if(f.temp!=null)rows+=fv('fTemp',fmt(f.temp)+' °C');
  if(f.moons!=null)rows+=fv('fMoons',fmt(f.moons));
  if(f.tilt!=null&&!isMoon)rows+=fv('fTilt',fmt(f.tilt,1)+'°');
  $('#card').innerHTML=`<div class="chip">${L(UI[T])}</div><h2>${L(d.n)}</h2><p>${L(d.d)}</p><div class="rows">${rows}</div><button id="goBtn" class="big">🦸 ${U('go')}</button><small>${L(UI.scaleNote)}</small>`;
  $('#goBtn').onclick=()=>setMode('fly')}
function buildMenu(){const dr=$('#list');let h='';
  const add=(o,ind)=>{h+=`<button class="it ${o.id===S.focus?'on':''}" data-id="${o.id}" style="padding-left:${14+ind*16}px">${ind?'↳ ':''}${L(o.d.n)}</button>`;o.children.forEach(c=>add(c,ind+1))};
  h+=`<h4>${L(UI.grpSun)}</h4>`;add(B.sun,0);h+=`<h4>${L(UI.grpPlanets)}</h4>`;list.filter(o=>!o.parent&&o.d.type==='planet').forEach(o=>add(o,0));
  h+=`<h4>${L(UI.grpSmall)}</h4>`;list.filter(o=>!o.parent&&o.d.type==='dwarf').forEach(o=>add(o,0));
  dr.innerHTML=h;dr.querySelectorAll('.it').forEach(b=>b.onclick=()=>{focus(b.dataset.id);$('#drawer').classList.remove('open')})}
const MULS=[0,1,4,16,64,256];
function syncUI(){$('#fly').classList.toggle('on',S.mode==='fly');$('#fly').textContent='🦸 '+(S.mode==='fly'?L(UI.look):L(UI.fly));
  $('#tm').textContent=S.paused||S.mul===0?'⏸':'×'+S.mul;document.querySelectorAll('.lg').forEach(b=>b.classList.toggle('on',b.dataset.l===getLang()))}
function applyLang(){$('#t1').textContent=L(UI.title);$('#t2').textContent=L(UI.sub);$('#menuBtn').textContent='☰ '+L(UI.menu);$('#ov').textContent='🌌 '+L(UI.system);
  $('#hint').textContent=L(S.mode==='fly'?UI.hintFly:UI.hint);refreshCard();buildMenu();syncUI();updateLabelsVis();for(const o of list)labels[o.id].textContent=L(o.d.n)}
$('#langs').innerHTML=LANG_LIST.map(([c,t])=>`<button class="lg" data-l="${c}">${t}</button>`).join('');
document.querySelectorAll('.lg').forEach(b=>b.onclick=()=>{setLang(b.dataset.l);applyLang()});
$('#menuBtn').onclick=()=>$('#drawer').classList.toggle('open');$('#closeD').onclick=()=>$('#drawer').classList.remove('open');
$('#ov').onclick=overview;$('#fly').onclick=()=>setMode(S.mode==='fly'?'look':'fly');
$('#tm').onclick=()=>{let i=MULS.indexOf(S.paused?0:S.mul);i=(i+1)%MULS.length;S.mul=MULS[i];S.paused=S.mul===0;syncUI()};
$('#up').onclick=()=>H.lvl=Math.min(SPD.length-1,H.lvl+1);$('#dn').onclick=()=>H.lvl=Math.max(0,H.lvl-1);
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

// ---------- давр ----------
let last=performance.now(),fpsA=0,fpsN=0,fps=60;
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(!S.paused)S.t+=dt*S.mul;
  updateWorld();for(const o of list)if(o.clouds)o.clouds.rotation.y=S.t*.045;
  belt.rotation.y=S.t/belt.userData.vp*6.2832*.9;B.sun.rays.material.rotation=S.t*.05;B.sun.glow2.scale.setScalar(150+Math.sin(S.t*.8)*6);
  updateCamera(dt);updateLabels();renderer.render(scene,camera);
  fpsA+=dt;fpsN++;if(fpsA>1){fps=fpsN/fpsA;fpsA=0;fpsN=0;$('#fps').textContent=Math.round(fps)+' fps'}
  requestAnimationFrame(frame)}
applyLang();updateWorld();S.tgt.copy(B.sun.pos);focus('sun',true);S.dist=520;S.distGoal=520;
window.COSMOS={S,B,list,focus,overview,setMode,camera,H,setLang:l=>{setLang(l);applyLang()},get fps(){return fps},ready:true};
requestAnimationFrame(frame);
