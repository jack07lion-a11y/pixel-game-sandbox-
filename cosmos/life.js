// Замини зинда: ҷонварон (динозаврҳо, ширхӯрон, паррандаҳо, обӣ), одамони қабила, деҳа, алаф, баҳр бо мавҷ, кирмакҳои шабтоб.
// Ҳама дар саҳнаи hero, дар решаи растаниҳо (VEG.root, 1 воҳид = 1 метр). Координатаҳои ҷонварон — дар «чаҳорчӯбаи ҳаёт» (LF, метр).
import * as THREE from 'three';
import {E,traitAt,isWater,heightAt,demAt} from './earthdata.js';
import {S0} from './surface.js';
import {VEG} from './vegetation.js';
import {SPECIES,makeMesh} from './creatures.js';
import {WIND,addWind} from './wind.js';
import * as LC from './lifeclock.js';
import {L,getLang} from './i18n.js';
import * as LA from './lifeaudio.js';

const V3=THREE.Vector3,TAU=Math.PI*2,cl=(x,a,b)=>x<a?a:x>b?b:x,rnd=(a,b)=>a+Math.random()*(b-a),ang=a=>{a%=TAU;return a>Math.PI?a-TAU:a<-Math.PI?a+TAU:a};
export const LIFE={on:false,agents:[],seen:{},near:{},shake:0,era:0,vill:null,info:''};
let root=null,meshes={},LF=null,Rm=6371000,lastT=0,inited=false;
// ---------- рафтор ва зичии намудҳо ----------
// R — радиуси пайдоиш [аз, то] (м); grp — шумораи гала; walk/run — м/с; stride — қадами пурра (м); fear — масофаи тарс аз даррандаҳо; shy — аз бозингар
const SP={
  trex:{t:'pred',walk:2.0,run:8,stride:4.6,R:[350,900],grp:[1,1],fear:0,shy:0,diet:['trike','para','stego','deer','doe'],sc:[.9,1.1],snd:'trex'},
  raptor:{t:'pred',walk:1.6,run:10,stride:1.15,R:[150,450],grp:[3,5],fear:0,shy:0,diet:['rabbit','doe','deer'],sc:[.95,1.1],snd:'raptor'},
  trike:{t:'herb',walk:1.1,run:5.5,stride:2.9,R:[250,800],grp:[3,6],fear:70,shy:14,sc:[.85,1.1],snd:'trike'},
  brachio:{t:'herb',walk:1.0,run:2.6,stride:4.2,R:[350,1100],grp:[2,3],fear:25,shy:5,sc:[.9,1.1],snd:'brachio',big:1},
  stego:{t:'herb',walk:.9,run:3.5,stride:2.6,R:[200,700],grp:[1,3],fear:40,shy:10,sc:[.9,1.1],snd:'trike'},
  para:{t:'herb',walk:1.4,run:7,stride:3.0,R:[250,800],grp:[4,8],fear:90,shy:18,sc:[.85,1.1],snd:'para'},
  ptera:{t:'fly',walk:11,run:15,stride:9,R:[150,700],grp:[1,3],alt:[45,140],sc:[.9,1.1],snd:'ptera'},
  deer:{t:'herb',walk:1.2,run:11,stride:1.35,R:[120,450],grp:[1,1],fear:80,shy:28,sc:[.9,1.1]},
  doe:{t:'herb',walk:1.2,run:11,stride:1.3,R:[120,450],grp:[2,5],fear:80,shy:28,sc:[.85,1.0]},
  rabbit:{t:'herb',walk:.8,run:7,stride:.5,R:[25,120],grp:[1,2],fear:35,shy:9,sc:[.9,1.15],hop:1},
  wolf:{t:'pred',walk:1.5,run:12,stride:1.5,R:[200,600],grp:[3,5],fear:0,shy:0,diet:['rabbit','doe','deer'],sc:[.9,1.1],snd:'wolf'},
  bird:{t:'fly',walk:9,run:13,stride:.9,R:[60,300],grp:[8,14],alt:[10,45],sc:[.8,1.1],flock:1},
  swallow:{t:'fly',walk:13,run:16,stride:.7,R:[40,200],grp:[5,9],alt:[4,20],sc:[.9,1],flock:1},
  butterfly:{t:'flut',walk:1.1,run:2,stride:.18,R:[4,26],grp:[1,1],alt:[.4,1.8],sc:[.8,1.3]},
  fish:{t:'sea',walk:2,run:4,stride:.5,R:[20,250],grp:[3,6],sc:[.8,1.3]},
  dolphin:{t:'sea',walk:5,run:8,stride:2.2,R:[60,500],grp:[3,5],sc:[.9,1.1]},
  shark:{t:'sea',walk:2.2,run:5,stride:3,R:[60,500],grp:[1,1],sc:[.9,1.2]},
  whale:{t:'sea',walk:1.6,run:2.5,stride:8,R:[250,1100],grp:[1,2],sc:[.9,1.1]},
  plesio:{t:'sea',walk:1.8,run:3,stride:4,R:[100,700],grp:[1,1],sc:[.9,1.1]}};
// ---------- чаҳорчӯба ва замин ----------
const _v=new V3(),_w=new V3();
function setFrame(Pp){const n=Pp.clone().normalize(),A=n.clone().multiplyScalar(Rm),U=n.clone(),E1=new V3(0,1,0).cross(U);if(E1.lengthSq()<1e-6)E1.set(1,0,0);E1.normalize();const E2=new V3().crossVectors(U,E1).normalize();
  LF={A,U,E1,E2,hc:new Map(),wc:new Map(),tc:new Map()};for(const a of LIFE.agents)a.dead=1;LIFE.agents.length=0;humans.clear();LIFE.vill=null;buildVillage(true)}
