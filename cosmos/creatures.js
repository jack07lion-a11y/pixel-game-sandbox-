// Ҷонварон: моделҳои low-poly (услуби мултфилм) + аниматсия дар шейдер (ҳар узв — «устухон»).
// Ҳар намуд — як InstancedMesh (1 draw call). Атрибутҳо: aLimb (рақами узв), aPiv (нуқтаи гардиш), aPiv2 (сар барои ҷоғ).
// iAnim(x=фаза, y=амплитудаи қадам, z=хамшавии сар 0..1, w=бол/ҷоғ)
import * as THREE from 'three';
import {mergeGeometries} from './lib/BufferGeometryUtils.js';
const V3=THREE.Vector3;
let CUR=null;   // геометрияҳои ҷамъшаванда
const ni=g=>g.index?g.toNonIndexed():g;
function put(g,hex,limb=0,piv=[0,0,0],piv2=null){g=ni(g);g.deleteAttribute('uv');g.deleteAttribute('normal');const n=g.attributes.position.count,c=new THREE.Color(hex),ca=new Float32Array(n*3),la=new Float32Array(n),pa=new Float32Array(n*3),pb=new Float32Array(n*3);
  const p2=piv2||piv;for(let i=0;i<n;i++){ca[i*3]=c.r;ca[i*3+1]=c.g;ca[i*3+2]=c.b;la[i]=limb;pa.set(piv,i*3);pb.set(p2,i*3)}
  g.setAttribute('color',new THREE.BufferAttribute(ca,3));g.setAttribute('aLimb',new THREE.BufferAttribute(la,1));g.setAttribute('aPiv',new THREE.BufferAttribute(pa,3));g.setAttribute('aPiv2',new THREE.BufferAttribute(pb,3));CUR.push(g);return g}
// шаклҳо
const ell=(rx,ry,rz,p,hex,L,pv,det=1,pv2)=>{const g=new THREE.IcosahedronGeometry(1,det);g.scale(rx,ry,rz);g.translate(...p);return put(g,hex,L,pv,pv2)};
const _a=new V3(),_b=new V3(),_u=new V3(0,1,0),_q=new THREE.Quaternion();
const seg=(a,b,r1,r2,hex,L,pv,sides=6,pv2)=>{_a.set(...a);_b.set(...b);const d=_b.clone().sub(_a),len=d.length();const g=new THREE.CylinderGeometry(r2,r1,len,sides,1);
  _q.setFromUnitVectors(_u,d.normalize());g.applyQuaternion(_q);const m=_a.clone().add(_b).multiplyScalar(.5);g.translate(m.x,m.y,m.z);return put(g,hex,L,pv,pv2)};
const cone=(a,b,r,hex,L,pv,sides=5,pv2)=>seg(a,b,r,0.0001,hex,L,pv,sides,pv2);
const box=(w,h,d,p,hex,L,pv,rot,pv2)=>{const g=new THREE.BoxGeometry(w,h,d);if(rot)g.rotateX(rot[0]||0).rotateY(rot[1]||0).rotateZ(rot[2]||0);g.translate(...p);return put(g,hex,L,pv,pv2)};
const tri=(pts,hex,L,pv)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pts.flat()),3));return put(g,hex,L,pv)};
const both=(fn)=>{fn(1);fn(-1)};
function build(fn){CUR=[];fn();const g=mergeGeometries(CUR);CUR=null;g.computeBoundingSphere();return g}

