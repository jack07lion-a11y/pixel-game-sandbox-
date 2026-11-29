import * as THREE from 'three';
import {BODIES} from './data.js';
import {genMoons,AKM,ECC,orbWorld,PARENT,periodDays} from './moons.js';
import {DWARFS,DW_MOONS,ASTEROIDS,COMETS,PROBES,REGIONS} from './small.js';
import {buildBody,buildProbe,SPECS,cloudMesh,glow,glowTex,rayTex,ringMesh,toon,lowPoly,dW,D2R} from './bodies.js';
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
function ellPts(d){const pts=[],w=(d.w||0)*D2R;for(let i=0;i<=256;i++){const nu=i/256*Math.PI*2,r=d.a*(1-d.e*d.e)/(1+d.e*Math.cos(nu)),R=dW(r);pts.push(orb3(d.inc,d.Om||0,R*Math.cos(nu+w),R*Math.sin(nu+w)))}return pts}
// ---- ҳамаи ҷисмҳоро ҷамъ мекунем ----
const RW={};BODIES.forEach(d=>RW[d.id]=d.R);DWARFS.forEach(d=>RW[d.id]=d.R);ASTEROIDS.forEach(d=>RW[d.id]=d.R);
for(const d of BODIES)if(d.type==='moon'&&AKM[d.id]){d.orb=orbWorld(d.parent,RW[d.parent],AKM[d.id]);if(ECC[d.id])d.e=ECC[d.id]}
const ALL=[...BODIES,...genMoons(RW),...DWARFS,...DW_MOONS,...ASTEROIDS,...COMETS,...PROBES,...REGIONS];
const hh=t=>{let h=2166136261;for(const c of t)h=Math.imul(h^c.charCodeAt(0),16777619);return(h>>>0)%628/100};
for(const d of ALL){if(d.ph==null)d.ph=hh(d.id);if(d.a&&!d.vp)d.vp=40*Math.pow(Math.pow(d.a,1.5),.6);d.f=d.f||{};if(d.a&&d.f.dist==null&&d.type!=='probe'){d.f.dist=d.a*149.598;d.f.year=Math.pow(d.a,1.5)*365.25;d.f.ecc=d.e}}
const PARK_SPEC=0;
function mkRegionObj(d){const o={d,id:d.id,anchor:new THREE.Group(),R:0,children:[],pos:new THREE.Vector3(...(d.pos||[0,0,0])),fixed:!d.dyn};scene.add(o.anchor);return o}
for(const d of ALL){
  if(d.type==='region'){const o=mkRegionObj(d);B[d.id]=o;list.push(o);continue}
  const o={d,id:d.id,anchor:new THREE.Group(),tilt:new THREE.Group(),spinG:new THREE.Group(),R:d.R,children:[],pos:new THREE.Vector3()};
  const b=d.type==='probe'?{group:buildProbe(),mesh:null}:buildBody(d.id,d);o.mesh=b.mesh;o.spinG.add(b.group);o.spinG.scale.setScalar(d.R);if(d.type==='probe'){o.mesh=null}o.tilt.rotation.z=(d.tilt||0)*D2R;o.tilt.add(o.spinG);o.anchor.add(o.tilt);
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
for(const o of list){const d=o.d;if(d.type==='region')continue;
  if(d.a){const l=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ellPts(d)),lineMat(d.type==='comet'?0x7fd0ff:d.type==='asteroid'?0xd0b080:0x9a8cff,d.type==='planet'||d.type==='dwarf'?.28:.5));o.orbitLine=l;orbitLines.add(l)}
  else if(d.orb){const pts=[],e=d.e||0;for(let i=0;i<=64;i++){const E=i/64*6.2832;pts.push(orb3(d.inc||0,0,d.orb*(Math.cos(E)-e),d.orb*Math.sqrt(1-e*e)*Math.sin(E)))}
    const l=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),lineMat(0xb8a8ff,.3));o.orbitLine=l;o.parent.anchor.add(l)}}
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

