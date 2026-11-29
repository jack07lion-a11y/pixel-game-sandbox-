// Ҷисмҳои коинот: маълумот + ранг/шакли low-poly (Disney-услуби)
import * as THREE from 'three';
import {noise,fbm,cl,ss,hx,mx,rng,makeCraters,craterAt,bands} from './noise.js';
import {isLand,nearLand,DESERTS,MOUNTS} from './earthmap.js';

export const D2R=Math.PI/180;
// масофаи фишурда (AU -> воҳиди ҷаҳон)
export const AU=149597.87; // 1 воҳид = 1000 км (масштаби ҳақиқӣ)
export const dW=a=>a*AU;
const TONE=(()=>{const d=new Uint8Array([70,120,175,225,255]);const t=new THREE.DataTexture(d,5,1,THREE.RedFormat);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t})();
const lin=c=>[Math.pow(c[0],2.2),Math.pow(c[1],2.2),Math.pow(c[2],2.2)];

// ---------- умумӣ: сфераи low-poly бо рангҳои ҳар рӯя ----------
export function lowPoly(detail,colFn,dispFn,seed=1){
  const g=new THREE.IcosahedronGeometry(1,detail),p=g.attributes.position,n=p.count,col=new Float32Array(n*3),r=rng(seed*977);
  const dirs=[];
  for(let i=0;i<n;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),l=Math.hypot(x,y,z);dirs.push(x/l,y/l,z/l)}
  const info=(x,y,z)=>({x,y,z,lat:Math.asin(cl(y,-1,1)),lon:Math.atan2(x,z)});
  for(let i=0;i<n;i++){const x=dirs[i*3],y=dirs[i*3+1],z=dirs[i*3+2],d=dispFn?dispFn(info(x,y,z)):0,k=1+d;p.setXYZ(i,x*k,y*k,z*k)}
  for(let t=0;t<n;t+=3){let x=0,y=0,z=0;for(let j=0;j<3;j++){x+=dirs[(t+j)*3];y+=dirs[(t+j)*3+1];z+=dirs[(t+j)*3+2]}
    const l=Math.hypot(x,y,z);x/=l;y/=l;z/=l;let c=colFn(info(x,y,z));const jt=1+(r()-.5)*.05;
    c=lin([cl(c[0]*jt),cl(c[1]*jt),cl(c[2]*jt)]);for(let j=0;j<3;j++){col[(t+j)*3]=c[0];col[(t+j)*3+1]=c[1];col[(t+j)*3+2]=c[2]}}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();return g}
if(typeof window!=='undefined')window.SUNU=window.SUNU||{value:0};
// мултфилмӣ: 5 зина + нури канорӣ (rim) барои намуди зебо
export const toon=(extra={})=>{const m=new THREE.MeshToonMaterial(Object.assign({vertexColors:true,gradientMap:TONE},extra));
  m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>','float rimv=pow(1.0-saturate(dot(normal,normalize(vViewPosition))),2.6);outgoingLight+=vec3(.22,.3,.55)*rimv*.5;\n#include <opaque_fragment>')};
  m.customProgramCacheKey=()=>'toonrim';return m};
const OUT=new THREE.MeshBasicMaterial({color:0x140c2e,side:THREE.BackSide});
export function outline(geo,s=1.035){const m=new THREE.Mesh(geo,OUT);m.scale.setScalar(s);m.userData.ol=1;return m}
// атмосфера (Френел)
export function glow(color,scale=1.18,pw=2.6,k=1.2){
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(color)},p:{value:pw},k:{value:k}},
    vertexShader:'varying vec3 vN;varying vec3 vV;void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader:'uniform vec3 c;uniform float p;uniform float k;varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),p);gl_FragColor=vec4(c*f*k,f);}'});
  const s=new THREE.Mesh(new THREE.IcosahedronGeometry(1,5),m);s.scale.setScalar(scale);s.renderOrder=2;return s}
