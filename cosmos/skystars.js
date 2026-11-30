// Осмони воқеӣ: ~6900 ситораи намоён бо чашм (HYG), намоиш ва интихоб бо ламс. Ситораҳои сохта (тасодуфӣ) нест карда шуданд.
import * as THREE from 'three';
import {ecl,LY} from './galaxy.js';
import {B,list} from './state.js';
export const SK={ready:false,stars:[],dirs:null,pts:null};
const dev=()=>!!document.querySelector('script[type=module]');
const url=()=>{const a=typeof window!=='undefined'&&window.COSMOS_ASSETS&&window.COSMOS_ASSETS.earth&&window.COSMOS_ASSETS.earth.stars;return a||(dev()?'./cosmos/earth/stars.json':'./earth/stars.json')};
const VS='attribute float aS;attribute vec3 aC;uniform float uPR;varying vec3 vC;void main(){vC=aC;gl_PointSize=aS*uPR;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const FS='varying vec3 vC;void main(){vec2 d=gl_PointCoord-.5;float r=length(d)*2.;float a=smoothstep(1.,.15,r);if(a<=.01)discard;gl_FragColor=vec4(vC,a);}';
const bv=ci=>{const t=Math.max(-.3,Math.min(1.9,ci));if(t<.3)return[.62+t*.6,.72+t*.5,1];if(t<.7)return[.8+(t-.3)*.5,.9+(t-.3)*.1,1-(t-.3)*.5];if(t<1.2)return[1,.95-(t-.7)*.35,.8-(t-.7)*.7];return[1,.7-(t-1.2)*.3,.45-(t-1.2)*.3]};
export function initSky(farScene,sky){fetch(url()).then(r=>r.json()).then(j=>{
  // ситораҳои аллакай дар рӯйхат (Сириус ва ғ.) ду бор намоиш дода намешаванд
  const known=[];for(const o of list)if(o.d.type==='star'&&o.far){const l=o.pos.length();if(l>0)known.push(o.pos.clone().multiplyScalar(1/l))}
  const rows=j.s,keep=[];const v=new THREE.Vector3();
  for(let i=0;i<rows.length;i++){const r=rows[i],e=ecl(r[0],r[1],1/LY);v.set(e[0],e[1],e[2]);const l=v.length()||1;v.multiplyScalar(1/l);let dup=false;for(const k of known)if(v.dot(k)>.99998){dup=true;break}if(!dup)keep.push([i,v.x,v.y,v.z])}
  const n=keep.length,pos=new Float32Array(n*3),sz=new Float32Array(n),col=new Float32Array(n*3),dirs=new Float32Array(n*3);SK.stars=[];
  for(let a=0;a<n;a++){const [i,x,y,z]=keep[a],r=rows[i];pos.set([x*4000,y*4000,z*4000],a*3);dirs.set([x,y,z],a*3);const mag=r[2];sz[a]=Math.max(1.3,Math.min(6.5,1.4+(6.4-mag)*.72));
    const c=bv(r[3]),k=Math.max(.5,Math.min(1,.5+(6.4-mag)*.1));col.set([c[0]*k,c[1]*k,c[2]*k],a*3);SK.stars.push({ra:r[0],dec:r[1],mag:r[2],ci:r[3],ly:r[4],spec:r[5],name:r[6]})}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aS',new THREE.BufferAttribute(sz,1));g.setAttribute('aC',new THREE.BufferAttribute(col,3));
  const m=new THREE.ShaderMaterial({uniforms:{uPR:{value:1}},vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,depthTest:false});
  const p=new THREE.Points(g,m);p.frustumCulled=false;p.renderOrder=-9;p.onBeforeRender=r=>{m.uniforms.uPR.value=r.getPixelRatio()};sky.add(p);SK.pts=p;SK.dirs=dirs;SK.ready=true}).catch(e=>console.error('sky',e))}
// ламс: наздиктарин ситора дар экран
const _v=new THREE.Vector3(),_q=new THREE.Quaternion();
export function pickSky(x,y,camera){if(!SK.ready)return null;const w=innerWidth,h=innerHeight,th=Math.tan(camera.fov*Math.PI/360);_q.copy(camera.quaternion).invert();const d=SK.dirs;let best=-1,bd=1e9;
  for(let i=0;i<SK.stars.length;i++){_v.set(d[i*3],d[i*3+1],d[i*3+2]).applyQuaternion(_q);if(_v.z>=-1e-6)continue;const sx=(_v.x/-_v.z)/(th*camera.aspect),sy=(_v.y/-_v.z)/th,px=(sx*.5+.5)*w,py=(-sy*.5+.5)*h,dd=Math.hypot(px-x,py-y)-Math.max(0,3.2-SK.stars[i].mag*.35);if(dd<bd){bd=dd;best=i}}
  return bd<20?{i:best,d:bd}:null}
const CLS={O:['кабуди бисёр гарм|juda issiq ko\'k|очень горячая голубая','O'],B:['кабуд-сафед|ko\'k-oq|голубовато-белая','B'],A:['сафед|oq|белая','A'],F:['сафеди зард|sarg\'ish oq|жёлто-белая','F'],G:['зард (мисли Офтоб)|sariq (Quyoshga o\'xshash)|жёлтая (как Солнце)','G'],K:['норанҷӣ|zarg\'aldoq|оранжевая','K'],M:['сурх (хунук)|qizil (sovuq)|красная (холодная)','M']};
export function virtualStar(i){const id='hyg'+i;if(B[id])return B[id];const s=SK.stars[i],nm=s.name||('HIP*'),e=ecl(s.ra,s.dec,s.ly),cl=CLS[(s.spec||'')[0]];
  const ct=cl?cl[0]:'—|—|—',ly=s.ly<100?s.ly.toFixed(1):Math.round(s.ly);
  const d={id,type:'star',n:`${nm}|${nm}|${nm}`,f:{ly:s.ly,spec:s.spec||'—'},
    d:`Ситораи намоён бо чашми луч (бузургии намоён ${s.mag.toFixed(1)}), тоифаи спектралӣ ${s.spec||'—'} — ${ct.split('|')[0]}. Аз Замин тақрибан ${ly} сол-рӯшноӣ дур аст. Равшании намоён аз масофа ва ҳақиқат вобаста аст.|Ko'z bilan ko'rinadigan yulduz (ko'rinma kattaligi ${s.mag.toFixed(1)}), spektral sinfi ${s.spec||'—'} — ${(ct.split('|')[1]||'')}. Yerdan taxminan ${ly} yorug'lik yili uzoqlikda.|Звезда, видимая невооружённым глазом (видимая звёздная величина ${s.mag.toFixed(1)}), спектральный класс ${s.spec||'—'} — ${(ct.split('|')[2]||'')}. Расстояние от Земли около ${ly} св. лет.`};
  const o={id,virtual:true,d,pos:new THREE.Vector3(e[0],e[1],e[2]),R:1,s:1,children:[],anchor:{visible:true},dir:new THREE.Vector3(...SK.dirs.slice(i*3,i*3+3))};B[id]=o;return o}