// Троянҳо, Койпер, Оорт, гелиопауза
const trojRot=new THREE.Group();
{const root=new THREE.Group(),mid=new THREE.Group();root.rotation.y=B.jupiter.d.Om*D2R;mid.rotation.x=B.jupiter.d.inc*D2R;root.add(mid);mid.add(trojRot);scene.add(root);
  const rr=rng(11),N=900,im=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),toon({vertexColors:false,color:0xffffff}),N),m=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),p=new THREE.Vector3(),c=new THREE.Color();
  for(let i=0;i<N;i++){const side=i%2?1:-1,a=side*1.047+(rr()-.5)*.9,r=dW(5.203)+(rr()-.5)*5,y=(rr()-.5)*5,z=.07+Math.pow(rr(),3)*.3;p.set(Math.cos(a)*r,y,Math.sin(a)*r);q.setFromEuler(new THREE.Euler(rr()*6,rr()*6,rr()*6));sc.setScalar(z);m.compose(p,q,sc);im.setMatrixAt(i,m);const k=.3+rr()*.3;c.setRGB(k*.9,k*.78,k*.7);im.setColorAt(i,c)}
  trojRot.add(im)}
const kuiper=new THREE.Group();scene.add(kuiper);
{const rr=rng(21),N=3200,im=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),toon({vertexColors:false,color:0xffffff}),N),m=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),p=new THREE.Vector3(),c=new THREE.Color();
  for(let i=0;i<N;i++){const a=rr()*6.2832,r=dW(30+rr()*20+(rr()<.15?rr()*40:0)),y=(rr()-.5)*r*.18*rr(),z=.12+Math.pow(rr(),3)*.8;p.set(Math.cos(a)*r,y,Math.sin(a)*r);q.setFromEuler(new THREE.Euler(rr()*6,rr()*6,rr()*6));sc.setScalar(z);m.compose(p,q,sc);im.setMatrixAt(i,m);const k=.42+rr()*.4,t=rr();c.setRGB(k*(t<.35?1:.8),k*(t<.35?.62:.82),k*(t<.35?.55:.95));im.setColorAt(i,c)}
  kuiper.add(im)}
const oort=new THREE.Group();scene.add(oort);
{const rr=rng(33),N=7000,pos=new Float32Array(N*3);for(let i=0;i<N;i++){const z=rr()*2-1,t=rr()*6.2832,q=Math.sqrt(1-z*z),R=1900+rr()*1000;pos.set([q*Math.cos(t)*R,z*R,q*Math.sin(t)*R],i*3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));oort.add(new THREE.Points(g,new THREE.PointsMaterial({size:2.4,sizeAttenuation:false,color:0xaad8ff,transparent:true,opacity:.75,depthWrite:false})));
  const im=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),toon({vertexColors:false,color:0xcfe8ff}),90),m=new THREE.Matrix4();for(let i=0;i<90;i++){const z=rr()*2-1,t=rr()*6.2832,q=Math.sqrt(1-z*z),R=1900+rr()*1000;m.compose(new THREE.Vector3(q*Math.cos(t)*R,z*R,q*Math.sin(t)*R),new THREE.Quaternion(),new THREE.Vector3(4,4,4).multiplyScalar(.5+rr()*1.4));im.setMatrixAt(i,m)}oort.add(im)}
{const hp=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:0x6aa8ff,wireframe:true,transparent:true,opacity:.09,depthWrite:false}),mesh=new THREE.Mesh(new THREE.IcosahedronGeometry(1,3),m);mesh.scale.set(400,330,420);mesh.position.z=-40;hp.add(mesh);
  const fr=glow(0x5f9bff,1,2.0,.9);fr.scale.set(400,330,420);fr.position.z=-40;hp.add(fr);scene.add(hp)}
// думи комета
const tailMat=c=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color(c)}},
  vertexShader:'varying float t;void main(){t=position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;varying float t;void main(){float a=pow(1.-clamp(t,0.,1.),1.6)*.7;gl_FragColor=vec4(c*a,a);}'});
