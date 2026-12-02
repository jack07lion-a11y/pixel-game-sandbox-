// Ҷаҳон: ҳамаи ҷисмҳо бо масштаби ҳақиқӣ (1 воҳид = 1000 км), мадорҳо, камарбандҳо, думи кометаҳо
import * as THREE from 'three';
import {BODIES} from './data.js';
import {genMoons,AKM,ECC} from './moons.js';
import {DWARFS,DW_MOONS,ASTEROIDS,COMETS,PROBES,REGIONS} from './small.js';
import {SATS} from './satbodies.js';
import satellite from './lib/sat.js';
import {EXTRA_MOONS,EXTRA_AST,EXTRA_COMETS,EXTRA_INTER,HYPO,EXTRA_REGIONS,STREAMS,FAR} from './extra.js';
import {BOOK} from './bookfacts.js';
import {COSMIC,COSMIC_REGIONS} from './cosmic.js';
import {buildStar,buildBH,buildPulsar,buildNebula,buildCluster,buildGalaxy,buildQuasar,buildMilkyWay,buildCosmicWeb} from './cosmicbuild.js';
import {LY,galToWorld,ecl} from './galaxy.js';
const CB={star:buildStar,bh:buildBH,pulsar:buildPulsar,nebula:buildNebula,cluster:buildCluster,galaxy:buildGalaxy,quasar:buildQuasar};
import {coronaMesh,tickSun} from './sun.js';
import {buildBody,buildProbe,cloudMesh,glow,glowTex,rayTex,ringMesh,toon,lowPoly,dW,AU} from './bodies.js';
import {fbm,mx,ss,rng} from './noise.js';
import {S,B,list,AX,AY,D2R} from './state.js';

let HP=null;
const tmpV=new THREE.Vector3(),Z_AX=new THREE.Vector3(0,0,1);
export const scene=new THREE.Scene();
// ҷисмҳои дур (берун аз системаи офтобӣ): дар «саҳнаи дур», бо масштаби 1/KFAR нисбат ба камера — то рақамҳо хурд монанд (тавре GPU хато накунад)
export const farScene=new THREE.Scene(),cosmicRoot=new THREE.Group(),KFAR=1e12;farScene.add(cosmicRoot);farScene.add(new THREE.AmbientLight(0x9a98d8,1.0));
scene.add(new THREE.AmbientLight(0x8d86c8,1.0));
export const sunLight=new THREE.PointLight(0xfff0d0,3.5,0,0);scene.add(sunLight);
const lineMat=(c,o)=>new THREE.LineBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false});
// эклиптика: lon аз +x ба +z меафзояд, широта +y; барои ҳамин майл ва гиреҳ бо аломати манфӣ
export function orb3(inc,Om,x,z){return new THREE.Vector3(x,0,z).applyAxisAngle(AX,-inc*D2R).applyAxisAngle(AY,-Om*D2R)}
function hypGeom(d){const e=d.hyp.e,a=Math.abs(d.hyp.q/(1-e)),Hm=Math.acosh((300/a+1)/e),Mm=e*Math.sinh(Hm)-Hm;return{e,a,Hm,Mm}}
function hypAt(d,H){const{e,a}=hypGeom(d),r=a*(e*Math.cosh(H)-1),nu=2*Math.atan2(Math.sqrt(e+1)*Math.sinh(H/2),Math.sqrt(e-1)*Math.cosh(H/2));return{r,nu}}
function hypPts(d){const g=hypGeom(d),pts=[],w=(d.w||0)*D2R;for(let i=0;i<=160;i++){const H=-g.Hm+2*g.Hm*i/160,p=hypAt(d,H),R=dW(p.r);pts.push(orb3(d.inc,d.Om||0,R*Math.cos(p.nu+w),R*Math.sin(p.nu+w)))}return pts}
function ellPts(d){const pts=[],w=(d.w||0)*D2R;for(let i=0;i<=256;i++){const nu=i/256*Math.PI*2,r=d.a*(1-d.e*d.e)/(1+d.e*Math.cos(nu)),R=dW(r);pts.push(orb3(d.inc,d.Om||0,R*Math.cos(nu+w),R*Math.sin(nu+w)))}return pts}

// ---------- осмон (ҳамеша дар паси камера) ----------
export const sky=new THREE.Group();
{const g=lowPoly(5,d=>{const n=fbm(d.x*1.6+2,d.y*1.6,d.z*1.6,4),m=ss(.55,.8,n),n2=ss(.6,.85,fbm(d.x*2.4+9,d.y*2.4,d.z*2.4,3));
    let c=mx([.002,.002,.006],[.01,.009,.022],ss(.3,.8,n));return mx(c,[.01,.014,.03],n2*.5*m)},null,7);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,depthWrite:false,depthTest:false}));m.scale.setScalar(5000);m.renderOrder=-10;sky.add(m);
  farScene.add(sky)}