const llOf=(x,y)=>{_v.copy(LF.A).addScaledVector(LF.E1,x).addScaledVector(LF.E2,y).normalize();return[Math.asin(cl(_v.y,-1,1))*180/Math.PI,Math.atan2(_v.x,_v.z)*180/Math.PI]};
function hAt(x,y){const k=Math.round(x/1.5)*100003+Math.round(y/1.5);let h=LF.hc.get(k);if(h!==undefined)return h;const[la,lo]=llOf(x,y),L0=S0.L0||_w.set(0,0,0);_v.multiplyScalar(Rm);h=heightAt(la,lo,_v.x-L0.x,_v.y-L0.y,_v.z-L0.z);if(LF.hc.size>40000)LF.hc.clear();LF.hc.set(k,h);return h}
// баҳр (сатҳи баҳр): об ва DEM паст
function seaAt(x,y){const k=Math.round(x/8)*100003+Math.round(y/8);let w=LF.wc.get(k);if(w!==undefined)return w;const[la,lo]=llOf(x,y);w=isWater(la,lo)&&demAt(la,lo)<20;if(LF.wc.size>40000)LF.wc.clear();LF.wc.set(k,w);return w}
function trAt(x,y){const k=Math.round(x/40)*100003+Math.round(y/40);let t=LF.tc.get(k);if(t)return t;const[la,lo]=llOf(x,y);t=traitAt(la,lo);LF.tc.set(k,t);return t}
const WL=.3;   // сатҳи оби баҳр дар саҳна (м) — болотар аз қабати оби замин
// LF → координатаҳои маҳаллии решаи растаниҳо
const X={ox:0,oz:0,a11:1,a12:0,a21:0,a22:-1,ok:false};
function frameMap(anc){const d=_v.copy(LF.A).sub(anc.A);X.ox=d.dot(anc.E1);X.oz=-d.dot(anc.E2);X.a11=LF.E1.dot(anc.E1);X.a12=LF.E2.dot(anc.E1);X.a21=-LF.E1.dot(anc.E2);X.a22=-LF.E2.dot(anc.E2);X.rot=Math.atan2(-X.a21,X.a11);X.ok=true}
const lx=(x,y)=>X.ox+X.a11*x+X.a12*y,lz=(x,y)=>X.oz+X.a21*x+X.a22*y;
const lrot=hd=>{const dx=Math.sin(hd),dy=Math.cos(hd);return Math.atan2(X.a11*dx+X.a12*dy,X.a21*dx+X.a22*dy)};
const drop=(a,b)=>(a*a+b*b)/(2*Rm);
// ---------- агентҳо ----------
let gid=1;
function spawnGroup(k,px,py,village){const s=SP[k];let x,y,ok=false;
  for(let t=0;t<8&&!ok;t++){const a=Math.random()*TAU,r=rnd(s.R[0],s.R[1]);x=px+Math.cos(a)*r;y=py+Math.sin(a)*r;
    if(s.t==='sea')ok=seaAt(x,y)&&seaAt(x+25,y)&&seaAt(x-25,y)&&seaAt(x,y+25)&&seaAt(x,y-25);
    else if(s.t==='fly')ok=true;
    else{ok=!seaAt(x,y);if(ok&&village&&s.t==='pred'&&Math.hypot(x-village.x,y-village.y)<120)ok=false;if(ok){const tr=trAt(x,y);if(tr[2]>.6&&!['wolf','deer','doe','bird'].includes(k))ok=false}}}
  if(!ok)return 0;const n=Math.round(rnd(s.grp[0],s.grp[1]+.49)),g=gid++;let lead=null;
  for(let i=0;i<n;i++){const kk=k==='doe'&&i===0&&n>2?'deer':k;const a={k:kk,s:SP[kk]||s,g,x:x+rnd(-6,6)*(s.t==='fly'?3:1),y:y+rnd(-6,6)*(s.t==='fly'?3:1),hd:rnd(0,TAU),v:0,want:0,st:'idle',t:rnd(1,6),ph:rnd(0,TAU),hdn:0,ex:0,sc:rnd(s.sc[0],s.sc[1]),h:0,hT:0,alt:s.alt?rnd(s.alt[0],s.alt[1]):0,tint:rnd(.82,1.12),lead:null,hunger:rnd(20,90),cx:x,cy:y,id:Math.random()};a.tx=a.x;a.ty=a.y;
    if(lead)a.lead=lead;else lead=a;a.ox=rnd(-1,1)*(s.flock?4:8);a.oy=rnd(-1,1)*(s.flock?4:8);LIFE.agents.push(a)}
  return n}
// ҳадафҳои ҷамъият (гурӯҳҳо) аз рӯи биом, давр, шабу рӯз
function targets(tr,day,sea,dF,mF,village){const[veg,sand,snow]=tr,T={};
  const land=1-sea*.6,green=cl(veg*1.4,0,1)*(1-snow);
  if(snow<.6){T.trike=1.2*dF*green*land;T.para=1.1*dF*green*land;T.brachio=.9*dF*cl(veg*1.6,0,1)*land;T.stego=.8*dF*green*land;T.trex=.75*dF*land*(green>.2?1:.4);T.raptor=.9*dF*land;
    T.doe=1.3*mF*green*land;T.rabbit=4*mF*(green*.8+.3)*land;T.wolf=.7*mF*land*(mF>.6?1:.3)}
  else{T.wolf=.8*mF;T.doe=.8*mF;T.rabbit=2*mF}
  T.ptera=(1.8+sea*1.5)*dF;if(day>.3){T.bird=1.4*(green*.8+.3);T.swallow=1.0*(green*.6+.3)*(sand<.6?1:.2);T.butterfly=(veg>.18&&snow<.3?14:0)*day}
  if(sea>.1){T.fish=4*sea;T.dolphin=.8*sea;T.shark=.5*sea;T.whale=.4*sea;T.plesio=.6*sea*dF}
  if(village){T.trex=(T.trex||0)*1.2;T.raptor=(T.raptor||0)*1.2}
  return T}