const tailGeo=(()=>{const g=new THREE.ConeGeometry(1,1,7,1,true);g.translate(0,.5,0);g.rotateX(Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,1-p.getZ(i));return g})();
function tails(){for(const o of list){if(o.d.type!=='comet')continue;if(!o.tail){const g=new THREE.Group();const a=new THREE.Mesh(tailGeo,tailMat(0x6fd0ff)),b=new THREE.Mesh(tailGeo,tailMat(0xffd890));g.add(a);g.add(b);o.tail=g;o.tailA=a;o.tailB=b;
    const cm=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xbfe8ff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));g.add(cm);o.coma=cm;scene.add(g)}
  const dir=tmpV.copy(o.pos).sub(B.sun.pos),dist=dir.length();dir.normalize();const r=o.rAU||5,Lg=r>5?0:Math.min(26,16/Math.pow(Math.max(r,.3),1.25)),L=Math.max(.001,Lg);
  o.tailL=Lg;o.tail.visible=Lg>.4;o.tail.position.copy(o.pos);o.tail.quaternion.setFromUnitVectors(Z_AX,dir);o.tailA.scale.set(L*.06,L*.06,L);o.tailB.scale.set(L*.12,L*.12,L*.7);o.tailB.rotation.x=.12;o.coma.scale.setScalar(Math.min(7,.8+L*.18))}}
const Z_AX=new THREE.Vector3(0,0,1);
// ---------- ҳаракат (Кеплер) ----------
const S={auto:true,t:0,mul:1,mode:'look',focus:'sun',yaw:.7,pitch:.5,dist:520,distGoal:520,tgt:new THREE.Vector3(),lastP:new THREE.Vector3(),lastF:'',paused:false};
function kepler(M,e){let E=M+e*Math.sin(M);for(let i=0;i<6;i++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));return E}
function place(o){const d=o.d;
  if(d.type==='region'){if(d.dyn==='troj'){const th=(B.jupiter.nu||0)+1.047,R=dW(5.203);o.anchor.position.copy(orb3(B.jupiter.d.inc,B.jupiter.d.Om,R*Math.cos(th),R*Math.sin(th)))}return}
  if(d.l2){const p=B.earth.anchor.position;o.anchor.position.copy(p).addScaledVector(tmpV.copy(p).normalize(),4.5);return}
  if(d.r!=null&&!d.parent){const R=dW(d.r),la=d.lat*D2R,lo=d.lon*D2R;o.anchor.position.set(R*Math.cos(la)*Math.cos(lo),R*Math.sin(la),R*Math.cos(la)*Math.sin(lo));o.spinG.rotation.y=S.t*.5;return}
  if(d.a){const w=(d.w||0)*D2R,M=d.ph+S.t/d.vp*6.2832,E=kepler(((M%6.2832)+6.2832)%6.2832,d.e),nu=2*Math.atan2(Math.sqrt(1+d.e)*Math.sin(E/2),Math.sqrt(1-d.e)*Math.cos(E/2)),r=d.a*(1-d.e*Math.cos(E)),R=dW(r);
    o.anchor.position.copy(orb3(d.inc,d.Om||0,R*Math.cos(nu+w),R*Math.sin(nu+w)));o.nu=nu;o.rAU=r}
  else if(d.orb){const e=d.e||0,M=(d.retro?-1:1)*(d.ph+S.t/d.vp*6.2832),E=kepler(((M%6.2832)+6.2832)%6.2832,e);o.anchor.position.copy(orb3(d.inc||0,0,d.orb*(Math.cos(E)-e),d.orb*Math.sqrt(1-e*e)*Math.sin(E)));if(d.tidal)o.spinG.rotation.y=M+1.57}
  if(!d.tidal&&d.spin)o.spinG.rotation.y=S.t/d.spin*6.2832}
function updateWorld(){trojRot.rotation.y=-(B.jupiter.nu||0);for(const o of list)place(o);scene.updateMatrixWorld(true);for(const o of list)if(!o.fixed)o.anchor.getWorldPosition(o.pos);tails()}

