// Замин: маълумоти воқеӣ — тасвири NASA (ранг), DEM (баландӣ), дарёҳо (Natural Earth). Онҳо як маротиба бор мешаванд.
import * as THREE from 'three';
export const E={traitK:1,watK:1,relK:1,ready:false,W:2048,H:1024,col:null,wat:null,dem:null,rel:null,trait:null,tex:{},err:null};
const dev=()=>!!document.querySelector('script[type=module]');
const urls=()=>{const a=typeof window!=='undefined'&&window.COSMOS_ASSETS&&window.COSMOS_ASSETS.earth;if(a)return a;const b=dev()?'./cosmos/earth/':'./earth/';return{color:b+'color.jpg',water:b+'water.jpg',dem:b+'dem.jpg',clouds:b+'clouds.png',rivers:b+'rivers.json',sats:b+'sats.json',gday:b+'gday.jpg',gnight:b+'gnight.jpg',gcloud:b+'gcloud.png'}};
export const earthUrls=()=>urls();
const loadImg=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('img '+u));i.src=u});
const px=(img,W,H)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,W,H);return g.getImageData(0,0,W,H).data};
const D2R=Math.PI/180;
// ---- детали (шумҳои ридж): ҳамон формулаи JS ва GLSL ----
export const AMP_K=.9,AMP_MAX=3400;   // амплитудаи релеф: кӯҳҳои бузург (то ~3,4 км), на теппачаҳо
export const OCT=(()=>{const wl=[48000,16000,5200,1700,560,190,62,21,7],AM=[1,1,.8,.45,.2,.1,.05,.025,.012],o=[];let s=12345;const r=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
  for(let i=0;i<wl.length;i++){const d=[];for(let k=0;k<2;k++){let x=r()*2-1,y=r()*2-1,z=r()*2-1;const l=Math.hypot(x,y,z)||1;d.push([x/l,y/l,z/l,r()*6.2832])}o.push({k:6.2832/wl[i],amp:AM[i],d})}return o})();
const AMPSUM=OCT.reduce((s,o)=>s+o.amp,0);
export function detailJS(x,y,z){let s=0;for(const o of OCT){let t=0;for(const d of o.d){const v=1-Math.abs(Math.sin((x*d[0]+y*d[1]+z*d[2])*o.k+d[3]));t+=v*v}s+=o.amp*t*.5}return s/AMPSUM}
export const detailGLSL=()=>{let g='float detailN(vec3 p){float s=0.,t;\n';for(const o of OCT){g+=` t=0.;`;for(const d of o.d)g+=` {float v=1.-abs(sin(dot(p,vec3(${d[0].toFixed(5)},${d[1].toFixed(5)},${d[2].toFixed(5)}))*${o.k.toFixed(8)}+${d[3].toFixed(5)}));t+=v*v;}`;g+=` s+=${o.amp.toFixed(6)}*t*.5;\n`}return g+` return s/${AMPSUM.toFixed(6)};}`};
export const reliefToAmp=rel=>Math.min(rel*AMP_K+3,AMP_MAX);       // амплитудаи деталҳо (метр) аз релеф
// ---- намунагирии CPU ----
function bil(arr,lat,lon,W,H,north){const u=((lon+180)/360)*W-.5,v=north?((90-lat)/180)*H-.5:((lat+90)/180)*H-.5;let x0=Math.floor(u),y0=Math.floor(v);const fx=u-x0,fy=v-y0;
  const wx=i=>((i%W)+W)%W,cy=j=>j<0?0:j>=H?H-1:j;const x1=wx(x0+1);x0=wx(x0);const y1=cy(y0+1);y0=cy(y0);
  return(arr[y0*W+x0]*(1-fx)+arr[y0*W+x1]*fx)*(1-fy)+(arr[y1*W+x0]*(1-fx)+arr[y1*W+x1]*fx)*fy}