// ---------- хулқ ----------
function nearestOf(a,fn,maxD){let b=null,bd=maxD*maxD;for(const o of LIFE.agents){if(o===a||o.dead||!fn(o))continue;const d=(o.x-a.x)**2+(o.y-a.y)**2;if(d<bd){bd=d;b=o}}return b?[b,Math.sqrt(bd)]:[null,1e9]}
function steer(a,tx,ty,spd,dt,rate=2.2){if(!(tx===tx&&ty===ty))return;const d=Math.atan2(tx-a.x,ty-a.y),df=ang(d-a.hd);a.hd+=cl(df,-rate*dt,rate*dt);a.want=spd*(Math.abs(df)>2?.4:1)}
const PL={x:0,y:0,on:false};
function think(a,dt,ctx){const s=a.s;a.t-=dt;
  if(s.t==='fly'){const c=a.lead&&!a.lead.dead?a.lead:a;
    if(c===a){if(a.t<0){a.t=rnd(6,16);a.tx=a.x+rnd(-1,1)*160;a.ty=a.y+rnd(-1,1)*160;if(Math.hypot(a.tx-PL.x,a.ty-PL.y)>s.R[1])a.tx=PL.x+rnd(-1,1)*s.R[0],a.ty=PL.y+rnd(-1,1)*s.R[0]}
      if(a.k==='ptera'&&a.st!=='dive'&&ctx.sea&&Math.random()<dt*.02&&seaAt(a.x,a.y)){a.st='dive';a.t=4}
      steer(a,a.tx,a.ty,s.walk,dt,a.k==='ptera'?.5:1.6)}
    else{const fx=c.x+a.ox*Math.cos(c.hd)+a.oy*Math.sin(c.hd),fy=c.y-a.ox*Math.sin(c.hd)+a.oy*Math.cos(c.hd);steer(a,fx,fy,Math.min(s.run,Math.hypot(fx-a.x,fy-a.y)*1.2+c.v*.9),dt,3);a.alt+=(c.alt+a.oy*.3-a.alt)*dt*.5}
    if(a.st==='dive'){a.alt=Math.max(1.5,a.alt-dt*35);if(a.t<0){a.st='';a.t=rnd(6,12)}}else if(a.k==='ptera'&&a.alt<s.alt[0])a.alt+=dt*6;
    return}
  if(s.t==='flut'){if(a.t<0){a.t=rnd(.4,1.6);a.tx=a.x+rnd(-3,3);a.ty=a.y+rnd(-3,3);if(Math.hypot(a.tx-PL.x,a.ty-PL.y)>24){a.tx=PL.x+rnd(-8,8);a.ty=PL.y+rnd(-8,8)}}steer(a,a.tx,a.ty,s.walk,dt,5);a.alt=cl(a.alt+Math.sin(a.ph*.7)*dt*.6,.3,2);return}
  if(s.t==='sea'){if(a.t<0){a.t=rnd(5,14);let tx,ty;for(let k=0;k<5;k++){tx=a.x+rnd(-1,1)*90;ty=a.y+rnd(-1,1)*90;if(seaAt(tx,ty))break}a.tx=tx;a.ty=ty}
    if(a.lead&&!a.lead.dead){a.tx=a.lead.x+a.ox*2;a.ty=a.lead.y+a.oy*2}
    if(!seaAt(a.x+Math.sin(a.hd)*12,a.y+Math.cos(a.hd)*12)){a.hd+=dt*2.5;a.want=s.walk*.5}else steer(a,a.tx,a.ty,s.walk,dt,.8);return}
  // хушкӣ
  const dPl=PL.on?Math.hypot(a.x-PL.x,a.y-PL.y):1e9;
  if(s.t==='herb'){
    const[p,pd]=nearestOf(a,o=>o.s.t==='pred'&&(o.s.diet||[]).includes(a.k)||o.k==='trex',s.fear);
    if(p&&pd<s.fear){a.st='flee';a.t=rnd(3,6);const fx=a.x+(a.x-p.x),fy=a.y+(a.y-p.y);steer(a,fx,fy,s.run,dt,3);a.hdn=0;return}
    if(dPl<s.shy){a.st='flee';a.t=rnd(2,4);steer(a,a.x+(a.x-PL.x),a.y+(a.y-PL.y),s.run*.8,dt,3);a.hdn=0;return}
    if(a.st==='flee'&&a.t>0){a.want=s.run*.7;return}
    if(a.lead&&!a.lead.dead&&Math.hypot(a.lead.x-a.x,a.lead.y-a.y)>18+s.stride*3){steer(a,a.lead.x+a.ox,a.lead.y+a.oy,s.walk*1.6,dt);a.hdn=0;a.st='walk';return}
    if(a.t<0){if(a.st==='eat'||a.st==='flee'||a.st==='idle'){a.st='walk';a.t=rnd(4,10);const b=a.lead&&!a.lead.dead?a.lead:a;a.tx=b.x+rnd(-25,25);a.ty=b.y+rnd(-25,25)}else{a.st=Math.random()<.65?'eat':'idle';a.t=rnd(4,12)}}
    if(a.st==='walk'){steer(a,a.tx,a.ty,s.walk,dt);if(Math.hypot(a.tx-a.x,a.ty-a.y)<2)a.t=0}else a.want=0;
    a.hdn+=((a.st==='eat'?(a.k==='brachio'?.35:1):0)-a.hdn)*dt*2;return}
  if(s.t==='pred'){a.hunger+=dt;const V=ctx.village;
    if(a.st==='eat'){a.want=0;a.hdn+=(1-a.hdn)*dt*2;a.ex=.25+.2*Math.sin(a.ph*3);if(a.t<0){a.st='idle';a.hunger=0;a.hdn=0;a.ex=0}return}
    // оташи деҳа даррандаро метарсонад
    if(V&&Math.hypot(a.x-V.x,a.y-V.y)<V.r+25){a.st='walk';steer(a,a.x+(a.x-V.x),a.y+(a.y-V.y),s.walk*1.5,dt,2.5);a.prey=null;return}
    if(a.k==='trex'&&PL.on&&dPl<70&&a.st!=='hunt'&&!a.plT&&Math.random()<dt*.25){a.st='player';a.t=14;a.plT=60;LA.roar('trex',dPl,a);LIFE.shake=Math.max(LIFE.shake,.25)}
    if(a.plT)a.plT=Math.max(0,a.plT-dt);
    if(a.st==='player'){if(a.t<0||dPl>140){a.st='idle';a.t=3}else if(dPl>9)steer(a,PL.x,PL.y,s.run*.75,dt,1.8);else{a.want=0;if(!a.roarT||a.roarT<0){LA.roar('trex',dPl,a);a.roarT=5;a.ex=.6;LIFE.shake=Math.max(LIFE.shake,.6)}}a.roarT=(a.roarT||0)-dt;a.ex=Math.max(0,a.ex-dt*.3);return}
    if(a.st==='hunt'&&a.prey&&!a.prey.dead){const p=a.prey,d=Math.hypot(p.x-a.x,p.y-a.y);steer(a,p.x+Math.sin(p.hd)*p.v*.6,p.y+Math.cos(p.hd)*p.v*.6,s.run,dt,2.6);a.ex=d<15?.5:0;
      if(d<1.4+a.sc*(a.k==='trex'?4:.8)){p.dead=1;a.st='eat';a.t=rnd(18,30);a.prey=null;if(a.k==='trex')LA.roar('trex',dPl,a)}else if(a.t<0||d>220){a.st='idle';a.t=rnd(8,20);a.prey=null;a.hunger=rnd(0,30)}return}
    if(a.lead&&!a.lead.dead&&a.lead.st==='hunt'&&a.lead.prey){a.st='hunt';a.prey=a.lead.prey;a.t=20;return}
    if(a.hunger>70&&a.t<0){const[p,pd]=nearestOf(a,o=>(s.diet||[]).includes(o.k),a.k==='trex'?160:110);if(p){a.st='hunt';a.prey=p;a.t=25;if(a.k!=='wolf')LA.roar(a.k,dPl,a);return}}
    if(a.t<0){a.st=Math.random()<.6?'walk':'idle';a.t=rnd(5,14);const b=a.lead&&!a.lead.dead?a.lead:a;a.tx=b.x+rnd(-60,60);a.ty=b.y+rnd(-60,60);if(a.k==='trex'&&Math.random()<.3)LA.roar('trex',dPl,a);if(a.k==='wolf'&&ctx.day<.2&&Math.random()<.4)LA.roar('wolf',dPl,a)}
    if(a.st==='walk')steer(a,a.tx,a.ty,s.walk,dt);else a.want=0;a.hdn+=(0-a.hdn)*dt*2}}
// ---------- одамон ----------
const humans=new Map();   // id -> агент
function personAgent(p,V){let a=humans.get(p.id);if(a)return a;const hu=V.huts[p.id%Math.max(1,V.huts.length)]||{x:0,y:0};
  a={k:'',human:1,p,x:V.x+hu.x+rnd(-3,3),y:V.y+hu.y+rnd(-3,3),hd:rnd(0,TAU),v:0,want:0,st:'idle',t:rnd(0,4),ph:rnd(0,TAU),hdn:0,ex:0,sc:1,h:0,hT:0,tint:rnd(.9,1.08),home:hu,id:p.id};humans.set(p.id,a);return a}
