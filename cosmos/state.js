// Ҳолати умумии бозӣ (ҳамаи модулҳо аз ин ҷо мехонанд)
import * as THREE from 'three';
export const S={t:0,mul:1,paused:false,mode:'look',focus:'sun',
  yaw:.7,pitch:.5,vyaw:0,vpitch:0,dist:2.2e7,distGoal:2.2e7,tgt:new THREE.Vector3(),pan:new THREE.Vector3(),
  lastP:new THREE.Vector3(),lastF:'',auto:true,tw:null,cardOpen:false};
export const B={};      // id -> ҷисм
export const list=[];   // ҳамаи ҷисмҳо
export const H={pos:new THREE.Vector3(),yaw:0,pitch:0,vel:new THREE.Vector3(),lvl:2,scale:1};
export const keys={},joy={x:0,y:0};
export const D2R=Math.PI/180;
export const AX=new THREE.Vector3(1,0,0),AY=new THREE.Vector3(0,1,0);
