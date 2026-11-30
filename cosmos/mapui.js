// Харитаи Замин: ламси ҳар нуқта → автопилоти киштӣ. Ҳангоми кушода будан бозӣ таваққуф мекунад.
import {S} from './state.js';
import {E} from './earthdata.js';
import {L,fmt} from './i18n.js';
import * as fl from './flight.js';
const $=s=>document.querySelector(s);
let wasPaused=false,cv,g,img=null,open=false,sel=null,raf=0;
function draw(){if(!open)return;const w=cv.width,h=cv.height;g.clearRect(0,0,w,h);if(img)g.drawImage(img,0,0,w,h);
  // тор
  g.strokeStyle='rgba(255,255,255,.12)';g.lineWidth=1;g.beginPath();for(let lo=-150;lo<=180;lo+=30){const x=(lo+180)/360*w;g.moveTo(x,0);g.lineTo(x,h)}for(let la=-60;la<=90;la+=30){const y=(90-la)/180*h;g.moveTo(0,y);g.lineTo(w,y)}g.stroke();
  const ll=fl.shipLatLon(),t=performance.now()/1000;
  if(ll){const x=(ll.lon+180)/360*w,y=(90-ll.lat)/180*h,r=6+3*Math.sin(t*4);g.fillStyle='#4af';g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(x,y,5,0,6.3);g.fill();g.stroke();g.strokeStyle='rgba(120,200,255,.6)';g.beginPath();g.arc(x,y,r+6,0,6.3);g.stroke()}
  if(sel){const x=(sel.lon+180)/360*w,y=(90-sel.lat)/180*h,p=.5+.5*Math.sin(t*8);g.strokeStyle='#ff3a64';g.fillStyle='#ff3a64';g.lineWidth=2.5;g.beginPath();g.moveTo(x,y-14);g.lineTo(x+10,y);g.lineTo(x,y+14);g.lineTo(x-10,y);g.closePath();g.globalAlpha=.5+.5*p;g.fill();g.globalAlpha=1;g.stroke()}
  raf=requestAnimationFrame(draw)}
function xy(e){const r=cv.getBoundingClientRect(),px=(e.clientX-r.left)/r.width,py=(e.clientY-r.top)/r.height;return{lon:px*360-180,lat:90-py*180}}
function info(p){const n=fl.geoName(p.lat,p.lon);$('#mi').textContent=fmt(Math.abs(p.lat),1)+'°'+(p.lat>=0?'N':'S')+' '+fmt(Math.abs(p.lon),1)+'°'+(p.lon>=0?'E':'W')+(n?' · '+n:'')}
function close(){if(!open)return;open=false;cancelAnimationFrame(raf);$('#map').classList.remove('on');S.paused=wasPaused;}
function show(){if(open||!E.ready)return;open=true;wasPaused=S.paused;S.paused=true;$('#map').classList.add('on');$('#mt').textContent='🗺 '+L(fl.UIX.bMap);$('#mi').textContent=L(fl.UIX.mapHint);
  if(!img){const c=document.createElement('canvas');c.width=E.W;c.height=E.H;const x=c.getContext('2d'),id=x.createImageData(E.W,E.H);id.data.set(E.col);x.putImageData(id,0,0);img=c}
  const mc=$('#map .mc').getBoundingClientRect(),W=Math.max(200,Math.min(mc.width-4,(mc.height-4)*2)),H=W/2;cv.width=Math.round(W*(devicePixelRatio>1?1.5:1));cv.height=Math.round(H*(devicePixelRatio>1?1.5:1));cv.style.width=W+'px';cv.style.height=H+'px';sel=null;draw()}
export function initMap(){cv=$('#mcv');g=cv.getContext('2d');
  window.addEventListener('cosmos:map',show);$('#mx').onclick=close;
  cv.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='mouse')info(xy(e))});
  cv.addEventListener('pointerdown',e=>{const p=xy(e);sel=p;info(p);e.preventDefault()});
  cv.addEventListener('pointerup',e=>{const p=xy(e);sel=p;setTimeout(()=>{if(!open)return;close();fl.startAP(p.lat,p.lon)},260)})}
