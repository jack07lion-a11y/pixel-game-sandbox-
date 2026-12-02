// Харитаи Замин: кашиш/калон-хурд кардан (pinch, чарх), қабатҳо (ҷангал, биёбон, дарё, қабила, динозавр, сирр…), ном аз рӯи миқёс.
// Нуқтаро ламс кунед → корти маълумот → тугмаи «Парвоз» (тасдиқ) → автопилот. Ҳангоми кушода будан бозӣ таваққуф мекунад.
import {S} from './state.js';
import {E,isWater,demAt,relAt,traitAt} from './earthdata.js';
import {L,fmt} from './i18n.js';
import * as fl from './flight.js';
import {CATS,POIS,TERR} from './mappois.js';
const $=s=>document.querySelector(s);const cl=(x,a,b)=>x<a?a:x>b?b:x;
const T={title:'Харитаи Замин|Yer xaritasi|Карта Земли',fly:'Парвоз ба ин ҷо|Shu yerga parvoz|Лететь сюда',no:'Бекор|Bekor|Отмена',hint:'Кашед · ду ангушт — масштаб · нуқтаро ламс кунед|Suring · ikki barmoq — masshtab · nuqtani bosing|Тяните · два пальца — масштаб · нажмите на точку',
 km:'км',away:'аз шумо|sizdan|от вас',you:'Шумо|Siz|Вы',terr:{water:'Об|Suv|Вода',forest:'Ҷангал|O\'rmon|Лес',desert:'Биёбон|Cho\'l|Пустыня',snow:'Барф ва ях|Qor va muz|Снег и лёд',land:'Хушкӣ|Quruqlik|Суша'},alt:'баландӣ|balandlik|высота',m:'м|m|м',point:'Нуқтаи интихобшуда|Tanlangan nuqta|Выбранная точка'};
const LAY=[['terrain','terrain'],['forest','forest'],['mountain','mountain'],['desert','desert'],['sea','sea'],['river','river'],['people','people'],['creature','creature'],['dino','dino'],['mystery','mystery'],['city','city'],['country','country']];
let wasPaused=false,cv,g,img=null,open=false,sel=null,raf=0,W=0,H=0,dpr=1,hits=[],ov=null,riv=null,rlab=null,saved=null;
const v={lon:0,lat:20,k:3};let kmin=1;const KMAX=70;
try{saved=JSON.parse(localStorage.getItem('cosmosMapLayers')||'null')}catch(e){}
const on=new Set(saved?saved.concat(saved.includes('terrain')||localStorage.getItem('cosmosTerr')?[]:['terrain']):LAY.map(l=>l[0]));try{localStorage.setItem('cosmosTerr','1')}catch(e){}
const D2R=Math.PI/180;
// ---------- қабатҳои тасвирӣ аз маълумоти воқеӣ (як бор) ----------
function buildOverlays(){if(ov)return;const w=E.W,h=E.H,N=w*h;ov={};
  const mk=fn=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),id=x.createImageData(w,h);fn(id.data);x.putImageData(id,0,0);return c};
  const tr=E.trait.map(a=>({length:a.length}));const K=E.traitK;const T=E.trait;
  ov.relief=mk(d=>{for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(E.wat[i])continue;const s=cl((E.dem[i+1]+E.dem[i+w]-E.dem[i-1]-E.dem[i-w])/500,-1,1),j=i*4;if(s>0){d[j]=d[j+1]=d[j+2]=255;d[j+3]=s*70}else{d[j]=6;d[j+1]=8;d[j+2]=22;d[j+3]=-s*120}}});
  ov.forest=mk(d=>{for(let i=0;i<N;i++){if(E.wat[i])continue;const a=cl((T[0][i]*K-.28)*2.4,0,1)*170,j=i*4;d[j]=26;d[j+1]=205;d[j+2]=96;d[j+3]=a}});
  ov.desert=mk(d=>{for(let i=0;i<N;i++){if(E.wat[i])continue;const a=cl((T[1][i]*K-.45)*2.2,0,1)*150,j=i*4;d[j]=255;d[j+1]=196;d[j+2]=64;d[j+3]=a}});
  ov.snow=mk(d=>{for(let i=0;i<N;i++){if(E.wat[i])continue;const a=cl((T[2][i]*K-.35)*2.2,0,1)*170,j=i*4;d[j]=235;d[j+1]=245;d[j+2]=255;d[j+3]=a}});
  ov.terrain=mk(d=>{const K=E.relK;for(let i=0;i<N;i++){if(E.wat[i])continue;const r=E.rel[i]*K;let c=TERR[TERR.length-1][1];for(const t of TERR)if(r<t[0]){c=t[1];break}const j=i*4;d[j]=c[0];d[j+1]=c[1];d[j+2]=c[2];d[j+3]=140}});
  ov.water=mk(d=>{for(let i=0;i<N;i++){if(!E.wat[i])continue;const j=i*4;d[j]=20;d[j+1]=110;d[j+2]=255;d[j+3]=70}});
  // дарёҳо: Path2D дар координатаҳои ҷаҳонӣ (тӯл, арз)
  riv=[new Path2D(),new Path2D(),new Path2D()];rlab=[];const byName=new Map();
  for(const r of E.rivers||[]){const P=riv[Math.min(3,Math.max(1,r.w))-1];for(const pl of r.p){for(let k=0;k<pl.length;k+=2){const lo=pl[k]/20,la=pl[k+1]/20;k?P.lineTo(lo,la):P.moveTo(lo,la)}
    if(r.n&&pl.length>=6){const cur=byName.get(r.n);if(!cur||pl.length>cur.length)byName.set(r.n,pl)}}}
  const top=E.riverNames||[];top.forEach((n,i)=>{const pl=byName.get(n);if(!pl)return;const m=(pl.length>>2)<<1;rlab.push({n,lon:pl[m]/20,lat:pl[m+1]/20,t:i<18?1:2})})}
