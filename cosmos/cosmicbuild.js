// Намоишҳои кайҳонӣ берун аз системаи офтобӣ: ситора, сӯрохии сиёҳ, туманнок, хуша, галактика, Роҳи Шир, торҳо
import * as THREE from 'three';
import {rng,fbm,mx,ss,cl} from './noise.js';
import {lowPoly,glowTex,rayTex,ringMesh} from './bodies.js';
import {LY,GBASIS,GC} from './galaxy.js';

// Баръакс аз THREE.Sprite, бо андозаҳои азим (>1e10) дуруст кор мекунад: андоза ҳамчун uniform аз CPU меояд
const BB_V='uniform float uSize;varying vec2 vUv;\n#include <common>\n#include <logdepthbuf_pars_vertex>\nvoid main(){vUv=uv;vec4 mv=modelViewMatrix[3];mv.xy+=position.xy*uSize;gl_Position=projectionMatrix*mv;\n#include <logdepthbuf_vertex>\n}';
const BB_F='uniform sampler2D map;uniform vec3 color;uniform float opacity;varying vec2 vUv;\n#include <common>\n#include <logdepthbuf_pars_fragment>\nvoid main(){\n#include <logdepthbuf_fragment>\nvec4 t=texture2D(map,vUv);gl_FragColor=vec4(color,t.a*opacity);}';
const BBGEO=new THREE.PlaneGeometry(1,1);
const additive=(map,col,op,sc)=>{const m=new THREE.ShaderMaterial({uniforms:{map:{value:map},color:{value:new THREE.Color(col)},opacity:{value:op},uSize:{value:1}},vertexShader:BB_V,fragmentShader:BB_F,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  const mesh=new THREE.Mesh(BBGEO,m);mesh.scale.setScalar(sc);mesh.onBeforeRender=function(){m.uniforms.uSize.value=this.matrixWorld.getMaxScaleOnAxis()};mesh.userData.bb=1;return mesh};
const pts=(arr,col,size,op=.9,vcol=null,tex=null)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(arr,3));if(vcol)g.setAttribute('color',new THREE.BufferAttribute(vcol,3));
  const m=new THREE.PointsMaterial({size,sizeAttenuation:false,color:vcol?0xffffff:col,vertexColors:!!vcol,transparent:true,opacity:op,depthWrite:false,blending:THREE.AdditiveBlending,map:tex||null});return new THREE.Points(g,m)};
const gauss=r=>(r()+r()+r()+r()-2)/.58;
// ранги ситора аз ҳарорат
export function starRGB(T){if(T<3500)return[1,.55,.32];if(T<5000)return[1,.72,.45];if(T<6000)return[1,.9,.65];if(T<7500)return[1,.97,.85];if(T<10000)return[.86,.9,1];if(T<25000)return[.68,.8,1];return[.58,.68,1]}
export function buildStar(d){const g=new THREE.Group(),c=starRGB(d.T||5800),seed=d.id.length*13+5;
  const geo=lowPoly(3,dd=>{const n=fbm(dd.x*4,dd.y*4,dd.z*4,3);return mx([c[0]*.85,c[1]*.85,c[2]*.85],[Math.min(1,c[0]*1.15),Math.min(1,c[1]*1.15),Math.min(1,c[2]*1.15)],n)},null,seed);
  g.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true})));
  g.add(additive(glowTex(),new THREE.Color(c[0],c[1],c[2]),1,9));
  if((d.L||0)>500){const r=additive(rayTex(8),new THREE.Color(c[0],c[1],c[2]),.55,16);g.add(r)}
  return g}
export function buildBH(d){const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1,3),new THREE.MeshBasicMaterial({color:0x000000})));
  const disk=ringMesh(1.7,7.5,t=>{const k=1-t;return[1,.5+.5*k,.2+.7*k*k,.15+.85*Math.pow(k,.7)]},96,40);disk.rotation.x=-Math.PI/2+.45;g.add(disk);
  const lens=ringMesh(1.35,2.6,t=>[1,.85,.6,.55*(1-t)],96,20);lens.rotation.x=.25;g.add(lens);
  disk.renderOrder=1;lens.renderOrder=1;const gl=additive(glowTex(),0xff9a40,.8,26);gl.renderOrder=2;g.add(gl);return g}
