// Киштии кайҳонӣ ва кайҳоннавард (GLB): риг-и худкор, ҳаракат, парчами тоҷик, оташи мотор. Воҳид: 1 = 1 метр (дар саҳнаи hero)
import * as THREE from 'three';
import {GLTFLoader} from './lib/GLTFLoader.js';
import {glowTex} from './bodies.js';

export const V={ship:null,astro:null,rig:null,flames:[],ready:false,shipLen:16,astroH:1.8};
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

// ---------- КАЙҲОННАВАРД: риги худкор ----------
const J={ // ҷойи буғумҳо (нисбат ба қад h=1, пойҳо дар y=0), чап = +x дар модел
  hips:[0,.52,.02],spine:[0,.62,.03],chest:[0,.74,.03],neck:[0,.86,.05],head:[0,.9,.06],
  shL:[.13,.79,.03],elL:[.215,.6,.04],wrL:[.3,.44,.05],
  hpL:[.085,.5,.02],knL:[.095,.27,.04],anL:[.095,.07,.03],toL:[.095,.03,.12]};
function buildAstro(gltf){const root=new THREE.Group(),sc=gltf.scene;sc.updateMatrixWorld(true);
  const parts=[];sc.traverse(o=>{if(o.isMesh)parts.push(o)});
  // ҳамаро ба фазои реша пухта мекунем
  const baked=[],bb=new THREE.Box3();
  for(const o of parts){const nm=(o.name||'')+(o.material&&o.material.name||'');const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);g.computeBoundingBox();
    if((/Insignia[ _](white|red)/.test(nm)&&!(o.parent&&/\.002/.test(o.parent.name||''))))continue;                       // парчами амрикоӣ
    if(/Badge[ _]blue/.test(nm))continue;                              // нишони кабуд
    baked.push({g,mat:o.material,pack:o.parent&&/\.002/.test(o.parent.name||''),name:nm});bb.union(g.boundingBox)}
  const h=bb.max.y-bb.min.y,k=V.astroH/h,y0=bb.min.y;V.astroNative={h,k,y0,bb};
  const sk=(a)=>new THREE.Vector3(a[0]*h,y0+a[1]*h,a[2]*h);
  // устухонҳо
  const bones={},mk=(name,par,p)=>{const b=new THREE.Bone();b.name=name;b.position.copy(p);if(par){b.position.sub(par.userData.w);par.add(b)}b.userData.w=p.clone();bones[name]=b;return b};
  const jp=n=>{const a=J[n],mirror=n.endsWith('R');return a};
  const P={},put=(n)=>{P[n]=sk(J[n+'L']||J[n]);};for(const n of Object.keys(J)){const a=J[n];P[n]=sk(a);if(/L$/.test(n)){const r=a.slice();r[0]=-r[0];P[n.slice(0,-1)+'R']=sk(r)}}
  const hips=mk('hips',null,P.hips),spine=mk('spine',hips,P.spine),chest=mk('chest',spine,P.chest),neck=mk('neck',chest,P.neck),head=mk('head',neck,P.head);
  for(const s of['L','R']){const sh=mk('sh'+s,chest,P['sh'+s]),el=mk('el'+s,sh,P['el'+s]),wr=mk('wr'+s,el,P['wr'+s]);
    const hp=mk('hp'+s,hips,P['hp'+s]),kn=mk('kn'+s,hp,P['kn'+s]),an=mk('an'+s,kn,P['an'+s]);mk('to'+s,an,P['to'+s])}
  const list=[];hips.traverse(b=>list.push(b));const idxOf={};list.forEach((b,i)=>idxOf[b.name]=i);
  root.add(hips);root.updateMatrixWorld(true);const skel=new THREE.Skeleton(list);
  // сегментҳо (аз → то, радиус) барои ҳисоби вазнҳо
  const seg=[['hips','spine',.17],['spine','chest',.17],['chest','neck',.16],['neck','head',.07],['head',null,.13]];
  const segs=[];const add=(b,a,z,r)=>segs.push({b:idxOf[b],a:P[a],z:z?P[z]:P[a].clone().add(new THREE.Vector3(0,.1*h,0)),r:r*h});
  add('hips','hips','spine',.17);add('spine','spine','chest',.17);add('chest','chest','neck',.18);add('neck','neck','head',.06);add('head','head',null,.13);
  for(const s of['L','R']){const sg=s==='L'?1:-1;
    add('sh'+s,'sh'+s,'el'+s,.075);add('el'+s,'el'+s,'wr'+s,.065);const hand=P['wr'+s].clone().add(new THREE.Vector3(sg*.05*h,-.09*h,.01*h));segs.push({b:idxOf['wr'+s],a:P['wr'+s],z:hand,r:.06*h});
    add('hp'+s,'hp'+s,'kn'+s,.1);add('kn'+s,'kn'+s,'an'+s,.075);add('an'+s,'an'+s,'to'+s,.065);segs.push({b:idxOf['to'+s],a:P['to'+s],z:P['to'+s].clone().add(new THREE.Vector3(0,0,.07*h)),r:.06*h})}
  const A=new THREE.Vector3(),Bv=new THREE.Vector3(),Q=new THREE.Vector3();
  const dseg=(p,s)=>{A.copy(s.z).sub(s.a);const l2=A.lengthSq()||1e-9;let t=Q.copy(p).sub(s.a).dot(A)/l2;t=t<0?0:t>1?1:t;Bv.copy(s.a).addScaledVector(A,t);return Math.max(0,p.distanceTo(Bv)-s.r)};
  const flagBone=idxOf.shL;const skinned=[];const staticM=[];
  for(const it of baked){const g=it.g,p=g.attributes.position,n=p.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4);const v=new THREE.Vector3();
    for(let i=0;i<n;i++){v.fromBufferAttribute(p,i);
      if(it.pack){si[i*4]=idxOf.chest;sw[i*4]=1;continue}
      const ds=segs.map(s=>({b:s.b,d:dseg(v,s)})).sort((a,b)=>a.d-b.d);const top=[];for(const d of ds){const ex=top.find(t=>t.b===d.b);if(!ex)top.push(d);if(top.length===4)break}
      let tot=0;for(const t of top){t.w=1/Math.pow(t.d+.012*h,3);tot+=t.w}
      // сатҳи сояи нармшаванда: танҳо вазнҳои назди калон
      for(let j=0;j<4;j++){const t=top[j];if(t){si[i*4+j]=t.b;sw[i*4+j]=t.w/tot}}}
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));
    const m=new THREE.SkinnedMesh(g,it.mat);m.frustumCulled=false;m.bind(skel,new THREE.Matrix4());root.add(m);skinned.push(m);staticM.push(m)}
  // барои raycast: нусхаи статикии бе скин
  const stat=baked.map(it=>{const g=it.g.clone();g.deleteAttribute('skinIndex');g.deleteAttribute('skinWeight');return new THREE.Mesh(g,new THREE.MeshBasicMaterial())});
  const holder=new THREE.Group();for(const s of stat)holder.add(s);holder.updateMatrixWorld(true);
  // парчами калони тоҷик дар китфи чап: аз боло-берун ба тан (-x ... +x)
  const suit=stat.filter((m,i)=>/Suit|Shell/.test(baked[i].name));
  // парчам: ҷузъи устувонаи атрофи китф (дастпӯшаки болоӣ). Радиус аз raycast, баъд сатҳи ҳамвор — бе «пора шудан»
  const A0=P.shL.clone(),A1=P.elL.clone(),ax=A1.clone().sub(A0).normalize();
  const want=new THREE.Vector3(.85,.2,.5).normalize();const d0=want.sub(ax.clone().multiplyScalar(want.dot(ax))).normalize(),tg=new THREE.Vector3().crossVectors(ax,d0).normalize();
  const rc=new THREE.Raycaster();let rad=0;const s0=.4*A1.clone().sub(A0).length();
  for(const sa of[-.4,-.2,0,.2,.4])for(const sb of[-.03,0,.03]){const p=A0.clone().addScaledVector(ax,s0+sb*h),dir=d0.clone().multiplyScalar(Math.cos(sa)).addScaledVector(tg,Math.sin(sa));
    rc.set(p.clone().addScaledVector(dir,.3*h),dir.clone().negate());rc.far=.6*h;const hs=rc.intersectObjects(suit,false);if(hs.length)rad=Math.max(rad,.3*h-hs[0].distance)}
  rad=rad||.09*h;rad+=.004*h;
  const fw=.15*h,fh=.075*h,nx=22,ny=8,pos=[],uv=[],idx=[],arc=fw/rad;
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const th=(i/nx-.5)*arc,dir=d0.clone().multiplyScalar(Math.cos(th)).addScaledVector(tg,Math.sin(th));
    const q=A0.clone().addScaledVector(ax,s0+(j/ny-.5)*fh).addScaledVector(dir,rad);pos.push(q.x,q.y,q.z);uv.push(i/nx,1-j/ny)}
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a2=j*(nx+1)+i,b2=a2+1,c3=a2+nx+1,d3=c3+1;idx.push(a2,c3,b2,b2,c3,d3)}
  const gd=new THREE.BufferGeometry();gd.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));gd.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));gd.setIndex(idx);gd.computeVertexNormals();
  // ҳамчун SkinnedMesh ба устухони китф
  const n2=gd.attributes.position.count,fsi=new Uint16Array(n2*4),fsw=new Float32Array(n2*4);for(let i=0;i<n2;i++){fsi[i*4]=idxOf.shL;fsw[i*4]=1}
  gd.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(fsi,4));gd.setAttribute('skinWeight',new THREE.Float32BufferAttribute(fsw,4));
  const fm=new THREE.SkinnedMesh(gd,flagMat());fm.frustumCulled=false;fm.bind(skel,new THREE.Matrix4());root.add(fm);
  // масштаб ва самт: рӯ ба -Z
  const wrap=new THREE.Group();wrap.add(root);root.position.y=-y0*k;wrap.scale.setScalar(k);
  // k аллакай дар бозгашт; рӯи модел +Z → -Z
  const out=new THREE.Group();out.add(wrap);wrap.rotation.y=Math.PI;
  V.rig={bones,skel,h,k};out.userData.rig=V.rig;return out}

