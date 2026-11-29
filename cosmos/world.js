// Ҷаҳон: ҳамаи ҷисмҳо бо масштаби ҳақиқӣ (1 воҳид = 1000 км), мадорҳо, камарбандҳо, думи кометаҳо
import * as THREE from 'three';
import {BODIES} from './data.js';
import {genMoons,AKM,ECC} from './moons.js';
import {DWARFS,DW_MOONS,ASTEROIDS,COMETS,PROBES,REGIONS} from './small.js';
import {buildBody,buildProbe,cloudMesh,glow,glowTex,rayTex,ringMesh,toon,lowPoly,dW,AU} from './bodies.js';
import {fbm,mx,ss,rng} from './noise.js';
import {S,B,list,AX,AY,D2R} from './state.js';

const tmpV=new THREE.Vector3(),Z_AX=new THREE.Vector3(0,0,1);
export const scene=new THREE.Scene();
scene.add(new THREE.AmbientLight(0x8d86c8,1.0));
export const sunLight=new THREE.PointLight(0xfff0d0,3.5,0,0);scene.add(sunLight);
const lineMat=(c,o)=>new THREE.LineBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false});
export function orb3(inc,Om,x,z){return new THREE.Vector3(x,0,z).applyAxisAngle(AX,inc*D2R).applyAxisAngle(AY,Om*D2R)}
function ellPts(d){const pts=[],w=(d.w||0)*D2R;for(let i=0;i<=256;i++){const nu=i/256*Math.PI*2,r=d.a*(1-d.e*d.e)/(1+d.e*Math.cos(nu)),R=dW(r);pts.push(orb3(d.inc,d.Om||0,R*Math.cos(nu+w),R*Math.sin(nu+w)))}return pts}

// ---------- осмон (ҳамеша дар паси камера) ----------
export const sky=new THREE.Group();
{const g=lowPoly(5,d=>{const n=fbm(d.x*1.6+2,d.y*1.6,d.z*1.6,4),m=ss(.55,.8,n),n2=ss(.6,.85,fbm(d.x*2.4+9,d.y*2.4,d.z*2.4,3));
    let c=mx([.016,.01,.05],[.07,.04,.17],ss(.2,.7,n));c=mx(c,[.2,.07,.28],m*.5);return mx(c,[.05,.16,.3],n2*.45)},null,7);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,depthWrite:false,depthTest:false}));m.scale.setScalar(5000);m.renderOrder=-10;sky.add(m);
  const r=rng(42),N=3000,pos=new Float32Array(N*3),col=new Float32Array(N*3);
  for(let i=0;i<N;i++){const z=r()*2-1,t=r()*6.2832,q=Math.sqrt(1-z*z),R=4000;pos.set([q*Math.cos(t)*R,z*R,q*Math.sin(t)*R],i*3);
    const k=.55+r()*.45,h=r(),c=h<.15?[1,.82,.6]:h<.3?[.7,.82,1]:[1,1,1];col.set([c[0]*k,c[1]*k,c[2]*k],i*3)}
  const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.BufferAttribute(pos,3));g2.setAttribute('color',new THREE.BufferAttribute(col,3));
  const p=new THREE.Points(g2,new THREE.PointsMaterial({size:2.2,sizeAttenuation:false,vertexColors:true,depthWrite:false,depthTest:false}));p.renderOrder=-9;sky.add(p);scene.add(sky)}

// ---------- маълумоти ҷисмҳо ----------
const hh=t=>{let h=2166136261;for(const c of t)h=Math.imul(h^c.charCodeAt(0),16777619);return(h>>>0)%628/100};
for(const d of BODIES)if(d.type==='moon'&&AKM[d.id]){d.orb=AKM[d.id]/1000;if(ECC[d.id])d.e=ECC[d.id]}
// радиуси ҳақиқӣ аз диаметр
const dia=(arr)=>arr.forEach(d=>{if(d.f&&d.f.diam!=null)d.R=d.f.diam/2000});
const moonsG=genMoons({});
for(const m of moonsG)m.orb=m.f.dist; // ҳазор км = воҳид
const ALL=[...BODIES,...moonsG,...DWARFS,...DW_MOONS,...ASTEROIDS,...COMETS,...PROBES,...REGIONS];
dia(ALL);
for(const d of ALL){if(d.ph==null)d.ph=hh(d.id);if(d.a&&!d.vp)d.vp=40*Math.pow(Math.pow(d.a,1.5),.6);d.f=d.f||{};
  if(d.a&&d.f.dist==null&&d.type!=='probe'){d.f.dist=d.a*149.598;d.f.year=Math.pow(d.a,1.5)*365.25;d.f.ecc=d.e}}