// ---------- маълумоти ҷисмҳо ----------
const hh=t=>{let h=2166136261;for(const c of t)h=Math.imul(h^c.charCodeAt(0),16777619);return(h>>>0)%628/100};
for(const d of BODIES)if(d.type==='moon'&&AKM[d.id]){d.orb=AKM[d.id]/1000;if(ECC[d.id])d.e=ECC[d.id]}
// радиуси ҳақиқӣ аз диаметр
const dia=(arr)=>arr.forEach(d=>{if(d.f&&d.f.diam!=null)d.R=d.f.diam/2000});
const moonsG=genMoons({});
for(const m of moonsG)m.orb=m.f.dist; // ҳазор км = воҳид
const ALL=[...BODIES,...moonsG,...DWARFS,...DW_MOONS,...ASTEROIDS,...COMETS,...PROBES,...SATS,...REGIONS,...EXTRA_MOONS,...EXTRA_AST,...EXTRA_COMETS,...EXTRA_INTER,...HYPO,...EXTRA_REGIONS,...STREAMS,...FAR,...COSMIC,...COSMIC_REGIONS];
{const seen=new Set();for(const d of ALL){if(seen.has(d.id))throw new Error('dup id '+d.id);seen.add(d.id)}}
dia(ALL);
// ҳалқа: бандҳо [r0,r1,alpha,rgb] бо як R
const RINGS={jupiter:[[1.29,1.71,.10,[.6,.5,.4]],[1.71,1.80,.30,[.7,.6,.5]],[1.8,3.16,.05,[.55,.45,.35]]],
  neptune:[[1.69,1.71,.25,[.6,.65,.8]],[2.15,2.17,.3,[.6,.65,.8]],[2.17,2.32,.12,[.6,.65,.8]],[2.32,2.34,.25,[.6,.65,.8]],[2.55,2.58,.4,[.7,.75,.9]]],
  uranus:[[1.65,1.67,.5,[.5,.55,.6]],[1.69,1.71,.5,[.5,.55,.6]],[1.74,1.76,.5,[.5,.55,.6]],[1.76,1.77,.4,[.5,.55,.6]],[1.78,1.80,.5,[.5,.55,.6]],[1.86,1.88,.5,[.5,.55,.6]],[1.88,1.90,.5,[.5,.55,.6]],[1.91,1.93,.4,[.5,.55,.6]],[1.99,2.01,.5,[.5,.55,.6]],[2.01,2.03,.9,[.7,.75,.8]],[2.64,2.7,.1,[.4,.45,.5]],[2.9,3.85,.05,[.55,.6,.7]]],
  chariklo:[[3.12,3.16,.7,[.7,.65,.6]],[3.22,3.26,.7,[.7,.65,.6]]],
  haumea:[[2.7,2.76,.5,[.8,.8,.85]]],
  quaoar:[[4.5,4.7,.35,[.7,.7,.75]],[7.3,7.5,.35,[.7,.7,.75]]]};
for(const id in RINGS){const o=[...BODIES,...DWARFS,...EXTRA_AST].find(x=>x.id===id);if(o)o.rg=RINGS[id]}
// маълумоти китоб: масса, зичӣ, шитоб, давра, гардиш, ҳарорат, атмосфера, кашф, миссия
for(const d of ALL){const b=BOOK[d.id];if(!b)continue;d.f=d.f||{};const f=d.f;
  if(b.mass)f.mass=b.mass;if(b.dens!=null)f.dens=b.dens;if(b.grav!=null)f.grav=b.grav;if(b.atm)f.atm=b.atm;if(b.disc)f.disc=b.disc;if(b.mission)f.mission=b.mission;if(b.age)f.age=b.age;if(b.tilt!=null)f.tilt=b.tilt;
  if(b.period!=null){if(d.type==='moon')f.per=b.period;else f.year=b.period}
  if(b.rot!=null&&d.type!=='moon'&&d.type!=='comet')f.day=b.rot;
  if(b.temp){if(b.temp.length===2){f.tempR=b.temp;delete f.temp}else f.temp=b.temp[0]}}
// шумораи моҳҳо (аз китоб, 2026)
const B_MOONS={jupiter:'≈101',saturn:'≈285–293',uranus:'29',neptune:'16'};
for(const d of BODIES)if(B_MOONS[d.id])d.f.moonsTxt=B_MOONS[d.id];
// ---------- вақти ҳақиқӣ: давраи воқеӣ, ҷойи ҳозираи сайёраҳо (аз унсурҳои J2000), гардиши воқеӣ ----------
export const EPOCH_MS=Date.now(),EPOCH_D=(EPOCH_MS-Date.UTC(2000,0,1,12))/86400000,SD=86400;
const PLN={mercury:[252.25,77.46,87.969],venus:[181.98,131.53,224.701],earth:[100.46,102.94,365.256],mars:[355.45,336.04,686.98],jupiter:[34.4,14.75,4332.59],saturn:[49.94,92.43,10759.22],uranus:[313.23,170.96,30688.5],neptune:[304.88,44.97,60182],pluto:[238.93,224.07,90560]};
const m360=x=>((x%360)+360)%360;
for(const d of [...BODIES,...DWARFS]){const t=PLN[d.id];if(!t)continue;const [L0,W,P]=t;d.vp=P*SD;d.ph=m360(L0+360*EPOCH_D/P-W)*D2R;d.w=m360(W-(d.Om||0))}
{const mo=BODIES.find(x=>x.id==='moon');mo.ph=m360(218.316+13.176396*EPOCH_D)*D2R;mo.vp=27.3217*SD;mo.e=.0549}
export const EARTH_GMST0=m360(280.46061837+360.98564736629*EPOCH_D)*D2R;
// Теия ва Замини муқобил: ҳамон мадори Замин, фазаи дигар
{const ea=BODIES.find(x=>x.id==='earth');for(const h of HYPO)if(h.phOff!=null){h.vp=ea.vp;h.ph=ea.ph+h.phOff;h.a=1;h.e=.0167}}
for(const d of ALL){if(d.ph==null)d.ph=hh(d.id);if(d.a>0&&!d.vp)d.vp=40*Math.pow(Math.pow(d.a,1.5),.6);d.f=d.f||{};
  if(d.a>0&&d.f.dist==null&&d.type!=='probe'){d.f.dist=d.a*149.598;d.f.year=Math.pow(d.a,1.5)*365.25;d.f.ecc=d.e}}