// ---------- қаҳрамон ва камера ----------
const hero=new THREE.Group();
const H={pos:new THREE.Vector3(0,40,260),yaw:0,pitch:0,vel:new THREE.Vector3(),lvl:2};
const SPD=[2,10,45,220,1100,6000],keys={},joy={x:0,y:0};
const focusDistFor=o=>Math.max((o.ringR||o.R)*3.4,o.R*4.2,1.2,Math.min((o.tailL||0)*.75,15));
function focus(id,noAnim){const o=B[id];if(!o)return;S.focus=id;S.auto=id!=='sun'&&o.d.type!=='region';S.distGoal=id==='sun'?150:o.d.type==='region'?o.d.dist:focusDistFor(o);if(S.mode==='fly')setMode('look');if(noAnim){S.dist=S.distGoal;S.tgt.copy(o.pos)}refreshCard();buildMenu();updateLabelsVis()}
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
    for(const o of list){if(o.d.type==='region'||o.d.type==='probe')continue;const dv=tmpV.copy(H.pos).sub(o.pos),l=dv.length(),m=o.R*1.12+.2;if(l<m){H.pos.copy(o.pos).addScaledVector(dv.normalize(),m);H.vel.multiplyScalar(.5)}}
    const spd=H.vel.length();hero.position.copy(H.pos);hero.quaternion.setFromEuler(new THREE.Euler(H.pitch,H.yaw,0,'YXZ'));
    hero.userData.cape.rotation.x=.15+Math.min(.9,spd/(sp*1.2))*.5+Math.sin(performance.now()/160)*.07;
    camera.position.copy(H.pos).addScaledVector(f,-1.9).addScaledVector(AY,.55);camera.lookAt(H.pos.clone().addScaledVector(f,3));
    let best=null,bd=1e9;for(const o of list){if(o.d.type==='region')continue;const dd=H.pos.distanceTo(o.pos)-o.R;if(dd<bd){bd=dd;best=o}}
    $('#near').textContent=L(best.d.n)+' · '+fmt(Math.max(0,bd),bd<10?1:0)+' u';$('#spd').textContent='×'+(H.lvl+1)+(keys.Shift?'+':'')}
  sunLight.position.copy(B.sun.pos)}
(function buildHero(){const g=new THREE.Group(),gm=toon({vertexColors:false}).gradientMap,m=c=>new THREE.MeshToonMaterial({color:c,gradientMap:gm});
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.11,.22,2,6),m(0x2f6bff));body.rotation.x=Math.PI/2;g.add(body);
  const head=new THREE.Mesh(new THREE.IcosahedronGeometry(.12,1),m(0xffd2a8));head.position.set(0,.02,-.26);g.add(head);
  const helm=new THREE.Mesh(new THREE.IcosahedronGeometry(.16,1),new THREE.MeshToonMaterial({color:0x9fe0ff,gradientMap:gm,transparent:true,opacity:.35}));helm.position.copy(head.position);g.add(helm);
  const bolt=new THREE.Mesh(new THREE.ConeGeometry(.05,.09,3),new THREE.MeshBasicMaterial({color:0xffe14a}));bolt.position.set(0,.115,-.08);g.add(bolt);
  for(const s of[-1,1]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.035,.16,2,5),m(0x2f6bff));arm.position.set(s*.05,0,-.42);arm.rotation.x=Math.PI/2;g.add(arm);
    const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.04,.16,2,5),m(0xffc928));leg.position.set(s*.06,-.02,.3);leg.rotation.x=Math.PI/2;g.add(leg)}
  const cape=new THREE.Mesh(new THREE.PlaneGeometry(.4,.62,3,4),new THREE.MeshToonMaterial({color:0xff3b4e,gradientMap:gm,side:THREE.DoubleSide}));
  const cg=new THREE.Group();cg.position.set(0,.08,-.12);cape.position.set(0,0,.3);cape.rotation.x=Math.PI/2;cg.add(cape);g.add(cg);hero.userData.cape=cg;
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
function zoom(f){const o=B[S.focus],mn=o.R*1.5+.5;S.distGoal=cl(S.distGoal*f,mn,S.focus==='sun'?900:Math.max(900,o.R*400,(o.d.dist||0)*3))}
const ray=new THREE.Raycaster(),nv=new THREE.Vector2();
function pickAt(x,y){nv.set(x/innerWidth*2-1,-(y/innerHeight)*2+1);ray.setFromCamera(nv,camera);const hit=ray.intersectObjects(list.filter(o=>o.mesh).map(o=>o.mesh),false)[0];if(hit){const o=list.find(o=>o.mesh===hit.object);if(o)focus(o.id)}}
(function(){const j=$('#joy'),k=$('#joyk');let id=null,c=null;
  const set=(x,y)=>{const R=46,dx=x-c.x,dy=y-c.y,l=Math.hypot(dx,dy)||1,m=Math.min(l,R);k.style.transform=`translate(${dx/l*m}px,${dy/l*m}px)`;joy.x=dx/l*m/R;joy.y=-dy/l*m/R};
  j.addEventListener('pointerdown',e=>{id=e.pointerId;j.setPointerCapture(id);const r=j.getBoundingClientRect();c={x:r.left+r.width/2,y:r.top+r.height/2};set(e.clientX,e.clientY)});
  j.addEventListener('pointermove',e=>{if(e.pointerId===id)set(e.clientX,e.clientY)});
  const end=e=>{if(e.pointerId===id){id=null;joy.x=joy.y=0;k.style.transform='translate(0,0)'}};j.addEventListener('pointerup',end);j.addEventListener('pointercancel',end)})();