function humanModel(p,age){const kid=age<13;if(p.sex)return(age>=16&&age<50&&!kid)?'man0':'man1';return p.id%2?'wom0':'wom1'}
function thinkHuman(a,dt,ctx){const V=ctx.village,s={walk:1.35,run:4.6},hr=ctx.hours,age=a.age,kid=age<13,dPl=PL.on?Math.hypot(a.x-PL.x,a.y-PL.y):1e9;a.t-=dt;
  // хатар: дарранда наздик → ба оташ давидан
  const[p,pd]=nearestOf(a,o=>o.s&&o.s.t==='pred'&&(o.k==='trex'||o.k==='raptor'),90);
  if(p){a.st='flee';steer(a,V.x+a.home.x*.3,V.y+a.home.y*.3,s.run*(kid?.75:1),dt,4);if(!ctx.alarm){ctx.alarm=1;LA.shout(dPl)}return}
  if(dPl<7&&!a.met){a.met=1;a.st='look';a.t=rnd(3,6)}if(dPl>20)a.met=0;
  if(a.st==='look'&&a.t>0){a.want=0;const d=Math.atan2(PL.x-a.x,PL.y-a.y);a.hd+=cl(ang(d-a.hd),-3*dt,3*dt);a.hdn=-.25;return}
  a.hdn+=(0-a.hdn)*dt*3;
  const night=hr<6.3||hr>21.7,eve=hr>=18.3&&hr<=21.7;
  if(night){if(a.guard){a.st='idle';steer(a,V.x+3,V.y+2,s.walk,dt);if(Math.hypot(a.x-V.x-3,a.y-V.y-2)<1.5)a.want=0}else{a.st='home';steer(a,V.x+a.home.x,V.y+a.home.y,s.walk,dt);if(Math.hypot(a.x-V.x-a.home.x,a.y-V.y-a.home.y)<1.2){a.want=0;a.hidden=1}}return}
  a.hidden=0;
  if(eve){const k=(a.id*2.399)%TAU,rr=5+(a.id%3)*1.4;if(ctx.wed){const w=performance.now()/1000*.35*(a.id%2?1:-1)+k;steer(a,V.x+Math.sin(w)*rr,V.y+Math.cos(w)*rr,s.walk*.9,dt,4);a.dance=1;return}
    const tx=V.x+Math.sin(k)*rr,ty=V.y+Math.cos(k)*rr;if(Math.hypot(tx-a.x,ty-a.y)>.8)steer(a,tx,ty,s.walk,dt);else{a.want=0;const d=Math.atan2(V.x-a.x,V.y-a.y);a.hd+=cl(ang(d-a.hd),-3*dt,3*dt)}return}
  a.dance=0;
  if(a.t<0){a.t=rnd(5,14);let r0,r1;
    if(kid){r0=4;r1=22;a.t=rnd(2,5)}else if(a.role==='hunt'){r0=60;r1=230}else if(a.p.sex===0){r0=12;r1=70}else if(age>55){r0=3;r1=12}else{r0=8;r1=45}
    if(a.role==='hunt'&&a.lead&&a.lead!==a&&a.lead.tx!==undefined){a.tx=a.lead.tx+rnd(-6,6);a.ty=a.lead.ty+rnd(-6,6)}else{const an=Math.random()*TAU,r=rnd(r0,r1);a.tx=V.x+Math.cos(an)*r;a.ty=V.y+Math.sin(an)*r}
    a.st=Math.random()<(kid?.15:.4)?'work':'walk'}
  if(a.st==='walk')steer(a,a.tx,a.ty,kid?2.6:s.walk,dt,kid?4:2.5);else{a.want=0;a.hdn=age>13&&a.p.sex===0?.8:0}
  if(Math.hypot(a.tx-a.x,a.ty-a.y)<1)a.st='work'}
// ---------- деҳа ----------
const vmat=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.92}),fireMat=new THREE.MeshBasicMaterial({color:0xffa030,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
let vGroup=null,vSig='',fires=[],fireLight=null,smoke=null;
const colG=(g,hex)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const c=new THREE.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
function villageGeo(V,era,fam){const G=[],R=Math.random;let seed=7;const r=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
  const at=(x,y)=>hAt(V.x+x,V.y+y)-V.h;
  const add=(g,hex,x,y,rotY=0,dy=0)=>{g.rotateY(rotY);g.translate(x,at(x,y)+dy,-y);G.push(colG(g,hex))};
  // оташдон: сангҳо ва ҳезум
  for(let i=0;i<9;i++){const a=i/9*TAU;add(new THREE.IcosahedronGeometry(.28,0),0x8a8580,Math.cos(a)*1.1,Math.sin(a)*1.1,a,.1)}
  for(let i=0;i<4;i++){const g=new THREE.CylinderGeometry(.08,.1,1.4,5);g.rotateZ(Math.PI/2-.25);add(g,0x4a3420,0,0,i*.8,.25)}
  // хонаҳо
  V.huts.forEach((h,i)=>{const lv=era>=4&&i%3!==2?2:era>=1?1:0,rot=Math.atan2(-h.x,h.y);
    if(lv===0){const g=new THREE.ConeGeometry(2.0,3.0,7,1,true);add(g,0x7a5a38,h.x,h.y,rot,1.5);for(let k=0;k<6;k++){const s=new THREE.CylinderGeometry(.04,.05,3.6,4);s.rotateZ(.55);s.translate(.9,1.6,0);s.rotateY(k*1.05);add(s,0x5a4028,h.x,h.y,0,0)}}
    else if(lv===1){const g=new THREE.ConeGeometry(2.6,3.4,9);add(g,i%2?0x9a7a52:0x8a6a44,h.x,h.y,rot,1.7);const d=new THREE.BoxGeometry(.9,1.4,.3);d.translate(0,.7,2.1);add(d,0x2a1a10,h.x,h.y,rot);for(let k=0;k<5;k++){const s=new THREE.CylinderGeometry(.04,.05,1.2,4);s.rotateZ(-.5);s.translate(.3,3.6,0);s.rotateY(k*1.25);add(s,0x5a4028,h.x,h.y,0)}}
    else{const w=4.2+r()*1.5,d=3.6+r()*1.2;const g=new THREE.BoxGeometry(w,2.6,d);add(g,0xc8a878,h.x,h.y,rot,1.3);const rf=new THREE.BoxGeometry(w+.6,.25,d+.6);add(rf,0x8a6a48,h.x,h.y,rot,2.72);const dr=new THREE.BoxGeometry(.9,1.8,.15);dr.translate(0,.9,d/2+.05);add(dr,0x5a3a20,h.x,h.y,rot);
      for(let k=-1;k<=1;k+=2){const bm=new THREE.CylinderGeometry(.08,.08,d+.9,4);bm.rotateX(Math.PI/2);bm.translate(k*w*.3,2.65,0);add(bm,0x6a4a2a,h.x,h.y,rot)}}});
  // ашёи шикор, рафи хушккунӣ
  if(era>=2){for(let i=0;i<2;i++){const x=7+i*4,y=-6;for(const s of[-1,1]){const p=new THREE.CylinderGeometry(.05,.06,2,4);p.translate(s*1.1,1,0);add(p,0x5a4028,x,y)}const b=new THREE.CylinderGeometry(.04,.04,2.4,4);b.rotateZ(Math.PI/2);b.translate(0,1.9,0);add(b,0x5a4028,x,y);for(let k=-2;k<=2;k++){const h=new THREE.BoxGeometry(.4,.7,.04);h.translate(k*.4,1.45,0);add(h,0xa8875a,x,y)}}}
  // киштзорҳо
  if(era>=3){const F=[[-38,26,24,16],[34,30,20,18]].slice(0,era>=4?2:1);for(const[fx,fy,w,d]of F){const soil=new THREE.BoxGeometry(w,.12,d);add(soil,0x6a4a30,fx,fy,0,.02);for(let k=0;k<Math.floor(d/1.2);k++){const row=new THREE.BoxGeometry(w-1,.35,.45);row.translate(0,.25,-d/2+.6+k*1.2);add(row,era>=4?0xb8a040:0x6a9a3a,fx,fy)}}
    const pal=[];for(let i=0;i<40;i++){const a=i/40*TAU;if(Math.abs(a-1.2)<.15)continue;pal.push(a)}for(const a of pal){const p=new THREE.CylinderGeometry(.12,.14,2.2,5);add(p,0x6b4e32,Math.cos(a)*V.r,Math.sin(a)*V.r,0,1.1)}}
  if(era>=4){const wl=new THREE.CylinderGeometry(.8,.9,.8,8,1,true);add(wl,0x9a948a,-6,9,0,.4);const tn=new THREE.SphereGeometry(.7,7,4,0,TAU,0,Math.PI/2);add(tn,0xb88a60,6,10,0,0)}
  // санги асрорӣ (сирри Замин): монолит бо нақш — дар канори деҳа
  {const m=new THREE.BoxGeometry(1.1,3.6,.55);add(m,0x3a3f4a,-14,-15,.4,1.8)}
  const g=mergeAll(G);return g}
import {mergeGeometries} from './lib/BufferGeometryUtils.js';
function mergeAll(G){for(const g of G){if(g.attributes.normal)g.deleteAttribute('normal')}return mergeGeometries(G)}
function buildVillage(force){if(!LF)return;const ll=LC.TRIBE,n=new V3(Math.cos(ll.lat*Math.PI/180)*Math.sin(ll.lon*Math.PI/180),Math.sin(ll.lat*Math.PI/180),Math.cos(ll.lat*Math.PI/180)*Math.cos(ll.lon*Math.PI/180)).multiplyScalar(Rm).sub(LF.A);
  const x=n.dot(LF.E1),y=n.dot(LF.E2);if(Math.hypot(x,y)>4000){LIFE.vill=null;if(vGroup)vGroup.visible=false;return}
  const d=LC.civDays(),era=LC.eraAt(d),pop=LC.alive().length,fam=Math.max(4,Math.round(pop/4.2)),sig=era+'_'+fam;
  const moved=!LIFE.vill||Math.abs(LIFE.vill.x-x)>.01;if(moved){LIFE.vill={x,y,h:0,r:48,huts:[]};force=true}const V=LIFE.vill;V.h=hAt(x,y);
  if(V.huts.length!==fam){const old=V.huts;V.huts=[];for(let i=0;i<fam;i++){const a=i*2.399+.4,r=13+Math.sqrt(i)*7;V.huts.push(old[i]||{x:Math.cos(a)*r,y:Math.sin(a)*r})}V.r=Math.max(40,13+Math.sqrt(fam)*7+12)}
  if(sig===vSig&&vGroup&&!force)return;vSig=sig;
  if(!vGroup){vGroup=new THREE.Group();root.add(vGroup);
    const fl=new THREE.Group();for(let i=0;i<5;i++){const c=new THREE.Mesh(new THREE.ConeGeometry(.35-i*.04,1.2+i*.2,6,1,true),fireMat.clone());c.material.color.setHex([0xff6a20,0xff9a30,0xffc040,0xffe080,0xff8030][i]);c.position.set((i%2-.5)*.2,.6,(i%3-1)*.15);fl.add(c)}fl.position.y=.25;vGroup.add(fl);fires=[fl];
    fireLight=new THREE.PointLight(0xff9a40,0,60,1.6);fireLight.position.set(0,2,0);vGroup.add(fireLight);
    const N=60,sp=new Float32Array(N*3);smoke=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(sp,3)),new THREE.PointsMaterial({color:0x9a9490,size:2.2,transparent:true,opacity:.28,depthWrite:false,map:softDot()}));smoke.userData.l=Array.from({length:N},(_,i)=>i/N);smoke.frustumCulled=false;vGroup.add(smoke)}
  const old=vGroup.getObjectByName('vg');if(old){vGroup.remove(old);old.geometry.dispose()}
  const m=new THREE.Mesh(villageGeo(V,era,fam),vmat);m.name='vg';vGroup.add(m)}