export const demAt=(lat,lon)=>E.ready?bil(E.dem,lat,lon,E.W,E.H,true):0;
export const relAt=(lat,lon)=>E.ready?bil(E.rel,lat,lon,E.W,E.H,true)*E.relK:0;
export const isWater=(lat,lon)=>E.ready?bil(E.wat,lat,lon,E.W,E.H,true)*E.watK>.5:false;
export const traitAt=(lat,lon)=>E.ready?[0,1,2,3].map(c=>bil(E.trait[c],lat,lon,E.W,E.H,true)*E.traitK):[0,0,0,0];
export const colAt=(lat,lon)=>{if(!E.ready)return[.3,.4,.5];const W=E.W,H=E.H,u=((lon+180)/360)*W,v=((90-lat)/180)*H,x=Math.min(W-1,Math.max(0,Math.floor(u))),y=Math.min(H-1,Math.max(0,Math.floor(v))),i=(y*W+x)*4;return[E.col[i]/255,E.col[i+1]/255,E.col[i+2]/255]};
// ҳамон формулаи шейдер (surface.js hgt): wm = smoothstep(.4,.6,маска-и об), h → 0 дар об, детал × (1−wm)
const sstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
export const heightAt=(lat,lon,x,y,z)=>{let h=demAt(lat,lon);const wm=sstep(.4,.6,bil(E.wat,lat,lon,E.W,E.H,true)*E.watK);if(h<=25)h*=1-wm;
  return h+reliefToAmp(relAt(lat,lon))*(detailJS(x,y,z)-.42)*.9*(1-wm)};