// ---------- UI ----------
const labels={};
for(const o of list){const el=document.createElement('button');el.className='lb t-'+o.d.type;el.addEventListener('click',()=>focus(o.id));$('#labels').appendChild(el);labels[o.id]=el}
const PRI={planet:0,star:0,dwarf:1,region:2,probe:3,asteroid:4,comet:4,moon:5};
function isVisLabel(o){const f=B[S.focus],t=o.d.type;if(o===f)return true;if(S.mode==='fly')return o.pos.distanceTo(H.pos)<(t==='moon'?80:600)||t==='planet';
  if(t==='moon'||(t==='probe'&&o.parent))return o.parent===f||(f.parent&&o.parent===f.parent);
  if(t==='asteroid'||t==='comet'||t==='probe')return S.dist<260&&o.pos.distanceTo(S.tgt)<S.dist*2.5+25;
  if(t==='dwarf')return true;return true}
function updateLineVis(){const f=B[S.focus];for(const o of list){const l=o.orbitLine;if(!l)continue;const t=o.d.type;
  if(t==='planet'||t==='dwarf')l.visible=true;else if(t==='moon'||(t==='probe'&&o.parent))l.visible=o===f||o.parent===f;else l.visible=o===f}}
function updateLabelsVis(){for(const o of list)labels[o.id].classList.toggle('on',o.id===S.focus);updateLineVis()}
function updateLabels(){const w=innerWidth,h=innerHeight,placed=[];
  const order=list.slice().sort((a,b)=>(b.id===S.focus)-(a.id===S.focus)||PRI[a.d.type]-PRI[b.d.type]);
  for(const o of order){const el=labels[o.id];let vis=isVisLabel(o);tmpV.copy(o.pos);tmpV.y+=o.R*1.15+(o.d.type==='region'?0:.3);if(tmpV.clone().applyMatrix4(camera.matrixWorldInverse).z>-.1)vis=false;tmpV.project(camera);
    if(tmpV.z>1||tmpV.z<-1||Math.abs(tmpV.x)>1.05||Math.abs(tmpV.y)>1.05)vis=false;
    if(vis){const px=(tmpV.x*.5+.5)*w,py=(-tmpV.y*.5+.5)*h,lw=(el.offsetWidth||60)+4,lh=22;for(const r of placed)if(Math.abs(r[0]-px)<(r[2]+lw)/2&&Math.abs(r[1]-py)<(r[3]+lh)/2){vis=o.id===S.focus;break}
    if(vis){placed.push([px,py,lw,lh]);el.style.transform=`translate(${px}px,${py}px) translate(-50%,-100%)`}}
    el.style.display=vis?'':'none'}}