// ---------- координатаҳо ----------
const toX=lo=>W/2+(lo-v.lon)*v.k,toY=la=>H/2-(la-v.lat)*v.k;
const wrap=lo=>((lo+180)%360+360)%360-180;
function clampView(){kmin=Math.max(H/186,W/(360*2.2));v.k=cl(v.k,kmin,KMAX);const lim=Math.max(0,90-H/2/v.k+6);v.lat=cl(v.lat,-lim,lim);v.lon=wrap(v.lon)}
// ---------- кашидан ----------
function blit(c,a){g.globalAlpha=a;for(const o of[-360,0,360]){const X0=toX(-180+o),X1=toX(180+o),Y0=toY(90),Y1=toY(-90),dx0=Math.max(0,X0),dx1=Math.min(W,X1),dy0=Math.max(0,Y0),dy1=Math.min(H,Y1);if(dx1<=dx0||dy1<=dy0)continue;
  g.drawImage(c,(dx0-X0)/(X1-X0)*c.width,(dy0-Y0)/(Y1-Y0)*c.height,(dx1-dx0)/(X1-X0)*c.width,(dy1-dy0)/(Y1-Y0)*c.height,dx0,dy0,dx1-dx0,dy1-dy0)}g.globalAlpha=1}
function halo(txt,x,y,col,size,bold){g.font=(bold?'800 ':'700 ')+size+'px ui-rounded,system-ui,sans-serif';g.lineWidth=3.4;g.strokeStyle='rgba(4,3,18,.85)';g.lineJoin='round';g.strokeText(txt,x,y);g.fillStyle=col;g.fillText(txt,x,y)}
const boxes=[];const free=(x,y,w,h)=>{for(const b of boxes)if(x<b[0]+b[2]&&x+w>b[0]&&y<b[1]+b[3]&&y+h>b[1])return false;boxes.push([x,y,w,h]);return true};
function draw(){if(!open)return;raf=requestAnimationFrame(draw);const t=performance.now()/1000;
  g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#050a1c';g.fillRect(0,0,W,H);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  if(img)blit(img,1);
  if(ov){blit(ov.relief,on.has('mountain')?1:.55);if(on.has('terrain'))blit(ov.terrain,1);if(on.has('sea'))blit(ov.water,1);if(on.has('forest'))blit(ov.forest,1);if(on.has('desert'))blit(ov.desert,1);if(on.has('mountain'))blit(ov.snow,1)}
  // тор
  {const st=v.k>30?1:v.k>12?5:v.k>5?10:30;g.strokeStyle='rgba(255,255,255,.1)';g.lineWidth=1;g.beginPath();const lo0=Math.floor((v.lon-W/2/v.k)/st)*st,lo1=v.lon+W/2/v.k;for(let lo=lo0;lo<=lo1;lo+=st){const x=Math.round(toX(lo))+.5;g.moveTo(x,0);g.lineTo(x,H)}
   for(let la=-90;la<=90;la+=st){const y=Math.round(toY(la))+.5;if(y<0||y>H)continue;g.moveTo(0,y);g.lineTo(W,y)}g.stroke()}
  // дарёҳо
  if(on.has('river')&&riv){g.save();for(const o of[-360,0,360]){g.setTransform(dpr*v.k,0,0,-dpr*v.k,dpr*(W/2-(v.lon-o)*v.k),dpr*(H/2+v.lat*v.k));
    g.lineJoin='round';g.lineCap='round';const wd=Math.max(1,Math.pow(v.k/2,.3));
    g.strokeStyle='rgba(120,215,255,.95)';g.lineWidth=wd*1.7/v.k;g.stroke(riv[2]);g.lineWidth=wd*1.2/v.k;g.stroke(riv[1]);if(v.k>3.2){g.strokeStyle='rgba(120,215,255,.75)';g.lineWidth=wd*.8/v.k;g.stroke(riv[0])}}g.restore();g.setTransform(dpr,0,0,dpr,0,0)}
  // ном ва нишонаҳо
  boxes.length=0;hits=[];g.textBaseline='middle';
  const lim=v.k>=8?2:v.k>=4?1:0,pad=30;
  const inView=(x,y)=>x>-pad&&x<W+pad&&y>-pad&&y<H+pad;
  if(on.has('country')){g.textAlign='center';
    if(v.k<7)for(const c of fl.CNT){if(c[0].startsWith('Антарктида'))continue;const x=toX((c[1]+c[2])/2),y=toY((c[3]+c[4])/2);if(inView(x,y)){const s=L(c[0]).toUpperCase();halo(s.split('').join(' '),x,y,'rgba(255,255,255,.62)',11,true)}}
    if(v.k>=3.2)for(const r of fl.REG){const x=toX((r[1]+r[2])/2),y=toY((r[3]+r[4])/2);if(inView(x,y)){const s=L(r[0]).toUpperCase();const w=s.length*7;if(free(x-w/2,y-7,w,14))halo(s,x,y,'rgba(255,255,255,.8)',10.5,true)}}}
  if(on.has('river')&&rlab&&v.k>=2.6){g.textAlign='center';for(const r of rlab){if(r.t===2&&v.k<7)continue;for(const o of[-360,0,360]){const x=toX(r.lon+o),y=toY(r.lat);if(inView(x,y)){const w=r.n.length*6;if(free(x-w/2,y-6,w,12))halo(r.n,x,y,'#bfeaff',10,false)}}}}
  const order=POIS.map((p,i)=>i).sort((a,b)=>POIS[a][5]-POIS[b][5]);
  for(const i of order){const p=POIS[i],cat=CATS[p[0]];if(!on.has(p[0])||p[5]>lim)continue;
    for(const o of[-360,0,360]){const x=toX(p[2]+o),y=toY(p[1]);if(!inView(x,y))continue;
      const r=p[5]===0?13:11;g.beginPath();g.arc(x,y,r,0,6.3);g.fillStyle='rgba(10,8,30,.82)';g.fill();g.lineWidth=2;g.strokeStyle=cat.c;g.stroke();
      g.textAlign='center';g.font='13px system-ui,"Apple Color Emoji"';g.fillStyle='#fff';g.fillText(cat.i,x,y+1);
      hits.push({x,y,r:r+7,poi:p});
      const s=L(p[3]).split(' (')[0];g.font='700 11px ui-rounded,system-ui';const w=g.measureText(s).width+4;
      if(free(x+r+3,y-7,w,14)){g.textAlign='left';halo(s,x+r+4,y,'#fff',11,true)}else if(free(x-w/2,y+r+2,w,14)){g.textAlign='center';halo(s,x,y+r+9,'#fff',11,true)}}}
  // киштӣ
  const ll=fl.shipLatLon();if(ll){for(const o of[-360,0,360]){const x=toX(ll.lon+o),y=toY(ll.lat);if(!inView(x,y))continue;const r=7+3*Math.sin(t*4);g.strokeStyle='rgba(120,200,255,.7)';g.lineWidth=2;g.beginPath();g.arc(x,y,r+5,0,6.3);g.stroke();g.fillStyle='#4af';g.strokeStyle='#fff';g.beginPath();g.arc(x,y,6,0,6.3);g.fill();g.stroke();g.textAlign='left';halo(L(T.you),x+13,y-12,'#9fe0ff',11,true)}}
  // интихоб
  if(sel){for(const o of[-360,0,360]){const x=toX(sel.lon+o),y=toY(sel.lat);if(!inView(x,y))continue;const p=.5+.5*Math.sin(t*7);g.strokeStyle='#ff3a64';g.fillStyle='#ff3a64';g.lineWidth=2.5;g.beginPath();g.moveTo(x,y-17);g.lineTo(x+12,y);g.lineTo(x,y+17);g.lineTo(x-12,y);g.closePath();g.globalAlpha=.45+.45*p;g.fill();g.globalAlpha=1;g.stroke();g.beginPath();g.arc(x,y,22+4*p,0,6.3);g.globalAlpha=.5;g.stroke();g.globalAlpha=1}}
  $('#mcoord').textContent=fmtLL(v.lat,v.lon)+' · ×'+(v.k/kmin).toFixed(1)}