// ---------- динозаврҳо ----------
// Тиранозавр: 12 м дароз, кос ~3,5 м
function trex(){const G=0x5d7a3a,D=0x3f5a2a,Bl=0xc9b98a,T=0xf4efe0;
  ell(1.35,1.55,2.7,[0,3.7,.2],G);ell(1.1,1.0,2.1,[0,3.15,.5],Bl);
  for(let i=0;i<6;i++)ell(.35,.12,.5,[0,5.15-i*.06,1.6-i*.75],D);
  const hp=[0,4.2,2.2];seg([0,4.0,2.0],[0,4.55,3.3],.95,.72,G,6,hp);
  ell(.78,.78,1.25,[0,4.95,3.9],G,6,hp);box(1.1,.55,1.3,[0,4.75,4.95],G,6,hp);ell(.18,.12,.25,[.62,5.25,4.15],0x222222,6,hp,0);ell(.18,.12,.25,[-.62,5.25,4.15],0x222222,6,hp,0);
  ell(.22,.1,.3,[.6,5.35,4.2],D,6,hp,0);ell(.22,.1,.3,[-.6,5.35,4.2],D,6,hp,0);
  for(let i=0;i<5;i++)both(s=>cone([s*.5,4.5,4.4+i*.25],[s*.5,4.25,4.4+i*.25],.06,T,6,hp,4));
  const jp=[0,4.55,3.5];ell(.62,.28,1.15,[0,4.2,4.55],Bl,9,jp,1,hp);for(let i=0;i<4;i++)both(s=>cone([s*.42,4.3,4.5+i*.25],[s*.42,4.55,4.5+i*.25],.05,T,9,jp,4,hp));
  const tp=[0,3.7,-1.9];seg([0,3.8,-1.9],[0,3.45,-5.2],1.0,.55,G,5,tp,7);seg([0,3.45,-5.2],[0,3.0,-8.3],.55,.1,G,5,tp,6);for(let i=0;i<4;i++)ell(.25,.1,.4,[0,4.2-i*.2,-2.6-i*1.2],D,5,tp,0);
  both(s=>{const L=s>0?1:2,pv=[s*1.0,3.5,0];ell(.72,1.35,.95,[s*1.0,2.85,0],G,L,pv);seg([s*1.0,2.0,-.25],[s*1.0,.6,.25],.45,.3,G,L,pv);box(.75,.35,1.3,[s*1.0,.18,.75],D,L,pv);
    for(let k=-1;k<=1;k++)cone([s*1.0+k*.22,.18,1.35],[s*1.0+k*.25,.1,1.65],.08,T,L,pv,4);
    const A=s>0?3:4,ap=[s*.85,3.45,1.95];seg([s*.85,3.45,1.95],[s*.95,2.95,2.4],.17,.12,G,A,ap,5);cone([s*.95,2.95,2.4],[s*.95,2.8,2.6],.06,T,A,ap,4)})}
// Велоцираптор: 2 м, парҳо
function raptor(){const G=0x8a6a45,F=0x5b3f2a,Bl=0xe0cfa8;
  ell(.22,.24,.5,[0,.62,0],G);ell(.17,.15,.38,[0,.55,.06],Bl);for(let i=0;i<4;i++)ell(.07,.05,.12,[0,.84,.25-i*.14],F);
  const hp=[0,.72,.4];seg([0,.7,.35],[0,.88,.6],.12,.09,G,6,hp);ell(.09,.1,.2,[0,.92,.72],G,6,hp);box(.1,.07,.2,[0,.88,.88],G,6,hp);ell(.025,.025,.03,[.075,.95,.75],0x111111,6,hp,0);ell(.025,.025,.03,[-.075,.95,.75],0x111111,6,hp,0);
  const jp=[0,.86,.66];ell(.07,.03,.15,[0,.83,.82],Bl,9,jp,1,hp);
  const tp=[0,.65,-.4];seg([0,.66,-.4],[0,.68,-1.0],.13,.05,G,5,tp,5);seg([0,.68,-1.0],[0,.7,-1.45],.05,.02,F,5,tp,4);
  both(s=>{const L=s>0?1:2,pv=[s*.15,.6,0];ell(.1,.2,.13,[s*.15,.45,0],G,L,pv);seg([s*.15,.3,-.05],[s*.15,.05,.06],.05,.035,G,L,pv,5);box(.07,.04,.14,[s*.15,.02,.12],F,L,pv);cone([s*.17,.07,.12],[s*.17,.15,.2],.02,0xffffff,L,pv,3);
    const A=s>0?3:4,ap=[s*.15,.66,.3];seg([s*.15,.66,.3],[s*.2,.5,.45],.04,.03,G,A,ap,4);tri([[s*.15,.66,.3],[s*.2,.5,.45],[s*.17,.55,.2]],F,A,ap)})}
