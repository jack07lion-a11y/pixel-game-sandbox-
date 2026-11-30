// Ламс ба минтақаҳои азим (камарбанд, ғилоф, абр): наздиктарин нуқтаи намоиши онҳо дар экран
import * as THREE from 'three';
import {scene,cosmicRoot} from './world.js';
const _v=new THREE.Vector3(),_o=new THREE.Vector3(),_d=new THREE.Vector3(),_p=new THREE.Vector3(),_m=new THREE.Matrix4();
const vis=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true};
export function regionObjs(id){const out=[];for(const root of[scene,cosmicRoot])root.traverse(o=>{if(o.userData&&o.userData.region===id)out.push(o)});return out}
export function pickRegion(x,y,camera){const w=innerWidth,h=innerHeight;let best=null,bd=1e9;
  // нурро аз ламс
  const nx=(x/w)*2-1,ny=-(y/h)*2+1;_d.set(nx,ny,.5).unproject(camera).sub(camera.position).normalize();_o.copy(camera.position);
  const proj=(v)=>{_v.copy(v).applyMatrix4(camera.matrixWorldInverse);if(_v.z>-1e-9)return null;const dz=-_v.z;_v.applyMatrix4(camera.projectionMatrix);return[(_v.x*.5+.5)*w,(-_v.y*.5+.5)*h]};
  const test=obj=>{const id=obj.userData.region;if(!id||!vis(obj))return;
    const g=obj.geometry;if(!g)return;
    if(obj.isPoints){const a=g.attributes.position,n=a.count;obj.updateWorldMatrix(true,false);_m.copy(obj.matrixWorld);for(let i=0;i<n;i+=1){_p.fromBufferAttribute(a,i).applyMatrix4(_m);const s=proj(_p);if(!s)continue;const dd=Math.hypot(s[0]-x,s[1]-y);if(dd<bd&&dd<16){bd=dd;best=id}}}
    else if(obj.isMesh&&g.type==='RingGeometry'){ // диск дар ҳамвории эклиптика
      obj.updateWorldMatrix(true,false);const nrm=_p.set(0,0,1).transformDirection(obj.matrixWorld),c=_v.setFromMatrixPosition(obj.matrixWorld),den=nrm.dot(_d);if(Math.abs(den)>1e-4){const t=c.clone().sub(_o).dot(nrm)/den;if(t>0){const hit=_o.clone().addScaledVector(_d,t).sub(c),r=hit.length(),P=g.parameters;if(r>=P.innerRadius&&r<=P.outerRadius&&16<bd){bd=16;best=id}}}}
    else if(obj.isMesh){const a=g.attributes.position,n=a.count;obj.updateWorldMatrix(true,false);_m.copy(obj.matrixWorld);for(let i=0;i<n;i+=1){_p.fromBufferAttribute(a,i).applyMatrix4(_m);const s=proj(_p);if(!s)continue;const dd=Math.hypot(s[0]-x,s[1]-y)+6;if(dd<bd&&dd<26){bd=dd;best=id}}}};
  scene.traverse(test);cosmicRoot.traverse(test);
  return best?{id:best,d:bd}:null}
