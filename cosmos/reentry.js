// Воридшавии воқеӣ ба атмосфера: ғилофи плазмаи зарба (shock layer), думи оташин бо шарораҳо, равшании нимбар, гармшавии бадана.
// Ҳамааш кӯдаки киштӣ дар саҳнаи hero (1 воҳид = 1 метр, нӯги киштӣ -Z, ҷараёни ҳаво ба +Z).
import * as THREE from 'three';
import {glowTex} from './bodies.js';

const LOGD_V=`#include <common>\n#include <logdepthbuf_pars_vertex>\n`,LOGD_F=`#include <common>\n#include <logdepthbuf_pars_fragment>\n`;
const NOISE=`
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
// ранги ҳарорат: сурх → норинҷӣ → зард → сафеди гарм
vec3 ramp(float t){vec3 c=mix(vec3(.5,.04,.0),vec3(1.,.38,.06),smoothstep(0.,.4,t));c=mix(c,vec3(1.,.72,.28),smoothstep(.35,.85,t));return mix(c,vec3(1.,.93,.8),smoothstep(.8,1.5,t));}
`;

// ---- ғилофи плазма (эллипсоид гирди киштӣ) ----
const shV=`${LOGD_V}varying vec3 vP;varying vec3 vN;varying vec3 vV;
void main(){vP=position;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;
#include <logdepthbuf_vertex>
}`;
const shF=`${LOGD_F}${NOISE}uniform float uH,uT,uK,uFlow;varying vec3 vP;varying vec3 vN;varying vec3 vV;
void main(){
#include <logdepthbuf_fragment>
 vec3 n=normalize(vN),v=normalize(vV);float ndv=abs(dot(n,v));float rim=pow(1.-ndv,2.3);
 float z=vP.z;float front=1.-smoothstep(-.9,.8,z);float tail=1.-smoothstep(.35,1.,z);
 float n1=vn3(vec3(vP.x*4.,vP.y*5.,z*1.3-uT*uFlow));float n2=vn3(vec3(vP.x*13.,vP.y*15.,z*.7-uT*uFlow*1.7));
 float inten=(.05+rim*1.6)*(.25+.9*front)*tail*(.45+1.0*n1)*(.5+.9*n2);
 inten*=uH*uK;vec3 col=ramp(inten*.95);gl_FragColor=vec4(col*inten,1.);}`;

// ---- думи оташин: хатҳои плазма (ribbon) + шарораҳо ----
const stV=`${LOGD_V}attribute vec3 aQ;attribute vec4 aA;attribute vec4 aB;uniform float uT,uH;uniform vec3 uCamO;uniform vec4 uBox;varying vec2 vUv;varying float vFade;varying float vBr;
void main(){
 float ph=fract(aA.z+uT*aA.w);float s=ph;float L=60.;
 float z=uBox.x+s*L;float ang=aA.x*6.2832;float rad=mix(.3,1.,aA.y);
 float spread=1.+.9*s;
 vec2 xy=vec2(cos(ang)*uBox.z*rad,sin(ang)*uBox.w*rad)*spread;xy.y+=.4;
 xy+=vec2(sin(uT*3.+aA.x*40.+s*6.),cos(uT*2.6+aA.y*40.+s*5.))*(.25+.5*s);
 vec3 head=vec3(xy,z);
 vec3 axis=vec3(0.,0.,1.);float len=aB.x*(.4+uH*1.4);
 vec3 cd=normalize(uCamO-head);vec3 side=normalize(cross(axis,cd));
 float w=aB.y*(1.-.8*aQ.y)*(.6+.5*uH);
 vec3 p=head-axis*aQ.y*len+side*aQ.x*w;
 float dcam=length(uCamO-head);
 vFade=smoothstep(5.,17.,dcam)*smoothstep(0.,.08,s)*(1.-smoothstep(.82,1.,s));
 float on=smoothstep(aB.w,aB.w+.12,uH);vFade*=on;vBr=aB.z*(.5+uH);vUv=vec2(aQ.x*2.,aQ.y);
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
#include <logdepthbuf_vertex>
}`;
const stF=`${LOGD_F}${NOISE}varying vec2 vUv;varying float vFade;varying float vBr;
void main(){
#include <logdepthbuf_fragment>
 float a=(1.-pow(abs(vUv.x),2.))*pow(1.-vUv.y,.8);a*=vFade*vBr;if(a<.003)discard;
 vec3 col=mix(vec3(1.,.97,.85),vec3(1.,.36,.07),pow(vUv.y,.6));gl_FragColor=vec4(col*a,1.);}`;