// ---------- сохтани ҷисмҳо ----------
for(const d of ALL){
  if(d.type==='region'){const o={d,id:d.id,anchor:new THREE.Group(),R:0,children:[],pos:new THREE.Vector3(...(d.pos||[0,0,0])),prevPos:new THREE.Vector3(),fixed:!d.dyn};scene.add(o.anchor);B[d.id]=o;list.push(o);continue}
  const o={d,id:d.id,anchor:new THREE.Group(),body:new THREE.Group(),tilt:new THREE.Group(),spinG:new THREE.Group(),R:d.R,children:[],pos:new THREE.Vector3(),prevPos:new THREE.Vector3(),s:1};
  const b=d.type==='probe'?{group:buildProbe(),mesh:null,ol:null}:buildBody(d.id,d);o.mesh=b.mesh;o.ol=b.ol;
  o.spinG.add(b.group);o.spinG.scale.setScalar(d.R);o.tilt.rotation.z=(d.tilt||0)*D2R;o.tilt.add(o.spinG);o.body.add(o.tilt);o.anchor.add(o.body);
  if(d.atm){const g=glow(d.atm[0],d.atm[1],d.atm[2],d.atm[3]);g.scale.setScalar(d.R*d.atm[1]);o.body.add(g)}
  if(d.clouds){o.clouds=cloudMesh();o.clouds.scale.setScalar(d.R);o.tilt.add(o.clouds)}
  if(d.rings===1){const rm=ringMesh(d.R*1.24,d.R*2.27,t=>{const s=.5+.5*Math.sin(t*90),n=.85+.15*Math.sin(t*37+2);let a=0,c=[.82,.74,.58];
    if(t<.14){a=.22;c=[.45,.4,.35]}else if(t<.5){a=.95;c=mx([.93,.86,.7],[.78,.68,.5],(Math.sin(t*55)+1)/2)}else if(t<.57){a=0}else if(t<.8){a=.9;c=[.86,.78,.62]}else if(t<.83){a=.1}else if(t<.9){a=.75;c=[.8,.72,.58]}
    if(t>.2&&t<.5)a*=.8+.2*s;return[c[0]*n,c[1]*n,c[2]*n,a]});o.tilt.add(rm);o.ringR=d.R*2.27}
  if(d.rings===2){const rm=ringMesh(d.R*1.5,d.R*2.0,t=>{const a=(t>.3&&t<.34)||(t>.5&&t<.54)||(t>.7&&t<.76)||(t>.9&&t<.93)?.45:.05;return[.6,.75,.8,a]},48,16);o.tilt.add(rm);o.ringR=d.R*2.0}
  scene.add(o.anchor);B[d.id]=o;list.push(o)}
for(const o of list){const p=o.d.parent;if(p){o.parent=B[p];B[p].children.push(o);B[p].anchor.add(o.anchor)}}
// диапазони намоёни моҳҳо
for(const o of list)if(o.children.length)o.moonRange=Math.max(...o.children.map(c=>c.d.orb||0))*14;
// мадорҳо
export const orbitLines=new THREE.Group();scene.add(orbitLines);
for(const o of list){const d=o.d;if(d.type==='region')continue;
  if(d.a){const l=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ellPts(d)),lineMat(d.type==='comet'?0x7fd0ff:d.type==='asteroid'?0xd0b080:0x9a8cff,d.type==='planet'||d.type==='dwarf'?.28:.5));o.orbitLine=l;orbitLines.add(l)}
  else if(d.orb){const pts=[],e=d.e||0;for(let i=0;i<=64;i++){const E=i/64*6.2832;pts.push(orb3(d.inc||0,0,d.orb*(Math.cos(E)-e),d.orb*Math.sqrt(1-e*e)*Math.sin(E)))}
    const l=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),lineMat(0xb8a8ff,.3));o.orbitLine=l;o.parent.anchor.add(l)}}