let _glowTex;export function glowTex(){if(_glowTex)return _glowTex;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(.6,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return _glowTex=new THREE.CanvasTexture(c)}
export function rayTex(n=12){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.translate(128,128);x.fillStyle='#fff';
  for(let i=0;i<n;i++){x.save();x.rotate(i*6.2832/n);x.beginPath();x.moveTo(0,-128);x.lineTo(-7,-44);x.lineTo(7,-44);x.closePath();x.globalAlpha=i%2?.55:.9;x.fill();x.restore()}return new THREE.CanvasTexture(c)}
// ҳалқа (rang+alpha вобаста ба t∈[0,1])
export function ringMesh(rIn,rOut,fn,seg=72,rad=36){
  const g=new THREE.RingGeometry(rIn,rOut,seg,rad),p=g.attributes.position,col=new Float32Array(p.count*4);
  for(let i=0;i<p.count;i++){const t=(Math.hypot(p.getX(i),p.getY(i))-rIn)/(rOut-rIn),c=fn(t),l=lin(c);col[i*4]=l[0];col[i*4+1]=l[1];col[i*4+2]=l[2];col[i*4+3]=c[3]}
  g.setAttribute('color',new THREE.BufferAttribute(col,4));
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,side:THREE.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;return m}

// ---------- ранглар ----------
const H=hx;
function gasGiant(pal,k,warp,soft,extra){return d=>{const w=(fbm(d.x*3,d.y*7,d.z*3,4)-.5)*warp,v=d.lat*k+w;let c=bands(v,pal,soft);return extra?extra(d,c):c}}

const SPECS={
sun:{detail:20,col:d=>{const n=fbm(d.x*5,d.y*5,d.z*5,4);let c=mx(H(0xff9a00),H(0xffe24a),ss(.3,.75,n));const sp=ss(.74,.8,fbm(d.x*3+9,d.y*3,d.z*3,3));return mx(c,H(0xd45500),sp*.8)}},
mercury:{detail:22,cr:[36,11,.05,.30],col:(d,cs)=>{const n=fbm(d.x*4,d.y*4,d.z*4,3);let c=mx(H(0xa89d92),H(0xcfc4b6),n);return mx(c,H(0x6f655d),cs.sh<0?-cs.sh*.75:0)}},
venus:{detail:24,col:d=>bands(d.lat*3+(fbm(d.x*2,d.y*5,d.z*2,3)-.5)*3,[H(0xf2d58a),H(0xe8b25a),H(0xf7e6b0),H(0xdb9f52)],.4)},
earth:{detail:34},
mars:{detail:26,disp:d=>(fbm(d.x*3,d.y*3,d.z*3,4)-.5)*.045+ss(.93,.995,Math.cos(d.lat-.31)*Math.cos(Math.atan2(Math.sin(d.lon+2.3),Math.cos(d.lon+2.3)))>0?(Math.sin(d.lat)*Math.sin(.31)+Math.cos(d.lat)*Math.cos(.31)*Math.cos(d.lon+2.3)):0)*.05,
  col:d=>{const n=fbm(d.x*3.5,d.y*3.5,d.z*3.5,4);let c=mx(H(0xc2491c),H(0xe39a62),ss(.35,.75,n));c=mx(c,H(0x7c3326),ss(.62,.7,fbm(d.x*2+4,d.y*2,d.z*2,3))*.8);
    const vm=ss(.12,0,Math.abs(d.lat+.1))*ss(-1.6,-1.3,d.lon)*ss(-.1,-.4,d.lon);c=mx(c,H(0x6a2a1f),vm*.9);
    const pole=Math.abs(d.lat)-(1.38+(n-.5)*.18);return mx(c,H(0xfdfdff),ss(0,.04,pole))}},
jupiter:{detail:36,col:gasGiant([H(0xf3e3c4),H(0xd9954f),H(0xfbf3e2),H(0xa8643c),H(0xf0dcb4),H(0xc9a06b),H(0xb5653a),H(0xf3e3c4)],5.2,1.1,.25,(d,c)=>{
  let dl=d.lon-.7;dl=Math.atan2(Math.sin(dl),Math.cos(dl));const dx=dl*Math.cos(d.lat)/.26,dy=(d.lat+.39)/.12,r=dx*dx+dy*dy;
  if(r<1){const sw=fbm(d.x*14,d.y*14,d.z*14,2);return mx(mx(H(0xd2492f),H(0xf08a5a),ss(.2,.95,r)*.7+sw*.25),c,ss(.8,1,r))}return c})},
saturn:{detail:30,col:gasGiant([H(0xf3e2ae),H(0xe6c98c),H(0xf8edc8),H(0xdbbb7a),H(0xefd9a0)],3.4,.7,.35,(d,c)=>d.lat>1.34?mx(c,H(0x9a93b3),.55):c)},
uranus:{detail:22,col:gasGiant([H(0x9fe6ea),H(0xb6f0f0),H(0x8ddce6)],2,.6,.5)},
neptune:{detail:24,col:gasGiant([H(0x3a63e0),H(0x5a8af5),H(0x2f4fc8),H(0x4a74ec)],3.2,.9,.3,(d,c)=>{
  let dl=d.lon-.5;dl=Math.atan2(Math.sin(dl),Math.cos(dl));const dx=dl*Math.cos(d.lat)/.3,dy=(d.lat+.35)/.14,r=dx*dx+dy*dy;if(r<1)return mx(H(0x1a2a88),c,ss(.5,1,r));
  const wc=ss(.62,.75,fbm(d.x*7+3,d.y*18,d.z*7,3))*ss(.5,.2,Math.abs(d.lat+.6));return mx(c,H(0xf4f8ff),wc*.8)})},
pluto:{detail:18,cr:[10,5,.1,.3],col:(d,cs)=>{const n=fbm(d.x*3,d.y*3,d.z*3,3);let c=mx(H(0xb89572),H(0xd7bd9a),n);
  const h=(la,lo,r)=>{let dl=d.lon-lo;dl=Math.atan2(Math.sin(dl),Math.cos(dl));const dx=dl*Math.cos(d.lat),dy=d.lat-la;return 1-ss(r*.85,r,Math.hypot(dx,dy))};
  const heart=Math.max(h(.5,2.9,.45),h(.05,3.2,.5));c=mx(c,H(0xf6ecdc),heart);const dk=ss(.22,.02,Math.abs(d.lat+.05+(fbm(d.x*3,d.y*3,d.z*3,2)-.5)*.5))*ss(.4,.7,fbm(d.x*4+2,d.y*4,d.z*4,2));return mx(c,H(0x6a4a3a),dk*.55)}},
ceres:{detail:12,cr:[26,21,.06,.26],col:(d,cs)=>{let c=mx(H(0x8d8a84),H(0xb2aea6),fbm(d.x*4,d.y*4,d.z*4,3));c=mx(c,H(0x5e5b57),cs.sh<0?-cs.sh*.7:0);
  let dl=d.lon-4.17;dl=Math.atan2(Math.sin(dl),Math.cos(dl));return mx(c,H(0xffffff),1-ss(.06,.1,Math.hypot(dl*Math.cos(d.lat),d.lat-.33)))}},
// моҳҳо
moon:{detail:20,cr:[46,3,.04,.28],col:(d,cs)=>{let c=mx(H(0xc8c5be),H(0xe8e4dc),fbm(d.x*5,d.y*5,d.z*5,3));
  const mare=ss(.52,.6,fbm(d.x*1.8+5,d.y*1.8,d.z*1.8,3))*ss(-1.9,-1.1,-Math.abs(d.lon+.2)*1.0-0);c=mx(c,H(0x7e7c7c),mare*.85);return mx(c,H(0x8f8c88),cs.sh<0?-cs.sh*.6:0)}},
phobos:{detail:5,cr:[8,2,.2,.5],pot:[1.5,1.2,1.1],col:(d,cs)=>mx(mx(H(0x7d7165),H(0xa39688),fbm(d.x*5,d.y*5,d.z*5,2)),H(0x4b433b),cs.sh<0?-cs.sh*.7:0)},
deimos:{detail:5,cr:[4,9,.2,.5],pot:[1.3,1.1,1.0],col:d=>mx(H(0x9a8d7e),H(0xb9ac9a),fbm(d.x*4,d.y*4,d.z*4,2))},
io:{detail:14,col:d=>{let c=mx(H(0xf0dc50),H(0xf7ef9a),fbm(d.x*4,d.y*4,d.z*4,3));c=mx(c,H(0xdc8a2c),ss(.62,.7,fbm(d.x*6+2,d.y*6,d.z*6,2))*.9);
  const v=ss(.78,.8,fbm(d.x*9+11,d.y*9,d.z*9,2));return mx(c,H(0x4a2b24),v)}},
europa:{detail:14,col:d=>{let c=mx(H(0xefe4cf),H(0xfaf4e6),fbm(d.x*3,d.y*3,d.z*3,3));const cr=1-Math.abs(fbm(d.x*5+8,d.y*5,d.z*5,3)*2-1);return mx(c,H(0xb27a52),ss(.9,.97,cr)*.85)}},
ganymede:{detail:16,cr:[28,8,.04,.2],col:(d,cs)=>{let c=mx(H(0x8d8379),H(0xb6aa98),fbm(d.x*4,d.y*4,d.z*4,3));c=mx(c,H(0xd9d1c2),ss(.58,.68,fbm(d.x*3+5,d.y*3,d.z*3,3))*.8);return mx(c,H(0x5e564e),cs.sh<0?-cs.sh*.5:0)}},
callisto:{detail:16,cr:[70,9,.03,.2],col:(d,cs)=>{let c=mx(H(0x4f4137),H(0x6e5d4e),fbm(d.x*5,d.y*5,d.z*5,3));return mx(c,H(0xe0d8cc),cs.sh>0?cs.sh*1.2:0)}},
titan:{detail:14,col:d=>bands(d.lat*2.4+(fbm(d.x*2,d.y*2,d.z*2,2)-.5)*1.2,[H(0xe6a53d),H(0xf0be5c),H(0xd68a2e)],.45)},
enceladus:{detail:10,cr:[12,13,.06,.2],col:(d,cs)=>{let c=mx(H(0xd5e4ee),H(0xe6f0f6),fbm(d.x*4,d.y*4,d.z*4,2));const st=ss(-.95,-1.3,d.lat)*(.5+.5*Math.sin(d.lon*9));return mx(c,H(0x7ccbee),st)}},
rhea:{detail:11,cr:[40,14,.05,.22],col:(d,cs)=>mx(mx(H(0xc2beb6),H(0xe3dfd6),fbm(d.x*4,d.y*4,d.z*4,3)),H(0x8d8982),cs.sh<0?-cs.sh*.6:0)},
triton:{detail:12,col:d=>{let c=mx(H(0xdcb8a8),H(0xf0d6c8),fbm(d.x*3,d.y*3,d.z*3,3));c=mx(c,H(0xb98a86),ss(.62,.72,fbm(d.x*7,d.y*7,d.z*7,3))*.7);return mx(c,H(0xfff0f0),ss(-.9,-1.2,d.lat))}},
charon:{detail:10,cr:[14,17,.06,.22],col:(d,cs)=>{let c=mx(H(0x9c9892),H(0xbdb9b2),fbm(d.x*4,d.y*4,d.z*4,3));c=mx(c,H(0xa5543a),ss(1.0,1.3,d.lat)*.85);return mx(c,H(0x6f6b66),cs.sh<0?-cs.sh*.5:0)}}
};

// ---------- Замин ----------
function earthCol(d){const la=d.lat/D2R,lo=d.lon/D2R;
  if(!isLand(la,lo)){const sh=nearLand(la,lo,3);let c=sh?H(0x52c0f0):mx(H(0x2a6fd6),H(0x3b86e6),fbm(d.x*3,d.y*3,d.z*3,2));if(Math.abs(la)>72)c=mx(c,H(0xeaf6ff),ss(72,77,Math.abs(la)+(fbm(d.x*5,d.y*5,d.z*5,2)-.5)*8));return c}
  const al=Math.abs(la),n=fbm(d.x*4,d.y*4,d.z*4,3);let c;
  if(al>66||(la>60&&lo>-60&&lo<-12))return mx(H(0xe9f2f8),H(0xffffff),n);
  if(al<14)c=mx(H(0x2f9a45),H(0x56b84c),n);else if(al<26)c=mx(H(0x5cb04a),H(0x92c552),n);else if(al<45)c=mx(H(0x78b447),H(0xa3c25a),n);else if(al<58)c=mx(H(0x3f8a4a),H(0x66a352),n);else c=mx(H(0x5d8f58),H(0xbfcba0),n);
  for(const r of DESERTS){const e=(fbm(d.x*5+1,d.y*5,d.z*5,2)-.5)*9;if(lo>r[0]+e&&lo<r[1]-e&&la>r[2]+e&&la<r[3]-e){c=mx(H(0xe0bf6e),H(0xf0d98c),n);break}}
  let mt=0;for(const m of MOUNTS){const cx=(m[0]+m[1])/2,cy=(m[2]+m[3])/2,rx=(m[1]-m[0])/2,ry=(m[3]-m[2])/2,q=1-Math.hypot((lo-cx)/rx,(la-cy)/ry);if(q>0)mt=Math.max(mt,q*m[4]*(.55+.9*fbm(d.x*8,d.y*8,d.z*8,2)))}
  if(mt>.18)c=mx(c,H(0x9b8e7f),ss(.18,.4,mt));if(mt>.5)c=mx(c,H(0xffffff),ss(.5,.7,mt));return c}
function earthDisp(d){const la=d.lat/D2R,lo=d.lon/D2R;if(!isLand(la,lo))return 0;let mt=0;
  for(const m of MOUNTS){const cx=(m[0]+m[1])/2,cy=(m[2]+m[3])/2,rx=(m[1]-m[0])/2,ry=(m[3]-m[2])/2,q=1-Math.hypot((lo-cx)/rx,(la-cy)/ry);if(q>0)mt=Math.max(mt,q*m[4]*(.55+.9*fbm(d.x*8,d.y*8,d.z*8,2)))}
  return .012+fbm(d.x*5,d.y*5,d.z*5,3)*.012+mt*.045}
function cloudMesh(){const g=new THREE.IcosahedronGeometry(1,13),p=g.attributes.position,pos=[];
  const cen=(t)=>{let x=0,y=0,z=0;for(let j=0;j<3;j++){x+=p.getX(t+j);y+=p.getY(t+j);z+=p.getZ(t+j)}const l=Math.hypot(x,y,z);return[x/l,y/l,z/l]};
  for(let t=0;t<p.count;t+=3){const c=cen(t),n=fbm(c[0]*2.6+3,c[1]*3.4,c[2]*2.6,3),band=.1*Math.cos(c[1]*5.5);if(n+band>.69){for(let j=0;j<3;j++){const x=p.getX(t+j),y=p.getY(t+j),z=p.getZ(t+j),k=1+.015+fbm(x*6,y*6,z*6,2)*.035;pos.push(x*k,y*k,z*k)}}}
  const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));gg.computeVertexNormals();
  return new THREE.Mesh(gg,new THREE.MeshToonMaterial({color:0xffffff,gradientMap:TONE,transparent:true,opacity:.93}))}