// Трицератопс: 9 м, ҳалқаи сар, 3 шох
function trike(){const G=0x9a6a3c,D=0x6e4a28,Bl=0xd8c29a,Fr=0xd9893a,H=0xf2ead8;
  ell(1.6,1.45,3.0,[0,2.35,0],G);ell(1.3,1.0,2.4,[0,1.9,.2],Bl);for(let i=0;i<5;i++)ell(.5,.16,.4,[0,3.72-Math.abs(i-2)*.08,1.4-i*.7],D);
  const hp=[0,2.4,2.6];ell(1.0,.95,1.25,[0,2.3,3.55],G,6,hp);box(.75,.7,.8,[0,1.95,4.55],G,6,hp);cone([0,1.95,4.9],[0,1.8,5.3],.3,0x8a7a5a,6,hp,4);
  {const g=new THREE.CylinderGeometry(1.75,1.75,.16,12,1);g.rotateX(Math.PI/2-.5);g.translate(0,3.1,2.85);put(g,Fr,6,hp)}{const g=new THREE.CylinderGeometry(1.55,1.55,.18,12,1);g.rotateX(Math.PI/2-.5);g.translate(0,3.12,2.92);put(g,G,6,hp)}
  for(let i=0;i<10;i++){const a=-1.3+i*.29,x=Math.sin(a)*1.75,y=3.1+Math.cos(a)*1.75*.88;cone([x,y,2.85-Math.cos(a)*.2],[x*1.12,y+Math.cos(a)*.22,2.7],.13,H,6,hp,4)}
  both(s=>{cone([s*.42,2.95,3.95],[s*.55,3.4,5.25],.16,H,6,hp,6);ell(.14,.12,.16,[s*.6,2.65,4.1],0x1a1a1a,6,hp,0)});cone([0,2.3,4.85],[0,2.75,5.25],.14,H,6,hp,5);
  const tp=[0,2.3,-2.7];seg([0,2.3,-2.7],[0,1.6,-5.2],.6,.12,G,5,tp,6);
  both(s=>{for(const[f,L1,L2]of[[1,1,2],[-1,3,4]]){const L=s>0?L1:L2,z=f*1.7,pv=[s*1.05,2.1,z];seg([s*1.05,2.1,z],[s*1.1,.25,z+.1],.5,.38,G,L,pv,7);box(.75,.3,.8,[s*1.1,.15,z+.2],D,L,pv)}})}
// Брахиозавр: 22 м дароз, сар то 13 м
function brachio(){const G=0x7b8a6a,D=0x5c6a4f,Bl=0xb9b296;
  ell(2.2,2.5,4.6,[0,6.6,0],G);ell(1.9,1.6,3.8,[0,5.8,.3],Bl);for(let i=0;i<5;i++)ell(.9,.2,.7,[0,9.0-i*.3,2.4-i*1.3],D);
  const hp=[0,7.6,3.2];seg([0,7.4,3.2],[0,10.5,5.6],1.25,.75,G,6,hp,8);seg([0,10.5,5.6],[0,12.6,7.6],.75,.45,G,6,hp,7);
  ell(.55,.55,.95,[0,12.95,8.2],G,6,hp);ell(.3,.3,.5,[0,13.35,8.0],G,6,hp);ell(.1,.1,.1,[.42,13.05,8.4],0x111111,6,hp,0);ell(.1,.1,.1,[-.42,13.05,8.4],0x111111,6,hp,0);
  const tp=[0,6.4,-4.2];seg([0,6.4,-4.2],[0,4.6,-10],1.0,.35,G,5,tp,7);seg([0,4.6,-10],[0,3.0,-15],.35,.08,G,5,tp,5);
  both(s=>{for(const[f,L1,L2,hy]of[[1,1,2,6.4],[-1,3,4,5.7]]){const L=s>0?L1:L2,z=f*2.6,pv=[s*1.45,hy,z];seg([s*1.45,hy,z],[s*1.5,.5,z+.1],.78,.6,G,L,pv,8);box(1.1,.55,1.2,[s*1.5,.28,z+.2],D,L,pv)}})}