// Офтоб: дурахш
{const s=B.sun,R=s.R,mk=(c,op,sc)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:c,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:op}));sp.scale.setScalar(R*sc);s.body.add(sp);return sp};
  mk(0xffb030,1,6.5);s.glow2=mk(0xff7a18,.55,12.5);
  const rs=new THREE.Sprite(new THREE.SpriteMaterial({map:rayTex(14),color:0xffd070,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.5}));rs.scale.setScalar(R*4.8);s.body.add(rs);s.rays=rs}
// ---------- камарбандҳо (ҳиссаҳои ҷудогона: нуқтаҳо барои дур, санг барои наздик) ----------
function ringPoints(n,r0,r1,thick,seed,color,size=1.6){const rr=rng(seed),pos=new Float32Array(n*3);for(let i=0;i<n;i++){const a=rr()*6.2832,r=r0+(r1-r0)*rr(),y=(rr()-.5)*thick*(.4+rr());pos.set([Math.cos(a)*r,y,Math.sin(a)*r],i*3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));return new THREE.Points(g,new THREE.PointsMaterial({size,sizeAttenuation:false,color,transparent:true,opacity:.85,depthWrite:false}))}
function rocks(n,seed,fn,rMin,rMax,col){const rr=rng(seed),im=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),toon({vertexColors:false,color:0xffffff}),n),m=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),p=new THREE.Vector3(),c=new THREE.Color();
  for(let i=0;i<n;i++){fn(rr,p);q.setFromEuler(new THREE.Euler(rr()*6,rr()*6,rr()*6));const z=rMin+Math.pow(rr(),3)*(rMax-rMin);sc.set(z*(.8+rr()*.6),z*(.7+rr()*.5),z*(.8+rr()*.6));m.compose(p,q,sc);im.setMatrixAt(i,m);
    const k=.3+rr()*.32,t=rr();c.setRGB(k*col[0]*(t<.3?1.1:.95),k*col[1]*(t<.3?.9:.95),k*col[2]);im.setColorAt(i,c)}
  im.instanceMatrix.needsUpdate=true;return im}
export const belt=new THREE.Group();belt.userData.vp=90;scene.add(belt);
belt.add(ringPoints(22000,AU*2.1,AU*3.3,AU*.5,5,0xcdbba0,1.4));
belt.add(rocks(2600,7,(rr,p)=>{const a=rr()*6.2832,r=AU*(2.15+rr()*1.1),y=(rr()-.5)*AU*.25*rr();p.set(Math.cos(a)*r,y,Math.sin(a)*r)},40,600,[1,.9,.8]));
export const trojRot=new THREE.Group();
{const root=new THREE.Group(),mid=new THREE.Group();root.rotation.y=B.jupiter.d.Om*D2R;mid.rotation.x=B.jupiter.d.inc*D2R;root.add(mid);mid.add(trojRot);scene.add(root);
  const R=dW(5.203),mk=(side)=>{const n=7000,rr=rng(11+side),pos=new Float32Array(n*3);for(let i=0;i<n;i++){const a=side*1.047+(rr()-.5)*.9,r=R+(rr()-.5)*AU*.5,y=(rr()-.5)*AU*.5;pos.set([Math.cos(a)*r,y,Math.sin(a)*r],i*3)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));return new THREE.Points(g,new THREE.PointsMaterial({size:1.4,sizeAttenuation:false,color:0xb8a48a,transparent:true,opacity:.8,depthWrite:false}))};
  trojRot.add(mk(1));trojRot.add(mk(-1))}
