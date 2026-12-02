// Киштии кайҳонӣ ва кайҳоннавард (GLB): риг-и худкор, ҳаракат, парчами тоҷик, оташи мотор. Воҳид: 1 = 1 метр (дар саҳнаи hero)
import * as THREE from 'three';
import {GLTFLoader} from './lib/GLTFLoader.js';
import {glowTex} from './bodies.js';
import {buildAstronaut} from './astronaut.js';

export const V={lab:{},ship:null,astro:new THREE.Group(),astroModel:null,ctl:null,rig:null,flames:[],ready:false,shipLen:16,astroH:1.8};
const MD=()=>{const a=typeof window!=='undefined'&&window.COSMOS_ASSETS;if(a)return a;const dev=!!document.querySelector('script[type=module]');const b=dev?'./cosmos/models/':'./models/';return{ship:b+'ship.glb',astronaut:b+'astronaut.glb'}};

// ---------- парчами Тоҷикистон: сурх / сафед / сабз (2:3:2), toҷ ва ҳафт ситора ----------
export function flagCanvas(w=512,h=256){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  const u=h/7;g.fillStyle='#cc0000';g.fillRect(0,0,w,2*u);g.fillStyle='#ffffff';g.fillRect(0,2*u,w,3*u);g.fillStyle='#006600';g.fillRect(0,5*u,w,2*u);
  const cx=w/2,cy=3.5*u;g.fillStyle='#f8c300';
  // тоҷ
  g.save();g.translate(cx,cy+.2*u);g.scale(1.45,1.45);g.beginPath();g.moveTo(-.62*u,.55*u);g.lineTo(-.7*u,-.15*u);g.lineTo(-.35*u,.15*u);g.lineTo(0,-.35*u);g.lineTo(.35*u,.15*u);g.lineTo(.7*u,-.15*u);g.lineTo(.62*u,.55*u);g.closePath();g.fill();g.fillRect(-.66*u,.55*u,1.32*u,.2*u);g.restore();
  // ҳафт ситора дар камон
  const star=(x,y,r)=>{g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.42:r;g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}g.closePath();g.fill()};
  for(let i=0;i<7;i++){const a=Math.PI*(1.13+.74*i/6);star(cx+Math.cos(a)*2.1*u,cy+.75*u+Math.sin(a)*2.0*u,.3*u)}
  return c}
let _flagTex=null;export function flagTex(){if(!_flagTex){_flagTex=new THREE.CanvasTexture(flagCanvas());_flagTex.colorSpace=THREE.SRGBColorSpace;_flagTex.anisotropy=4}return _flagTex}

// ---------- декал: тури рӯи сатҳ, ки бо шуои ray ба сатҳи модел часпонда мешавад ----------
function decalGeo(meshes,c,n,u,v,w,h,nx,ny,off){const rc=new THREE.Raycaster(),pos=[],uv=[],idx=[],hit=[],dd=[];const far=40;
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const s=i/nx-.5,t=j/ny-.5,p=c.clone().addScaledVector(u,s*w).addScaledVector(v,t*h);
    rc.set(p.clone().addScaledVector(n,far),n.clone().negate());rc.far=far*2;const hs=rc.intersectObjects(meshes,false);
    if(hs.length){const q=hs[0].point.clone(),nn=hs[0].face.normal.clone().transformDirection(hs[0].object.matrixWorld);q.addScaledVector(nn,off);pos.push(q.x,q.y,q.z);hit.push(1);dd.push(hs[0].distance)}
    else{pos.push(p.x,p.y,p.z);hit.push(0);dd.push(0)}
    uv.push(i/nx,1-j/ny)}
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c2=a+(nx+1),d=c2+1;if(hit[a]&&hit[b]&&hit[c2]&&hit[d]){const mn=Math.min(dd[a],dd[b],dd[c2],dd[d]),mx=Math.max(dd[a],dd[b],dd[c2],dd[d]);if(mx-mn<w*.18)idx.push(a,c2,b,b,c2,d)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}
const flagMat=()=>new THREE.MeshStandardMaterial({map:flagTex(),roughness:.62,metalness:0,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,side:THREE.DoubleSide});

