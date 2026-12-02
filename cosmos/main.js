// Коинот — дарвоза: renderer, давр, пайвасти модулҳо
import * as THREE from 'three';
import {S,B,list,H} from './state.js';
import {scene,farScene,cosmicRoot,KFAR,updateWorld,applyScale,sky,orbitLines,EPOCH_MS,trojRot} from './world.js';
import * as cam from './camera.js';
import {initUI,updateLabels,pick,applyLang,ICON} from './ui.js';
import {PERF,initPerf,perfTick} from './perf.js';
import {groundVisible} from './surface.js';
import {tickSun} from './sun.js';
import {cosmicTicks} from './cosmicbuild.js';
import {sfxArm} from './sfx.js';
import {loadEarth,E as E_} from './earthdata.js';
import {initSky,pickSky,virtualStar,SK} from './skystars.js';
import {pickRegion} from './pickx.js';
import {initZoomHandle} from './zoomhandle.js';
import {initMap} from './mapui.js';
import {applyEarthGlobe} from './earthglobe.js';
import {initLab,labOn} from './astrolab.js';
import {setLang,getLang} from './i18n.js';
import {armMusic,cycleMusic,musicLevel,musicTick,musicBase} from './audio.js';

const $=s=>document.querySelector(s);
const cv=$('#c');
const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,logarithmicDepthBuffer:true,powerPreference:'high-performance',stencil:false});
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0x000000);renderer.sortObjects=true;
initPerf(renderer);
const camera=new THREE.PerspectiveCamera(50,1,1e-9,1e13),farCam=new THREE.PerspectiveCamera(50,1,1e-18,1e13);cam.hooks.camera=camera;renderer.autoClear=false;renderer.info.autoReset=false;
// far=1e27: m10 float32 ≡ -1 → ndc z≡1 (кеси нодуруст). Бо m10=-0.9999 «дурӣ» беохир мешавад ва буриш хато намекунад (чуқурӣ аз log-буфер)
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();for(const c of[camera,farCam,cam.heroCam]){c.aspect=w/h;c.updateProjectionMatrix();c.projectionMatrix.elements[10]=-.9999;c.projectionMatrixInverse.copy(c.projectionMatrix).invert()}}
addEventListener('resize',resize);resize();
scene.add(camera);initUI(camera);armMusic();cam.initHUD();sfxArm();initZoomHandle();initMap();
// муҳити рӯшноӣ барои фулузи модели киштӣ (бе HDR-и беруна)
{const pm=new THREE.PMREMGenerator(renderer),es=new THREE.Scene();es.background=new THREE.Color(0x0b0d22);
 const pl=(c,x,y,z,w,h)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m)};
 pl(new THREE.Color(1,.95,.85).multiplyScalar(14),6,8,5,7,7);pl(new THREE.Color(.35,.5,1).multiplyScalar(2.2),-8,2,-4,9,9);pl(new THREE.Color(.8,.5,.4).multiplyScalar(1.2),0,-9,3,12,6);pl(new THREE.Color(.5,.6,.9).multiplyScalar(1),0,9,-7,12,6);
 cam.heroScene.environment=pm.fromScene(es,.03).texture;cam.heroScene.environmentIntensity=.55;pm.dispose()}
// Оғоз: экрани номи бозӣ (Worker) то тамом шудани ҲАМАИ корҳои вазнин (модели киштӣ, маълумоти Замин, глобус, пешакӣ-таёр кардани шейдерҳо) намоён мемонад → пас аз он бозӣ «қот» намекунад
window.__boot=new Promise(res=>{setTimeout(async()=>{try{const v=cam.preload();const e=loadEarth().then(()=>applyEarthGlobe(B.earth));await Promise.all([v,e]);await cam.prewarm(renderer)}catch(x){console.warn('boot',x)}res()},350)});
const snd=$('#snd'),icon=()=>{snd.innerHTML=ICON.snd[musicLevel()]};icon();snd.onclick=()=>{cycleMusic();icon()};
cam.initInput(cv,(x,y,dbl)=>{const o=pick(x,y);
  if(o){if(dbl&&S.focus===o.id)cam.zoom(.4);else cam.focus(o.id)}
  else if(S.mode==='look'&&!dbl&&(()=>{const r=pickRegion(x,y,camera),s=pickSky(x,y,camera);if(s&&(!r||s.d<=r.d)){cam.select(virtualStar(s.i));return true}if(r){cam.select(B[r.id]);return true}return false})()){}
  else if(dbl){S.pan.set(0,0,0)}else{S.cardOpen=false;$('#card').classList.remove('open');$('#info').style.display=''}});
