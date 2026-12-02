// Кайҳоннавард: модели GLB бо скелети ҳақиқӣ (91 устухон) + мошини ҳолатҳои ҳаракат.
// Модел: «Animated Astronaut Character in Space Suit Loop» (LasquetiSpice, CC-BY-4.0). Клипҳои худи модел: idle, floating, wave, moon_walk.
// Ҳамаи боқӣ — анимацияи скелетии формулавӣ (кватернионҳо ба устухонҳои ҳақиқӣ) + IK-и по барои замин.
// Меҳвари модел: X = чап, Y = боло, Z = пеш. Дар бозӣ рӯ ба −Z (wrapper ба π мегардонад). Воҳид: метр (баъд аз k).
import * as THREE from 'three';
const V3=THREE.Vector3,Q=THREE.Quaternion;
const cl=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const AX=new V3(1,0,0),AY=new V3(0,1,0),AZ=new V3(0,0,1);
const qa=(ax,a)=>new Q().setFromAxisAngle(ax,a);
const _q=new Q(),_q2=new Q(),_v=new V3(),_v2=new V3(),_v3=new V3();
export const rx=a=>qa(AX,a),ry=a=>qa(AY,a),rz=a=>qa(AZ,a);
const mul=(...qs)=>{const o=new Q();for(const q of qs)o.multiply(q);return o};   // тартиб: чапи → ростӣ (чап = дер татбиқ мешавад)

// ---------- реги скелет ----------
export class Rig{
  constructor(model,skel){this.model=model;this.skel=skel;this.by={};this.order=[];model.updateMatrixWorld(true);
    const inv=new THREE.Matrix4().copy(model.matrixWorld).invert();
    for(const b of skel.bones){const m=new THREE.Matrix4().multiplyMatrices(inv,b.matrixWorld),p=new V3(),q=new Q(),s=new V3();m.decompose(p,q,s);
      this.by[b.name]={b,name:b.name,Lq:b.quaternion.clone(),Lp:b.position.clone(),Wq:q,Wp:p,Ws:s.x,cw:new Q(),depth:0,par:null}}
    for(const n in this.by){const I=this.by[n];let d=0,x=I.b.parent;while(x&&x!==model){d++;x=x.parent}I.depth=d;
      const pb=I.b.parent;I.par=pb&&this.by[pb.name]||null;
      if(!I.par){const m=new THREE.Matrix4().multiplyMatrices(inv,pb.matrixWorld),pp=new V3(),pq=new Q(),ps=new V3();m.decompose(pp,pq,ps);I.pWq=pq;I.pInv=pb.matrixWorld.clone().invert().premultiply(model.matrixWorld)}}
    this.order=Object.values(this.by).sort((a,b)=>a.depth-b.depth);
    this.restClip=null}
  has(n){return !!this.by[n]}
  // D: {ном: Quaternion} — ҷаҳонии мутлақи нисбат ба «поза»-и T (дар меҳвари модел)
  solve(D){for(const I of this.order){const pw=I.par?I.par.cw:I.pWq,d=D[I.name];
      if(d){_q.copy(d).multiply(I.Wq);I.b.quaternion.copy(_q2.copy(pw).invert().multiply(_q))}else I.b.quaternion.copy(I.Lq);
      I.cw.copy(pw).multiply(I.b.quaternion)}}
  // ҷойи устухони реша (Center) дар фазои модел (метр дар воҳиди модел)
  setCenter(p){const I=this.by.Center;if(!I)return;const w=_v.copy(p);I.b.position.copy(I.par?w.sub(I.par.Wp).applyQuaternion(_q2.copy(I.par.Wq).invert()).multiplyScalar(1/I.par.Ws):w.applyMatrix4(I.pInv))}
}