export function buildPulsar(d){const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshBasicMaterial({color:0xbfe4ff})));
  for(const s of[1,-1]){const m=new THREE.Mesh(new THREE.ConeGeometry(.5,14,12,1,true),new THREE.MeshBasicMaterial({color:0x7fc0ff,transparent:true,opacity:.28,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));m.position.y=s*7;m.rotation.x=s>0?0:Math.PI;g.add(m)}
  g.add(additive(glowTex(),0x9fd0ff,.9,12));g.userData.spin=1;return g}
export function buildNebula(d){const g=new THREE.Group(),r=rng(d.id.length*37+11),col=d.col||[1,.5,.5],n=d.kind==='p'?18:d.kind==='s'?26:34;
  const tex=glowTex();
  for(let i=0;i<n;i++){const rad=d.kind==='p'?.55:1,x=gauss(r)*.35*rad,y=gauss(r)*.3*rad,z=gauss(r)*.3*rad,sc=(d.kind==='d'?.5:.35+r()*.5)*rad,t=r(),
      c=mx(col,[col[2],col[0],col[1]],t*.55);const sp=additive(tex,new THREE.Color(c[0],c[1],c[2]),d.kind==='d'?.25:.22+.2*r(),sc*1.2);sp.position.set(x,y,z);g.add(sp)}
  if(d.kind==='p'){const ring=ringMesh(.35,.55,t=>[col[0],col[1],col[2],.45*Math.sin(t*Math.PI)],64,6);ring.rotation.x=.6;g.add(ring)}
  g.add(additive(tex,new THREE.Color(col[0],col[1],col[2]),.5,.9));
  const sp=new Float32Array(120*3);for(let i=0;i<120;i++){sp[i*3]=gauss(r)*.4;sp[i*3+1]=gauss(r)*.35;sp[i*3+2]=gauss(r)*.35}g.add(pts(sp,0xffffff,1.6,.8));return g}
export function buildCluster(d){const g=new THREE.Group(),r=rng(d.id.length*29+3),n=d.kind==='g'?1800:600,a=new Float32Array(n*3),cv=new Float32Array(n*3);
  for(let i=0;i<n;i++){const k=d.kind==='g'?Math.pow(r(),1.6):1,x=gauss(r)*.3*k,y=gauss(r)*.3*k,z=gauss(r)*.3*k;a.set([x,y,z],i*3);const t=r(),c=d.kind==='g'?[1,.85+t*.1,.6+t*.2]:[.7+t*.3,.8+t*.2,1];cv.set(c,i*3)}
  g.add(pts(a,0xffffff,1.8,.95,cv));g.add(additive(glowTex(),d.kind==='g'?0xffd9a0:0xa8c8ff,.5,d.kind==='g'?1.4:1.8));return g}
export function buildGalaxy(d){const g=new THREE.Group(),r=rng(d.id.length*53+d.ly%97),col=d.col||[1,.9,.8],n=d.pts||1500;
  if(d.kind==='e'){const a=new Float32Array(n*3),cv=new Float32Array(n*3);for(let i=0;i<n;i++){const k=Math.pow(r(),1.4);a.set([gauss(r)*.4*k,gauss(r)*.3*k,gauss(r)*.3*k],i*3);cv.set([col[0],col[1],col[2]],i*3)}
    g.add(pts(a,0xffffff,1.5,.85,cv));g.add(additive(glowTex(),new THREE.Color(col[0],col[1],col[2]),.7,1.6));return g}
  const arms=d.kind==='i'?2:2+(r()<.4?2:0),a=new Float32Array(n*3),cv=new Float32Array(n*3),k=4.2,tilt=(d.tilt||0)*Math.PI/180;
  for(let i=0;i<n;i++){const bulge=d.kind==='l'?.45:.18;let x,y,z,c;
    if(r()<bulge){x=gauss(r)*.12;z=gauss(r)*.12;y=gauss(r)*.08;c=[1,.85,.6]}
    else{const rad=Math.pow(r(),.7),arm=Math.floor(r()*arms),ph=arm*6.2832/arms+k*Math.log(.05+rad*1.0)+gauss(r)*(d.kind==='i'?.5:.25)*(.6+rad);
      x=Math.cos(ph)*rad;z=Math.sin(ph)*rad;y=gauss(r)*(d.kind==='l'?.025:.035)*(1+rad);const t=r();c=mx(col,[.7,.85,1],rad*.8*t)}
    a.set([x,y,z],i*3);cv.set(c,i*3)}
  const p=pts(a,0xffffff,1.4,.9,cv);g.add(p);g.add(additive(glowTex(),new THREE.Color(col[0],col[1],col[2]),.55,.35));
  g.rotation.x=tilt;g.rotation.y=(d.ly%7)*.9;return g}

