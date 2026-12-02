// Глобуси Замин: модели «Earth» (AirStudios, Sketchfab, CC-BY-4.0) — ранги рӯз, чароғҳои шаб (шаҳрҳо), қабати абр.
// Геометрияи GLB (3 кура, 20 МБ) лозим нест: бофтаҳо ба кураи ҳамвори худамон ҷойгир мешаванд; қисми поёнӣ (рельеф, нишастан) аз низоми худамон.
import * as THREE from 'three';
import {E,earthUrls} from './earthdata.js';
let _p=null;
const load=(L,u,cs)=>new Promise((ok,no)=>L.load(u,t=>{t.colorSpace=cs;t.wrapS=THREE.RepeatWrapping;t.offset.set(.25,0);t.anisotropy=4;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;ok(t)},undefined,no));
export function applyEarthGlobe(o){if(_p||!E.ready||!o||!o.mesh)return _p||Promise.resolve();
  const u=earthUrls();if(!u.gday)return Promise.resolve();
  _p=(async()=>{const L=new THREE.TextureLoader();
    const [day,night,cloud,wat]=await Promise.all([load(L,u.gday,THREE.SRGBColorSpace),load(L,u.gnight,THREE.SRGBColorSpace),load(L,u.gcloud,THREE.NoColorSpace),load(L,u.water,THREE.NoColorSpace)]);
    const mat=new THREE.MeshStandardMaterial({map:day,emissive:0xffffff,emissiveMap:night,emissiveIntensity:1.6,roughness:.8,metalness:.05});
    mat.onBeforeCompile=sh=>{sh.uniforms.tWat={value:wat};
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tWat;')
       .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.82,.3,texture2D(tWat,vMapUv).r);')
       // чароғҳои шаб фақат дар тарафи торик; канори кабуд (Рэлей) бо нури офтоб
       .replace('vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;','float dl=dot(reflectedLight.directDiffuse,vec3(.333));float nk=1.-smoothstep(.01,.2,dl);float rimv=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance*nk + vec3(.25,.45,.9)*rimv*(.15+.6*smoothstep(0.,.4,dl));')};
    mat.customProgramCacheKey=()=>'earthglobe';
    const geo=new THREE.SphereGeometry(1,128,64);
    o.mesh.geometry=geo;o.mesh.material=mat;o.hiGeo=null;o._small=false;
    if(o.ol){o.ol.parent&&o.ol.parent.remove(o.ol);o.ol=null}   // контури мултфилмӣ барои глобуси воқеӣ лозим нест
    if(o.clouds){o.clouds.geometry.dispose();o.clouds.geometry=new THREE.SphereGeometry(1,96,48);
      o.clouds.material=new THREE.MeshStandardMaterial({color:0xffffff,alphaMap:cloud,transparent:true,opacity:.95,roughness:1,metalness:0,depthWrite:false});o.clouds.scale.setScalar(o.R*1.006)}
    o.globeReal=true})().catch(e=>{_p=null;console.warn('earth globe',e)});
  return _p}