// ---------- ҳаракати кайҳоннавард (формулавӣ): истодан, қадам, давидан, ҷаҳиш, шино, бе вазнӣ ----------
const R=(b,x,y=0,z=0)=>{b.rotation.set(x,y,z)};
const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
// фазаи қадам: бо тезлик синхрон, то по замин бўйлаб сирпанмасин. Қадам узунлиги = 2·L·sin(A), A — по бурчаги (poseAstro билан бир хил)
const cl01=v=>v<-.8?-.8:v>1.2?1.2:v;
export function stepRate(speedMS,spN){const L=.9,run=sm(1,1.9,spN),w=sm(.04,.35,spN),A=(.42+.28*run)*Math.max(w,.35),step=2*L*Math.sin(A)*(1+.5*run);return Math.PI*speedMS/Math.max(.4,step)}   // югурганда қадам узунроқ (учиш фазаси)
export function poseAstro(t,p){const B=V.rig&&V.rig.bones;if(!B)return;const h=V.astroNative?V.astroNative.h:1,base=B.hips.userData.w.y;
  const a=p.ph,s=Math.sin(a),c=Math.cos(a),breath=Math.sin(t*1.9);
  B.hips.position.set(B.hips.userData.w.x,base,B.hips.userData.w.z);
  if(p.mode==='swim'){const k=Math.sin(t*2.2+a),k2=Math.sin(t*2.2+a+Math.PI),sp=Math.min(1,p.sp);
    B.hips.position.y=base-.2*h+Math.sin(t*1.4)*.012*h;R(B.hips,1.25+.08*Math.sin(t*1.4),0,Math.sin(t*1.1)*.05);R(B.spine,-.15);R(B.chest,-.1);R(B.neck,-.55);R(B.head,-.25);
    const st=sp>.05?1:.35;R(B.shL,-2.7+.9*k*st,0,-.55);R(B.shR,-2.7+.9*k2*st,0,.55);R(B.elL,-.35-.5*Math.max(0,k)*st);R(B.elR,-.35-.5*Math.max(0,k2)*st);
    R(B.hpL,.1+.35*Math.sin(t*5)*st);R(B.hpR,.1-.35*Math.sin(t*5)*st);R(B.knL,.25+.2*Math.max(0,Math.sin(t*5)));R(B.knR,.25+.2*Math.max(0,-Math.sin(t*5)));R(B.anL,.5);R(B.anR,.5);return}
  if(p.mode==='zg'){const bob=Math.sin(t*1.1),bob2=Math.sin(t*1.3+1);
    R(B.hips,-.15+(p.lean||0)*.9+bob*.03);R(B.spine,-.05+bob2*.03);R(B.chest,0);R(B.neck,.1);R(B.head,.1-(p.lean||0)*.5);
    R(B.shL,-.5+bob*.15,0,-.5);R(B.shR,-.5-bob*.15,0,.5);R(B.elL,-.5+bob2*.1);R(B.elR,-.5-bob2*.1);R(B.wrL,0);R(B.wrR,0);
    R(B.hpL,-.25+bob*.1);R(B.hpR,-.15-bob*.1);R(B.knL,.45+bob2*.1);R(B.knR,.55-bob2*.1);R(B.anL,.2);R(B.anR,.2);return}
  if(p.mode==='air'){const up=p.vy>0;R(B.hips,.06);R(B.spine,-.04);R(B.chest,.02);R(B.neck,0);R(B.head,-.05);
    R(B.shL,up?-1.2:-.7,0,-.7);R(B.shR,up?-1.2:-.7,0,.7);R(B.elL,-.35);R(B.elR,-.35);
    R(B.hpL,up?-.75:-.35);R(B.knL,up?1.1:.5);R(B.anL,.25);R(B.hpR,up?-.1:.1);R(B.knR,up?.7:.25);R(B.anR,.1);return}
  const w=sm(.04,.35,p.sp),run=sm(1,1.9,p.sp),sway=Math.sin(t*.7);
  // истодан: нафас, вазн ба як по, нигоҳ ба гирду атроф
  const iw=1-w;
  // қадам
  const A=(.42+.28*run)*w,K=(.75+.55*run)*w,arm=(.42+.5*run)*w;
  const swL=Math.max(0,c),swR=Math.max(0,-c);                       // фазаи парвози по (бурдан ба пеш)
  const hipL=-A*s,hipR=A*s;
  const L=.5*h,drop=L*(1-Math.cos(A*Math.abs(s)))+L*.06*w*Math.abs(c);
  B.hips.position.y=base-drop+(.012*h*breath)*iw-Math.max(0,p.slope||0)*.03*h*w+run*.05*h*Math.abs(Math.cos(a+Math.PI/2))*w;
  R(B.hips,(.05+.13*run)*w,s*.14*w+sway*.03*iw,Math.sin(a+Math.PI/2)*.05*w+sway*.025*iw);
  const sl=cl01(p.slope||0);R(B.spine,breath*.012+(.03+.1*run)*w+sl*.45*w,-s*.16*w);R(B.chest,breath*.015+sl*.15*w,-s*.12*w);R(B.neck,0,s*.07*w+Math.sin(t*.45)*.25*iw);R(B.head,-(.04+.06*run)*w-breath*.01,Math.sin(t*.45+1)*.1*iw);
  R(B.hpL,hipL-.03*iw);R(B.hpR,hipR-.03*iw);
  R(B.knL,K*swL+.18*w*Math.max(0,-s*c*0)+.06*iw+(.12*w)*Math.max(0,-c*.5),0,0);R(B.knR,K*swR+.06*iw+(.12*w)*Math.max(0,c*.5));
  R(B.anL,-hipL*.7-B.knL.rotation.x*.35);R(B.anR,-hipR*.7-B.knR.rotation.x*.35);
  R(B.shL,s*arm-.06*iw+breath*.02,0,-.1-.04*iw);R(B.shR,-s*arm-.06*iw-breath*.02,0,.1+.04*iw);
  R(B.elL,-.12-(.15+.75*run)*w-.05*iw);R(B.elR,-.12-(.15+.75*run)*w-.05*iw);R(B.wrL,0);R(B.wrR,0)}
export async function loadVehicles(onProg){const u=MD();const ld=new GLTFLoader();
  const [s,a]=await Promise.all([ld.loadAsync(u.ship,e=>onProg&&onProg('ship',e)),ld.loadAsync(u.astronaut,e=>onProg&&onProg('astro',e))]);
  V.ship=buildShip(s);V.astro=buildAstro(a);V.ready=true;return V}