// Стегозавр: 9 м, табақаҳо ва хорҳои дум
function stego(){const G=0x6f7f4a,Bl=0xc7b98e,Pl=0xc0502e,Pt=0xe5a040;
  ell(1.3,1.65,3.0,[0,2.5,-.2],G);ell(1.05,1.0,2.4,[0,1.9,0],Bl);
  for(let i=0;i<9;i++){const z=1.8-i*.62,h=.55+Math.sin(i/8*Math.PI)*.75,y=3.6+Math.sin((i+1)/10*Math.PI)*.5;for(const s of[1,-1]){const zz=z+(s>0?0:.3);const g=new THREE.CylinderGeometry(.001,h*.55,h*1.3,4,1);g.scale(1,1,.15);g.rotateY(Math.PI/2);g.rotateZ(s*.12);g.translate(s*.18,y+h*.5,zz);put(g,i%2?Pt:Pl)}}
  const hp=[0,2.1,2.4];seg([0,2.2,2.4],[0,1.55,3.3],.55,.35,G,6,hp,6);ell(.32,.3,.55,[0,1.45,3.7],G,6,hp);ell(.06,.06,.06,[.25,1.55,3.8],0x111111,6,hp,0);ell(.06,.06,.06,[-.25,1.55,3.8],0x111111,6,hp,0);
  const tp=[0,2.6,-3.0];seg([0,2.6,-3.0],[0,2.2,-5.6],.6,.15,G,5,tp,6);both(s=>{cone([s*.15,2.25,-5.0],[s*.75,2.65,-5.25],.08,0xe8e0c8,5,tp,4);cone([s*.12,2.2,-5.45],[s*.7,2.55,-5.8],.07,0xe8e0c8,5,tp,4)});
  both(s=>{for(const[f,L1,L2,hy,ln]of[[1,1,2,1.9,1.9],[-1,3,4,2.6,2.6]]){const L=s>0?L1:L2,z=f*1.6,pv=[s*.95,hy,z];seg([s*.95,hy,z],[s*1.0,.2,z+.1],.42,.3,G,L,pv,6);box(.55,.25,.6,[s*1.0,.12,z+.2],G,L,pv)}})}
// Паразавролоф: 10 м, тоҷи найчашакл (гала)
function para(){const G=0x5f7d86,Bl=0xd8d2b0,Cr=0xd85f3a;
  ell(1.1,1.3,2.6,[0,2.7,0],G);ell(.9,.9,2.0,[0,2.3,.3],Bl);for(let i=0;i<4;i++)ell(.35,.12,.4,[0,3.95,1.0-i*.8],0x3f5a62);
  const hp=[0,3.2,2.0];seg([0,3.2,2.0],[0,4.2,3.0],.6,.35,G,6,hp,6);ell(.35,.38,.6,[0,4.35,3.4],G,6,hp);box(.35,.25,.55,[0,4.15,3.85],0xd8c29a,6,hp);seg([0,4.6,3.2],[0,5.2,1.6],.18,.14,Cr,6,hp,6);
  ell(.07,.07,.07,[.3,4.5,3.55],0x111111,6,hp,0);ell(.07,.07,.07,[-.3,4.5,3.55],0x111111,6,hp,0);
  const tp=[0,2.8,-2.3];seg([0,2.8,-2.3],[0,2.5,-5.2],.7,.25,G,5,tp,6);seg([0,2.5,-5.2],[0,2.2,-7.2],.25,.05,G,5,tp,5);
  both(s=>{const L=s>0?1:2,pv=[s*.75,2.6,-.4];ell(.5,1.0,.7,[s*.75,2.1,-.4],G,L,pv);seg([s*.75,1.4,-.5],[s*.75,.2,-.2],.3,.2,G,L,pv,6);box(.45,.2,.7,[s*.75,.1,.05],0x4a5f66,L,pv);
    const A=s>0?3:4,ap=[s*.6,2.5,1.6];seg([s*.6,2.5,1.6],[s*.65,.25,1.9],.18,.13,G,A,ap,5);box(.25,.15,.3,[s*.65,.1,2.0],0x4a5f66,A,ap)})}
// Птеранодон: болҳо ~6,5 м
function ptera(){const G=0xc9a27a,D=0x8a5a3a,W=0xd8b48a;
  ell(.22,.24,.75,[0,0,0],G);ell(.14,.14,.3,[0,.15,.75],G);cone([0,.12,.95],[0,.05,2.0],.09,0xe8d090,0,[0,0,0],4);cone([0,.25,.6],[0,.5,-.3],.07,0xc0402a,0,[0,0,0],4);
  ell(.03,.03,.03,[.1,.2,.85],0x111111);ell(.03,.03,.03,[-.1,.2,.85],0x111111);
  tri([[.15,0,.35],[3.3,.15,-.1],[.15,0,-.45]],W,7,[.15,0,0]);tri([[.15,.01,.35],[3.3,.16,-.1],[1.8,.1,.35]],D,7,[.15,0,0]);
  tri([[-.15,0,.35],[-3.3,.15,-.1],[-.15,0,-.45]],W,8,[-.15,0,0]);tri([[-.15,.01,.35],[-3.3,.16,-.1],[-1.8,.1,.35]],D,8,[-.15,0,0]);
  cone([0,0,-.7],[0,.0,-1.0],.06,G,5,[0,0,-.7],3)}