const fmtLL=(la,lo)=>fmt(Math.abs(la),2)+'°'+(la>=0?'N':'S')+' '+fmt(Math.abs(wrap(lo)),2)+'°'+(wrap(lo)>=0?'E':'W');
// ---------- интихоб ва корт ----------
function relClass(la,lo){const r=relAt(la,lo);for(const t of TERR)if(r<t[0])return L(t[2]);return''}
function terrain(la,lo){if(!E.ready)return'';if(isWater(la,lo))return L(T.terr.water);const tr=traitAt(la,lo);const k=tr[2]>.5?'snow':tr[0]>.55?'forest':tr[1]>.55?'desert':'land';return L(T.terr[k])+' · '+relClass(la,lo)}
function hav(a,b){const p1=a.lat*D2R,p2=b.lat*D2R,dl=(b.lon-a.lon)*D2R,h=Math.sin((p2-p1)/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)**2;return 12742*Math.asin(Math.sqrt(h))}
function select(s){sel=s;const card=$('#mcard');if(!s){card.classList.remove('on');return}
  const p=s.poi,cat=p?CATS[p[0]]:null,ll=fl.shipLatLon(),place=fl.geoName(s.lat,s.lon);
  $('#mci').textContent=cat?cat.i:'📍';$('#mci').style.borderColor=cat?cat.c:'#ff3a64';
  $('#mcn').textContent=p?L(p[3]):L(T.point);$('#mcc').textContent=p?L(cat.n):terrain(s.lat,s.lon);$('#mcc').style.color=cat?cat.c:'#ffb3c0';
  $('#mcd').textContent=p?L(p[4]):(place||'');
  let line=fmtLL(s.lat,s.lon);if(p&&place)line+=' · '+place;const dm=Math.round(demAt(s.lat,s.lon));if(!p&&!isWater(s.lat,s.lon)&&dm>0)line+=' · '+L(T.alt)+' '+fmt(dm)+' '+L(T.m);if(ll)line+=' · '+fmt(Math.round(hav(ll,s)))+' '+L(T.km)+' '+L(T.away);
  $('#mcl').textContent=line;$('#mcf').textContent='✈ '+L(T.fly);$('#mcx').textContent=L(T.no);card.classList.add('on')}