// ---------- ҷисмҳои хурд: спецификатсияи автоматӣ ----------
const PAL={lava:[0x2a1410,0xff6a1a],ocean:[0x2a6fd6,0x86d0ff],gas:[0xd9a066,0xf5deb3],hotgas:[0xff8040,0xffd080],hotblue:[0x2a50ff,0x80b0ff],rock:[0x8d8378,0xb3a899],ice:[0xa9b6c0,0xd3dee6],dark:[0x4a4440,0x6e655d],red:[0x7a4c40,0xa9745f],tan:[0xa89478,0xd0bf9d]};
const hashI=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
export function genSpec(d){const p=PAL[d.look]||PAL.rock,a=H(p[0]),b=H(p[1]),big=d.R>.45,h=hashI(d.id);
  let pot=null;if(Array.isArray(d.pot))pot=d.pot;else if(d.pot)pot=[1+((h%100)/100)*.5,1,.72+(((h>>7)%100)/100)*.3];
  const gasy=['gas','hotgas','hotblue'].includes(d.look);
  if(gasy)return{detail:12,cr:[0,1,.1,.2],pot:null,col:(dd)=>bands(dd.lat*4+(fbm(dd.x*3,dd.y*6,dd.z*3,3)-.5)*1.4,[a,b,mx(a,b,.5),b],.3)};
  return{detail:d.R>.7?9:d.R>.4?7:d.R>.2?5:4,cr:[big?20:9,h%97+3,.08,.3],pot,col:(dd,cs)=>mx(mx(mx(a,b,fbm(dd.x*4+h%7,dd.y*4,dd.z*4,3)),H(d.look==='ice'?0x7a8a96:0x26221e),cs.sh<0?-cs.sh*.55:0),H(0xffffff),d.look==='ice'&&cs.sh>0?cs.sh*.4:0)}}