export function createReentry(ship,info){
  const {box,bs}=info,g=new THREE.Group();g.visible=false;g.renderOrder=5;
  const span=bs.x*.5,hh=Math.max(bs.y*.5,1.2),zn=box.min.z,zl=bs.z;
  // --- ғилофи плазма: ду қабат (ботинӣ тез ва равшан, берунӣ нарм ва бузург) ---
  const uni={uH:{value:0},uT:{value:0}};
  const mkSh=(k,flow)=>new THREE.ShaderMaterial({vertexShader:shV,fragmentShader:shF,uniforms:{uH:uni.uH,uT:uni.uT,uK:{value:k},uFlow:{value:flow}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const geo=new THREE.SphereGeometry(1,40,28),sh=[];
  const m1=new THREE.Mesh(geo,mkSh(.8,9)),m2=new THREE.Mesh(geo,mkSh(.38,6));
  const c=new THREE.Vector3(0,.2,zn+zl*.42);
  m1.position.copy(c);m1.scale.set(span*.98,hh*1.05,zl*.64);m2.position.copy(c).add(new THREE.Vector3(0,.1,zl*.12));m2.scale.set(span*1.3,hh*1.8,zl*1.05);
  for(const m of[m1,m2]){m.frustumCulled=false;m.renderOrder=6;g.add(m);sh.push(m)}
  // --- ҳалои нӯги киштӣ ---
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xffa24a,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));glow.position.set(0,.2,zn-.6);glow.renderOrder=7;g.add(glow);
  const glow2=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xffe2a8,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));glow2.position.set(0,.2,zn-.2);glow2.renderOrder=8;g.add(glow2);
  // --- думи оташин ---
  const NS=240,NE=70,N=NS+NE,ig=new THREE.InstancedBufferGeometry();
  ig.setAttribute('aQ',new THREE.BufferAttribute(new Float32Array([-.5,0,0,.5,0,0,-.5,1,0,.5,1,0]),3));ig.setIndex([0,1,2,2,1,3]);
  const A=new Float32Array(N*4),Bb=new Float32Array(N*4),R=(a,b)=>a+Math.random()*(b-a);
  for(let i=0;i<N;i++){const e=i>=NS;
    A[i*4]=Math.random();A[i*4+1]=Math.random();A[i*4+2]=Math.random();A[i*4+3]=e?R(.7,1.6)*.03:R(.55,1.1)*.03;
    Bb[i*4]=e?R(.6,2.0):R(7,20);Bb[i*4+1]=e?R(.1,.24):R(.04,.14);Bb[i*4+2]=e?R(.9,1.6):R(.45,.95);Bb[i*4+3]=Math.pow(Math.random(),1.4)*.85}
  ig.setAttribute('aA',new THREE.InstancedBufferAttribute(A,4));ig.setAttribute('aB',new THREE.InstancedBufferAttribute(Bb,4));ig.instanceCount=N;
  const sm=new THREE.ShaderMaterial({vertexShader:stV,fragmentShader:stF,uniforms:{uT:uni.uT,uH:uni.uH,uCamO:{value:new THREE.Vector3(0,9,36)},uBox:{value:new THREE.Vector4(zn-1,0,span*.95,hh*3.)}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const st=new THREE.Mesh(ig,sm);st.frustumCulled=false;st.renderOrder=7;g.add(st);
  // --- нури норинҷии нӯг (бадани киштӣро аз пеш равшан мекунад) ---
  const lamp=new THREE.PointLight(0xff8a3c,0,0,1.2);lamp.position.set(0,.6,zn-3.5);ship.add(lamp);   // доимо дар саҳна (шумораи чароғҳо тағйир намеёбад → бе рекомпилятсия)
  // --- гармшавии бадана (emissive) ---
  const hull=[];ship.traverse(o=>{if(o.isMesh&&o.material){for(const m of(Array.isArray(o.material)?o.material:[o.material])){if(m.emissive&&!hull.some(h=>h.m===m))hull.push({m,c:m.emissive.clone(),i:m.emissiveIntensity})}}});
  ship.add(g);
  const _v=new THREE.Vector3(),_q=new THREE.Quaternion();
  const R0={g,heat:0,
    update(t,k,flick){ // k: 0..1 шиддати гармӣ
      const on=k>.015;g.visible=on;lamp.intensity=0;
      if(!on){for(const h of hull){h.m.emissive.copy(h.c);h.m.emissiveIntensity=h.i}return}
      const kk=Math.pow(k,.75);uni.uH.value=kk*flick;uni.uT.value=t%2000;
      // камера дар координатаҳои маҳаллии киштӣ
      _v.copy(ship.position).negate().applyQuaternion(_q.copy(ship.quaternion).invert());sm.uniforms.uCamO.value.copy(_v);
      const fl=flick;glow.material.opacity=Math.min(.9,kk*.95*fl);glow.scale.setScalar((8+16*kk)*fl);glow2.material.opacity=Math.min(.7,Math.pow(k,1.4)*.6);glow2.scale.setScalar((2+6*kk)*fl);
      lamp.intensity=kk*70*fl;
      for(const h of hull){h.m.emissive.setRGB(1,.34+.25*kk,.07+.2*kk).multiplyScalar(kk*.3*fl);h.m.emissiveIntensity=1}}};
  return R0}