function pointer(x,y){return{lon:wrap(v.lon+(x-W/2)/v.k),lat:cl(v.lat-(y-H/2)/v.k,-89.9,89.9)}}
function pick(x,y){let b=null,bd=1e9;for(const h of hits){const d=Math.hypot(h.x-x,h.y-y);if(d<h.r&&d<bd){bd=d;b=h}}return b}
function zoomAt(x,y,f){const p=pointer(x,y);v.k=cl(v.k*f,kmin,KMAX);v.lon=p.lon-(x-W/2)/v.k;v.lat=p.lat+(y-H/2)/v.k;clampView()}
// ---------- кушодан/пӯшидан ----------
function close(){if(!open)return;open=false;cancelAnimationFrame(raf);$('#map').classList.remove('on');S.paused=wasPaused}
function resize(){if(!open)return;W=innerWidth;H=innerHeight;dpr=Math.min(2,devicePixelRatio||1);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv.style.width=W+'px';cv.style.height=H+'px';clampView()}
function show(){if(open||!E.ready)return;open=true;wasPaused=S.paused;S.paused=true;$('#map').classList.add('on');
  $('#mt').textContent='🗺 '+L(T.title);$('#mhint').textContent=L(T.hint);
  if(!img){const c=document.createElement('canvas');c.width=E.W;c.height=E.H;const x=c.getContext('2d'),id=x.createImageData(E.W,E.H);id.data.set(E.col);x.putImageData(id,0,0);img=c}
  buildOverlays();W=innerWidth;H=innerHeight;resize();const ll=fl.shipLatLon();kmin=Math.max(H/186,W/(360*2.2));v.k=Math.max(kmin*2.6,W/360*1.6);if(ll){v.lon=ll.lon;v.lat=ll.lat}clampView();select(null);buildChips();draw()}