function mergeGeo(a,b){const g=new THREE.BufferGeometry();for(const k of['position','color']){const x=a.attributes[k].array,y=b.attributes[k].array,r=new Float32Array(x.length+y.length);r.set(x);r.set(y,x.length);g.setAttribute(k,new THREE.BufferAttribute(r,3))}g.computeVertexNormals();return g}
// киштӣ
export function buildProbe(){const g=new THREE.Group(),m=c=>new THREE.MeshToonMaterial({color:c,gradientMap:TONE});
  const body=new THREE.Mesh(new THREE.BoxGeometry(.7,.5,.7),m(0xd9b24a));g.add(body);
  const dish=new THREE.Mesh(new THREE.ConeGeometry(.55,.3,10,1,true),new THREE.MeshToonMaterial({color:0xf2f2f2,gradientMap:TONE,side:THREE.DoubleSide}));dish.position.set(0,.4,0);g.add(dish);
  for(const s of[-1,1]){const pn=new THREE.Mesh(new THREE.BoxGeometry(.9,.03,.5),m(0x2a4a9a));pn.position.set(s*.85,0,0);g.add(pn)}
  const bm=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,1.2,4),m(0x999999));bm.rotation.z=Math.PI/2;bm.position.set(0,-.1,-.6);bm.rotation.y=1.2;g.add(bm);
  return g}

