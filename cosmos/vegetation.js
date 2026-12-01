// Растаниҳо: дарахт, нахл, бутта, гул, кактус — instanced, дар гирди бозингар (радиуси ~250 м), аз навъи замин (E.trait)
import * as THREE from 'three';
import {mergeGeometries} from './lib/BufferGeometryUtils.js';
import {E,traitAt,isWater,heightAt} from './earthdata.js';
import {S0,surfaceH} from './surface.js';
import {addWind} from './wind.js';

const V3=THREE.Vector3,Q=THREE.Quaternion;
const col=(g,hex)=>{const c=new THREE.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
const ni=g=>g.index?g.toNonIndexed():g;
const cyl=(r1,r2,h,seg,y,hex)=>{const g=new THREE.CylinderGeometry(r1,r2,h,seg,1);g.translate(0,y,0);return col(ni(g),hex)};
const cone=(r,h,seg,y,hex)=>{const g=new THREE.ConeGeometry(r,h,seg,1);g.translate(0,y,0);return col(ni(g),hex)};
const ico=(r,sx,sy,sz,x,y,z,hex,det=0)=>{const g=new THREE.IcosahedronGeometry(r,det);g.scale(sx,sy,sz);g.translate(x,y,z);return col(ni(g),hex)};
const TYPES={
  conifer:{geo:()=>mergeGeometries([cyl(.22,.3,1.6,4,.8,0x5a3a22),cone(2.3,4.2,5,3.5,0x1f4d2b),cone(1.5,3.4,5,6.4,0x2c6844)]),max:450,R:230,h:[.8,1.7]},
  broad:{geo:()=>mergeGeometries([cyl(.28,.4,3.2,4,1.6,0x6b4a2c),ico(2.4,1,.85,1,0,4.8,0,0x3f7d2f,0),ico(1.5,1,.9,1,1.3,5.8,.6,0x4f9139,0)]),max:450,R:220,h:[.8,1.5]},
  palm:{geo:()=>mergeGeometries([cyl(.18,.28,7,4,3.5,0x8a6b45),...[0,1,2,3,4].map(i=>{const g=new THREE.ConeGeometry(.35,4,3);g.rotateZ(1.25);g.translate(2,0,0);g.rotateY(i*1.2566);g.translate(0,7,0);return col(ni(g),0x3d9a3a)})]),max:150,R:180,h:[.8,1.3]},
  bush:{geo:()=>mergeGeometries([ico(1.0,1,.72,1,0,.5,0,0x4d7a32,0)]),max:600,R:110,h:[.6,1.4]},
  flower:{geo:()=>mergeGeometries([cone(.1,.5,3,.25,0x3d8a3a),(()=>{const g=new THREE.ConeGeometry(.16,.22,4);g.translate(0,.6,0);return col(ni(g),0xffffff)})()]),max:1200,R:45,h:[.8,1.3]},
  fern:{geo:()=>mergeGeometries([0,1,2,3,4,5,6].map(i=>{const g=new THREE.ConeGeometry(.16,1.3,3,1);g.scale(1,1,.25);g.translate(0,.65,0);g.rotateX(1.0);g.rotateY(i*.8976);return col(ni(g),i%2?0x3f8a3a:0x4f9a40)})),max:500,R:70,h:[.7,1.5]},
  mush:{geo:()=>mergeGeometries([cyl(.03,.04,.12,5,.06,0xf0e8d8),(()=>{const g=new THREE.SphereGeometry(.09,7,3,0,Math.PI*2,0,Math.PI/2);g.translate(0,.11,0);return col(ni(g),0xc8322a)})(),ico(.016,1,.5,1,.04,.18,.03,0xffffff,0),ico(.014,1,.5,1,-.04,.17,-.02,0xffffff,0)]),max:200,R:30,h:[.8,1.6]},
  rock:{geo:()=>mergeGeometries([ico(1,1.3,.7,1,0,.2,0,0x8a857c,0),ico(.55,1,.8,1,.9,.1,.4,0x9a948a,0)]),max:220,R:200,h:[.25,1.6],still:1},
  log:{geo:()=>mergeGeometries([(()=>{const g=new THREE.CylinderGeometry(.22,.26,4.2,6,1);g.rotateZ(Math.PI/2);g.translate(0,.22,0);return col(ni(g),0x6b4e32)})(),(()=>{const g=new THREE.CylinderGeometry(.05,.06,.9,4,1);g.rotateZ(.7);g.translate(.8,.45,.1);return col(ni(g),0x5a4028)})()]),max:60,R:120,h:[.8,1.2],still:1},
  cactus:{geo:()=>mergeGeometries([cyl(.28,.34,3,5,1.5,0x4f8a4a),cyl(.14,.16,1,4,.6,0x4f8a4a).translate(.55,1.3,0)]),max:120,R:150,h:[.7,1.3]}};
let root,meshes={},ready=false,anc=null,lastL0=new V3(),dummy=new THREE.Object3D();
export function initVeg(scene){root=new THREE.Group();root.visible=false;scene.add(root);
  const mat=addWind(new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.92,metalness:0}),.14,7),still=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.95,metalness:0});
  for(const k in TYPES){const t=TYPES[k],m=new THREE.InstancedMesh(t.geo(),t.still?still:mat,t.max);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.setColorAt(0,new THREE.Color(1,1,1));root.add(m);meshes[k]=m}
  ready=true}