let _dot=null;function softDot(){if(_dot)return _dot;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);_dot=new THREE.CanvasTexture(c);return _dot}
// ---------- алаф ----------
let grass=null,gLast=null,gT=0;
function grassGeo(){const P=[],C=[];for(let i=0;i<14;i++){const a=Math.random()*TAU,r=Math.random()*.42,x=Math.cos(a)*r,z=Math.sin(a)*r,h=rnd(.2,.46),w=rnd(.03,.055),lean=rnd(-.15,.15),la=Math.random()*TAU,tx=x+Math.cos(la)*lean,tz=z+Math.sin(la)*lean,ca=Math.cos(a+1.57)*w,sa=Math.sin(a+1.57)*w;
    P.push(x-ca,0,z-sa, x+ca,0,z+sa, tx,h,tz);C.push(.22,.38,.12, .22,.38,.12, .62,.86,.34)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));const N=new Float32Array(P.length);for(let i=0;i<N.length;i+=3){N[i]=(P[i]*.6);N[i+1]=1;N[i+2]=(P[i+2]*.6)}g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return g}
function initGrass(){const m=addWind(new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:1,metalness:0}),.13,.5);grass=new THREE.InstancedMesh(grassGeo(),m,5200);grass.count=0;grass.frustumCulled=false;grass.setColorAt(0,new THREE.Color(1,1,1));root.add(grass)}
const hash=(i,j,k)=>{let h=(i*374761393+j*668265263+k*2147483647)|0;h=(h^(h>>>13))*1274126177|0;h^=h>>>16;return(h>>>0)/4294967296};
const _d=new THREE.Object3D(),_c=new THREE.Color(),_c2=new THREE.Color();
function rebuildGrass(anc,px,pz,o){const cs=1.25,N=30,L0=S0.L0;let n=0;
  for(let j=-N;j<=N&&n<grass.instanceMatrix.count;j++)for(let i=-N;i<=N;i++){const gi=Math.floor(px/cs)+i,gj=Math.floor(pz/cs)+j,x=(gi+hash(gi,gj,1))*cs,z=(gj+hash(gi,gj,2))*cs,dx=x-px,dz=z-pz,rr=dx*dx+dz*dz;if(rr>(N*cs)**2)continue;
    const y0=-z;_v.copy(anc.A).addScaledVector(anc.E1,x).addScaledVector(anc.E2,y0).normalize();const la=Math.asin(cl(_v.y,-1,1))*180/Math.PI,lo=Math.atan2(_v.x,_v.z)*180/Math.PI;
    if(hash(gi,gj,3)>.92)continue;const tr=traitAt(la,lo);if(isWater(la,lo)||tr[2]>.45||tr[0]<.08)continue;const dens=cl(tr[0]*2.6-tr[1]*.8+.2,0,1);if(hash(gi,gj,4)>dens*1.1+.08)continue;
    _v.multiplyScalar(Rm);const h=heightAt(la,lo,_v.x-L0.x,_v.y-L0.y,_v.z-L0.z),dr=(x*x+z*z)/(2*Rm);
    const s=rnd(.75,1.2)*(.7+dens*.45);_d.position.set(x,h-dr,z);_d.rotation.set(0,hash(gi,gj,5)*TAU,0);_d.scale.set(s,s*(.75+hash(gi,gj,6)*.45),s);_d.updateMatrix();grass.setMatrixAt(n,_d.matrix);
    _c.setRGB(1,1,1).lerp(_c2.setRGB(1.5,1.25,.55),cl(tr[1]*1.3+(1-tr[0])*.5-.2,0,1));_c.multiplyScalar(.85+hash(gi,gj,7)*.3);grass.setColorAt(n,_c);n++;if(n>=grass.instanceMatrix.count)break}
  grass.count=n;grass.instanceMatrix.needsUpdate=true;if(grass.instanceColor)grass.instanceColor.needsUpdate=true}