// ---------- ширхӯрон ва паррандаҳо ----------
function deer(male){const C=0x9b6b40,Bl=0xe6d2b0,D=0x5a3a20;
  ell(.32,.36,.72,[0,1.08,0],C);ell(.24,.2,.55,[0,.9,.05],Bl);ell(.1,.1,.08,[0,1.12,-.7],0xffffff,5,[0,1.15,-.66]);
  const hp=[0,1.25,.55];seg([0,1.2,.55],[0,1.62,.85],.16,.11,C,6,hp,6);ell(.11,.12,.22,[0,1.68,.98],C,6,hp);ell(.06,.05,.08,[0,1.62,1.18],0x2a1a10,6,hp,0);
  both(s=>{ell(.04,.1,.03,[s*.11,1.82,.92],C,6,hp,0);ell(.025,.025,.025,[s*.09,1.72,1.06],0x111111,6,hp,0);if(male){seg([s*.06,1.78,.95],[s*.25,2.15,.9],.025,.018,D,6,hp,4);seg([s*.18,2.0,.92],[s*.12,2.2,1.05],.018,.01,D,6,hp,3);seg([s*.25,2.15,.9],[s*.35,2.35,.85],.018,.01,D,6,hp,3)}});
  both(s=>{for(const[f,L1,L2]of[[1,1,2],[-1,3,4]]){const L=s>0?L1:L2,z=f*.48,pv=[s*.17,1.0,z];seg([s*.17,1.0,z],[s*.17,.03,z+.04],.06,.03,C,L,pv,5);box(.05,.06,.07,[s*.17,.03,z+.06],0x2a1a10,L,pv)}})}
function rabbit(){const C=0x8c7a66,Bl=0xe8dcc8;
  ell(.13,.13,.19,[0,.16,0],C);ell(.09,.08,.13,[0,.12,.04],Bl);ell(.045,.045,.04,[0,.2,-.19],0xffffff);
  const hp=[0,.22,.12];ell(.08,.08,.09,[0,.27,.18],C,6,hp);both(s=>{ell(.022,.09,.012,[s*.035,.4,.15],C,6,hp,0);ell(.012,.012,.012,[s*.055,.29,.24],0x111111,6,hp,0)});
  both(s=>{ell(.04,.06,.1,[s*.08,.07,-.06],C,s>0?3:4,[s*.08,.12,-.06]);ell(.025,.06,.025,[s*.05,.05,.12],C,s>0?1:2,[s*.05,.1,.12])})}
function wolf(){const C=0x7c7c7c,Bl=0xcfcfcf,D=0x4a4a4a;
  ell(.24,.28,.6,[0,.68,0],C);ell(.18,.18,.45,[0,.58,.05],Bl);ell(.2,.12,.35,[0,.9,.1],D);
  const hp=[0,.8,.45];seg([0,.78,.45],[0,.88,.65],.15,.12,C,6,hp,6);ell(.14,.13,.17,[0,.92,.72],C,6,hp);cone([0,.88,.82],[0,.82,1.05],.07,Bl,6,hp,5);ell(.03,.03,.03,[0,.83,1.05],0x111111,6,hp,0);
  both(s=>{cone([s*.08,1.0,.68],[s*.1,1.14,.66],.045,D,6,hp,4);ell(.02,.02,.02,[s*.07,.96,.83],0xe8c040,6,hp,0)});
  seg([0,.75,-.55],[0,.55,-.95],.09,.06,D,5,[0,.75,-.55],5);
  both(s=>{for(const[f,L1,L2]of[[1,1,2],[-1,3,4]]){const L=s>0?L1:L2,z=f*.38,pv=[s*.13,.65,z];seg([s*.13,.65,z],[s*.13,.03,z+.03],.06,.035,C,L,pv,5)}})}