const tick=()=>new Promise(r=>setTimeout(r,0));let _t0=0;const slice=async()=>{if(performance.now()-_t0>5){await tick();_t0=performance.now()}};
let _p=null;
export function loadEarth(){if(_p)return _p;const u=urls();
  _p=(async()=>{const [ci,wi,di,rj,cli]=await Promise.all([loadImg(u.color),loadImg(u.water),loadImg(u.dem),fetch(u.rivers).then(r=>r.json()),loadImg(u.clouds)]);
    const W=E.W,H=E.H,col=px(ci,W,H),wp=px(wi,W,H),dp=px(di,W,H),N=W*H;
    E.col=col;E.wat=new Float32Array(N);E.dem=new Float32Array(N);E.rel=new Float32Array(N);
    _t0=performance.now();for(let i=0;i<N;i++){if((i&16383)===0)await slice();E.wat[i]=wp[i*4]>128?1:0;const v=dp[i*4]/255;E.dem[i]=E.wat[i]&&v<.02?0:v*v*8900}
    // релеф: max−min дар ҳамсоягӣ 5x5
    _t0=performance.now();{const R=2;for(let y=0;y<H;y++){await slice();for(let x=0;x<W;x++){let mn=1e9,mx=-1e9;for(let dy=-R;dy<=R;dy++){const yy=Math.min(H-1,Math.max(0,y+dy));for(let dx=-R;dx<=R;dx++){const xx=(x+dx+W)%W,v=E.dem[yy*W+xx];if(v<mn)mn=v;if(v>mx)mx=v}}E.rel[y*W+x]=mx-mn}}}
    // хусусиятҳо: [растанӣ, регзор/хушк, барф, ботлоқ]
    E.trait=[0,1,2,3].map(()=>new Float32Array(N));
    for(let y=0;y<H;y++){await slice();const lat=90-(y+.5)/H*180,al=Math.abs(lat);for(let x=0;x<W;x++){const i=y*W+x,r=col[i*4]/255,g=col[i*4+1]/255,b=col[i*4+2]/255,l=(r+g+b)/3,mxc=Math.max(r,g,b),mnc=Math.min(r,g,b),sat=mxc>0?(mxc-mnc)/mxc:0,h=E.dem[i];
      let veg=0,sand=0,snow=0,wet=0;
      if(E.wat[i]){/* об */}
      else{
        if(l>.6&&sat<.2){snow=1}                                   // барф/ях
        else{
          const warm=r-b;
          if(warm>.07&&l>.38)sand=Math.min(1,(warm-.04)*3.4);        // регзор/хушк
          else if(l>.5)sand=.5;
          veg=Math.max(0,Math.min(1,(.52-l)*2.3))*(1-sand);          // торикӣ = растанӣ (тасвир ранги кабуд-хокистарӣ дорад)
          if(al>66)veg*=Math.max(0,1-(al-66)/10);else if(al>56)veg*=.8;
          veg*=1-Math.min(1,Math.max(0,(h-2600)/2200));
          if(l<.215&&veg>.5&&h<180&&al<48&&E.rel[i]<260)wet=Math.min(1,(.215-l)*14)*Math.min(1,(180-h)/120);
        }
        const sl=5200-al*55;if(h>sl)snow=Math.max(snow,Math.min(1,(h-sl)/600));
      }
      E.trait[0][i]=veg;E.trait[1][i]=sand;E.trait[2][i]=snow;E.trait[3][i]=wet}}
    // дарёҳо: ниқоб (канвас)
    const rc=document.createElement('canvas');rc.width=4096;rc.height=2048;const g=rc.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,4096,2048);g.strokeStyle='#fff';g.lineCap='round';g.lineJoin='round';
    for(const r of rj.rivers){g.lineWidth=r.w===3?3.2:r.w===2?2.2:1.5;for(const pl of r.p){g.beginPath();for(let k=0;k<pl.length;k+=2){const lon=pl[k]/20,lat=pl[k+1]/20,X=(lon+180)/360*4096,Y=(90-lat)/180*2048;k?g.lineTo(X,Y):g.moveTo(X,Y)}g.stroke()}}
    E.riverCanvas=rc;E.riverNames=rj.top;E.rivers=rj.rivers;
    // бофтҳо
    const mk=(data,w,h,fmt,type,filt)=>{const t=new THREE.DataTexture(data,w,h,fmt,type);t.minFilter=filt||THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;t.generateMipmaps=false;t.needsUpdate=true;return t};
    // DEM (нимфлоат, сатри 0 = ҷануб)
    const hf=new Uint16Array(N),tr=new Uint8Array(N*4);
    for(let y=0;y<H;y++){await slice();const ys=H-1-y;for(let x=0;x<W;x++){const i=y*W+x,o=ys*W+x;hf[o]=THREE.DataUtils.toHalfFloat(E.dem[i]);tr[o*4]=Math.round(E.trait[0][i]*255);tr[o*4+1]=Math.round(E.trait[1][i]*255);tr[o*4+2]=Math.round(E.trait[2][i]*255);tr[o*4+3]=Math.round(E.trait[3][i]*255)}}
    E.tex.dem=mk(hf,W,H,THREE.RedFormat,THREE.HalfFloatType);
    E.tex.trait=mk(tr,W,H,THREE.RGBAFormat,THREE.UnsignedByteType);
    const rl=new Uint8Array(N);for(let y=0;y<H;y++){const ys=H-1-y;for(let x=0;x<W;x++)rl[ys*W+x]=Math.min(255,E.rel[y*W+x]/12)}
    E.tex.rel=mk(rl,W,H,THREE.RedFormat,THREE.UnsignedByteType);
    const wt=new Uint8Array(N);for(let y=0;y<H;y++){const ys=H-1-y;for(let x=0;x<W;x++)wt[ys*W+x]=E.wat[y*W+x]*255}
    E.tex.wat=mk(wt,W,H,THREE.RedFormat,THREE.UnsignedByteType);
    const ct=new THREE.CanvasTexture(ci);ct.colorSpace=THREE.NoColorSpace;ct.anisotropy=4;ct.wrapS=THREE.RepeatWrapping;E.tex.col=ct;
    const rt=new THREE.CanvasTexture(rc);rt.wrapS=THREE.RepeatWrapping;rt.anisotropy=4;E.tex.river=rt;
    {const cw=1024,ch=512,cd=px(cli,cw,ch);E.cloud=new Float32Array(cw*ch);for(let i=0;i<cw*ch;i++)E.cloud[i]=cd[i*4]/255;E.cw=cw;E.ch=ch;
     const clt=new THREE.CanvasTexture(cli);clt.wrapS=THREE.RepeatWrapping;clt.colorSpace=THREE.NoColorSpace;E.tex.cloud=clt}
    // хотира: массивҳои CPU-ро ба навъҳои хурд мегузаронем (Float32 → Uint8/Uint16) — ~40 МБ камтар (iPhone)
    {const u8=a=>{const o=new Uint8Array(a.length);for(let i=0;i<a.length;i++)o[i]=a[i]*255+.5;return o},u16=a=>{const o=new Uint16Array(a.length);for(let i=0;i<a.length;i++)o[i]=Math.min(65535,a[i]+.5);return o};
     E.trait=E.trait.map(u8);E.traitK=1/255;E.wat=u8(E.wat);E.watK=1/255;
     // баландӣ ва релеф: айнан ҳамон қиматҳое, ки GPU мебинад (half-float ва Uint8/12) → кайҳоннавард ба замин «нарафта» мемонад
     const hf=THREE.DataUtils;for(let i=0;i<E.dem.length;i++)E.dem[i]=hf.fromHalfFloat(hf.toHalfFloat(E.dem[i]));
     const r8=new Uint8Array(E.rel.length);for(let i=0;i<r8.length;i++)r8[i]=Math.min(255,E.rel[i]/12);E.rel=r8;E.relK=12;void u16}
    E.ready=true;return E})().catch(e=>{E.err=e;console.error('earth data',e);return E});
  return _p}

export const cloudAt=(lat,lon)=>{if(!E.ready||!E.cloud)return 0;const u=((lon+180)/360)*E.cw-.5,v=((90-lat)/180)*E.ch-.5,x=((Math.round(u)%E.cw)+E.cw)%E.cw,y=Math.min(E.ch-1,Math.max(0,Math.round(v)));return E.cloud[y*E.cw+x]};