// ---------- мошини ҳолатҳо ----------
const TAU=Math.PI*2,eio=u=>u*u*(3-2*u);
const ZERO3=[0,0,0];
// ҷадвали позаҳои калидӣ (барои ҳолатҳои «бе вақти бозӣ»); ҳамаи кунҷҳо — радиан
const POSE=(o)=>Object.assign({pel:[0,0,0],tor:[0,0,0],head:[0,0,0],aL:[.1,1.4,.15,0],aR:[.1,1.4,.15,0],lL:[0,.05,0,0],lR:[0,.05,0,0],ground:true},o);
export const POSES={
  crouch:POSE({pel:[.25,0,0],tor:[.35,0,0],head:[-.25,0,0],aL:[.5,1.2,.9,0],aR:[.5,1.2,.9,0],lL:[1.35,.12,2.0,.3],lR:[1.35,.12,2.0,.3]}),
  kneel:POSE({pel:[.05,0,0],tor:[.1,0,0],head:[-.1,0,0],aL:[.3,1.3,.6,0],aR:[.3,1.3,.6,0],lL:[1.5,.08,1.5,0],lR:[-.15,.1,1.6,.8]}),
  sit_ground:POSE({pel:[-.1,0,0],tor:[.2,0,0],head:[-.15,0,0],aL:[.5,1.1,.5,0],aR:[.5,1.1,.5,0],lL:[1.5,.2,.15,0],lR:[1.5,.2,.15,0]}),
  sit_seat:POSE({pel:[0,0,0],tor:[.05,0,0],head:[0,0,0],aL:[.6,1.2,1.2,0],aR:[.6,1.2,1.2,0],lL:[1.55,.08,1.55,0],lR:[1.55,.08,1.55,0]}),
  lie:POSE({pel:[-1.5,0,0],tor:[0,0,0],head:[.15,0,0],aL:[0,1.2,.1,0],aR:[0,1.2,.1,0],lL:[0,.1,0,.2],lR:[0,.1,0,.2],lift:.06}),
  reach:POSE({pel:[.1,0,0],tor:[.25,0,0],head:[-.2,0,0],aL:[1.45,1.57,.05,0],aR:[.3,1.3,.3,0],lL:[.15,.06,.1,0],lR:[-.1,.06,.1,0]}),
  pick_up:POSE({pel:[.5,0,0],tor:[.6,0,0],head:[-.7,0,0],aL:[1.1,1.0,.4,0],aR:[1.1,1.0,.4,0],lL:[.9,.1,1.1,.2],lR:[.5,.1,.8,.1]}),
  carry:POSE({tor:[-.06,0,0],head:[-.03,0,0],aL:[1.0,.75,1.7,0],aR:[1.0,.75,1.7,0]}),
  press_button:POSE({pel:[.05,.15,0],tor:[.12,.2,0],head:[-.1,.1,0],aL:[.4,1.3,.5,0],aR:[1.5,1.4,.35,0],lL:[.1,.06,.05,0],lR:[0,.06,.05,0]}),
  push:POSE({pel:[.3,0,0],tor:[.35,0,0],head:[-.3,0,0],aL:[1.45,1.5,.15,0],aR:[1.45,1.5,.15,0],lL:[.55,.1,.2,0],lR:[-.5,.1,.15,0]}),
  pull:POSE({pel:[-.18,0,0],tor:[-.2,0,0],head:[.1,0,0],aL:[1.1,1.4,.1,0],aR:[1.1,1.4,.1,0],lL:[.5,.15,.45,0],lR:[-.45,.15,.35,0]}),
  open_door:POSE({pel:[.05,.2,0],tor:[.1,.3,0],head:[0,.2,0],aL:[.3,1.3,.4,0],aR:[1.3,1.1,.5,0],lL:[.2,.1,.15,0],lR:[-.15,.1,.1,0]}),
  climb_a:POSE({pel:[.05,0,0],tor:[.05,0,0],head:[-.35,0,0],aL:[2.5,.4,.3,0],aR:[1.5,.9,1.2,0],lL:[1.0,.1,1.4,.2],lR:[.1,.1,.2,.1]}),
  climb_b:POSE({pel:[.05,0,0],tor:[.05,0,0],head:[-.35,0,0],aL:[1.5,.9,1.2,0],aR:[2.5,.4,.3,0],lL:[.1,.1,.2,.1],lR:[1.0,.1,1.4,.2]}),
  vault:POSE({pel:[.5,0,0],tor:[.5,0,0],head:[-.4,0,0],aL:[1.6,1.4,.2,0],aR:[1.6,1.4,.2,0],lL:[1.3,.15,1.4,0],lR:[.5,.15,.7,0],hy:1.2}),
  stumble:POSE({pel:[.3,0,.1],tor:[.4,.1,.1],head:[-.2,0,0],aL:[1.5,1.9,.3,0],aR:[.9,1.6,.5,0],lL:[.9,.1,.8,.4],lR:[-.3,.15,.3,.2]}),
  fall_f:POSE({pel:[1.3,0,0],tor:[.3,0,0],head:[-.7,0,0],aL:[1.8,1.2,.1,0],aR:[1.8,1.2,.1,0],lL:[-.1,.1,.1,.4],lR:[-.15,.1,.1,.4],lift:.12}),
  fall_b:POSE({pel:[-1.35,0,0],tor:[-.2,0,0],head:[.4,0,0],aL:[.5,1.7,.3,0],aR:[.5,1.7,.3,0],lL:[.5,.1,.6,0],lR:[.4,.1,.5,0],lift:.1}),
  fall_s:POSE({pel:[0,0,1.35],tor:[0,0,.2],head:[0,0,-.4],aL:[.2,.4,.2,0],aR:[.2,1.9,.3,0],lL:[.2,.15,.3,0],lR:[.1,.2,.25,0],lift:.1}),
  hit:POSE({pel:[-.18,0,.06],tor:[-.25,.15,.08],head:[.3,-.1,0],aL:[.4,1.7,.4,0],aR:[.7,1.6,.5,0],lL:[.1,.12,.3,0],lR:[-.1,.12,.3,0]}),
  weak:POSE({pel:[.15,0,0],tor:[.45,0,.06],head:[.35,0,0],aL:[.05,1.55,.1,0],aR:[.05,1.55,.1,0],lL:[.25,.1,.5,0],lR:[.1,.1,.45,0]}),
  collapse_a:POSE({pel:[.2,0,.1],tor:[.5,0,.1],head:[.4,0,0],aL:[.1,1.5,.2,0],aR:[.1,1.5,.2,0],lL:[1.2,.1,1.7,0],lR:[.5,.1,1.3,0]}),
  unconscious:POSE({pel:[-1.5,0,.12],tor:[.05,.2,.1],head:[.1,.5,.2],aL:[.1,1.1,.2,0],aR:[.5,.9,.7,0],lL:[.05,.18,.1,.25],lR:[.2,.12,.35,.2],lift:.05}),
  dead:POSE({pel:[-1.5,0,0],tor:[0,0,0],head:[.2,0,.3],aL:[0,1.25,.05,0],aR:[0,1.7,.05,0],lL:[0,.22,0,.3],lR:[0,.1,0,.3],lift:.05}),
  tired:POSE({pel:[.12,0,0],tor:[.5,0,0],head:[.4,0,0],aL:[.02,1.55,.1,0],aR:[.02,1.55,.1,0],lL:[.25,.08,.45,0],lR:[.15,.08,.4,0]}),
  rest:POSE({pel:[-.08,0,0],tor:[.35,0,0],head:[.25,0,0],aL:[.6,1.0,.6,0],aR:[.6,1.0,.6,0],lL:[1.5,.25,.2,0],lR:[1.5,.25,.2,0]}),
  balance:POSE({pel:[.1,0,.1],tor:[.15,0,-.1],head:[0,0,.08],aL:[.1,2.1,.1,0],aR:[.1,2.1,.1,0],lL:[.3,.5,.3,0],lR:[-.2,.4,.3,0]}),
  enter_ship:POSE({pel:[.18,0,0],tor:[.35,0,0],head:[-.3,0,0],aL:[1.5,1.2,.3,0],aR:[1.4,1.2,.35,0],lL:[1.1,.12,1.2,0],lR:[0,.1,.3,0]}),
};
// пайдарпайии калидӣ (вақт, номи поза): ҳамвор-ҳамвор омехта мешавад
export const SEQS={
  stand_up:[[0,'sit_ground'],[.5,'crouch'],[1.1,null]],
  sit_down:[[0,null],[.5,'crouch'],[1.1,'sit_ground']],
  get_up:[[0,'lie'],[.6,'kneel'],[1.2,'crouch'],[1.7,null]],
  lie_down:[[0,null],[.5,'crouch'],[1.0,'kneel'],[1.6,'lie']],
  recover:[[0,'lie'],[.7,'kneel'],[1.4,null]],
  collapse:[[0,null],[.35,'collapse_a'],[.9,'unconscious']],
  die:[[0,'hit'],[.45,'collapse_a'],[1.1,'dead']],
  trip_fall:[[0,'stumble'],[.5,'fall_f'],[1.0,'fall_f']],
  pick:[[0,null],[.5,'pick_up'],[.8,'pick_up'],[1.3,'carry']],
  door:[[0,null],[.4,'open_door'],[1.2,'open_door'],[1.6,null]],
  press:[[0,null],[.4,'press_button'],[.8,'press_button'],[1.2,null]],
  board:[[0,null],[.6,'enter_ship'],[1.2,'sit_seat']],
};
const idle=()=>POSE({pel:[0,0,0],tor:[0,0,0],head:[0,0,0],aL:[.05,1.45,.12,0],aR:[.05,1.45,.12,0],lL:[0,.05,0,0],lR:[0,.05,0,0]});
const lerpArr=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const mixPose=(A,B,t)=>{const o={};for(const k of['pel','tor','head','aL','aR','lL','lR'])o[k]=lerpArr(A[k],B[k],t);const ha=A.hy!=null,hb=B.hy!=null;o.hy=ha&&hb?A.hy+(B.hy-A.hy)*t:(hb&&t>.5?B.hy:ha&&t<.5?A.hy:null);o.lift=(A.lift||0)*(1-t)+(B.lift||0)*t;o.ground=true;return o};