// давраҳо ва гардиши воқеӣ (сония)
const PERX={dysnomia:15.8,hiiaka:49.5,namaka:18.3,mk2:12.4,vanth:9.54,weywot:12.4,dimorphos:.4958,dactyl:1.5,juno_probe:53};
for(const d of ALL){if(PLN[d.id]||d.id==='moon')continue;
  if(d.hyp)d.vp=6.3e8;else if(d.a>0&&d.type!=='probe')d.vp=Math.pow(d.a,1.5)*365.25*SD;else if(d.a>0)d.vp=Math.pow(d.a,1.5)*365.25*SD;
  else if(d.orb){const per=(d.f&&d.f.per)||PERX[d.id];if(per)d.vp=per*SD}
  const hs=hashN(d.id);
  if(d.type==='planet'||d.type==='dwarf'||d.id==='sun'){const day=d.id==='earth'?23.9345:(d.f&&d.f.day);if(day)d.spin=(d.spin<0?-1:1)*day*3600}
  else if(d.type==='asteroid'||d.type==='comet'||d.type==='hypo')d.spin=(4+hs%9)*3600}
function hashN(t){let h=2166136261;for(const c of t)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
// ҷойи қутбҳо (RA°, Dec°) аз IAU
const POLE={sun:[286.13,63.87],mercury:[281.01,61.45],venus:[272.76,67.16],earth:[0,90],mars:[317.68,52.89],jupiter:[268.06,64.5],saturn:[40.59,83.54],uranus:[257.31,-15.18],neptune:[299.36,43.46],pluto:[132.99,-6.16],moon:[266.86,65.64]};

// ---------- сохтани ҷисмҳо ----------
for(const d of ALL){
  if(d.type==='region'){const o={d,id:d.id,anchor:new THREE.Group(),R:0,children:[],pos:new THREE.Vector3(...(d.pos||[0,0,0])),prevPos:new THREE.Vector3(),fixed:!d.dyn,far:!!d.cosmic};(d.cosmic?cosmicRoot:scene).add(o.anchor);B[d.id]=o;list.push(o);continue}
  const o={d,id:d.id,anchor:new THREE.Group(),body:new THREE.Group(),tilt:new THREE.Group(),spinG:new THREE.Group(),R:d.R,children:[],pos:new THREE.Vector3(),prevPos:new THREE.Vector3(),s:1};
  const b=d.type==='probe'?{group:buildProbe(),mesh:null,ol:null}:(typeof d.cosmic==='string'?{group:CB[d.cosmic](d),mesh:null,ol:null}:buildBody(d.id,d));o.mesh=b.mesh;o.ol=b.ol;
  if(d.pos&&!d.parent){o.fixed=true;o.pos.set(...d.pos);o.anchor.position.set(...d.pos)}
  o.spinG.add(b.group);o.spinG.scale.setScalar(d.R);if(POLE[d.id]){const pv=ecl(POLE[d.id][0]/15,POLE[d.id][1],1),l=Math.hypot(...pv);o.tilt.quaternion.setFromUnitVectors(AY,new THREE.Vector3(pv[0]/l,pv[1]/l,pv[2]/l))}else o.tilt.rotation.z=(d.tilt||0)*D2R;o.tilt.add(o.spinG);o.body.add(o.tilt);o.anchor.add(o.body);
  if(d.atm){const g=glow(d.atm[0],d.atm[1],d.atm[2],d.atm[3]);g.scale.setScalar(d.R*d.atm[1]);o.body.add(g)}
  if(d.clouds){o.clouds=cloudMesh();o.clouds.scale.setScalar(d.R);o.tilt.add(o.clouds)}
  if(d.rings===1){const rm=ringMesh(d.R*1.24,d.R*2.27,t=>{const s=.5+.5*Math.sin(t*90),n=.85+.15*Math.sin(t*37+2);let a=0,c=[.82,.74,.58];
    if(t<.14){a=.22;c=[.45,.4,.35]}else if(t<.5){a=.95;c=mx([.93,.86,.7],[.78,.68,.5],(Math.sin(t*55)+1)/2)}else if(t<.57){a=0}else if(t<.8){a=.9;c=[.86,.78,.62]}else if(t<.83){a=.1}else if(t<.9){a=.75;c=[.8,.72,.58]}
    if(t>.2&&t<.5)a*=.8+.2*s;return[c[0]*n,c[1]*n,c[2]*n,a]});o.tilt.add(rm);o.ringR=d.R*2.27}
  if(d.rg){const rg=d.rg,r0=Math.min(...rg.map(x=>x[0])),r1=Math.max(...rg.map(x=>x[1])),rm=ringMesh(d.R*r0,d.R*r1,t=>{const r=r0+t*(r1-r0);for(const b of rg)if(r>=b[0]&&r<=b[1])return[b[3][0],b[3][1],b[3][2],b[2]];return[0,0,0,0]},64,120);o.tilt.add(rm);o.ringR=d.R*r1}
  if(d.type==='hypo'){o.mesh.material=new THREE.MeshBasicMaterial({color:d.ghost,wireframe:true,transparent:true,opacity:.5,depthWrite:false});if(o.ol){o.ol.visible=false;o.ol=null}}
  o.far=!!(d.cosmic||(d.parent&&B[d.parent]&&B[d.parent].far));(o.far?cosmicRoot:scene).add(o.anchor);B[d.id]=o;list.push(o)}
for(const o of list){const p=o.d.parent;if(p){o.parent=B[p];B[p].children.push(o);B[p].anchor.add(o.anchor)}}
// ---- қабатҳои аҳамият: Офтоб+8 сайёра ҳамеша пурра; боқӣ аз дур «ғубор», бо наздик шудан оҳиста зоҳир мешаванд ----
{const P8=new Set(['sun','mercury','venus','earth','mars','jupiter','saturn','uranus','neptune']);
 for(const o of list){const t=o.d.type;let k=-1;if(o.far||t==='region')k=-1;else if(P8.has(o.id))k=0;
  else if((t==='dwarf'&&o.R>500)||(t==='moon'&&o.R>1000))k=1;
  else if(t==='moon'||t==='dwarf'||t==='asteroid')k=2;else if(t==='comet'||t==='probe'||t==='hypo'||t==='exo')k=3;else k=-1;
  o.tier=k;o.dustF=1}}
const TIER_FULL=[0,3,.6,.3],TIER_DUST=[0,25,6,3];
const PLC_COL={mercury:0xb8b0a8,venus:0xf0c070,earth:0x5fa8ff,mars:0xff7a50,jupiter:0xe8b070,saturn:0xf0d890,uranus:0x80e8f0,neptune:0x5a80ff},PLC=Object.keys(PLC_COL);

// чароғи ситора барои экзосайёраҳо
for(const o of list)if(o.far&&o.d.type==='star'&&o.children.length)o.anchor.add(new THREE.PointLight(0xfff0d0,3.2,0,0));
// диапазони намоёни моҳҳо
for(const o of list)if(o.children.length)o.moonRange=Math.max(...o.children.map(c=>c.d.orb||0))*14;
// мадорҳо
export const orbitLines=new THREE.Group();scene.add(orbitLines);
for(const o of list){const d=o.d;if(d.type==='region')continue;
  if(d.hyp){const pts=hypPts(d);const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),lineMat(0xffa0e0,.5));o.orbitLine=l;orbitLines.add(l)}
  else if(d.a){const l=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ellPts(d)),lineMat(d.type==='comet'?0x7fd0ff:d.type==='asteroid'?0xd0b080:d.type==='hypo'?0xa0c0ff:0x9a8cff,d.type==='planet'||d.type==='dwarf'?.13:.4));o.orbitLine=l;orbitLines.add(l)}
  else if(d.orb){const pts=[],e=d.e||0;for(let i=0;i<=64;i++){const E=i/64*6.2832;pts.push(orb3(d.inc||0,0,d.orb*(Math.cos(E)-e),d.orb*Math.sqrt(1-e*e)*Math.sin(E)))}
    const l=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),lineMat(0xb8a8ff,.3));o.orbitLine=l;o.parent.anchor.add(l)}}