// ---------- КИШТӢ ----------
function buildShip(gltf){const root=new THREE.Group(),m=gltf.scene;m.updateMatrixWorld(true);
  // бинй: бини киштӣ +Z, боло +Y → мо -Z мехоҳем
  const holder=new THREE.Group();holder.add(m);holder.rotation.y=Math.PI;
  const b0=new THREE.Box3().setFromObject(m),sz=b0.getSize(new THREE.Vector3()),ct=b0.getCenter(new THREE.Vector3());
  const k=V.shipLen/sz.z;m.position.sub(ct);const wrap=new THREE.Group();wrap.add(holder);wrap.scale.setScalar(k);root.add(wrap);root.updateMatrixWorld(true);
  const meshes=[];m.traverse(o=>{if(o.isMesh){meshes.push(o);o.frustumCulled=false;if(o.material&&o.material.map)o.material.map.anisotropy=4}});
  // дум ва мотор аз гирди геометрия
  const P=new THREE.Vector3();
  const box=new THREE.Box3().setFromObject(root),bs=box.getSize(new THREE.Vector3());
  const info={box,bs};
  // ҷойи думҳо (қисми болоии қафо): ҳудуди вертексҳо бо y баланд ва z қафо
  const side=s=>{const bb=new THREE.Box3();let n=0;for(const o of meshes){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){P.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);root.worldToLocal(P);
      if(P.y>box.min.y+bs.y*.62&&P.z>box.min.z+bs.z*.62&&P.x*s>0){bb.expandByPoint(P);n++}}}return n?bb:null};
  const eng=s=>{const bb=new THREE.Box3();let n=0;const zl=box.max.z-bs.z*.03;for(const o of meshes){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){P.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);root.worldToLocal(P);
      if(P.z>zl&&P.x*s>0&&Math.abs(P.x)>bs.x*.08){bb.expandByPoint(P);n++}}}return n?bb:null};
  info.fin={l:side(-1),r:side(1)};info.eng={l:eng(-1),r:eng(1)};
  // декали парчам дар ду дум (рӯи беруна)
  const fm=flagMat();
  for(const s of[-1,1]){const bb=info.fin[s<0?'l':'r'];if(!bb)continue;const c=bb.getCenter(new THREE.Vector3()),sz2=bb.getSize(new THREE.Vector3());
    const w=Math.min(sz2.z*.85,sz2.y*1.6)*1.0,h=w/2,n=new THREE.Vector3(s,0,0),u=new THREE.Vector3(0,0,s>0?1:-1),v=new THREE.Vector3(0,-1,0);
    // дар root-фазо: raycast ба mesh-ҳо дар фазои ҷаҳонӣ-и root
    c.x=s*bs.x;const g=decalGeo(meshes,c,n,u,v,w,h,18,9,.02);const d=new THREE.Mesh(g,fm);d.frustumCulled=false;root.add(d)}
  {const g=decalGeo(meshes,new THREE.Vector3(0,3,3.3),new THREE.Vector3(0,1,0),new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,1),5.4,2.7,24,12,.025);const d=new THREE.Mesh(g,fm);d.frustumCulled=false;root.add(d)}
  root.userData.info=info;root.userData.k=k;V.shipInfo=info;
  // оташи мотор
  buildFlames(root,info);return root}
function flameTex(){const c=document.createElement('canvas');c.width=4;c.height=64;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.18,'rgba(255,230,140,.95)');gr.addColorStop(.5,'rgba(255,120,30,.55)');gr.addColorStop(1,'rgba(255,40,0,0)');g.fillStyle=gr;g.fillRect(0,0,4,64);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
function buildFlames(root,info){const tex=flameTex(),flames=[];
  const spots=[];for(const sx of[-1,1]){spots.push({x:sx*5.26,y:-1.18,z:7.2,r:.5},{x:sx*2.07,y:-.96,z:7.45,r:.42})}
  for(const sp of spots){const g=new THREE.Group();g.position.set(sp.x,sp.y,sp.z);root.add(g);
    const mk=(r,col,op)=>{const geo=new THREE.ConeGeometry(r,1,16,1,true);geo.rotateX(-Math.PI/2);geo.translate(0,0,.5);   // -Z базоаш дар 0, нӯги +Z (қафо)
      const m=new THREE.MeshBasicMaterial({map:tex,color:col,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});const me=new THREE.Mesh(geo,m);me.frustumCulled=false;g.add(me);return me};
    // uv: map.y аз асос то нӯг; ConeGeometry uv.y — аз поён (нӯг=1?) — дар шейдер map-ро чун градиент истифода мебарем
    const outer=mk(sp.r,0xffb060,.8),inner=mk(sp.r*.55,0xcfe8ff,.95);
    const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xffa050,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.9}));glow.position.z=.4;g.add(glow);
    flames.push({g,outer,inner,glow,r:sp.r})}
  V.flames=flames}