const farList=list.filter(o=>o.far&&!o.parent),lastFarCam=new THREE.Vector3();let farDirty=true;
initSky(farScene,sky);updateWorld();S.tgt.copy(B.sun.pos);cam.focus('sun',true);S.dist=S.distGoal=2.4e6*1.15*Math.max(1,.9/(innerWidth/innerHeight));S.pitch=.75;
let last=performance.now(),fpsA=0,fpsN=0,fps=60;
const showPerf=/[?&]perf/.test(location.search);if(showPerf)$('#fps').style.opacity=1;
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;const c0=performance.now();
  tickSun();{const tt=performance.now()/1000;for(const f of cosmicTicks)f(tt)}musicBase(S.mode==='fly'?(cam.flightApi.F.form==='eva'?.6:.4):1);musicTick(dt);
  if(!S.paused)S.t+=dt*S.mul;
  S.surf=S.mode==='fly'&&groundVisible();PERF.surf=S.surf;   // «замин»: системаҳои дур «хуфта» (на ҳисоб, на кашида мешаванд)
  const q0=performance.now();updateWorld();const q1=performance.now();cam.update(dt,camera);camera.updateMatrixWorld();camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  const k=innerHeight/(2*Math.tan(camera.fov*Math.PI/360));applyScale(camera,k);const q2=performance.now();
  sky.position.set(0,0,0);farCam.quaternion.copy(camera.quaternion);farCam.position.set(0,0,0);farCam.updateMatrixWorld();farCam.matrixWorldInverse.copy(farCam.matrixWorld).invert();
  // матритсаи ҷисмҳои дур танҳо вақте нав мешавад, ки камера нисбат ба наздиктарини онҳо ҷиддӣ ҷойгузор шуда бошад
  {let dmin=1e300;if(!S.surf)for(const o of farList){const d=camera.position.distanceTo(o.pos)-o.R;if(d<dmin)dmin=d}
   if(farDirty||dmin<2e10||camera.position.distanceTo(lastFarCam)>Math.max(dmin,1)*2e-4){lastFarCam.copy(camera.position);farDirty=false;cosmicRoot.position.copy(camera.position).multiplyScalar(-1/KFAR);cosmicRoot.scale.setScalar(1/KFAR);cosmicRoot.updateMatrix();farScene.updateMatrixWorld(true)}}
  orbitLines.visible=!S.surf;cosmicRoot.visible=!S.surf;
  if(!S.surf){updateLabels();if(window.__lblOff){window.__lblOff=0;$('#labels').style.display=''}}else if(!window.__lblOff){window.__lblOff=1;$('#labels').style.display='none'}
  cam.updateHUD(camera);const c1=performance.now();if(showPerf){const T=PERF.t||(PERF.t={w:0,c:0,l:0});T.w=T.w*.9+(q1-q0)*.1;T.c=T.c*.9+(q2-q1)*.1;T.l=T.l*.9+(c1-q2)*.1}renderer.info.reset();renderer.clear();renderer.render(farScene,farCam);renderer.clearDepth();renderer.render(scene,camera);if(S.mode==='fly'){cam.updateHeroPass(camera);renderer.clearDepth();renderer.render(cam.skyScene,cam.heroCam);renderer.render(cam.heroScene,cam.heroCam)}PERF.js=(PERF.js||0)*.9+(c1-c0)*.1;PERF.cpu=PERF.cpu*.9+(performance.now()-c0)*.1;PERF.calls=renderer.info.render.calls;PERF.tris=renderer.info.render.triangles;
  perfTick(now,renderer,resize);
  fpsA+=dt;fpsN++;if(fpsA>1){try{const lg={tg:'tg-TJ',uz:'uz-UZ',ru:'ru-RU'}[getLang()]||'ru-RU';$('#date').textContent=new Date(EPOCH_MS+S.t*1000).toLocaleString(lg,{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}catch(e){}fps=fpsN/fpsA;fpsA=0;fpsN=0;$('#fps').textContent=Math.round(fps)+' fps'+(showPerf?` · js ${PERF.js.toFixed(1)}ms · cpu ${PERF.cpu.toFixed(1)}ms · ${PERF.calls} calls · ${(PERF.tris/1000)|0}k tri · ×${PERF.pr.toFixed(2)}`:'')}
  requestAnimationFrame(frame)}
function peri(id){const d=B[id].d;S.t=d.hyp?(.5-d.ph/6.2832)*d.vp:-d.ph*d.vp/6.2832;updateWorld();updateWorld();cam.focus(id,true)}
if(labOn())setTimeout(initLab,1500);
window.COSMOS={SK,trojRot,orbitLines,earth:E_,keys:cam.keys,flight:cam.flightApi,peri,scene,farScene,farCam,cosmicRoot,renderer,S,B,list,H,camera,cam,PERF,focus:cam.focus,overview:cam.overview,setMode:cam.setMode,setLang:l=>{setLang(l);applyLang()},get fps(){return fps},ready:true};
requestAnimationFrame(frame);
Promise.race([window.__boot,new Promise(r=>setTimeout(r,12000))]).then(()=>new Promise(r=>setTimeout(r,500))).then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{window.__splashDone&&window.__splashDone();setTimeout(()=>cam.flightApi.loadAstro(),2500)})));

// офлайн: як бор фуроварда мешавад (танҳо нусхаи ҷамъшуда дар http/https)
if('serviceWorker' in navigator&&/^https?:/.test(location.protocol)&&!document.querySelector('script[type=module]')){
  const t=$('#toast'),say=m=>{t.textContent=m;t.classList.add('on');setTimeout(()=>t.classList.remove('on'),3500)};
  navigator.serviceWorker.register('sw.js').then(reg=>{const had=!!navigator.serviceWorker.controller;
    navigator.serviceWorker.ready.then(()=>{if(!had)say({tg:'✓ Бозӣ барои офлайн захира шуд',uz:'✓ O\'yin oflayn uchun saqlandi',ru:'✓ Игра сохранена для офлайна'}[localStorage.getItem('cosmosLang')||'tg'])})}).catch(()=>{})}