// Офтоб: дурахш
{const s=B.sun,R=s.R;s.sunSp=[];const mk=(c,op,sc)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:c,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:op}));sp.scale.setScalar(R*sc);sp.userData.base=R*sc;s.body.add(sp);s.sunSp.push(sp);return sp};
  mk(0xffa040,.6,2.5);mk(0xffc880,.4,4.6);s.glow2=mk(0xff8a30,.3,15);
  const far=(map,c,op,K)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map,color:c,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:op}));sp.scale.setScalar(R*3);sp.userData.base=R*3;sp.userData.far=K;sp.userData.op=op;s.body.add(sp);s.sunSp.push(sp);return sp};
  far(glowTex(),0xffa850,.7,.08);s.starRay=far(rayTex(8),0xffd9a0,.5,.26);
  const cor=coronaMesh(R,7);s.body.add(cor);s.sunSp.push(cor);s.rays={material:{rotation:0}}}
// ---------- камарбандҳо (ҳиссаҳои ҷудогона: нуқтаҳо барои дур, санг барои наздик) ----------
const KG=[[2.50,.03],[2.82,.02],[2.95,.015],[3.27,.025]]; // холигиҳои Кирквуд (а.в., паҳно)
const inGap=r=>{const x=r/AU;return KG.some(g=>Math.abs(x-g[0])<g[1])};
function ringPoints(n,r0,r1,thick,seed,color,size=1.6){const rr=rng(seed),pos=new Float32Array(n*3);for(let i=0;i<n;i++){const a=rr()*6.2832;let r=r0+(r1-r0)*rr();if(r0>AU*2&&r1<AU*3.5)while(inGap(r))r=r0+(r1-r0)*rr();const y=(rr()-.5)*thick*(.4+rr());pos.set([Math.cos(a)*r,y,Math.sin(a)*r],i*3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));return new THREE.Points(g,new THREE.PointsMaterial({size,sizeAttenuation:false,color,transparent:true,opacity:.85,depthWrite:false}))}
function rocks(n,seed,fn,rMin,rMax,col){const rr=rng(seed),im=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),toon({vertexColors:false,color:0xffffff}),n),m=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),p=new THREE.Vector3(),c=new THREE.Color();
  for(let i=0;i<n;i++){fn(rr,p);q.setFromEuler(new THREE.Euler(rr()*6,rr()*6,rr()*6));const z=rMin+Math.pow(rr(),3)*(rMax-rMin);sc.set(z*(.8+rr()*.6),z*(.7+rr()*.5),z*(.8+rr()*.6));m.compose(p,q,sc);im.setMatrixAt(i,m);
    const k=.3+rr()*.32,t=rr();c.setRGB(k*col[0]*(t<.3?1.1:.95),k*col[1]*(t<.3?.9:.95),k*col[2]);im.setColorAt(i,c)}
  im.instanceMatrix.needsUpdate=true;return im}