function bird(c1,c2){ell(.05,.05,.12,[0,0,0],c1);ell(.04,.04,.04,[0,.03,.12],c1);cone([0,.03,.15],[0,.02,.2],.012,0xe8a030,0,[0,0,0],3);
  tri([[.03,0,.05],[.28,.02,-.03],[.03,0,-.07]],c2,7,[.03,0,0]);tri([[-.03,0,.05],[-.28,.02,-.03],[-.03,0,-.07]],c2,8,[-.03,0,0]);tri([[0,0,-.1],[.05,0,-.2],[-.05,0,-.2]],c1)}
function butterfly(){const C=0x2a1a10;ell(.006,.006,.03,[0,0,0],C);for(const s of[1,-1]){tri([[0,0,.01],[s*.05,0,.04],[s*.045,0,-.005]],0xffffff,s>0?7:8,[0,0,0]);tri([[0,0,-.005],[s*.04,0,-.01],[s*.025,0,-.04]],0xffffff,s>0?7:8,[0,0,0])}}

// ---------- обӣ ----------
function fish(){ell(.06,.09,.22,[0,0,0],0xc8d8e0);tri([[0,0,-.18],[0,.1,-.32],[0,-.1,-.32]],0xa0b8c8,5,[0,0,-.16]);tri([[0,.08,0],[0,.16,-.1],[0,.08,-.12]],0xa0b8c8)}
function dolphin(){const C=0x6f8ea6,Bl=0xe8eef2;ell(.32,.35,1.15,[0,0,0],C);ell(.25,.22,.9,[0,-.1,.1],Bl);cone([0,0,1.0],[0,-.03,1.45],.12,C,0,[0,0,0],5);
  cone([0,.3,-.1],[0,.62,-.42],.17,C,0,[0,0,0],4);both(s=>{cone([s*.25,-.15,.35],[s*.6,-.3,.1],.1,C,0,[0,0,0],3);ell(.035,.035,.035,[s*.2,.08,.85],0x111111)});
  const tp=[0,0,-1.0];seg([0,0,-1.0],[0,.03,-1.45],.15,.06,C,5,tp,5);tri([[0,.03,-1.4],[.38,.03,-1.65],[0,.03,-1.55]],C,5,tp);tri([[0,.03,-1.4],[-.38,.03,-1.65],[0,.03,-1.55]],C,5,tp)}
function shark(){const C=0x6a7684,Bl=0xd8dee4;ell(.45,.5,2.2,[0,0,0],C);ell(.38,.3,1.8,[0,-.2,.2],Bl);cone([0,.4,.1],[0,1.25,-.4],.32,C,0,[0,0,0],4);
  both(s=>cone([s*.35,-.25,.6],[s*1.0,-.5,.1],.15,C,0,[0,0,0],3));const tp=[0,0,-1.9];seg([0,0,-1.9],[0,.05,-2.6],.25,.1,C,5,tp,5);cone([0,.05,-2.5],[0,.9,-3.0],.12,C,5,tp,3);cone([0,.05,-2.5],[0,-.5,-2.85],.1,C,5,tp,3)}
function whale(){const C=0x34404e,Bl=0xd0d4d8;ell(2.0,1.8,7.0,[0,0,0],C);ell(1.6,1.0,5.5,[0,-.9,1.0],Bl);ell(1.6,1.0,1.6,[0,.2,6.4],C);
  both(s=>{const pv=[s*1.6,-.6,3.0];cone([s*1.6,-.6,3.0],[s*5.0,-1.6,0.5],.45,Bl,s>0?3:4,pv,4);ell(.12,.12,.12,[s*1.5,0,5.2],0x111111)});cone([0,1.6,-3.5],[0,2.1,-4.4],.35,C,0,[0,0,0],4);
  const tp=[0,0,-6.4];seg([0,0,-6.4],[0,.2,-9.5],.9,.3,C,5,tp,6);tri([[0,.2,-9.3],[2.4,.3,-10.8],[0,.2,-10.0]],C,5,tp);tri([[0,.2,-9.3],[-2.4,.3,-10.8],[0,.2,-10.0]],C,5,tp)}