export const kuiper=new THREE.Group();scene.add(kuiper);
kuiper.add(ringPoints(20000,AU*30,AU*50,AU*8,21,0x8fb0d8,1.1));
kuiper.add(rocks(1500,22,(rr,p)=>{const a=rr()*6.2832,r=AU*(30+rr()*20),y=(rr()-.5)*AU*4*rr();p.set(Math.cos(a)*r,y,Math.sin(a)*r)},300,2500,[.9,.95,1.1]));
{const rr=rng(33),N=7000,pos=new Float32Array(N*3);for(let i=0;i<N;i++){const z=rr()*2-1,t=rr()*6.2832,q=Math.sqrt(1-z*z),R=AU*(5000+rr()*45000);pos.set([q*Math.cos(t)*R,z*R,q*Math.sin(t)*R],i*3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));scene.add(new THREE.Points(g,new THREE.PointsMaterial({size:2.4,sizeAttenuation:false,color:0xaad8ff,transparent:true,opacity:.75,depthWrite:false})))}
{const hp=new THREE.Group(),mesh=new THREE.Mesh(new THREE.IcosahedronGeometry(1,3),new THREE.MeshBasicMaterial({color:0x6aa8ff,wireframe:true,transparent:true,opacity:.09,depthWrite:false}));
  const Rh=AU*120;mesh.scale.set(Rh,Rh*.82,Rh*1.05);mesh.position.z=-Rh*.1;hp.add(mesh);const fr=glow(0x5f9bff,1,2.0,.9);fr.scale.copy(mesh.scale);fr.position.copy(mesh.position);hp.add(fr);scene.add(hp)}

// ---------- думи кометаҳо ----------
const tailMat=c=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color(c)}},
  vertexShader:'varying float t;void main(){t=position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;varying float t;void main(){float a=pow(1.-clamp(t,0.,1.),1.6)*.7;gl_FragColor=vec4(c*a,a);}'});
const tailGeo=(()=>{const g=new THREE.ConeGeometry(1,1,7,1,true);g.translate(0,.5,0);g.rotateX(Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,1-p.getZ(i));return g})();
function tails(){for(const o of list){if(o.d.type!=='comet')continue;
  if(!o.tail){const g=new THREE.Group(),a=new THREE.Mesh(tailGeo,tailMat(0x6fd0ff)),b=new THREE.Mesh(tailGeo,tailMat(0xffd890));g.add(a);g.add(b);o.tail=g;o.tailA=a;o.tailB=b;
    const cm=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xbfe8ff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));g.add(cm);o.coma=cm;scene.add(g)}
  const dir=tmpV.copy(o.pos).sub(B.sun.pos);dir.normalize();const r=o.rAU||5,Lg=r>5?0:Math.min(1.2e5,2.5e4/Math.pow(Math.max(r,.3),1.25)),L=Math.max(1,Lg);
  o.tailL=Lg;o.tail.visible=Lg>600;o.tail.position.copy(o.pos);o.tail.quaternion.setFromUnitVectors(Z_AX,dir);o.tailA.scale.set(L*.06,L*.06,L);o.tailB.scale.set(L*.12,L*.12,L*.7);o.tailB.rotation.x=.12;o.coma.scale.setScalar(Math.min(1.2e4,200+L*.12))}}

// ---------- ҳаракат (Кеплер) ----------
function kepler(M,e){let E=M+e*Math.sin(M);for(let i=0;i<6;i++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));return E}
function place(o){const d=o.d;
  if(d.type==='region'){if(d.dyn==='troj'){const th=(B.jupiter.nu||0)+1.047,R=dW(5.203);o.anchor.position.copy(orb3(B.jupiter.d.inc,B.jupiter.d.Om,R*Math.cos(th),R*Math.sin(th)))}return}
  if(d.l2){const p=B.earth.anchor.position;o.anchor.position.copy(p).addScaledVector(tmpV.copy(p).normalize(),1500);return}
  if(d.r!=null&&!d.parent){const R=dW(d.r),la=d.lat*D2R,lo=d.lon*D2R;o.anchor.position.set(R*Math.cos(la)*Math.cos(lo),R*Math.sin(la),R*Math.cos(la)*Math.sin(lo));o.spinG.rotation.y=S.t*.5;return}
  if(d.a){const w=(d.w||0)*D2R,M=d.ph+S.t/d.vp*6.2832,E=kepler(((M%6.2832)+6.2832)%6.2832,d.e),nu=2*Math.atan2(Math.sqrt(1+d.e)*Math.sin(E/2),Math.sqrt(1-d.e)*Math.cos(E/2)),r=d.a*(1-d.e*Math.cos(E)),R=dW(r);
    o.anchor.position.copy(orb3(d.inc,d.Om||0,R*Math.cos(nu+w),R*Math.sin(nu+w)));o.nu=nu;o.rAU=r}
  else if(d.orb){const e=d.e||0,M=(d.retro?-1:1)*(d.ph+S.t/d.vp*6.2832),E=kepler(((M%6.2832)+6.2832)%6.2832,e);o.anchor.position.copy(orb3(d.inc||0,0,d.orb*(Math.cos(E)-e),d.orb*Math.sqrt(1-e*e)*Math.sin(E)));if(d.tidal)o.spinG.rotation.y=M+1.57}
  if(!d.tidal&&d.spin)o.spinG.rotation.y=S.t/d.spin*6.2832}
