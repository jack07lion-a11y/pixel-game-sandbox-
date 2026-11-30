// Глобуси Замин аз тасвири воқеии NASA + рельефи DEM (пас аз бор шудани маълумот ҷойгузин мешавад)
import * as THREE from 'three';
import {lowPoly,outline} from './bodies.js';
import {E,colAt,demAt,isWater,traitAt} from './earthdata.js';
const D2R=Math.PI/180,cl=(x,a,b)=>x<a?a:x>b?b:x;
export function applyEarthGlobe(o){if(!E.ready||!o||!o.mesh)return;
  const colF=d=>{const la=d.lat/D2R,lo=d.lon/D2R;let c=colAt(la,lo);
    // каме сердтар ва равшантар барои сабки мултфилмӣ (low-poly)
    const l=(c[0]+c[1]+c[2])/3;c=[cl(l+(c[0]-l)*1.28,0,1),cl(l+(c[1]-l)*1.28,0,1),cl(l+(c[2]-l)*1.25,0,1)];if(isWater(la,lo)){const t=.5;c=[c[0]*(1-t)+.17*t,c[1]*(1-t)+.43*t,c[2]*(1-t)+.8*t]}return[c[0]*1.05,c[1]*1.05,c[2]*1.05]};
  const dispF=d=>{const la=d.lat/D2R,lo=d.lon/D2R;if(isWater(la,lo))return 0;return demAt(la,lo)/6371000*9};
  const geo=lowPoly(34,colF,dispF,3);o.mesh.geometry=geo;o.hiGeo=geo;o._small=false;
  if(o.ol){o.ol.geometry=geo}
  if(o.clouds&&E.tex.cloud){const ct=E.tex.cloud.clone();ct.offset.set(.25,0);ct.needsUpdate=true;o.clouds.geometry.dispose();o.clouds.geometry=new THREE.SphereGeometry(1,72,44);
    o.clouds.material=new THREE.MeshBasicMaterial({color:0xffffff,alphaMap:ct,transparent:true,opacity:.92,depthWrite:false});o.clouds.scale.setScalar(o.R*1.012)}
  o.globeReal=true}