// ---------- ҷисми умумӣ сохтан ----------
export function buildBody(id,dd){
  const sp=SPECS[id]||genSpec(dd),grp=new THREE.Group(),extra={};
  let geo;
  if(id==='earth'){geo=lowPoly(sp.detail,earthCol,earthDisp,3)}
  else{
    const cs=sp.cr?makeCraters(sp.cr[0],sp.cr[1]*13+5,sp.cr[2],sp.cr[3]):null;
    const dispF=d=>{let v=0;if(cs){v+=craterAt(cs,d.x,d.y,d.z)[0]*.03}if(sp.disp)v+=sp.disp(d);if(sp.pot){const q=sp.pot,mq=Math.max(q[0],q[1],q[2]),m=Math.sqrt(1/(d.x*d.x/(q[0]*q[0])+d.y*d.y/(q[1]*q[1])+d.z*d.z/(q[2]*q[2])))/mq;v+=m-1+(fbm(d.x*3,d.y*3,d.z*3,2)-.5)*.12}return v};
    const colF=d=>sp.col(d,{sh:cs?craterAt(cs,d.x,d.y,d.z)[1]:0});
    geo=lowPoly(sp.detail,colF,dispF,hashI(id)%97+3);
    if(dd&&dd.bilobe){const g2=lowPoly(sp.detail,colF,dispF,5),g1=geo;g1.scale(.62,.62,.58);g1.translate(-.5,0,0);g2.scale(.5,.5,.46);g2.translate(.58,0,0);geo=mergeGeo(g1,g2)}
  }
  let mat;if(id==='sun'){mat=new THREE.MeshBasicMaterial({vertexColors:true});mat.onBeforeCompile=sh=>{sh.uniforms.uT=window.SUNU;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vP;uniform float uT;').replace('#include <opaque_fragment>','outgoingLight*=1.0+.2*sin(uT*.9+vP.x*14.+vP.y*11.)*sin(uT*.7+vP.z*13.-vP.x*9.);\n#include <opaque_fragment>')};mat.customProgramCacheKey=()=>'sunanim'}else mat=toon();
  const mesh=new THREE.Mesh(geo,mat);grp.add(mesh);extra.mesh=mesh;
  let ol=null;if(id!=='sun'){ol=outline(geo);grp.add(ol)}
  return {group:grp,mesh,ol,extra};
}
export {SPECS,cloudMesh};