// ---------- тасвири спирали Роҳи Шир (тарзи NASA): остинҳо, хатҳои ғубор, бар, булҷ, минтақаҳои гулобии HII ----------
export const cosmicTicks=[];
function galaxyTex(arms,k,bar){const N=1024,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),id=g.createImageData(N,N),d=id.data,R=55000,r0=rng(77);
  const wrapA=a=>{a=a%6.28318;return a<-3.14159?a+6.28318:a>3.14159?a-6.28318:a};
  const cb=Math.cos(bar),sb=Math.sin(bar);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=(x/(N-1))*2-1,v=1-(y/(N-1))*2,r=Math.hypot(u,v),o=(y*N+x)*4;if(r>1){d[o+3]=255;continue}
    const th=Math.atan2(v,u),rl=Math.max(r*R,1200);let arm=0,dust=0;
    for(let a=0;a<4;a++){const ph=arms[a]+k*Math.log(rl/3000),dp=wrapA(th-ph),sg=.2+r*.16;arm+=Math.exp(-dp*dp/(2*sg*sg));const dd=wrapA(th-ph+.2+.1*r);dust+=Math.exp(-dd*dd/(2*(sg*.55)*(sg*.55)))}
    const disk=Math.exp(-r*2.7),rim=1-Math.pow(r,5);
    const bx=(u*cb+v*sb)/.30,by=(-u*sb+v*cb)/.075,barI=Math.exp(-(bx*bx+by*by)*1.1),bul=Math.exp(-r*r/.012);
    let I=(.16+1.1*arm*(.35+.65*disk))*disk*rim*1.55;I*=1-.55*Math.min(1,dust)*(r>.1?1:0);
    const inner=Math.min(1,Math.exp(-r*4));
    let R_=.34+.62*inner,G_=.55+.36*inner,B_=1.0-.30*inner;               // кабуд (канор) → хокистарӣ-зард (марказ)
    R_*=I;G_*=I;B_*=I;
    const warm=barI*1.25+bul*1.3;R_+=1.0*warm;G_+=.80*warm;B_+=.45*warm;
    const sp=(Math.sin(r*60)+1)*.01*disk;R_+=sp;G_+=sp;B_+=sp;
    d[o]=Math.min(255,R_*255);d[o+1]=Math.min(255,G_*255);d[o+2]=Math.min(255,B_*255);d[o+3]=255}
  g.putImageData(id,0,0);g.globalCompositeOperation='lighter';
  // минтақаҳои гулобии HII ва ситораҳои ҷавони кабуд бар остинҳо
  for(let i=0;i<1400;i++){const a=(r0()*4)|0,rl=3500+Math.pow(r0(),.7)*48000,ph=arms[a]+k*Math.log(rl/3000)+gauss(r0)*.1,r=rl/R,x=(Math.cos(ph)*r*.5+.5)*N,y=(.5-Math.sin(ph)*r*.5)*N;
    const big=r0()<.12,rad=big?2.6+r0()*2.5:.8+r0()*1.4;g.fillStyle=r0()<.55?`rgba(255,90,110,${.22+r0()*.35})`:`rgba(190,220,255,${.3+r0()*.5})`;g.beginPath();g.arc(x,y,rad,0,6.3);g.fill()}
  for(let i=0;i<7000;i++){const rr=Math.pow(r0(),.6)*.98,th=r0()*6.283,x=(Math.cos(th)*rr*.5+.5)*N,y=(.5-Math.sin(th)*rr*.5)*N;g.fillStyle=`rgba(255,255,255,${.08+r0()*.3})`;g.fillRect(x,y,1,1)}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;return t}