function plesio(){const C=0x4d6b6b,Bl=0xb8c8b8;ell(1.2,.8,2.3,[0,0,0],C);ell(1.0,.5,1.9,[0,-.35,.2],Bl);
  const hp=[0,.3,2.0];seg([0,.3,2.0],[0,2.2,3.6],.5,.22,C,6,hp,7);seg([0,2.2,3.6],[0,3.6,4.2],.22,.18,C,6,hp,6);ell(.25,.22,.42,[0,3.75,4.55],C,6,hp);
  both(s=>{ell(.06,.06,.06,[s*.17,3.85,4.7],0x111111,6,hp,0);for(const[f,L1,L2]of[[1,1,2],[-1,3,4]]){const L=s>0?L1:L2,pv=[s*1.0,-.2,f*1.2];ell(1.0,.1,.35,[s*1.8,-.3,f*1.2-.2],C,L,pv)}});
  cone([0,0,-2.1],[0,0,-3.8],.4,C,5,[0,0,-2.1],5)}

// ---------- одамон ----------
// pal: [пӯст, мӯй, либос(пӯст), либоси дуюм]
function human(sex,pal,spear){const[sk,hr,cl,c2]=pal,lp=[.1,.92,0];
  both(s=>{const L=s>0?1:2,pv=[s*.1,.92,0];seg([s*.1,.92,0],[s*.1,.5,.02],.075,.06,sk,L,pv,5);seg([s*.1,.5,.02],[s*.1,.07,0],.06,.045,sk,L,pv,5);box(.09,.07,.2,[s*.1,.035,.05],c2,L,pv);ell(.075,.09,.075,[s*.1,.47,.0],c2,L,pv,0)});
  seg([0,.95,0],[0,.72,0],.17,sex?.2:.27,cl,0,[0,0,0],7);ell(.19,.3,.13,[0,1.17,0],cl);ell(.14,.05,.1,[0,.99,0],c2);
  if(!sex){ell(.05,.05,.035,[.065,1.27,.1],cl);ell(.05,.05,.035,[-.065,1.27,.1],cl)}
  const hp=[0,1.42,0];seg([0,1.38,0],[0,1.5,0],.05,.05,sk,6,hp,5);ell(.105,.125,.115,[0,1.6,.01],sk,6,hp);ell(.022,.03,.03,[0,1.58,.12],sk,6,hp,0);
  both(s=>{ell(.016,.016,.01,[s*.042,1.62,.11],0x1a1208,6,hp,0)});
  if(sex){ell(.112,.07,.12,[0,1.68,-.01],hr,6,hp);if(pal[4])ell(.09,.07,.06,[0,1.52,.07],hr,6,hp)}else{ell(.115,.09,.125,[0,1.67,-.01],hr,6,hp);ell(.1,.2,.06,[0,1.46,-.09],hr,6,hp);ell(.03,.03,.03,[.1,1.58,.0],0xd8b040,6,hp,0)}
  both(s=>{const A=s>0?3:4,pv=[s*.22,1.38,0];ell(.07,.07,.07,[s*.21,1.36,0],cl,A,pv,0);seg([s*.23,1.36,0],[s*.26,1.05,.03],.045,.04,sk,A,pv,5);seg([s*.26,1.05,.03],[s*.27,.8,.07],.04,.035,sk,A,pv,5);ell(.035,.045,.035,[s*.27,.76,.08],sk,A,pv,0)});
  if(spear){const pv=[-.22,1.38,0];seg([-.28,.2,.12],[-.27,2.05,.0],.016,.014,0x8a6a40,4,pv,4);cone([-.27,2.05,0],[-.27,2.25,-.01],.035,0x9a9aa0,4,pv,4)}}
export const HPAL=[[0xc68a5a,0x2a1a10,0x8a5a32,0x5a3a20,1],[0xb07a4a,0x1a1008,0xa8875a,0x6a4a2a,0],[0xd8a070,0x3a2410,0x6a4a2a,0x8a6a3a,1],[0xa86a40,0x140c06,0x9a6a3a,0x4a3018,0]];

// ---------- мавод бо аниматсия ----------
const VS_HEAD=`attribute float aLimb;attribute vec3 aPiv;attribute vec3 aPiv2;attribute vec4 iAnim;
mat3 rX(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
mat3 rY(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
mat3 rZ(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}`;
const VS_BODY=`vec3 transformed=vec3(position);
{int L=int(aLimb+.5);float ph=iAnim.x,A=iAnim.y,hd=iAnim.z,ex=iAnim.w;vec3 q=transformed-aPiv;
 if(L==1)q=rX(sin(ph)*A)*q;else if(L==2)q=rX(-sin(ph)*A)*q;else if(L==3)q=rX(-sin(ph)*A)*q;else if(L==4)q=rX(sin(ph)*A)*q;
 else if(L==5)q=rY(sin(ph*.5)*(.1+A*.45))*q;else if(L==6)q=rX(hd*.85+sin(ph*2.)*.035*A)*q;else if(L==7)q=rZ(sin(ph)*ex)*q;else if(L==8)q=rZ(-sin(ph)*ex)*q;else if(L==9)q=rX(ex)*q;
 transformed=q+aPiv;if(L==9){q=transformed-aPiv2;q=rX(hd*.85)*q;transformed=q+aPiv2;}}`;