const hash=(i,j,k)=>{let h=(i*374761393+j*668265263+k*2147483647)|0;h=(h^(h>>>13))*1274126177|0;h^=h>>>16;return(h>>>0)/4294967296};
const _c=new THREE.Color();
const tint=(m,idx,hexA,hexB,t)=>{_c.set(hexA).lerp(new THREE.Color(hexB),t);m.setColorAt(idx,_c)};
let _P=new V3(),_n=new V3();
// ҷамъоварии растаниҳо дар гирди нуқтаи анкор
function rebuild(o,P,up,sq){const inv=sq.clone().invert(),Rm=o.R*1e6;
  // анкор дар чаҳорчӯбаи сайёра (метр)
  const A=_P.copy(P).sub(o.pos).normalize().multiplyScalar(Rm).applyQuaternion(inv).clone();
  const E1=S0.E1.clone(),U=A.clone().normalize(),E2=new V3().crossVectors(U,E1).normalize();E1.crossVectors(E2,U).normalize();   // чаҳорчӯбаи маҳаллӣ дар сайёра
  anc={A,E1,U,E2,L0:S0.L0.clone(),o};
  const cnt={};for(const k in TYPES)cnt[k]=0;const cs=11,N=23,L0=S0.L0;
  for(let j=-N;j<=N;j++)for(let i=-N;i<=N;i++){
    const r0=hash(i,j,1),r1=hash(i,j,2);const x0=(i+r0)*cs,y0=(j+r1)*cs,rr=Math.hypot(x0,y0);if(rr>cs*N)continue;
    _n.copy(A).addScaledVector(E1,x0).addScaledVector(E2,y0).normalize();
    const lat=Math.asin(Math.max(-1,Math.min(1,_n.y)))*180/Math.PI,lon=Math.atan2(_n.x,_n.z)*180/Math.PI;
    if(isWater(lat,lon))continue;
    const [veg,sand,snow,wet]=traitAt(lat,lon);if(snow>.75)continue;
    const al=Math.abs(lat);
    const dens=[];
    // тип ва миқдор
    const forest=veg*(1-sand*.9)*(1-snow);
    if(forest>.25){const nT=Math.min(3,Math.round(Math.pow(forest,1.3)*(2.6+wet*1.2)*(0.5+hash(i,j,3))));
      const con=al>50||(al>38&&forest<.7);const palm=al<24&&forest>.5&&hash(i,j,9)<.35;
      for(let q=0;q<nT;q++)dens.push(palm?'palm':con?'conifer':'broad')}
    const nB=Math.round((veg*1.6+sand*.7*(veg>.04?1:0)+.2)*hash(i,j,4)*2.2);for(let q=0;q<nB;q++)dens.push('bush');
    if(veg>.22&&veg<.7&&sand<.4&&hash(i,j,5)>.6&&al<62)for(let q=0;q<5;q++)dens.push('flower');
    if(sand>.55&&veg>.03&&al<42&&hash(i,j,6)<.22)dens.push('cactus');
    if(forest>.35&&wet>.15&&hash(i,j,7)<.55)for(let q=0;q<3;q++)dens.push('fern');
    if(forest>.3&&hash(i,j,8)<.3)for(let q=0;q<2;q++)dens.push('mush');
    if(hash(i,j,11)<.06+sand*.12+(1-veg)*.08)dens.push('rock');
    if(forest>.45&&hash(i,j,12)<.05)dens.push('log');
    for(let q=0;q<dens.length;q++){const k=dens[q],m=meshes[k],T=TYPES[k];if(cnt[k]>=T.max||rr>T.R)continue;
      const jx=k==='flower'?(hash(i,j,20+q)-.5)*cs*.9:(hash(i,j,10+q)-.5)*cs*.8,jy=k==='flower'?(hash(i,j,30+q)-.5)*cs*.9:(hash(i,j,40+q)-.5)*cs*.8;
      const x=x0+jx,y=y0+jy;
      // баландии замин дар ин нуқта
      _n.copy(A).addScaledVector(E1,x).addScaledVector(E2,y).normalize();const ps=_n.clone().multiplyScalar(Rm);
      const lat2=Math.asin(Math.max(-1,Math.min(1,_n.y)))*180/Math.PI,lon2=Math.atan2(_n.x,_n.z)*180/Math.PI;
      const hh=heightAt(lat2,lon2,ps.x-L0.x,ps.y-L0.y,ps.z-L0.z);
      if(hh>3300*(1-Math.min(1,al/80)*0.3)&&k!=='bush')continue;                    // болотар аз ҳадди дарахт
      const drop=(x*x+y*y)/(2*Rm);
      const sc=T.h[0]+(T.h[1]-T.h[0])*hash(i,j,50+q);
      dummy.position.set(x,hh-drop,-y);dummy.rotation.set((hash(i,j,60+q)-.5)*.08,hash(i,j,70+q)*6.2832,(hash(i,j,80+q)-.5)*.08);dummy.scale.set(sc*(.85+.3*hash(i,j,90+q)),sc,sc*(.85+.3*hash(i,j,95+q)));dummy.updateMatrix();
      const idx=cnt[k]++;m.setMatrixAt(idx,dummy.matrix);
      const t=hash(i,j,100+q);
      if(k==='flower')tint(m,idx,[0xff5a8a,0xffd23a,0xffffff,0xb06aff,0xff8a3a][(t*5)|0],0xffffff,.1);
      else if(k==='conifer')tint(m,idx,0xb0d8b0,0xffffff,t*.4);
      else if(k==='broad'){tint(m,idx,wet>.4?0x9ad0a0:(al>40?0xd9b878:0xc0ec90),0xffffff,t*.5)}
      else if(k==='bush')tint(m,idx,sand>.4?0xd8c78a:0xb8e090,0xffffff,t*.5);
      else if(k==='rock')tint(m,idx,sand>.4?0xe0c8a0:0xb8b4ac,0xffffff,t*.4);
      else if(k==='fern')tint(m,idx,0xa8d890,0xffffff,t*.4);
      else tint(m,idx,0xffffff,0xffffff,0)}
  }
  for(const k in TYPES){const m=meshes[k];m.count=cnt[k];m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
  return cnt}
// ҳар кадр: ҷойгоҳи реша аз анкор (дар чаҳорчӯбаи сайёра) + бозсозӣ дар вақти ҳаракат
const _a=new V3(),_q=new Q(),_m=new THREE.Matrix4(),_p2=new V3();
export function updateVeg(o,P,up,sq,camPos,KH,altM,active){
  if(!ready)return;
  if(!active||!o||o.id!=='earth'||!E.ready||altM>1500||!S0.L0||S0.o!==o){if(root.visible){root.visible=false}return}
  const need=!anc||anc.o!==o||anc.L0.distanceTo(S0.L0)>1e-3||(()=>{const inv=sq.clone().invert();const rel=_p2.copy(P).sub(o.pos).normalize().multiplyScalar(o.R*1e6).applyQuaternion(inv);return rel.distanceTo(anc.A)>70})();
  if(need){rebuild(o,P,up,sq)}
  // реша: ҷойгоҳи анкор дар ҷаҳон
  const A=_a.copy(anc.A).applyQuaternion(sq).multiplyScalar(1e-6).add(o.pos);
  root.position.copy(A).sub(camPos).multiplyScalar(KH);
  _m.makeBasis(anc.E1,anc.U,anc.E2.clone().negate());_q.setFromRotationMatrix(_m);root.quaternion.copy(sq).multiply(_q);
  root.visible=true}

// барои ҳаёт (life.js): реша ва анкори маҳаллӣ
export const VEG={root:()=>root,anc:()=>anc};
export const setVegVisible=b=>{if(root)root.visible=b};