// ---------- Роҳи Шир ----------
export function buildMilkyWay(){const root=new THREE.Group(),r=rng(2026),k=4.4,R=52000,arms=[300,30,120,210].map(a=>a*Math.PI/180);
  const mk=(n,fn,size,op)=>{const a=new Float32Array(n*3),cv=new Float32Array(n*3);for(let i=0;i<n;i++){const q=fn(i);a.set([q[0]*LY,q[1]*LY,q[2]*LY],i*3);cv.set(q[3],i*3)}return pts(a,0xffffff,size,op,cv)};
  const bar=27*Math.PI/180;const spin=new THREE.Group();root.add(spin);
  // булҷ ва бар
  spin.add(mk(26000,()=>{const t=r(),bx=gauss(r)*(t<.5?3500:1700),by=gauss(r)*(t<.5?1000:1700),bz=gauss(r)*(t<.5?700:1300),c=Math.cos(-bar),s=Math.sin(-bar);return[bx*c-by*s,bx*s+by*c,bz,[1,.72+r()*.2,.4+r()*.25]]},1.4,.22));
  // диск ва остинҳо
  spin.add(mk(70000,()=>{let rad=-12000*Math.log(1-r()*(1-Math.exp(-R/12000)));rad=Math.max(rad,2500);let ph;const young=r();
    if(r()<.68){const arm=arms[(r()*4)|0];ph=arm+k*Math.log(rad/3000)+gauss(r)*(.18+rad/110000)}else ph=r()*6.2832;
    const z=gauss(r)*(350+rad*.012),c=young<.55&&true?[.7+r()*.3,.8+r()*.2,1]:[1,.86+r()*.1,.65+r()*.2];return[Math.cos(ph)*rad,Math.sin(ph)*rad,z,c]},1.2,.28));
  // ҳалоӣ (сарду ширкатӣ)
  spin.add(mk(5500,()=>{const u=r()*2-1,t=r()*6.2832,q=Math.sqrt(1-u*u),rad=3000+Math.pow(r(),1.8)*70000;return[q*Math.cos(t)*rad,q*Math.sin(t)*rad,u*rad,[1,.7,.5]]},1.1,.18));
  // ғубори рӯшан (ҳаво): нуқтаҳои калон ва нимшаффоф дар остинҳо
  const haze=mk(9000,()=>{const rad=-12000*Math.log(1-r()*.97),arm=arms[(r()*4)|0],ph=arm+k*Math.log(Math.max(rad,3000)/3000)+gauss(r)*.2;return[Math.cos(ph)*rad,Math.sin(ph)*rad,gauss(r)*300,[.35,.4,.7]]},14,.06);haze.material.map=glowTex();spin.add(haze);
  // маркази дурахшон
  const core=additive(glowTex(),0xffd9a0,.35,5000*LY*2);root.add(core);
  {const disc=new THREE.Mesh(new THREE.PlaneGeometry(2*R*LY*.99,2*R*LY*.99),new THREE.MeshBasicMaterial({map:galaxyTex(arms,k,bar),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,opacity:.95}));disc.frustumCulled=false;disc.renderOrder=-1;spin.add(disc);
   cosmicTicks.push(t=>{spin.rotation.z=t*.006})}
  const b=GBASIS,m=new THREE.Matrix4().makeBasis(new THREE.Vector3(...b.x),new THREE.Vector3(...b.y),new THREE.Vector3(...b.z));root.quaternion.setFromRotationMatrix(m);root.position.set(GC[0],GC[1],GC[2]);return root}
// торҳои кайҳонӣ (филаментҳо)
export function buildCosmicWeb(){const r=rng(4040),N=70000,a=new Float32Array(N*3),cv=new Float32Array(N*3),RU=46e9*LY,nodes=[];
  for(let i=0;i<260;i++){const u=r()*2-1,t=r()*6.2832,q=Math.sqrt(1-u*u),rad=Math.cbrt(r())*RU*.92;nodes.push([q*Math.cos(t)*rad,q*Math.sin(t)*rad,u*rad])}
  for(let i=0;i<N;i++){const A=nodes[(r()*nodes.length)|0];let B=A,bd=1e99;for(let j=0;j<6;j++){const C=nodes[(r()*nodes.length)|0];if(C===A)continue;const d=Math.hypot(C[0]-A[0],C[1]-A[1],C[2]-A[2]);if(d<bd){bd=d;B=C}}
    const t=r(),j=RU*.012;a.set([A[0]+(B[0]-A[0])*t+gauss(r)*j,A[1]+(B[1]-A[1])*t+gauss(r)*j,A[2]+(B[2]-A[2])*t+gauss(r)*j],i*3);const w=.35+r()*.5;cv.set([w*.7,w*.8,w],i*3)}
  return pts(a,0xffffff,1.1,.55,cv)}

export function buildQuasar(d){const g=new THREE.Group();g.add(additive(glowTex(),0xbfe0ff,1,10));g.add(additive(glowTex(),0xffffff,1,3.5));
  for(const sg of[1,-1]){const m=new THREE.Mesh(new THREE.ConeGeometry(.6,30,12,1,true),new THREE.MeshBasicMaterial({color:0x8fc0ff,transparent:true,opacity:.3,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));m.position.y=sg*15;m.rotation.x=sg>0?0:Math.PI;g.add(m)}return g}
