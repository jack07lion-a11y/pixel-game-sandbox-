// Коинот — дарвоза: renderer, давр, пайвасти модулҳо
import * as THREE from 'three';
import {S,B,list,H} from './state.js';
import {scene,updateWorld,applyScale,sky,orbitLines} from './world.js';
import * as cam from './camera.js';
import {initUI,updateLabels,pick,applyLang} from './ui.js';
import {PERF,initPerf,perfTick} from './perf.js';
import {setLang} from './i18n.js';

const $=s=>document.querySelector(s);
const cv=$('#c');
const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:!PERF.mobile,logarithmicDepthBuffer:true,powerPreference:'high-performance',stencil:false});
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0x05030f);renderer.sortObjects=true;
initPerf(renderer);
const camera=new THREE.PerspectiveCamera(50,1,1e-5,1e13);cam.hooks.camera=camera;
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
initUI(camera);
cam.initInput(cv,(x,y,dbl)=>{const o=pick(x,y);
  if(o){if(dbl&&S.focus===o.id)cam.zoom(.4);else cam.focus(o.id)}
  else if(dbl){S.pan.set(0,0,0)}else{S.cardOpen=false;$('#card').classList.remove('open');$('#info').style.display=''}});
updateWorld();S.tgt.copy(B.sun.pos);cam.focus('sun',true);S.dist=S.distGoal=1.5e7;S.pitch=.62;
let last=performance.now(),fpsA=0,fpsN=0,fps=60;
const showPerf=/[?&]perf/.test(location.search);if(showPerf)$('#fps').style.opacity=1;
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;const c0=performance.now();
  if(!S.paused)S.t+=dt*S.mul;
  const q0=performance.now();updateWorld();const q1=performance.now();cam.update(dt,camera);camera.updateMatrixWorld();camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  const k=innerHeight/(2*Math.tan(camera.fov*Math.PI/360));applyScale(camera,k);const q2=performance.now();
  sky.position.copy(camera.position);orbitLines.visible=S.mode==='look'&&S.dist>2.5e6;
  updateLabels();const c1=performance.now();if(showPerf){const T=PERF.t||(PERF.t={w:0,c:0,l:0});T.w=T.w*.9+(q1-q0)*.1;T.c=T.c*.9+(q2-q1)*.1;T.l=T.l*.9+(c1-q2)*.1}renderer.render(scene,camera);PERF.js=(PERF.js||0)*.9+(c1-c0)*.1;PERF.cpu=PERF.cpu*.9+(performance.now()-c0)*.1;PERF.calls=renderer.info.render.calls;PERF.tris=renderer.info.render.triangles;
  perfTick(now,renderer,resize);
  fpsA+=dt;fpsN++;if(fpsA>1){fps=fpsN/fpsA;fpsA=0;fpsN=0;$('#fps').textContent=Math.round(fps)+' fps'+(showPerf?` · js ${PERF.js.toFixed(1)}ms · cpu ${PERF.cpu.toFixed(1)}ms · ${PERF.calls} calls · ${(PERF.tris/1000)|0}k tri · ×${PERF.pr.toFixed(2)}`:'')}
  requestAnimationFrame(frame)}
function peri(id){const d=B[id].d;S.t=d.hyp?(.5-d.ph/6.2832)*d.vp:-d.ph*d.vp/6.2832;updateWorld();updateWorld();cam.focus(id,true)}
window.COSMOS={peri,scene,S,B,list,H,camera,cam,PERF,renderer,focus:cam.focus,overview:cam.overview,setMode:cam.setMode,setLang:l=>{setLang(l);applyLang()},get fps(){return fps},ready:true};
requestAnimationFrame(frame);

// офлайн: як бор фуроварда мешавад (танҳо нусхаи ҷамъшуда дар http/https)
if('serviceWorker' in navigator&&/^https?:/.test(location.protocol)&&!document.querySelector('script[type=module]')){
  const t=$('#toast'),say=m=>{t.textContent=m;t.classList.add('on');setTimeout(()=>t.classList.remove('on'),3500)};
  navigator.serviceWorker.register('sw.js').then(reg=>{const had=!!navigator.serviceWorker.controller;
    navigator.serviceWorker.ready.then(()=>{if(!had)say({tg:'✓ Бозӣ барои офлайн захира шуд',uz:'✓ O\'yin oflayn uchun saqlandi',ru:'✓ Игра сохранена для офлайна'}[localStorage.getItem('cosmosLang')||'tg'])})}).catch(()=>{})}