export const belt=new THREE.Group();belt.userData.vp=90;scene.add(belt);
belt.add(ringPoints(22000,AU*2.1,AU*3.3,AU*.5,5,0xcdbba0,1.4));
belt.add(rocks(2600,7,(rr,p)=>{const a=rr()*6.2832;let r=AU*(2.15+rr()*1.1);while(inGap(r))r=AU*(2.15+rr()*1.1);const y=(rr()-.5)*AU*.25*rr();p.set(Math.cos(a)*r,y,Math.sin(a)*r)},40,600,[1,.9,.8]));
export const trojRot=new THREE.Group();
{const root=new THREE.Group(),mid=new THREE.Group();root.rotation.y=-B.jupiter.d.Om*D2R;mid.rotation.x=-B.jupiter.d.inc*D2R;root.add(mid);mid.add(trojRot);scene.add(root);
  const R=dW(5.203),mk=(side)=>{const n=7000,rr=rng(11+side),pos=new Float32Array(n*3);for(let i=0;i<n;i++){const a=side*1.047+(rr()-.5)*.9,r=R+(rr()-.5)*AU*.5,y=(rr()-.5)*AU*.5;pos.set([Math.cos(a)*r,y,Math.sin(a)*r],i*3)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));return new THREE.Points(g,new THREE.PointsMaterial({size:1.4,sizeAttenuation:false,color:0xb8a48a,transparent:true,opacity:.8,depthWrite:false}))};
  trojRot.add(mk(1));trojRot.add(mk(-1))}
export const kuiper=new THREE.Group();scene.add(kuiper);
kuiper.add(ringPoints(20000,AU*30,AU*50,AU*8,21,0x8fb0d8,1.1));
kuiper.add(rocks(1500,22,(rr,p)=>{const a=rr()*6.2832,r=AU*(30+rr()*20),y=(rr()-.5)*AU*4*rr();p.set(Math.cos(a)*r,y,Math.sin(a)*r)},300,2500,[.9,.95,1.1]));
belt.children.forEach(c=>c.userData.region='mainbelt');kuiper.children.forEach(c=>c.userData.region='kuiper');
{const rr=rng(33),N=7000,pos=new Float32Array(N*3);for(let i=0;i<N;i++){const z=rr()*2-1,t=rr()*6.2832,q=Math.sqrt(1-z*z),R=AU*(5000+rr()*45000);pos.set([q*Math.cos(t)*R,z*R,q*Math.sin(t)*R],i*3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));const oortP=new THREE.Points(g,new THREE.PointsMaterial({size:2.4,sizeAttenuation:false,color:0xaad8ff,transparent:true,opacity:.75,depthWrite:false}));scene.add(oortP);oortP.userData.region='oort';window.__oortP=oortP}
{const hp=new THREE.Group(),mesh=new THREE.Mesh(new THREE.IcosahedronGeometry(1,3),new THREE.MeshBasicMaterial({color:0x6aa8ff,wireframe:true,transparent:true,opacity:.09,depthWrite:false}));
  const Rh=AU*120;mesh.scale.set(Rh,Rh*.82,Rh*1.05);mesh.position.z=-Rh*.1;hp.add(mesh);const fr=glow(0x5f9bff,1,2.0,.9);fr.scale.copy(mesh.scale);fr.position.copy(mesh.position);hp.add(fr);scene.add(hp);HP=[mesh,fr,Rh];mesh.userData.region='heliopause'}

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
  if(d.sat){if(!d._rec)d._rec=satellite.twoline2satrec(d.sat[0],d.sat[1]);const pv=satellite.propagate(d._rec,new Date(EPOCH_MS+S.t*1000));if(pv&&pv.position){const p=pv.position,ce=.9174,se=.3978;o.anchor.position.set(p.x/1000,(-p.y*se+p.z*ce)/1000,(p.y*ce+p.z*se)/1000)}return}
  if(d.type==='region'){if(d.dyn==='troj'){const th=(B.jupiter.nu||0)+1.047,R=dW(5.203);o.anchor.position.copy(orb3(B.jupiter.d.inc,B.jupiter.d.Om,R*Math.cos(th),R*Math.sin(th)))}return}
  if(d.pos&&!d.parent){if(d.spin)o.spinG.rotation.y=S.t/d.spin*6.2832;return}
  if(d.l2){const p=B.earth.anchor.position;o.anchor.position.copy(p).addScaledVector(tmpV.copy(p).normalize(),1500);return}
  if(d.r!=null&&!d.parent){const R=dW(d.r),la=d.lat*D2R,lo=d.lon*D2R;o.anchor.position.set(R*Math.cos(la)*Math.cos(lo),R*Math.sin(la),R*Math.cos(la)*Math.sin(lo));o.spinG.rotation.y=S.t*.5;return}
  if(d.hyp){const g=hypGeom(d),w=(d.w||0)*D2R;let M=(((S.t/d.vp+d.ph/6.2832)%1)+1)%1*2*g.Mm-g.Mm,H=Math.asinh(M/g.e);for(let i=0;i<10;i++)H-=(g.e*Math.sinh(H)-H-M)/(g.e*Math.cosh(H)-1);
    const p=hypAt(d,H),R=dW(p.r);o.anchor.position.copy(orb3(d.inc,d.Om||0,R*Math.cos(p.nu+w),R*Math.sin(p.nu+w)));o.nu=p.nu;o.rAU=p.r;if(d.spin)o.spinG.rotation.y=S.t/d.spin*6.2832;return}
  if(d.a){const w=(d.w||0)*D2R,M=d.ph+S.t/d.vp*6.2832,E=kepler(((M%6.2832)+6.2832)%6.2832,d.e),nu=2*Math.atan2(Math.sqrt(1+d.e)*Math.sin(E/2),Math.sqrt(1-d.e)*Math.cos(E/2)),r=d.a*(1-d.e*Math.cos(E)),R=dW(r);
    o.anchor.position.copy(orb3(d.inc,d.Om||0,R*Math.cos(nu+w),R*Math.sin(nu+w)));o.nu=nu;o.rAU=r}
  else if(d.orb){const e=d.e||0,M=(d.retro?-1:1)*(d.ph+S.t/d.vp*6.2832),E=kepler(((M%6.2832)+6.2832)%6.2832,e);o.anchor.position.copy(orb3(d.inc||0,0,d.orb*(Math.cos(E)-e),d.orb*Math.sqrt(1-e*e)*Math.sin(E)));if(d.tidal)o.spinG.rotation.y=M+1.57}
  if(!d.tidal&&d.spin)o.spinG.rotation.y=S.t/d.spin*6.2832;
  if(o.id==='earth')o.spinG.rotation.y=Math.PI/2+EARTH_GMST0-2.4015+S.t/86164.1*6.2832}