export function shipFx(t,thr,boost){const L=.2+thr*(6+10*boost);for(let i=0;i<V.flames.length;i++){const f=V.flames[i],fl=1+.12*Math.sin(t*38+i*2.1)+.07*Math.sin(t*61+i);
    const len=Math.max(.01,L*fl);f.outer.scale.set(1,1,len);f.inner.scale.set(1,1,len*.62);f.outer.material.opacity=.25+.65*Math.min(1,thr*2);f.inner.material.opacity=.3+.65*Math.min(1,thr*2);
    f.glow.scale.setScalar(f.r*(1.5+thr*4)*fl);f.glow.material.opacity=.3+.6*thr;f.g.visible=thr>.005}}

// ---------- КАЙҲОННАВАРД: модели скелетӣ (astronaut.js) ----------
// парчами Тоҷикистон дар китфи чапи кайҳоннавард (ба устухони L_Arm часпонида мешавад; ҷойгиршавӣ дар меҳвари модели T-поза)
function attachFlag(ctl){const I=ctl.R.L_Arm;if(!I)return;const right=new THREE.Vector3(0,0,-1),up=new THREE.Vector3(-1,0,0),nrm=new THREE.Vector3(0,1,0);
  const qm=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,up,nrm)),inv=I.Wq.clone().invert();
  const g=new THREE.PlaneGeometry(.3,.2);const m=new THREE.Mesh(g,flagMat());m.frustumCulled=false;
  m.quaternion.copy(inv).multiply(qm);const off=new THREE.Vector3(.2,.2,0).applyQuaternion(inv).multiplyScalar(1/I.Ws);m.position.copy(off);m.scale.setScalar(1/I.Ws);I.b.add(m);ctl.flag=m}
// оташи ҷетпак: ду конус ба устухони bagPack (дар меҳвари модел поёнтар)
function attachJet(ctl){const I=ctl.R.bagPack;if(!I)return;const inv=I.Wq.clone().invert(),tex=(()=>{const c=document.createElement('canvas');c.width=4;c.height=64;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.3,'rgba(255,200,110,.9)');gr.addColorStop(1,'rgba(255,90,20,0)');g.fillStyle=gr;g.fillRect(0,0,4,64);return new THREE.CanvasTexture(c)})();
  const grp=new THREE.Group();grp.quaternion.copy(inv);grp.scale.setScalar(1/I.Ws);I.b.add(grp);ctl.jetFx=[];
  for(const sx of[-1,1]){const geo=new THREE.ConeGeometry(.06,1,12,1,true);geo.translate(0,.5,0);geo.rotateX(Math.PI);
    const me=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:tex,color:0xffb060,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
    me.position.set(sx*.2,-.45,-.3);me.frustumCulled=false;me.visible=false;grp.add(me);ctl.jetFx.push(me)}}
export function poseAstro(t,p,dt){const c=V.ctl;if(!c)return;c.update(dt||.016,p);
  if(c.jetFx){const on=c.state==='jet'?p.thrust:0,tt=performance.now()/1000;for(let i=0;i<c.jetFx.length;i++){const f=c.jetFx[i];f.visible=on>.02;if(f.visible)f.scale.set(1,.35+1.1*on*(1+.15*Math.sin(tt*40+i)),1)}}}
export async function loadVehicles(onProg){const u=MD();const ld=new GLTFLoader();
  const s=await ld.loadAsync(u.ship,e=>onProg&&onProg('ship',e));
  V.ship=buildShip(s);V.ready=true;return V}
// кайҳоннавард алоҳида ва баъд аз оғоз бор мешавад (хотираи iPhone: пикаи оғозро кам мекунад)
let astroP=null;
export function loadAstro(){if(astroP)return astroP;
  astroP=new GLTFLoader().loadAsync(MD().astronaut).then(a=>{const out=buildAstronaut(a,V.astroH);V.astroModel=out;V.astro.add(out);V.ctl=out.userData.ctl;
    try{attachFlag(V.ctl);attachJet(V.ctl)}catch(e){console.warn('flag/jet',e)}V.astroReady=true;return V}).catch(e=>{astroP=null;console.error('astronaut',e)});return astroP}
