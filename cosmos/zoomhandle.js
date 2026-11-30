// Дастаки миқёс: чӯби борик дар канори экран. Кашед → миқёс (бисёр калон), раҳо кунед → чӯб бармегардад (миқёс мемонад).
// 3 сония бе истифода → чӯб ба канор мебарояд (доми «часпанда»); ламс → бо «pop» берун меояд.
import {S,B} from './state.js';
import * as cam from './camera.js';
import {ICON} from './ui.js';
const K=Math.log(32);                   // тамоми кашиш = ×32 дар масофа
export function initZoomHandle(){const zh=document.getElementById('zh'),zk=document.getElementById('zk'),zd=document.getElementById('zd');if(!zh||!zk)return;
  let out=false,dir=1,drag=null,idle=0;const trackH=()=>zh.getBoundingClientRect().height-96;
  const setDir=d=>{dir=d;zd.innerHTML=d>0?ICON.out:ICON.inn;zd.classList.toggle('on',d<0)};setDir(1);
  const show=()=>{out=true;zh.classList.add('out');arm()};
  const hide=()=>{if(drag)return;out=false;zh.classList.remove('out')};
  const arm=()=>{clearTimeout(idle);idle=setTimeout(hide,3000)};
  zd.addEventListener('pointerdown',e=>{e.stopPropagation();setDir(-dir);arm()});
  zk.addEventListener('pointerdown',e=>{e.stopPropagation();zk.setPointerCapture(e.pointerId);show();zk.style.transition='none';
    drag={y0:e.clientY,z0:Math.log(Math.max(S.distGoal,1e-9)),id:e.pointerId};S.prev=null;clearTimeout(idle)});
  zk.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const T=Math.max(60,trackH()),f=Math.max(0,Math.min(1,(e.clientY-drag.y0)/T));
    zk.style.transform=`translateX(-4px) translateY(${f*T}px)`;
    if(S.mode==='look'&&!(S.tw&&S.tw.k==='cine')){const o=B[S.focus],mn=cam.minDistFor(o),g=Math.min(cam.MAXD,Math.max(mn,Math.exp(drag.z0+dir*K*f*f*(3-2*f))));S.distGoal=g;if(S.tw&&S.tw.d1!=null)S.tw.d1=g}});
  const end=e=>{if(!drag||e.pointerId!==drag.id)return;drag=null;zk.style.transition='transform .6s cubic-bezier(.3,1.7,.5,1)';zk.style.transform='';arm()};
  zk.addEventListener('pointerup',end);zk.addEventListener('pointercancel',end);
  // як бор «нигоҳ» — чӯб худаш зоҳир ва ғайб мешавад, то корбар донад
  setTimeout(()=>{if(!out){show();setTimeout(()=>{if(!drag)hide()},1600)}},4500)}