export class AstroCtl{
  constructor(model,skel,clips,k,y0=0){this.k=k;this.y0=y0;this.rig=new Rig(model,skel);this.model=model;
    this.mixer=new THREE.AnimationMixer(model);this.acts={};for(const c of clips)this.acts[c.name]=this.mixer.clipAction(c);
    const R=this.rig.by,P=n=>{const v=R[n].Wp.clone();v.y-=y0;return v.multiplyScalar(k)};this.R=R;
    this.rest={center:P('Center'),hipL:P('L_Thigh').sub(P('Center')),hipR:P('R_Thigh').sub(P('Center')),ankL:P('L_Ankle'),ankR:P('R_Ankle'),toeL:P('L_Toe'),toeEL:P('L_Toe_End')};
    this.lenT=P('L_Knee').distanceTo(P('L_Thigh'));this.lenS=P('L_Ankle').distanceTo(P('L_Knee'));this.ankH=this.rest.ankL.y;this.hipY=this.rest.center.y;
    this.tR={L:P('L_Knee').sub(P('L_Thigh')).normalize(),R:P('R_Knee').sub(P('R_Thigh')).normalize()};this.sR={L:P('L_Ankle').sub(P('L_Knee')).normalize(),R:P('R_Ankle').sub(P('R_Knee')).normalize()};
    this.tv={L:P('L_Knee').sub(P('L_Thigh')),R:P('R_Knee').sub(P('R_Thigh'))};this.sv={L:P('L_Ankle').sub(P('L_Knee')),R:P('R_Ankle').sub(P('R_Knee'))};
    this.state='idle';this.t=0;this.fade=1;this.fadeDur=.25;this.from=null;this.fromC=null;this.D={};this.hips=new V3(0,this.hipY,0);this.ph=0;this.airT=0;this.landT=9;this.landD=0;this.wasG=true;this.vyP=0;this.seqT=0;this.seq=null;this.manual=null;
    this.timeScale=1;this.paused=false;this.clipName='idle';this.breath=0;this.fatigue=0;this.look=[0,0];this.sidePh=0;this.stateName='idle';this.flat={y:0};
    this.footP={L:new V3(),R:new V3()};this.cadence=0;this.clip('idle')}
  clip(n){for(const a in this.acts){const A=this.acts[a];if(a===n){if(!A.isRunning()){A.reset();A.play()}}else A.stop()}this.clipName=n}
  switchTo(name,dur=.25){if(name===this.state)return;this.from={};for(const I of this.rig.order)this.from[I.name]=I.b.quaternion.clone();this.fromC=this.R.Center.b.position.clone();this.fade=0;this.fadeDur=dur;this.state=name;this.t=0}
  // ----- поза аз параметрҳо -----
  armQ(sd,sw,down,el){const s=sd==='L'?1:-1;return{u:mul(rx(-sw),rz(-s*down)),f:mul(rx(-(sw+el)),rz(-s*down))}}
  build(p,D){const pel=mul(ry(p.pel[1]),rx(p.pel[0]),rz(p.pel[2]));D.Center=pel;D.Hip=pel;
    const tor=p.tor,r=(f)=>mul(ry(tor[1]*f),rx(tor[0]*f),rz(tor[2]*f)),s1=mul(pel,r(.25)),s2=mul(pel,r(.6)),s3=mul(pel,r(1));D.Spine_1=s1;D.Spine_2=s2;D.Spine_3=s3;D.L_Clevicle=s3;D.R_Clevicle=s3;
    const h=p.head;D.neck=mul(s3,ry(h[1]*.4),rx(h[0]*.4),rz(h[2]*.4));D.head=mul(s3,ry(h[1]),rx(h[0]),rz(h[2]));
    for(const sd of['L','R']){const a=p['a'+sd],A=this.armQ(sd,a[0],a[1],a[2]);D[sd+'_Arm']=mul(s3,A.u);D[sd+'_Elbow']=mul(s3,A.f);D[sd+'_Wrist']=mul(s3,A.f,rx(-(a[3]||0)))}
    if(p.legs!==false)for(const sd of['L','R']){const l=p['l'+sd];if(!l)continue;const s=sd==='L'?1:-1;
      D[sd+'_Thigh']=mul(pel,rz(s*l[1]),rx(-l[0]));D[sd+'_Knee']=mul(pel,rz(s*l[1]),rx(-(l[0]-l[2])));D[sd+'_Ankle']=mul(pel,rz(s*l[1]),rx(-(l[0]-l[2]+l[3])));D[sd+'_Toe']=D[sd+'_Ankle']}
    return pel}
  // нуқтаи поёнтарини по (барои расидан ба замин)
  lowest(D,hipsRel){let low=1e9;for(const sd of['L','R']){if(!D[sd+'_Thigh'])continue;
      const hip=_v.copy(this.rest[sd==='L'?'hipL':'hipR']).applyQuaternion(D.Center);
      const knee=_v2.copy(this.tv[sd]).applyQuaternion(D[sd+'_Thigh']).add(hip),ank=_v3.copy(this.sv[sd]).applyQuaternion(D[sd+'_Knee']).add(knee);
      const toe=new V3().copy(this.rest.toeEL).sub(this.rest.ankL).applyQuaternion(D[sd+'_Ankle']).add(ank),ball=new V3().copy(this.rest.toeL).sub(this.rest.ankL).applyQuaternion(D[sd+'_Ankle']).add(ank);
      low=Math.min(low,ank.y-this.ankH,toe.y-.025,ball.y-.025)}
    return -low}
  applyPose(p,hips){const D=this.D;for(const x in D)delete D[x];this.build(p,D);let hy=p.hy!=null?p.hy:(p.ground?this.lowest(D)+(p.lift||0):this.hipY);if(hips)hy=hips;
    this.hips.set(0,hy,0);this.rig.solve(D);this.rig.setCenter(_v.set(0,hy/this.k+this.y0,0))}
  // ----- IK -----
  ik(sd,target,pelQ,hipsPos,pole,D){const hip=_v.copy(this.rest[sd==='L'?'hipL':'hipR']).applyQuaternion(pelQ).add(hipsPos);
    const L1=this.lenT,L2=this.lenS,to=_v2.copy(target).sub(hip);let d=to.length();d=cl(d,Math.abs(L1-L2)+.03,(L1+L2)*.999);to.normalize();
    const a=(L1*L1-L2*L2+d*d)/(2*d),hh=Math.sqrt(Math.max(0,L1*L1-a*a));const pl=_v3.copy(pole);pl.addScaledVector(to,-pl.dot(to));if(pl.lengthSq()<1e-5)pl.set(0,0,1).addScaledVector(to,-to.z);pl.normalize();
    const knee=hip.clone().addScaledVector(to,a).addScaledVector(pl,hh),ank=hip.clone().addScaledVector(to,d);
    D[sd+'_Thigh']=new Q().setFromUnitVectors(this.tR[sd],knee.clone().sub(hip).normalize());D[sd+'_Knee']=new Q().setFromUnitVectors(this.sR[sd],ank.clone().sub(knee).normalize());return ank}
  // ----- ҳаракати замин (IK-и по, бе лағжиш) -----
  gait(dt,p,mode){const k=this.k,sp=Math.hypot(p.vf,p.vl),run=sm(2.6,6,sp),low=1-cl(p.g/9.8,0,1),fat=this.fatigue,crouch=p.crouch||0;
    const dx=sp>.02?p.vl/sp:0,dz=sp>.02?p.vf/sp:1;
    const L=(lerp2(.42,1.55,sm(.1,6.5,sp))*(1+low*.7))*(1-.25*fat);let d=lerp2(.64,.34,sm(1.2,6,sp));if(low>.3)d=Math.min(d,.36);
    this.ph=(this.ph+sp*d*dt/L)%1;if(p.turnOnly)this.ph=(this.ph+dt*Math.abs(p.turn)*.35)%1;
    const ph={L:this.ph,R:(this.ph+.5)%1},fp={},fl={},G=p.groundAt||(()=>0),G0=G(0,0);
    const H=(.05+.09*run+.16*low)*(1-.3*fat);
    for(const sd of['L','R']){const f=ph[sd];let s,lift=0,u=0;if(f<d){s=L/2-L*(f/d)}else{u=(f-d)/(1-d);s=-L/2+L*eio(u);lift=H*Math.sin(Math.PI*u)}
      if(sp<.02&&!p.turnOnly){s=0;lift=0}
      const rest=sd==='L'?this.rest.ankL:this.rest.ankR;let fx=rest.x+dx*s,fz=rest.z+dz*s;
      const gy=G(fx,fz)-G0;fp[sd]=new V3(fx,gy+this.ankH+lift,fz);fl[sd]={f,u,s,gy}}
    // баландии миён: ҳар ду по бояд бирасанд (реча)
    const R=(this.lenT+this.lenS)*(.972-.06*crouch-.05*fat);let hj=1e9;
    for(const sd of['L','R']){const off=this.rest[sd==='L'?'hipL':'hipR'],hx=off.x,hz=off.z,dxh=fp[sd].x-hx,dzh=fp[sd].z-hz,hor2=dxh*dxh+dzh*dzh;hj=Math.min(hj,fp[sd].y+Math.sqrt(Math.max(.01,R*R-hor2))-off.y)}
    const bob=(.012+.012*run)*Math.cos(this.ph*TAU*2)*sm(.05,.6,sp);const bounce=low>.3?Math.abs(Math.sin(this.ph*Math.PI*2))*.12*low*sm(.3,3,sp):0;
    let hy=hj-bob+bounce;this.hips.y+=(hy-this.hips.y)*Math.min(1,dt*14);hy=this.hips.y;
    const sway=Math.sin(this.ph*TAU),lean=(.05+.14*run)*sm(.1,2,sp)*(dz>.3?1:.2)+.25*fat+.35*crouch,yaw=sway*(.1+.08*run)*sm(.05,.6,sp);
    const pose=POSE({pel:[lean*.6,yaw,Math.cos(this.ph*TAU)*.035*sm(.05,.6,sp)],tor:[lean*.5,-yaw*1.3,-Math.cos(this.ph*TAU)*.02],head:[-lean*.45+.15*fat,yaw*.9,0],legs:false});
    const fw=dz>0?1:.4,A=(.2+.55*run)*fw*sm(.05,.6,sp)*(1-.5*fat);
    pose.aL=[-A*(fl.L.s/(L/2||1))*0+A*(-fl.L.s/(L/2||1))*1+.04,1.42-.1*run,.12+.2*sm(1.2,3,sp)+.9*run,0];
    pose.aR=[A*(-fl.R.s/(L/2||1))+.04,1.42-.1*run,.12+.2*sm(1.2,3,sp)+.9*run,0];
    if(p.carry){pose.aL=[1.0,.75,1.7,0];pose.aR=[1.0,.75,1.7,0]}
    const D=this.D;for(const x in D)delete D[x];const pel=this.build(pose,D);
    this.hips.set(0,hy,0);const pole=_q.copy(pel).multiply(_q2.setFromAxisAngle(AY,0));const poleV=new V3(0,0,1).applyQuaternion(pel);
    for(const sd of['L','R']){const ank=this.ik(sd,fp[sd],pel,this.hips,poleV,D),f=fl[sd];
      let pitch=0;const sl=p.groundAt?(G(fp[sd].x,fp[sd].z+.12)-G(fp[sd].x,fp[sd].z-.12))/.24:0;pitch=Math.atan(sl);
      if(f.f<d){const w=f.f/d;pitch+=-.35*sm(.7,1,w)+.18*(1-sm(0,.12,w))}else{const u=f.u;pitch+=-.4*sm(0,.25,u)*(1-sm(.5,.8,u))+.3*sm(.7,1,u)}
      const fq=mul(pel,ry(0),rx(-pitch));D[sd+'_Ankle']=fq;D[sd+'_Toe']=fq}
    this.rig.solve(D);this.rig.setCenter(_v.set(0,hy/k+this.y0,0))}
  // ----- ҳаво (ҷаҳиш/афтидан) -----
  air(dt,p){const vy=p.vy,up=vy>.3,low=1-cl(p.g/9.8,0,1);const t=this.airT,ex=sm(0,.12,t)*(vy>0?1:0);
    const o=POSE({ground:false,hy:this.hipY+.04*ex-.05*(up?0:1)});
    if(up){const a=sm(.05,.35,t);o.pel=[.08,0,0];o.tor=[.05,0,0];o.head=[-.1,0,0];o.aL=[1.2+.5*low,1.8+.3*low,.4,0];o.aR=[1.0+.5*low,1.8+.3*low,.5,0];
      o.lL=[.2+.9*a,.1,.2+1.2*a,.3];o.lR=[-.1+.2*a,.1,.3+.9*a,.2]}
    else{const f=sm(0,.5,t);o.pel=[.05,0,0];o.tor=[.0,0,0];o.head=[-.1,0,0];o.aL=[.7+.5*f,1.9+.3*f,.3,0];o.aR=[.7+.5*f,1.9+.3*f,.3,0];
      o.lL=[.35-.1*f,.2,.35-.2*f,.4];o.lR=[.1,.2,.2,.3]}
    // тарафи горизонталӣ: нигоҳи ба пеш
    o.tor[0]+=cl(p.vf*.02,-.15,.2);this.applyPose(o)}
  // ----- ҷойгиршавӣ (landing) -----
  land(dt,p){const u=cl(this.t/(.35+this.landD*.6),0,1),dep=this.landD*(1-eio(u));const pose=POSE({pel:[.35*dep,0,0],tor:[.4*dep,0,0],head:[-.3*dep,0,0],aL:[.6*dep,1.3,.7*dep,0],aR:[.6*dep,1.3,.7*dep,0],lL:[1.0*dep+.0,.1,2.0*dep,.3*dep],lR:[1.0*dep,.1,2.0*dep,.3*dep]});this.applyPose(pose);return u>=1}
  // ----- шино -----
  swim(dt,p,under){const sp=Math.hypot(p.vf,p.vl),mv=sm(.05,.8,sp),t=p.t,w=t*(2.2+sp*.9);this.ph=(this.ph+dt*(1.0+sp*.8))%1000;const c=this.ph*TAU;
    const pitch=under?1.35:1.2+.1*Math.sin(t*1.3);const o=POSE({ground:false,hy:this.hipY*.62,pel:[pitch*(.35+.65*mv),0,Math.sin(c*.5)*.06*mv],tor:[-.12*mv,Math.sin(c)*.14*mv,0],head:[-.7*mv+(1-mv)*.1,0,0]});
    if(!mv||sp<.1){// шиновар дар об (treading)
      o.pel=[.05,0,0];o.tor=[0,0,0];o.head=[0,0,0];o.hy=this.hipY*.78+Math.sin(t*1.5)*.02;
      const s=Math.sin(t*3);o.aL=[.3+.2*s,1.0,.7,0];o.aR=[.3-.2*s,1.0,.7,0];o.lL=[.7+.4*s,.2,.9+.3*s,0];o.lR=[.7-.4*s,.2,.9-.3*s,0];this.applyPose(o);return}
    o.aL=[1.0*Math.sin(c)+1.5,-1.3-.5*Math.cos(c),.2+.5*Math.max(0,Math.cos(c)),0];o.aR=[1.0*Math.sin(c+Math.PI)+1.5,-1.3-.5*Math.cos(c+Math.PI),.2+.5*Math.max(0,Math.cos(c+Math.PI)),0];
    o.lL=[.25*Math.sin(c*2.1)-.05,.05,.12+.15*Math.max(0,Math.sin(c*2.1)),.4];o.lR=[-.25*Math.sin(c*2.1)-.05,.05,.12+.15*Math.max(0,-Math.sin(c*2.1)),.4];
    if(p.vy>.2)o.pel[0]+=.2;if(p.vy<-.2)o.pel[0]-=.25;this.applyPose(o)}
  // ----- ҷетпак -----
  jet(dt,p){const th=p.thrust,sp=Math.hypot(p.vf,p.vl),t=p.t;const f=cl(sp/9,0,1);
    const o=POSE({ground:false,hy:this.hipY,pel:[.45*f+.1,0,-cl(p.vl*.03,-.3,.3)],tor:[.15*f,0,0],head:[-.3*f,0,0],aL:[.5,1.0+.2*Math.sin(t*3),.5,0],aR:[.5,1.0-.2*Math.sin(t*3),.5,0],lL:[-.3-.3*f,.12,.4,.4],lR:[-.15-.3*f,.12,.5,.4]});
    o.aL=[.9*f+.3,1.15,.4,0];o.aR=[.9*f+.3,1.15,.4,0];this.applyPose(o)}
  // ----- пайдарпай ва позаҳои калидӣ -----
  keyed(dt,name){if(SEQS[name]){const S=SEQS[name];let t=this.t;let i=0;while(i<S.length-2&&t>S[i+1][0])i++;const A=S[i],B=S[Math.min(i+1,S.length-1)];const u=B[0]>A[0]?cl((t-A[0])/(B[0]-A[0]),0,1):1;
      const pa=A[1]?POSES[A[1]]:idle(),pb=B[1]?POSES[B[1]]:idle();this.applyPose(mixPose(pa,pb,eio(u)));this.seqDone=t>=S[S.length-1][0];return}
    const P=POSES[name]||idle();const br=Math.sin(performance.now()/1000*(name==='tired'||name==='rest'?3.2:1.9))*.015;const q=mixPose(P,P,0);q.tor=[P.tor[0]+br,P.tor[1],P.tor[2]];this.applyPose(q)}
  // ----- асосӣ -----
  update(dt,p){p.t=p.t||performance.now()/1000;this.t+=dt;this.fatigue=p.fatigue||this.fatigue;dt*=this.timeScale;
    let want=p.state||this.auto(p,dt);if(this.paused)want=this.state;
    if(want!==this.state)this.switchTo(want,this.fadeFor(this.state,want));
    const s=this.state;
    if(s==='idle'||s==='float'||s==='wave'||s==='moon_walk'||(p.clip&&!p.state)){const cn=s==='idle'?'idle':s==='float'?'floating':s;this.clip(cn);const A=this.acts[cn];if(A){A.timeScale=this.timeScale*(s==='float'?.8+.25*cl(Math.hypot(p.vf,p.vl)/4,0,1):1)}if(!this.paused)this.mixer.update(dt);this.rig.order.length;this.afterClip(p)}
    else if(s==='gait')this.gait(dt,p);else if(s==='air')this.air(dt,p);else if(s==='land'){if(this.land(dt,p))this.landDone=true}
    else if(s==='swim'||s==='swim_u')this.swim(dt,p,s==='swim_u');else if(s==='jet')this.jet(dt,p);else this.keyed(dt,s);
    this.blend(dt);this.prevG=p.grounded}
  afterClip(p){// кӯшиши нигоҳ + пояи пурра (additive) ба клип
    const hd=this.look;if(hd[0]||hd[1]){this.model.updateMatrixWorld(true);const Mi=this.model.matrixWorld;
      for(const [n,f] of [['neck',.4],['head',.6]]){const I=this.R[n];if(!I)continue;const pq=new Q();I.b.parent.getWorldQuaternion(pq);const mq=this.model.getWorldQuaternion(new Q());const ps=mq.clone().invert().multiply(pq);
        const dq=mul(ry(hd[1]*f),rx(hd[0]*f));I.b.quaternion.premultiply(_q.copy(ps).invert().multiply(dq).multiply(ps))}}}
  fadeFor(a,b){if(b==='air'||a==='air')return .12;if(b==='land')return .08;if(a==='land')return .2;if(b==='gait'||a==='gait')return .2;return .3}
  blend(dt){if(this.fade>=1||!this.from)return;this.fade=Math.min(1,this.fade+dt/this.fadeDur);const e=eio(this.fade);
    for(const I of this.rig.order){const f=this.from[I.name];if(f)I.b.quaternion.copy(f.clone().slerp(I.b.quaternion,e))}
    const C=this.R.Center.b;if(this.fromC)C.position.lerpVectors(this.fromC,C.position,e);if(this.fade>=1)this.from=null}
  // ----- ҳолати худкор -----
  auto(p,dt){const sp=Math.hypot(p.vf,p.vl);
    if(p.mode==='swim')return(sp>.1||p.vy*p.vy>.05)?(p.under?'swim_u':'swim'):'swim';
    if(p.mode==='zg')return p.thrust>.12?'jet':'float';
    if(!p.grounded){this.airT=this.wasG?0:this.airT+dt;this.vyMin=Math.min(this.vyMin||0,p.vy);this.wasG=false;if(this.airT>.08||p.vy>.5)return'air';return this.state==='air'?'air':(sp>.15?'gait':'idle')}
    if(!this.wasG){this.wasG=true;const imp=-(this.vyMin||0);this.vyMin=0;if(imp>1.2){this.landD=cl(imp*.12*(p.g<4?2.2:1),.08,.9);this.switchTo('land',.08);this.t=0;this.landHold=true;return'land'}}
    if(this.state==='land'&&!this.landDone)return'land';this.landDone=false;
    if(this.state==='land'&&this.t<1.2)return sp>.15?'gait':'idle';
    return(sp>.12||p.turnOnly)?'gait':'idle'}
}
const lerp2=(a,b,t)=>a+(b-a)*t;
export const STATES=['idle','float','wave','moon_walk','gait','air','land','swim','swim_u','jet',...Object.keys(POSES),...Object.keys(SEQS)];

// ---------- сохтани гурӯҳи бозӣ ----------
export function buildAstronaut(gltf,H=1.8){const model=gltf.scene;model.updateMatrixWorld(true);let skel=null;const meshes=[];
  model.traverse(o=>{if(o.isSkinnedMesh){meshes.push(o);skel=skel||o.skeleton;o.frustumCulled=false;o.castShadow=o.receiveShadow=false}});
  if(!skel)throw new Error('astronaut: skeleton not found');
  const bb=new THREE.Box3();for(const m of meshes){m.geometry.computeBoundingBox();bb.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld))}
  const h=bb.max.y-bb.min.y,k=H/h,y0=bb.min.y;
  const ctl=new AstroCtl(model,skel,gltf.animations||[],k,y0);
  const holder=new THREE.Group();holder.add(model);model.position.y=-y0;const wrap=new THREE.Group();wrap.add(holder);wrap.scale.setScalar(k);
  const out=new THREE.Group();out.add(wrap);wrap.rotation.y=Math.PI;                       // рӯи модел +Z → -Z
  out.userData.ctl=ctl;out.userData.k=k;out.userData.h=h;out.userData.skel=skel;out.userData.meshes=meshes;return out}