export function animMat(opts={}){const m=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.85,metalness:0,side:opts.side||THREE.FrontSide,...opts.extra});
  m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+VS_HEAD).replace('#include <begin_vertex>',VS_BODY)};m.customProgramCacheKey=()=>'anim1';return m}
// намудҳо
export const SPECIES={
  trex:{geo:()=>build(trex),max:3,n:'Тиранозавр|Tiranozavr|Тираннозавр'},
  raptor:{geo:()=>build(raptor),max:10,n:'Велотсираптор|Velotsiraptor|Велоцираптор',side:THREE.DoubleSide},
  trike:{geo:()=>build(trike),max:14,n:'Трисератопс|Triseratops|Трицератопс'},
  brachio:{geo:()=>build(brachio),max:6,n:'Брахиозавр|Braxiozavr|Брахиозавр'},
  stego:{geo:()=>build(stego),max:6,n:'Стегозавр|Stegozavr|Стегозавр'},
  para:{geo:()=>build(para),max:12,n:'Паразавролоф|Parazavrolof|Паразауролоф'},
  ptera:{geo:()=>build(ptera),max:8,n:'Птеранодон|Pteranodon|Птеранодон',side:THREE.DoubleSide},
  deer:{geo:()=>build(()=>deer(1)),max:10,n:'Гавазн|Kiyik (bug\'u)|Олень'},
  doe:{geo:()=>build(()=>deer(0)),max:14,n:'Охуи мода|Ohu|Лань'},
  rabbit:{geo:()=>build(rabbit),max:14,n:'Харгӯш|Quyon|Заяц'},
  wolf:{geo:()=>build(wolf),max:8,n:'Гург|Bo\'ri|Волк'},
  bird:{geo:()=>build(()=>bird(0x6a4a3a,0x8a6a5a)),max:48,n:'Паррандаҳо (гала)|Qushlar (gala)|Птицы (стая)',side:THREE.DoubleSide},
  swallow:{geo:()=>build(()=>bird(0x1a2a4a,0x22345a)),max:24,n:'Парасту|Qaldirg\'och|Ласточка',side:THREE.DoubleSide},
  butterfly:{geo:()=>build(butterfly),max:40,n:'Шапалак|Kapalak|Бабочка',side:THREE.DoubleSide},
  fish:{geo:()=>build(fish),max:30,n:'Моҳӣ|Baliq|Рыба',side:THREE.DoubleSide},
  dolphin:{geo:()=>build(dolphin),max:10,n:'Делфин|Delfin|Дельфин',side:THREE.DoubleSide},
  shark:{geo:()=>build(shark),max:3,n:'Наҳанг (акула)|Akula|Акула'},
  whale:{geo:()=>build(whale),max:2,n:'Кит|Kit|Кит',side:THREE.DoubleSide},
  plesio:{geo:()=>build(plesio),max:3,n:'Плезиозавр|Pleziozavr|Плезиозавр'},
  man0:{geo:()=>build(()=>human(1,HPAL[0],1)),max:30,n:'Мардон|Erkaklar|Мужчины'},
  man1:{geo:()=>build(()=>human(1,HPAL[2],0)),max:30,n:'Мардон|Erkaklar|Мужчины'},
  wom0:{geo:()=>build(()=>human(0,HPAL[1],0)),max:30,n:'Занон|Ayollar|Женщины'},
  wom1:{geo:()=>build(()=>human(0,HPAL[3],0)),max:30,n:'Занон|Ayollar|Женщины'}};
export function makeMesh(k){const S=SPECIES[k],g=S.geo(),max=S.max;g.setAttribute('iAnim',new THREE.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(THREE.DynamicDrawUsage));
  const m=new THREE.InstancedMesh(g,animMat({side:S.side}),max);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.setColorAt(0,new THREE.Color(1,1,1));m.userData.k=k;return m}