// ---------- баҳр (мавҷҳои Герстнер) ----------
let water=null,wOrigin=null;
function initWater(){const rings=48,segs=72,P=[],I=[];P.push(0,0,0);for(let r=1;r<=rings;r++){const rad=2*Math.pow(1.13,r)-2+r*.6;for(let s=0;s<segs;s++){const a=s/segs*TAU;P.push(Math.cos(a)*rad,0,Math.sin(a)*rad)}}
  for(let s=0;s<segs;s++)I.push(0,1+(s+1)%segs,1+s);for(let r=1;r<rings;r++)for(let s=0;s<segs;s++){const a=1+(r-1)*segs+s,b=1+(r-1)*segs+(s+1)%segs,c=1+r*segs+s,d=1+r*segs+(s+1)%segs;I.push(a,b,d,a,d,c)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);const R=P[P.length-3];
  const m=new THREE.MeshStandardMaterial({color:0x1b5f86,roughness:.12,metalness:.05,transparent:true,opacity:.86,depthWrite:false});const U={uT:WIND.t,uOff:{value:new THREE.Vector2()},uR:{value:R},uSky:{value:new THREE.Color(.55,.75,.95)},uRm:{value:Rm}};
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
uniform float uT,uR,uRm;uniform vec2 uOff;varying float vFoam;varying float vFade;varying vec3 vWp;
vec3 gw(vec2 p,vec2 d,float A,float Lm,float Q,inout vec3 T,inout vec3 B){float k=6.2831/Lm,c=sqrt(9.8/k),f=k*(dot(d,p)-c*uT);T+=vec3(-d.x*d.x*Q*A*k*sin(f),d.x*A*k*cos(f),-d.x*d.y*Q*A*k*sin(f));B+=vec3(-d.x*d.y*Q*A*k*sin(f),d.y*A*k*cos(f),-d.y*d.y*Q*A*k*sin(f));return vec3(d.x*Q*A*cos(f),A*sin(f),d.y*Q*A*cos(f));}`)
    .replace('#include <beginnormal_vertex>',`vec2 wp2=position.xz+uOff;vec3 T=vec3(1.,0.,0.),B=vec3(0.,0.,1.);vec3 wo=vec3(0.);
wo+=gw(wp2,normalize(vec2(1.,.3)),.24,46.,.6,T,B);wo+=gw(wp2,normalize(vec2(.7,-.6)),.14,23.,.6,T,B);wo+=gw(wp2,normalize(vec2(-.4,1.)),.07,11.,.5,T,B);wo+=gw(wp2,normalize(vec2(.2,.9)),.035,5.3,.4,T,B);
vec3 objectNormal=normalize(cross(B,T));vFoam=smoothstep(.27,.44,wo.y)*(1.-smoothstep(uR*.3,uR*.6,length(position.xz)));vFade=1.-smoothstep(uR*.7,uR,length(position.xz));`)
    .replace('#include <begin_vertex>','vec3 transformed=position+wo;transformed.y-=dot(position.xz,position.xz)/(2.*uRm);')
    .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uSky;varying float vFoam;varying float vFade;varying vec3 vWp;')
     .replace('#include <dithering_fragment>',`#include <dithering_fragment>
{vec3 vd=normalize(cameraPosition-vWp);float fr=pow(1.-max(dot(normalize(normal),vec3(0.,0.,1.)),0.),3.);gl_FragColor.rgb=mix(gl_FragColor.rgb,uSky,clamp(fr*.55,0.,.55));gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.92,.96,1.)*max(uSky.b,.25),vFoam*.5);gl_FragColor.a*=vFade;}`)};
  m.customProgramCacheKey=()=>'sea1';water=new THREE.Mesh(g,m);water.frustumCulled=false;water.renderOrder=-5;water.userData.U=U;water.visible=false;root.add(water)}
// ---------- кирмакҳои шабтоб ----------
let ffl=null;
function initFireflies(){const N=70,p=new Float32Array(N*3);ffl=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(p,3)),new THREE.PointsMaterial({color:0xd8ff70,size:.22,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,map:softDot()}));ffl.frustumCulled=false;ffl.userData.s=Array.from({length:N},()=>({x:rnd(-25,25),z:rnd(-25,25),y:rnd(.3,2.4),p:rnd(0,TAU)}));ffl.visible=false;root.add(ffl)}
// ---------- навиштаҷот: номи одамон ----------
let lblBox=null;const lbls=[];
function initLabels(){lblBox=document.createElement('div');lblBox.id='lifeLbl';lblBox.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:6;overflow:hidden';(document.getElementById('root')||document.body).appendChild(lblBox);
  for(let i=0;i<8;i++){const d=document.createElement('div');d.style.cssText='position:absolute;left:0;top:0;transform:translate(-50%,-100%);font:600 11px/1.2 system-ui,sans-serif;color:#fff;background:rgba(20,24,40,.62);padding:3px 8px;border-radius:10px;white-space:nowrap;display:none;text-shadow:0 1px 2px #000';lblBox.appendChild(d);lbls.push(d)}}
// ---------- оғоз ----------
export function initLife(){if(inited)return;const r=VEG.root();if(!r)return;root=new THREE.Group();r.add(root);for(const k in SPECIES){const m=makeMesh(k);meshes[k]=m;root.add(m)}
  initGrass();initWater();initFireflies();initLabels();inited=true;LC.syncAll()}
// ---------- ҳар кадр ----------
const _m4=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_s=new V3(),_p=new V3(),_cv=new THREE.Color();
let spT=0,vT=0,lastHours=12;
export function updateLife(o,P,sq,cp,sd,heroCam,altM,form){
  const now=performance.now()/1000,dt=Math.min(.1,lastT?now-lastT:.016);lastT=now;WIND.t.value=now%10000;
  LIFE.shake=Math.max(0,LIFE.shake-dt*1.2);
  const anc=VEG.anc(),vr=VEG.root(),on=!!(o&&o.id==='earth'&&E.ready&&anc&&vr&&vr.visible);LIFE.on=on;
  if(!on){if(lblBox)for(const d of lbls)d.style.display='none';LA.tick({surf:0});return}
  if(!inited)initLife();if(!inited)return;Rm=o.R*1e6;
  // ҷойгоҳи бозингар дар чаҳорчӯбаи сайёра
  const inv=sq.clone().invert(),Pp=_p.copy(P).sub(o.pos).applyQuaternion(inv).multiplyScalar(1e6);
  if(!LF||Pp.clone().normalize().multiplyScalar(Rm).distanceTo(LF.A)>2600)setFrame(Pp);
  frameMap(anc);
  const d=_s.copy(Pp).normalize().multiplyScalar(Rm).sub(LF.A);PL.x=d.dot(LF.E1);PL.y=d.dot(LF.E2);PL.on=form==='eva';
  altM=Math.max(0,Pp.length()-Rm-hAt(PL.x,PL.y));LIFE.altG=altM;
  const up=_v.copy(P).sub(o.pos).normalize(),day=cl((up.dot(sd)+.08)/.3,0,1);
  // соатҳои маҳаллӣ (тахминӣ аз баландии Офтоб + самт)
  const hours=localH(up,sd,sq);lastHours=hours;
  const cd=LC.civDays(),era=LC.eraAt(cd);LIFE.era=era;LC.syncTribe(30);
  // ҷамъият
  spT-=dt;const village=LIFE.vill;if(spT<0){spT=.6;const tr=trAt(PL.x,PL.y);let sea=0;for(let i=0;i<8;i++){const a=i/8*TAU;if(seaAt(PL.x+Math.cos(a)*300,PL.y+Math.sin(a)*300))sea+=.125}if(seaAt(PL.x,PL.y))sea=Math.max(sea,.6);LIFE.sea=sea;LIFE.tr=tr;
    const T=targets(tr,day,sea,LC.dinoF(cd),LC.mammalF(cd),village&&Math.hypot(village.x-PL.x,village.y-PL.y)<900);
    const groups={},cnt={};for(const a of LIFE.agents){if(a.dead)continue;const k=a.k==='deer'?'doe':a.k;cnt[k]=(cnt[k]||0)+1;groups[k]=groups[k]||new Set();groups[k].add(a.g)}
    for(const k in T){const want=Math.floor(T[k]+(hash(k.length,Math.round(LF.A.x/97),3)<(T[k]%1)?1:0)),have=groups[k]?groups[k].size:0;if(have<want&&(cnt[k]||0)<SPECIES[k].max-2){spawnGroup(k,PL.x,PL.y,village);break}}
    // дур рафтагон / ғайриҳаёт
    for(const a of LIFE.agents){if(a.dead||a.keep)continue;const dd=Math.hypot(a.x-PL.x,a.y-PL.y);if(dd>a.s.R[1]*1.35+60||(!T[a.k==='deer'?'doe':a.k]&&(dd>30||Math.random()<.01)))a.dead=1}
    LIFE.agents=LIFE.agents.filter(a=>!a.dead);
    vT-=.6;if(vT<0){vT=5;buildVillage(false)}}
  const ctx={village:LIFE.vill,day,sea:LIFE.sea||0,hours,alarm:0,wed:!!LC.recentWedding(cd)};
  // фикр ва ҳаракат
  for(const a of LIFE.agents){think(a,dt,ctx);move(a,dt)}
  // одамон
  const V=LIFE.vill,people=[];
  if(V&&Math.hypot(V.x-PL.x,V.y-PL.y)<1500){const al=LC.alive();let lead=null,g=0;const guards=al.filter(p=>p.sex&&LC.ageOf(p,cd)>=18&&LC.ageOf(p,cd)<40).slice(0,2).map(p=>p.id);
    for(const p of al){const age=LC.ageOf(p,cd);if(age<2)continue;const a=personAgent(p,V);a.age=age;a.guard=guards.includes(p.id);a.mdl=humanModel(p,age);a.sc=age<13?.42+age*.042:age<16?.92:(p.sex?1.02:.95)*(.96+(p.id%7)*.012);
      a.role=a.mdl==='man0'?'hunt':'';if(a.role==='hunt'){if(!lead)lead=a;a.lead=lead}thinkHuman(a,dt,ctx);move(a,dt);if(!a.hidden)people.push(a)}
    for(const[id,a]of humans)if(!al.find(p=>p.id===id))humans.delete(id)}
  // рендер
  render(people,heroCam,cp,ctx,dt,altM);
  // садо
  let near=1e9,nk='';for(const a of LIFE.agents){const dd=Math.hypot(a.x-PL.x,a.y-PL.y);if(dd<near&&a.s.t!=='fly'&&a.s.t!=='flut'){near=dd;nk=a.k}}
  LA.tick({surf:1,day,veg:(LIFE.tr||[0])[0],sea:LIFE.sea||0,vill:V?cl(1-Math.hypot(V.x-PL.x,V.y-PL.y)/250,0,1):0,eve:hours>=18.3&&hours<=21.7,night:day<.15,wed:ctx.wed,alt:altM,dino:LC.dinoF(cd),mammal:LC.mammalF(cd)});
  // омори «дидашуда»
  LIFE.near={};for(const a of LIFE.agents){const dd=Math.hypot(a.x-PL.x,a.y-PL.y);if(dd<(a.s.big?900:a.s.t==='fly'?400:300)){LIFE.near[a.k]=(LIFE.near[a.k]||0)+1;LIFE.seen[a.k]=1}}
  for(const a of people){LIFE.near.human=(LIFE.near.human||0)+1;LIFE.seen.human=1}}
function localH(up,sd,sq){const ax=new V3(0,1,0).applyQuaternion(sq),m=up.clone().addScaledVector(ax,-up.dot(ax)),se=sd.clone().addScaledVector(ax,-sd.dot(ax));if(m.lengthSq()<1e-9||se.lengthSq()<1e-9)return 12;m.normalize();se.normalize();
  const c=m.dot(se),s=ax.dot(new V3().crossVectors(se,m));let h=12+Math.atan2(s,c)/TAU*24;return(h+24)%24}
function move(a,dt){const s=a.human?{run:4.6,stride:1.45}:a.s;a.v+=(a.want-a.v)*Math.min(1,dt*(a.k==='brachio'?.8:2.5));
  const nx=a.x+Math.sin(a.hd)*a.v*dt,ny=a.y+Math.cos(a.hd)*a.v*dt;
  if(!a.human&&a.s.t!=='sea'&&a.s.t!=='fly'&&seaAt(nx,ny)){a.hd+=Math.PI*.6;a.v*=.3;return}
  a.x=nx;a.y=ny;const stride=(a.human?(a.age<13?.9:1.45):s.stride)*a.sc;a.ph+=a.v/Math.max(stride,.05)*TAU*dt;if(a.v<.05)a.ph+=dt*1.2;
  if(a.s&&a.s.t==='fly')a.ph+=dt*(a.k==='ptera'?(a.st==='dive'?.5:2.2):11);if(a.k==='butterfly')a.ph+=dt*26;if(a.s&&a.s.t==='sea'&&a.k!=='whale')a.ph+=dt*3;
  a.hT-=dt;if(a.hT<0||(a.lhx!==undefined&&Math.hypot(a.lhx-a.x,a.lhy-a.y)>1.2)){a.h=a.s&&a.s.t==='sea'?0:hAt(a.x,a.y);a.hT=.5;a.lhx=a.x;a.lhy=a.y}
  if(a.s&&a.s.snd==='brachio'||a.k==='trex'){const st=Math.floor(a.ph/Math.PI);if(st!==a.lst&&a.v>.3){a.lst=st;const dd=Math.hypot(a.x-PL.x,a.y-PL.y);if(dd<90){LA.step(a.k==='brachio'?1:.7,dd);LIFE.shake=Math.max(LIFE.shake,(a.k==='brachio'?.35:.22)*cl(1-dd/90,0,1))}}}}
// ---------- кашидан ----------
function render(people,heroCam,cp,ctx,dt,altM){const used={};for(const k in meshes)used[k]=0;
  const put=(k,a,x,y,z,ry,pitch,roll,sc,anim)=>{const m=meshes[k];const i=used[k];if(i>=m.instanceMatrix.count)return;used[k]++;_e.set(pitch,ry,roll,'YXZ');_q.setFromEuler(_e);_m4.compose(_s.set(x,y,z),_q,_p.set(sc,sc,sc));m.setMatrixAt(i,_m4);_cv.setScalar(a.tint);m.setColorAt(i,_cv);m.geometry.attributes.iAnim.setXYZW(i,anim[0],anim[1],anim[2],anim[3])};
  for(const a of LIFE.agents){const s=a.s,X0=lx(a.x,a.y),Z0=lz(a.x,a.y),dr=drop(X0,Z0),ry=lrot(a.hd);let y=a.h-dr,pitch=0,roll=0,amp=a.v>.08?cl(.22+a.v/s.run*.55,0,.65):0,ex=a.ex;
    if(s.t==='fly'){y+=a.alt;roll=-cl(ang(a.hd-(a.lhd||a.hd))/Math.max(dt,.001)*.25,-.6,.6);a.lhd=a.hd;ex=a.k==='ptera'?(a.st==='dive'?.15:.35+.25*Math.max(0,Math.sin(now2()*.4+a.id*9))):1.05;amp=0;pitch=a.st==='dive'?.5:0}
    else if(s.t==='flut'){y+=a.alt;ex=1.2;amp=0}
    else if(s.t==='sea'){const t=now2()+a.id*40;y=WL-dr;
      if(a.k==='dolphin'){const c=(t*.25)%1;const j=c<.32?Math.sin(c/.32*Math.PI):0;y+=-.9+j*2.6;pitch=c<.32?-Math.cos(c/.32*Math.PI)*.8:0}
      else if(a.k==='whale'){const c=(t*.04)%1;y+=c<.25?-1.6+Math.sin(c/.25*Math.PI)*1.9:-3.2;if(c<.25&&c>.08&&!a.sp){a.sp=1;spout(a,X0,y+2,Z0)}if(c>.3)a.sp=0}
      else if(a.k==='shark')y+=-.55;else if(a.k==='plesio')y+=-.2;
      else if(a.k==='fish'){const c=(t*.33)%1;if(c>.18){continue}y+=-.3+Math.sin(c/.18*Math.PI)*1.6;pitch=-Math.cos(c/.18*Math.PI)*1.1}
      amp=.4}
    else if(s.hop){const hp=Math.abs(Math.sin(a.ph*.5));y+=a.v>.1?hp*.25:0;amp=a.v>.1?.6:0}
    else if(a.v>.3)y+=Math.abs(Math.sin(a.ph))*.03*a.sc*(a.k==='trex'?3:1);
    put(a.k,a,X0,y,Z0,ry,pitch,roll,a.sc,[a.ph,amp,a.hdn,ex])}
  for(const a of people){const X0=lx(a.x,a.y),Z0=lz(a.x,a.y),dr=drop(X0,Z0);let amp=a.v>.08?cl(.25+a.v/4.6*.5,0,.7):0,ph=a.ph,hd=a.hdn;if(a.dance){amp=.45;ph=a.ph}
    put(a.mdl,a,X0,a.h-dr+(a.v>1.5?Math.abs(Math.sin(a.ph))*.05:0),Z0,lrot(a.hd),0,0,a.sc,[ph,amp,hd,0])}
  for(const k in meshes){const m=meshes[k];m.count=used[k];if(used[k]){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.geometry.attributes.iAnim.needsUpdate=true}}
  // деҳа
  const V=LIFE.vill;if(vGroup){vGroup.visible=!!V;if(V){const X0=lx(V.x,V.y),Z0=lz(V.x,V.y);vGroup.position.set(X0,V.h-drop(X0,Z0),Z0);vGroup.rotation.set(0,X.rot,0);
    const t=now2(),night=1-ctx.day,fl=fires[0];fl.children.forEach((c,i)=>{const f=1+.22*Math.sin(t*(9+i*2.3)+i)+.12*Math.sin(t*23+i*3);c.scale.set(1,f,1);c.material.opacity=.55+.25*Math.sin(t*13+i)});
    fireLight.intensity=night>.3&&Math.hypot(V.x-PL.x,V.y-PL.y)<400?night*90*(1+.15*Math.sin(t*17)):0;
    const sp=smoke.geometry.attributes.position,L=smoke.userData.l;for(let i=0;i<L.length;i++){L[i]+=dt*.07;if(L[i]>1)L[i]-=1;const u=L[i];sp.setXYZ(i,Math.sin(i*7.1+t*.3)*u*2.5+u*u*6,1+u*22,Math.cos(i*3.3)*u*2.5)}sp.needsUpdate=true}}
  // алаф
  const anc=VEG.anc();const pd=_s.copy(cp);// ҷойгоҳи бозингар дар маҳаллӣ
  {const px=lx(PL.x,PL.y),pz=lz(PL.x,PL.y);gT-=dt;const need=!gLast||gLast.anc!==anc||Math.hypot(px-gLast.x,pz-gLast.z)>14;grass.visible=altM<220;if(need&&gT<0&&grass.visible){rebuildGrass(anc,px,pz);gLast={anc,x:px,z:pz};gT=.5}
    // баҳр
    const sea=(LIFE.sea||0)>0;water.visible=sea&&altM<6000;if(water.visible){water.position.set(px,WL-drop(px,pz),pz);const U=water.userData.U;const ax=lx(0,0),az=lz(0,0);U.uOff.value.set(px-ax,pz-az);U.uSky.value.setRGB(.05+.32*ctx.day,.08+.5*ctx.day,.14+.68*ctx.day)}
    // кирмакҳои шабтоб
    ffl.visible=ctx.day<.12&&(LIFE.tr||[0])[0]>.15&&altM<80;if(ffl.visible){const S=ffl.userData.s,pa=ffl.geometry.attributes.position,t=now2();for(let i=0;i<S.length;i++){const f=S[i];f.p+=dt;const fx=PL.x+f.x+Math.sin(f.p*.7+i)*1.5,fy=PL.y+f.z+Math.cos(f.p*.5+i)*1.5,X1=lx(fx,fy),Z1=lz(fx,fy);pa.setXYZ(i,X1,hAt(fx,fy)+f.y+Math.sin(f.p*1.3)*.4-drop(X1,Z1),Z1)}pa.needsUpdate=true;ffl.material.opacity=.55+.45*Math.sin(t*3.1)}}
  // номҳо
  labels(people,heroCam)}
const now2=()=>performance.now()/1000;
let spouts=[];function spout(a,x,y,z){LA.spout(Math.hypot(a.x-PL.x,a.y-PL.y))}
function labels(people,heroCam){if(!lblBox)return;const vr=VEG.root();vr.updateMatrixWorld();let n=0;const lg=getLang(),yo={tg:'сола',uz:'yosh',ru:'лет'}[lg]||'yosh';
  const list=people.map(a=>[a,Math.hypot(a.x-PL.x,a.y-PL.y)]).filter(x=>x[1]<26).sort((a,b)=>a[1]-b[1]).slice(0,lbls.length);
  const placed=[];for(const[a,dd]of list){if(n>=5)break;const X0=lx(a.x,a.y),Z0=lz(a.x,a.y);_s.set(X0,a.h-drop(X0,Z0)+1.95*a.sc,Z0).applyMatrix4(vr.matrixWorld).project(heroCam);if(_s.z>1||Math.abs(_s.x)>.92||Math.abs(_s.y)>.85)continue;
    const sx=(_s.x*.5+.5)*innerWidth,sy=(-_s.y*.5+.5)*innerHeight;if(sy<innerHeight*.24||placed.some(q=>Math.abs(q[0]-sx)<130&&Math.abs(q[1]-sy)<24))continue;placed.push([sx,sy]);
    const el=lbls[n++],sp=a.p.sp&&LC.byId(a.p.sp);el.style.display='block';el.style.opacity=String(cl(1.4-dd/22,0,1));el.style.left=sx+'px';el.style.top=sy+'px';
    const t=a.p.name+' · '+a.age+' '+yo+(sp&&!sp.dead?' · ♥ '+sp.name:'');if(el.textContent!==t)el.textContent=t}
  for(let i=n;i<lbls.length;i++)lbls[i].style.display='none'}
export function lifeHours(){return lastHours}
// санҷиш
LIFE.dbg=()=>({PL:{...PL},LF:!!LF,X:{...X},vill:LIFE.vill&&{x:LIFE.vill.x,y:LIFE.vill.y,h:LIFE.vill.h,huts:LIFE.vill.huts.length},vg:vGroup&&{vis:vGroup.visible,pos:vGroup.position.toArray().map(v=>+v.toFixed(1)),kids:vGroup.children.length},grass:grass&&{n:grass.count,vis:grass.visible},water:water&&water.visible,
  rootVis:root&&root.visible,meshes:Object.fromEntries(Object.entries(meshes).filter(([k,m])=>m.count).map(([k,m])=>[k,m.count])),ag:LIFE.agents.slice(0,6).map(a=>[a.k,Math.round(a.x),Math.round(a.y),Math.round(a.h),a.st]),hum:[...humans.values()].slice(0,4).map(a=>[a.p.name,Math.round(a.x),Math.round(a.y),Math.round(a.h),a.st,a.hidden?1:0]),tr:LIFE.tr});
LIFE.dbgSpawn=(k,d=40,a=0)=>{const s=SP[k],r0=s.R;s.R=[d,d+1];const save=Math.random;let first=true;Math.random=()=>{if(first){first=false;return a/TAU}return save()};const n=spawnGroup(k,PL.x,PL.y,null);Math.random=save;s.R=r0;LIFE.agents.slice(-n).forEach(a=>a.keep=1);return n};
LIFE.dbgVillageHero=()=>vGroup?vGroup.getWorldPosition(new V3()):null;