export function placeNow(o){if(o.parent)placeNow(o.parent);place(o);o.anchor.updateWorldMatrix(true,false);o.pos.setFromMatrixPosition(o.anchor.matrixWorld)}
export function updateWorld(){for(const o of list)o.prevPos.copy(o.pos);trojRot.rotation.y=-(B.jupiter.nu||0);for(const o of list)if(!o.hidden)place(o);scene.updateMatrixWorld();for(const o of list)if(!o.fixed&&!o.hidden){if(o.far)o.pos.copy(o.parent.pos).add(o.anchor.position);else o.pos.setFromMatrixPosition(o.anchor.matrixWorld)}tails();
  for(const o of list)if(o.clouds)o.clouds.rotation.y=S.t*1.2e-5;
  belt.rotation.y=S.t/belt.userData.vp*6.2832*.9;B.sun.rays.material.rotation=S.t*.05;sunLight.position.copy(B.sun.pos)}

// ---------- ҳаҷми намоишӣ: андозаи ҳақиқӣ, вале аз дур каме калонтар (ҳадди ақал ~нуқта) ----------
const DOTBASE={planet:.0011,dwarf:.0008,moon:.0008,star:.0011,hypo:.0008,exo:.0008};
const FLOOR={bh:.003,pulsar:.003,quasar:.004,nebula:.006,cluster:.005,galaxy:.0035,exo:.0042,star:.0042,planet:.0042,dwarf:.0042,moon:.0042,hypo:.0042,asteroid:.0016,comet:.0016,probe:.0016};
const _fw=new THREE.Vector3();
export function applyScale(cam,fovH){const cp=cam.position,k=fovH;
  {const trv=!!(B[S.focus]&&B[S.focus].d.dyn==='troj');const tr=trojRot.parent&&trojRot.parent.parent;if(tr&&tr.visible!==trv)tr.visible=trv;
   if(!window.__plcDone){window.__plcDone=1;for(const id of PLC){const ol=B[id]&&B[id].orbitLine;if(ol){ol.material.color.setHex(PLC_COL[id]);ol.material.blending=THREE.AdditiveBlending;ol.material.needsUpdate=true}}}
   const k=.25+.6*Math.min(1,Math.max(0,(Math.log10(Math.max(S.dist,1))-5.4)/.8));for(const id of PLC){const ol=B[id]&&B[id].orbitLine;if(ol&&ol.material.opacity!==k)ol.material.opacity=k}}
  {const dS=cp.length();if(window.__web&&window.__web.visible!==(dS>4e9))window.__web.visible=dS>4e9}
  {const dS=cp.length();if(regionVis.visible!==(dS<1.2e6||S.mode==='fly'||(B[S.focus]&&B[S.focus].d.type==='region')))regionVis.visible=(dS<1.2e6||S.mode==='fly'||(B[S.focus]&&B[S.focus].d.type==='region'))}
  {const dS=cp.length(),ov=dS>2.5e7;if(window.__oortP&&window.__oortP.visible!==ov)window.__oortP.visible=ov;if(HP&&HP[0]){HP[0].visible=HP[1].visible=ov&&cp.length()>HP[2]*.8}}
  {const rc=Math.hypot(cp.x,cp.z);const br=belt.children[1],kr=kuiper.children[1];if(br){const d=Math.max(0,AU*2.15-rc,rc-AU*3.25,Math.abs(cp.y)-AU*.3);const v=d<AU*.6;if(br.visible!==v)br.visible=v}
   if(kr){const d=Math.max(0,AU*30-rc,rc-AU*50,Math.abs(cp.y)-AU*4);const v=d<AU*10;if(kr.visible!==v)kr.visible=v}}
  const dFarHide=cp.length()<3e8&&S.mode!=='fly';_fw.set(0,0,-1).applyQuaternion(cam.quaternion);const th=Math.tan(cam.fov*Math.PI/360),halfAng=Math.atan(th*Math.sqrt(1+cam.aspect*cam.aspect))+.5;  // конуси дидан + ҳошияи 29° (пайдошавии ногаҳонӣ нест)
  {const sv=cp.length()>2e7||(B[S.focus]&&B[S.focus].d.type==='region');for(const m of shells)m.visible=sv&&cp.distanceTo(m.userData.c)>m.userData.R*.8}if(HP){const v=cp.length()>HP[2]*.8;HP[0].visible=HP[1].visible=v} // k = пиксел бар радиан
  for(const o of list){const d=o.d,t=d.type;if(t==='region')continue;
    const dist=Math.max(1e-9,cp.distanceTo(o.pos));
    let vis=true;if(o.parent&&o.parent.moonRange&&(t==='moon'||t==='probe'||t==='exo')){vis=cp.distanceTo(o.parent.pos)<o.parent.moonRange}
    if(o.id===S.focus)vis=true;
    if(S.surf&&o.id!==S.focus&&!(t==='planet'||o.id==='sun'||o.id==='moon'))vis=false;   // «замин»: ҳамаи системаҳои дур хуфтаанд (на дида мешаванд, на ҳисоб мешаванд)
    o.hidden=!vis;
    if(vis&&o.far&&dFarHide&&o.id!==S.focus&&['nebula','cluster','galaxy','bh','pulsar','quasar'].includes(t))vis=false;
    let show=vis;if(vis&&o.id!==S.focus&&S.mode!=='fly'||(vis&&S.mode==='fly'&&o.id!==S.focus)){const rv=(o.R*Math.max(o.s||1,1)+(o.ringR||0)+(o.tailL||0))*(o.id==='sun'?15:3);if(dist>rv){const ca=(o.pos.x-cp.x)*_fw.x+(o.pos.y-cp.y)*_fw.y+(o.pos.z-cp.z)*_fw.z;const ang=Math.acos(Math.max(-1,Math.min(1,ca/dist)));if(ang-Math.asin(Math.min(1,rv/dist))>halfAng)show=false}}
    if(o.anchor.visible!==show)o.anchor.visible=show;if(!show)continue;
    let af=FLOOR[t]||.002;if(d.far&&t==='star')af=.0028;else if(t==='planet'||t==='dwarf'||t==='star'||t==='moon'||t==='hypo'||t==='exo'){af=Math.max(DOTBASE[t]*Math.pow(Math.max(d.R*1000/6371,1e-3),.35),.0005)}
    if(o.tier>0&&o.id!==S.focus){const dA=dist/AU,f0=TIER_FULL[o.tier],f1=TIER_DUST[o.tier];let f=Math.min(1,Math.max(0,(f1-dA)/(f1-f0)));f=f*f*(3-2*f);o.dustF=f;af*=(o.tier>=2?.1:.2)+(o.tier>=2?.9:.8)*f;if(o.mesh&&o.mesh.material&&o.mesh.material.color&&Math.abs((o._tint||1)-(.42+.58*f))>.05){o._tint=.42+.58*f;o.mesh.material.color.setScalar(o._tint)}if(t==='dwarf'&&o.orbitLine&&o.orbitLine.visible!==(f>.3))o.orbitLine.visible=f>.3}else o.dustF=1;
    if(o.tier===0&&o.id!=='sun')af*=(window.__pb||1);
    const s=Math.max(1,af*dist/o.R);if(Math.abs(s-o.s)>1e-4*o.s){o.s=s;o.body.scale.setScalar(s);o.body.updateMatrixWorld(true)}
    if(o.id==='sun'){const cap=2e9/o.s,R=o.R,f0=Math.min(1,Math.max(0,(80*R-dist)/(60*R))),f=f0*f0*(3-2*f0);for(const sp of o.sunSp){const b=sp.userData.base,kf=sp.userData.far;if(kf){sp.scale.setScalar(Math.min(cap,Math.max(b,dist*kf)));sp.material.opacity=sp.userData.op*Math.min(1,Math.max(0,(dist/R-8)/30));if(sp===o.starRay)sp.material.rotation=performance.now()/1000*.03}else sp.scale.setScalar(Math.min(b,cap,Math.max(dist*.04,b*f)))}}
    if(o.ol){const px=o.R*s/dist*k;const v=px>9&&!o.hideGlobe;if(o.ol.visible!==v)o.ol.visible=v}
    if(o.mesh&&o.mesh.geometry.attributes.color&&o.id!=='sun'&&(t==='planet'||t==='dwarf'||t==='moon'||t==='asteroid'||t==='hypo'||t==='comet')){ // LOD: аз дур шабакаи сабук
      const g=o.mesh.geometry;if(o.hiGeo===undefined){o.hiGeo=g.attributes.position.count>1500?g:null;
        if(o.hiGeo){const ca=g.attributes.color,n=ca.count;let r=0,gg=0,b=0;for(let i=0;i<n;i+=7){r+=ca.getX(i);gg+=ca.getY(i);b+=ca.getZ(i)}const m=Math.ceil(n/7),lo=new THREE.IcosahedronGeometry(1,n>9000?3:1),c=new Float32Array(lo.attributes.position.count*3);for(let i=0;i<c.length;i+=3){c[i]=r/m;c[i+1]=gg/m;c[i+2]=b/m}lo.setAttribute('color',new THREE.BufferAttribute(c,3));o.loGeo=lo}}
      if(o.hiGeo){const px=o.R*s/dist*k,small=px<26;if(small!==!!o._small){o._small=small;o.mesh.geometry=small?o.loGeo:o.hiGeo;if(o.ol&&o.ol.visible)o.ol.geometry=o.mesh.geometry}}}}}
  {const sf=!!S.surf;if(sf){belt.visible=false;kuiper.visible=false;regionVis.visible=false;if(window.__oortP)window.__oortP.visible=false;if(HP&&HP[0])HP[0].visible=HP[1].visible=false;for(const m of shells)m.visible=false;if(window.__web)window.__web.visible=false}else{belt.visible=true;kuiper.visible=true}}