const fv=(k,v)=>`<div class="row"><span>${L(UI[k])}</span><b>${v}</b></div>`;
function refreshCard(){const o=B[S.focus],d=o.d,f=d.f||{},isMoon=d.type==='moon'||(d.type==='probe'&&d.parent);
  const T={star:'tStar',planet:'tPlanet',dwarf:'tDwarf',moon:'tMoon',asteroid:'tAst',comet:'tComet',probe:'tProbe',region:'tRegion'}[d.type];let rows='';
  if(f.diam!=null)rows+=fv('fDiam',fmt(f.diam,f.diam<10?2:0)+' '+U('uKm'));
  if(f.dist!=null)rows+=fv(isMoon?'fDistP':'fDist',f.distU==='tkm'?fmt(f.dist,f.dist<100?1:0)+' '+U('uTkm'):f.dist>20000?fmt(f.dist/1000,1)+' '+U('uBkm'):fmt(f.dist,1)+' '+U('uMkm'));
  if(f.day!=null)rows+=fv('fDay',fmt(f.day,f.day<100?1:0)+' '+U('uH')+(d.spin<0?' '+U('retro'):''));
  if(f.year!=null)rows+=fv('fYear',f.year>=730?fmt(f.year/365.25,f.year/365.25<100?1:0)+' '+U('uY'):fmt(f.year,f.year%1?1:0)+' '+U('uD'));
  if(f.per!=null)rows+=fv('fPer',f.per>=730?fmt(f.per/365.25,1)+' '+U('uY'):fmt(f.per,f.per<10?2:1)+' '+U('uD')+(d.retro?' '+U('retro'):''));
  if(f.ecc!=null)rows+=fv('fEcc',fmt(f.ecc,3));
  if(f.grav!=null)rows+=fv('fGrav',fmt(f.grav,f.grav<10?2:1)+' '+U('uG'));
  if(f.temp!=null)rows+=fv('fTemp',fmt(f.temp)+' °C');
  if(f.moons!=null)rows+=fv('fMoons',fmt(f.moons));
  if(f.tilt!=null&&!isMoon)rows+=fv('fTilt',fmt(f.tilt,1)+'°');
  if(d.type!=='moon'&&o.children.length&&f.moons==null)rows+=fv('fMoons',fmt(o.children.length));
  const txt=L(d.d||UI.unk).split('{n}').join(L(d.n)).split('{p}').join(o.parent?L(o.parent.d.n):'');
  $('#card').innerHTML=`<div class="chip">${L(UI[T]||UI.tPlanet)}</div><h2>${L(d.n)}</h2><p>${txt}</p><div class="rows">${rows}</div><button id="goBtn" class="big">🦸 ${U('go')}</button><small>${L(UI.scaleNote)}</small>`;
  $('#goBtn').onclick=()=>setMode('fly')}
function buildMenu(){const dr=$('#list');let h='';
  const btn=(o,ind)=>`<button class="it ${o.id===S.focus?'on':''}" data-id="${o.id}" style="padding-left:${14+ind*16}px">${L(o.d.n)}</button>`;
  const withKids=(o,ind)=>{if(!o.children.length)return btn(o,ind);const open=(o.id===S.focus||o.children.some(c=>c.id===S.focus||c.children.some(g=>g.id===S.focus)))?' open':'';
    return btn(o,ind)+`<details${open}><summary style="padding-left:${22+ind*16}px">↳ ${L(UI.moonsW)} (${o.children.length})</summary>${o.children.map(c=>withKids(c,ind+1)).join('')}</details>`};
  const grp=(key,filter)=>{const a=list.filter(o=>!o.parent&&filter(o));if(!a.length)return;h+=`<h4>${L(UI[key])} (${a.length})</h4>`;a.forEach(o=>h+=withKids(o,0))};
  grp('grpSun',o=>o.d.type==='star');grp('grpPlanets',o=>o.d.type==='planet');grp('grpDwarf',o=>o.d.type==='dwarf');grp('grpAst',o=>o.d.type==='asteroid');grp('grpComets',o=>o.d.type==='comet');grp('grpProbes',o=>o.d.type==='probe');grp('grpRegions',o=>o.d.type==='region');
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
function peri(id){const d=B[id].d;S.t=-d.ph*d.vp/6.2832;updateWorld();updateWorld();focus(id,true)}
window.COSMOS={peri,S,B,list,focus,overview,setMode,camera,H,setLang:l=>{setLang(l);applyLang()},get fps(){return fps},ready:true};
requestAnimationFrame(frame);