export function placeNow(o){if(o.parent)placeNow(o.parent);place(o);o.anchor.updateWorldMatrix(true,false);o.pos.setFromMatrixPosition(o.anchor.matrixWorld)}
export function updateWorld(){for(const o of list)o.prevPos.copy(o.pos);trojRot.rotation.y=-(B.jupiter.nu||0);for(const o of list)if(!o.hidden)place(o);scene.updateMatrixWorld();for(const o of list)if(!o.fixed&&!o.hidden)o.pos.setFromMatrixPosition(o.anchor.matrixWorld);tails();
  for(const o of list)if(o.clouds)o.clouds.rotation.y=S.t*.045;
  belt.rotation.y=S.t/belt.userData.vp*6.2832*.9;B.sun.rays.material.rotation=S.t*.05;B.sun.glow2.scale.setScalar(B.sun.R*12.5*(1+Math.sin(S.t*.8)*.04));sunLight.position.copy(B.sun.pos)}

// ---------- ҳаҷми намоишӣ: андозаи ҳақиқӣ, вале аз дур каме калонтар (ҳадди ақал ~нуқта) ----------
const FLOOR={star:.0042,planet:.0042,dwarf:.0042,moon:.0042,asteroid:.0016,comet:.0016,probe:.0016};
export function applyScale(cam,fovH){const cp=cam.position,k=fovH; // k = пиксел бар радиан
  for(const o of list){const d=o.d,t=d.type;if(t==='region')continue;
    const dist=Math.max(1e-9,cp.distanceTo(o.pos));
    let vis=true;if(o.parent&&o.parent.moonRange&&(t==='moon'||t==='probe')){vis=cp.distanceTo(o.parent.pos)<o.parent.moonRange}
    if(o.id===S.focus)vis=true;o.hidden=!vis;if(o.anchor.visible!==vis)o.anchor.visible=vis;if(!vis)continue;
    let af=FLOOR[t]||.002;if(t==='planet'||t==='dwarf'||t==='star'||t==='moon'){af=Math.max(FLOOR[t]*Math.pow(Math.max(d.R*1000/6371,1e-3),.35),.0016)}
    const s=Math.max(1,af*dist/o.R);if(Math.abs(s-o.s)>1e-4*o.s){o.s=s;o.body.scale.setScalar(s);o.body.updateMatrixWorld(true)}
    if(o.ol){const px=o.R*s/dist*k;const v=px>9;if(o.ol.visible!==v)o.ol.visible=v}}}

// ---------- суръат: ҷисмҳои статикӣ матритсаро нав намекунанд ----------
{const dyn=new Set([sky,sunLight,belt,trojRot,scene]);for(const o of list){dyn.add(o.anchor);if(o.body){dyn.add(o.body);dyn.add(o.spinG)}if(o.clouds)dyn.add(o.clouds)}
  dyn.add(B.sun.glow2);dyn.add(B.sun.rays);
  scene.traverse(obj=>{if(!dyn.has(obj)){obj.updateMatrix();obj.matrixAutoUpdate=false}})}