function legend(){const el=$('#mleg');if(!el)return;el.style.display=on.has('terrain')?'flex':'none';el.innerHTML=TERR.map(t=>`<span><i style="background:rgb(${t[1]})"></i>${L(t[2]).split(' — ')[0]}</span>`).join('')}
function buildChips(){const el=$('#mlay');el.innerHTML='';for(const[id]of LAY){const c=CATS[id],b=document.createElement('button');b.className='chip'+(on.has(id)?' on':'');b.style.setProperty('--c',c.c);b.innerHTML='<i>'+(c.i||'🏳')+'</i><span>'+L(c.n)+'</span>';
  b.onclick=()=>{on.has(id)?on.delete(id):on.add(id);b.classList.toggle('on');if(sel&&sel.poi&&!on.has(sel.poi[0]))select(null);try{localStorage.setItem('cosmosMapLayers',JSON.stringify([...on]))}catch(e){}legend()};el.appendChild(b)}legend()}
export function initMap(){cv=$('#mcv');g=cv.getContext('2d');
  window.addEventListener('cosmos:map',show);window.addEventListener('resize',resize);$('#mx').onclick=close;
  $('#mzi').onclick=()=>zoomAt(W/2,H/2,1.8);$('#mzo').onclick=()=>zoomAt(W/2,H/2,1/1.8);
  $('#mzl').onclick=()=>{const ll=fl.shipLatLon();if(ll){v.lon=ll.lon;v.lat=ll.lat;clampView()}};
  $('#mcx').onclick=()=>select(null);$('#mcf').onclick=()=>{if(!sel)return;const s=sel;close();fl.startAP(s.lat,s.lon)};
  const P=new Map();let g0=null,tap=null,lastTap=0;
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);P.set(e.pointerId,{x:e.clientX,y:e.clientY});tap=P.size===1?{x:e.clientX,y:e.clientY,t:performance.now()}:null;if(P.size===2){const a=[...P.values()];g0={d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),k:v.k}}e.preventDefault()});
  cv.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(P.size===1){v.lon-=dx/v.k;v.lat+=dy/v.k;clampView();if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>7)tap=null}
    else if(P.size===2&&g0){const a=[...P.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),mx=(a[0].x+a[1].x)/2,my=(a[0].y+a[1].y)/2;zoomAt(mx,my,cl(g0.k*d/g0.d,kmin,KMAX)/v.k);tap=null}});
  const up=e=>{if(!P.has(e.pointerId))return;P.delete(e.pointerId);if(P.size<2)g0=null;
    if(tap&&e.type==='pointerup'&&performance.now()-tap.t<450){const now=performance.now(),h=pick(tap.x,tap.y);
      if(now-lastTap<320&&!h){zoomAt(tap.x,tap.y,2.2);lastTap=0}else{lastTap=now;const q=h?{lat:h.poi[1],lon:h.poi[2],poi:h.poi}:pointer(tap.x,tap.y);select(q)}}tap=null};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,Math.exp(-e.deltaY*.0016))},{passive:false})}