// ---------- минтақаҳо: абрҳо, қабатҳо, дум ----------
function gauss(r){return(r()+r()+r()-1.5)/.75}
function orbitCloud(c,seed){const rr=rng(seed),pos=new Float32Array(c.n*3);
  for(let i=0;i<c.n;i++){const a=c.a0+(c.a1-c.a0)*rr();let e=rr()*c.e;if(c.q)e=Math.max(0,1-c.q/a)*(.7+.3*rr());const E=rr()*6.2832,r=a*(1-e*Math.cos(E)),nu=2*Math.atan2(Math.sqrt(1+e)*Math.sin(E/2),Math.sqrt(1-e)*Math.cos(E/2)),w=rr()*6.2832,R=r*AU,inc=gauss(rr)*c.inc,Om=rr()*360;
    const v=orb3(inc,Om,R*Math.cos(nu+w),R*Math.sin(nu+w));pos.set([v.x,v.y,v.z],i*3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));return new THREE.Points(g,new THREE.PointsMaterial({size:c.sz||1.2,sizeAttenuation:false,color:c.col,transparent:true,opacity:.85,depthWrite:false}))}
export const regionVis=new THREE.Group();scene.add(regionVis);
const shells=[];const shellReg=(m,R,c)=>{m.userData.R=R;m.userData.c=c||new THREE.Vector3();shells.push(m)};
{let k=100;for(const o of list){const d=o.d;if(d.type!=='region')continue;const nv0=regionVis.children.length;
  if(d.stream){const P=B[d.stream].d,pts=ellPts(P),rr=rng(k++),n=4000,pos=new Float32Array(n*3);let best=1e30,bp=null;
    for(const q of pts){const dd=Math.abs(q.length()-AU);if(dd<best){best=dd;bp=q}}
    for(let i=0;i<n;i++){const q=pts[(rr()*pts.length)|0],j=AU*.04;pos.set([q.x+(rr()-.5)*j,q.y+(rr()-.5)*j,q.z+(rr()-.5)*j],i*3)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));regionVis.add(new THREE.Points(g,new THREE.PointsMaterial({size:1.3,sizeAttenuation:false,color:0xffe9a8,transparent:true,opacity:.55,depthWrite:false})));
    o.pos.copy(bp);o.anchor.position.copy(bp)}
  if(d.cloud)regionVis.add(orbitCloud(d.cloud,k++));
  if(d.hills){const rr=rng(77),n=6000,pos=new Float32Array(n*3);for(let i=0;i<n;i++){const z=(rr()*2-1)*.35,t=rr()*6.2832,q=Math.sqrt(1-z*z),R=AU*(2000+rr()*18000);pos.set([q*Math.cos(t)*R,z*R,q*Math.sin(t)*R],i*3)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));regionVis.add(new THREE.Points(g,new THREE.PointsMaterial({size:1.6,sizeAttenuation:false,color:0x9fd0ff,transparent:true,opacity:.7,depthWrite:false})))}
  if(d.disc){const m=new THREE.Mesh(new THREE.RingGeometry(AU*d.disc.r0,AU*d.disc.r1,96),new THREE.MeshBasicMaterial({color:d.disc.col,transparent:true,opacity:d.disc.op,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;regionVis.add(m)}
  if(d.shell){const R=AU*d.shell.r,m=new THREE.Mesh(new THREE.IcosahedronGeometry(1,3),new THREE.MeshBasicMaterial({color:d.shell.col,wireframe:true,transparent:true,opacity:.08,depthWrite:false}));m.scale.set(R*d.shell.sc[0],R*d.shell.sc[1],R*d.shell.sc[2]);regionVis.add(m);shellReg(m,R)}
  if(d.tail){const m=new THREE.Mesh(new THREE.ConeGeometry(1,1,24,1,true),new THREE.MeshBasicMaterial({color:0x6aa8ff,wireframe:true,transparent:true,opacity:.1,depthWrite:false}));m.rotation.x=-Math.PI/2;m.scale.set(AU*110,AU*340,AU*110);m.position.z=-AU*200;regionVis.add(m);shellReg(m,AU*90,m.position.clone())}
  for(let q=nv0;q<regionVis.children.length;q++)regionVis.children[q].userData.region=o.id}}
// ---------- Роҳи Шир, торҳои кайҳонӣ, қабатҳои азим ----------
export const mw=buildMilkyWay();cosmicRoot.add(mw);
{const web=buildCosmicWeb();cosmicRoot.add(web);window.__web=web;
  const shell=(r,col,sc,pos,op=.07)=>{const m=new THREE.Mesh(new THREE.IcosahedronGeometry(1,3),new THREE.MeshBasicMaterial({color:col,wireframe:true,transparent:true,opacity:op,depthWrite:false}));m.scale.set(r*sc[0],r*sc[1],r*sc[2]);m.position.set(...pos);cosmicRoot.add(m);shellReg(m,r,m.position.clone());return m};
  shell(45.7e9*LY,0xff9a4a,[1,1,1],[0,0,0],.05);               // канори Коиноти намоён (CMB)
  shell(300000*LY,0xa07aff,[1,1,.8],galToWorld(0,0,0),.05);     // ҳалои модаи сиёҳ
  shell(11000*LY,0xd070ff,[1,1,1.25],galToWorld(0,0,14000*LY),.1);shell(11000*LY,0xd070ff,[1,1,1.25],galToWorld(0,0,-14000*LY),.1)} // ҳубобҳои Ферми
// саҳнаи дур: тести чуқурӣ лозим нест (қабати наздик ҳамеша болост)
cosmicRoot.traverse(o=>{if(o.material){if(o.userData&&o.userData.ol)o.material=o.material.clone();[].concat(o.material).forEach(m=>{m.depthTest=false})}});
// ---------- суръат: ҷисмҳои статикӣ матритсаро нав намекунанд ----------
{const dyn=new Set([sky,sunLight,belt,trojRot,scene]);for(const o of list){dyn.add(o.anchor);if(o.body){dyn.add(o.body);dyn.add(o.spinG)}if(o.clouds)dyn.add(o.clouds)}
  B.sun.sunSp.forEach(x=>dyn.add(x));
  dyn.add(cosmicRoot);const frz=obj=>{if(!dyn.has(obj)){obj.updateMatrix();obj.matrixAutoUpdate=false}};scene.traverse(frz);cosmicRoot.traverse(frz)}
