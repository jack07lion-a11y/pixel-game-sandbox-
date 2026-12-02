// Замин барои сайру гашт (қабати наздик бо дақиқии метр) ва осмони атмосфера. Дар саҳнаи hero кашида мешавад (1 воҳид = 1 метр)
import * as THREE from 'three';
import {E,detailGLSL,heightAt,AMP_K,AMP_MAX} from './earthdata.js';

const RINGS_=112,SEGS_=180,RMIN=1.5,RMAX_E=4.4e6;
const GROUND={ // ранги заминҳо: [асосӣ, дуюм, сангрезаҳо]
  moon:[0x8f8c88,0x6c6a67,0xb4b0aa],mercury:[0x938a80,0x6f665e,0xb5aa9d],venus:[0xb8742f,0x8f5522,0xd9a05a],earth:[0x5f8f3e,0x7d9a4c,0xa3835a],
  mars:[0xb4532d,0x8a3a20,0xd48e5c],io:[0xd8c24a,0xb8862a,0xf0e08a],europa:[0xd8d0c0,0xa89a86,0xf2ece0],ganymede:[0x8c8378,0x6a6258,0xb0a698],callisto:[0x5f574f,0x453e38,0x857b70],
  titan:[0xc28a3a,0x8d5f25,0xdcaa62],triton:[0xd9cfc9,0xa89a98,0xf0e8e4],pluto:[0xc9a88a,0x8a6a55,0xe8d6c4],charon:[0x8a847e,0x625d58,0xaaa49c],ceres:[0x8a8580,0x6a6560,0xa8a39c],enceladus:[0xf2f6fa,0xd0dbe6,0xffffff],
  default:[0x8a857f,0x66615c,0xada8a1]};
const ATM={earth:{h:110000,c:[0.36,0.6,1],hz:[0.78,0.88,1]},mars:{h:45000,c:[0.55,0.38,0.28],hz:[0.9,0.72,0.55]},venus:{h:90000,c:[0.75,0.52,0.25],hz:[0.95,0.78,0.5]},titan:{h:120000,c:[0.6,0.38,0.12],hz:[0.85,0.6,0.3]}};
export const atmOf=id=>ATM[id]||null;

const vert=`#include <common>
#include <logdepthbuf_pars_vertex>
uniform vec3 uCenter;uniform mat3 uRot;uniform float uInvR;
varying vec3 vP;varying vec3 vN;varying float vD;varying vec3 vW;
void main(){vec3 p=position;vW=(modelMatrix*vec4(p,1.)).xyz;vP=uRot*vec3(p.x,0.,p.z)+uCenter;vN=normalize(vec3(p.x*uInvR,1.,p.z*uInvR));vD=length(p.xz);
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
#include <logdepthbuf_vertex>
}`;
const frag=`#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uE1,uE2,uSun,uC1,uC2,uC3,uHaze;uniform float uA;uniform mat3 uNrm;uniform float uDay,uWater,uT;uniform vec3 uLP,uLD;uniform float uLI;
varying vec3 vP;varying vec3 vN;varying float vD;varying vec3 vW;
float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
void main(){
#include <logdepthbuf_fragment>
 vec2 c=vec2(dot(vP,uE1),dot(vP,uE2));
 float big=vn(c*.0035)*.6+vn(c*.017)*.4;                 // пораҳои калон
 float mid=vn(c*.11),fine=vn(c*1.7),grit=hh(floor(c*14.));   // сангрезаи майда
 vec3 col=mix(uC1,uC2,smoothstep(.3,.7,big));
 col=mix(col,uC3,smoothstep(.62,.9,mid)*.55*smoothstep(.2,.6,big));
 col*=.86+.22*fine+.1*(grit-.5);
 float pb=smoothstep(.78,.9,vn(c*.45));col*=1.-pb*.35;     // «санг»
 if(uWater>.5){float r1=vn(c*.9+vec2(uT*.5,uT*.3)),r2=vn(c*2.3-vec2(uT*.7,uT*.4));float rp=r1*.6+r2*.4;col=mix(vec3(.04,.2,.45),vec3(.16,.5,.78),rp);col+=vec3(.6,.7,.8)*pow(smoothstep(.72,.95,r2),3.)*.5;}
 vec3 n=normalize(uNrm*vN);float l=max(dot(n,uSun),0.);
 float lit=.05+.95*smoothstep(0.,.25,l)*uDay;
 vec3 o=col*(lit*(.55+.6*l)+.075);
 if(uLI>.001){vec3 tl=vW-uLP;float dl=length(tl);vec3 dn=tl/dl;float cs=dot(dn,uLD);float sp=smoothstep(.62,.92,cs);float att=1./(1.+dl*dl*.00045);float ndl=max(dot(n,-dn),.12);o+=col*vec3(1.,.96,.88)*sp*att*ndl*uLI*2.2;}
 float fog=smoothstep(30000.,160000.,vD);o=mix(o,uHaze,fog*.9);
 gl_FragColor=vec4(o,uA*(1.-smoothstep(150000.,180000.,vD)));
}`;

const ATMO=`
vec2 rsph(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;if(h<0.)return vec2(-1e9);h=sqrt(h);return vec2(-b-h,-b+h);}
// Рэлей: рангҳои осмон аз як пошидани (single scattering). o,d: ҷойгоҳи камера нисбат ба маркази сайёра ва самти нур (метр)
void atmo(vec3 o,vec3 d,float tmax,vec3 sun,float Rp,float Ra,int N,out vec3 ins,out vec3 T){
 ins=vec3(0.);T=vec3(1.);vec2 ta=rsph(o,d,Ra);float t0=max(ta.x,0.),t1=min(ta.y,tmax);if(ta.y<0.||t1<=t0)return;
 vec2 tp=rsph(o,d,Rp);if(tp.x>0.)t1=min(t1,tp.x);if(t1<=t0)return;
 float dl=(t1-t0)/float(N);vec3 bet=vec3(5.8e-6,13.5e-6,33.1e-6);float od=0.;vec3 sc=vec3(0.);
 for(int i=0;i<24;i++){if(i>=N)break;vec3 p=o+d*(t0+(float(i)+.5)*dl);float r=length(p),h=r-Rp,rho=exp(-max(h,0.)/8000.);od+=rho*dl;
  vec3 pn=p/r;float mu=dot(pn,sun);vec2 ts=rsph(p,sun,Rp);float sh=(ts.x>0.)?0.:1.;
  float odS=rho*8000./max(mu+.12,.06)*(1.-.55*smoothstep(.0,1.,mu));
  vec3 att=exp(-bet*(od+odS));sc+=att*rho*dl*sh;}
 float c=dot(d,sun);float ph=.75*(1.+c*c)+.12*pow(max(c,0.),8.);
 ins=sc*bet*ph*.3;T=exp(-bet*od);}
`;
const skyV=`varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.999999;}`;
const skyF=`${ATMO}
uniform vec3 uUp,uSun,uZen,uHor,uCamW;uniform float uA,uDay,uCOn,uRm,uAlt,uT,uMode,uRa;uniform sampler2D tCl;uniform mat3 uInv;varying vec3 vW;
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb3(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn3(p);p*=2.03;a*=.5;}return s;}
void main(){vec3 d=normalize(vW);float h=dot(d,uUp);
 if(uMode>.5){vec3 ins,T;atmo(uCamW,d,1e9,uSun,uRm,uRa,10,ins,T);float sd=max(dot(d,uSun),0.);vec3 g=vec3(1.,.93,.78)*(pow(sd,28.)*.12+pow(sd,1400.)*6.)*(T.r+T.g+T.b)/3.;vec3 c0=ins*11.+g;c0=1.-exp(-c0*1.25);gl_FragColor=vec4(c0*uA,1.);return;}
 vec3 c=mix(uHor,uZen,smoothstep(0.,.55,h));c=mix(c,uHor*.5,1.-smoothstep(-.4,0.,h));
 float s=max(dot(d,uSun),0.);float glow=pow(s,24.)*.35+pow(s,900.)*2.5;c+=vec3(1.,.9,.7)*glow;
 float sunH=dot(uUp,uSun);float tw=smoothstep(-.2,.15,sunH);   // шом/шаб
 vec3 dusk=mix(vec3(1.,.45,.15),uHor,smoothstep(-.05,.3,sunH));c=mix(c,dusk*(.35+.65*smoothstep(-.1,.4,s)),(1.-smoothstep(.0,.3,sunH))*smoothstep(-.25,-.0,sunH)*.6);
 if(uCOn>.5&&h>-.02){float Rc=uRm+2800.;vec3 o=uUp*(uRm+uAlt);float b=dot(o,d),cc=dot(o,o)-Rc*Rc,ds=b*b-cc;
  if(ds>0.){float t=cc>0.?-b-sqrt(ds):-b+sqrt(ds);if(t>0.){vec3 p=o+d*t,pn=normalize(p),pl=uInv*pn;float la=asin(clamp(pl.y,-1.,1.)),lo=atan(pl.x,pl.z);float cov=texture2D(tCl,vec2(lo/6.2831853+.5,la/3.1415927+.5)).r;
   float dn=smoothstep(.62-cov*.5,.82-cov*.3,fb3(pl*Rc*.0011+vec3(uT*.012,0.,uT*.006)))*smoothstep(.04,.3,cov+.12);dn*=1.-smoothstep(25000.,160000.,t);
   float lit=clamp(dot(pn,uSun)*.5+.55,0.,1.);vec3 cc3=mix(vec3(.5,.54,.62),vec3(1.,.99,.97),lit);c=mix(c,cc3,dn*.92);}}}
 c*=mix(.03,1.,tw);gl_FragColor=vec4(c*uA*(0.35+.65*tw),1.);}`;


const EV=`#include <common>
#include <logdepthbuf_pars_vertex>
uniform vec3 uCenter;uniform mat3 uRot;uniform vec3 uL0R;uniform sampler2D tDem,tRel,tWat;uniform float uInvR;
varying vec3 vPl;varying vec3 vW;varying float vD;varying vec3 vNl;
${detailGLSL()}
vec2 uvOf(vec3 pa){vec3 d=normalize(pa);return vec2(atan(d.x,d.z)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.1415927+.5);}
float hgt(vec3 p){vec3 vp=uRot*p+uCenter;vec2 uv=uvOf(uL0R+vp);
 float h=texture2D(tDem,uv).r,rel=texture2D(tRel,uv).r*3060.,wm=smoothstep(.4,.6,texture2D(tWat,uv).r);
 h=mix(h,0.,wm*step(h,25.));return h+(detailN(vp)-.42)*min(rel*${AMP_K.toFixed(3)}+3.,${AMP_MAX.toFixed(1)})*.9*(1.-wm);}
void main(){vec3 p=position;vec3 vp=uRot*p+uCenter;vPl=vp;
 float h=hgt(p);float r=length(position.xz),eps=.5+.07*r;
 float gx=(hgt(p+vec3(eps,0.,0.))-h)/eps,gz=(hgt(p+vec3(0.,0.,eps))-h)/eps;   // нормали ҳамвор (аз градиенти баландӣ)
 vNl=normalize(vec3(-gx+p.x*uInvR,1.,-gz+p.z*uInvR));
 p.y+=h;vD=r;vec4 wp=modelMatrix*vec4(p,1.);vW=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;
#include <logdepthbuf_vertex>
}`;
const CLD=`
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb3(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn3(p);p*=2.03;a*=.5;}return s;}
float cloudDen(vec3 c,float cov,float lod,float tm){if(lod>.995)return cov*smoothstep(.04,.3,cov+.12);float nz=fb3(c*.00075+vec3(tm*.012,0.,tm*.006));float d=smoothstep(.66-cov*.5,.86-cov*.3,nz);float s=smoothstep(.04,.3,cov+.12);return mix(d,cov,lod)*s;}
`;
const EF=`${ATMO}
${CLD}
#include <common>
#include <logdepthbuf_pars_fragment>
uniform sampler2D tTr,tWat,tCol,tRiv,tRel,tCl;uniform mat3 uRot,uNrm;uniform vec3 uL0R,uSun,uUpH,uLP,uLD,uHaze,uE1,uE2,uCamW,uSunPl;uniform float uA,uDay,uT,uLI,uRp,uRa,uRmax;
varying vec3 vPl;varying vec3 vW;varying float vD;varying vec3 vNl;
vec2 uvOf(vec3 pa){vec3 d=normalize(pa);return vec2(atan(d.x,d.z)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.1415927+.5);}
float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
void main(){
#include <logdepthbuf_fragment>
 vec2 uv=uvOf(uL0R+vPl);vec4 tr=texture2D(tTr,uv);float wt=smoothstep(.4,.6,texture2D(tWat,uv).r);vec3 base=texture2D(tCol,uv).rgb;float rel=texture2D(tRel,uv).r*3060.;
 vec2 c=vec2(dot(vPl,uE1),dot(vPl,uE2));
 vec3 npl=uRot*normalize(vNl);
 if(vD<900.){float e=.35;vec2 q=c*.55;float b0=vn(q+vec2(e,0.))-vn(q-vec2(e,0.)),b1=vn(q+vec2(0.,e))-vn(q-vec2(0.,e));q=c*2.3;float b2=vn(q+vec2(e,0.))-vn(q-vec2(e,0.)),b3=vn(q+vec2(0.,e))-vn(q-vec2(0.,e));
  float bs=smoothstep(900.,25.,vD)*.55;npl=normalize(npl+(uE1*(b0*.9+b2*.5)+uE2*(b1*.9+b3*.5))*bs);}
 vec3 n=normalize(uNrm*(npl*uRot));float slope=1.-clamp(dot(n,uUpH),0.,1.);
 float big=vn(c*.0009)*.6+vn(c*.006)*.4,mid=vn(c*.07),fine=vn(c*1.9),grit=hh(floor(c*16.));
 float veg=tr.r,sand=tr.g,snow=tr.b,wet=tr.a;
 vec3 soil=vec3(.38,.31,.21),grass=vec3(.30,.44,.15),forest=vec3(.12,.24,.09),sandC=vec3(.82,.69,.43),rock=vec3(.47,.43,.39),snowC=vec3(.95,.97,1.),tund=vec3(.44,.42,.31);
 vec3 al=mix(soil,mix(grass,forest,smoothstep(.45,.9,veg)),smoothstep(.04,.4,veg));
 al=mix(al,tund,smoothstep(.0,1.,snow*0.));
 al=mix(al,sandC,clamp(sand*1.2,0.,1.));
 float rk=clamp(slope*2.6+rel/3600.*.7-veg*.35,0.,1.);al=mix(al,rock,rk*(1.-sand*.6));
 al=mix(al,vec3(.10,.16,.12),wet*.8);
 {float farm=smoothstep(.22,.5,veg)*(1.-smoothstep(.6,.88,veg))*(1.-sand)*(1.-smoothstep(60.,260.,rel))*(1.-wt)*(1.-clamp(snow*2.,0.,1.));
  float pf=1.-smoothstep(6000.,30000.,vD);
  vec2 g=mat2(.94,-.34,.34,.94)*c/230.;vec2 cid=floor(g),cf=fract(g);float hr=hh(cid),h2=hh(cid+7.3);
  vec3 fc=mix(vec3(.62,.55,.28),vec3(.30,.44,.16),h2);fc=mix(fc,vec3(.34,.25,.16),step(.72,hr));fc=mix(fc,vec3(.80,.70,.44),step(.9,hr));
  float ed=smoothstep(.0,.035,min(min(cf.x,cf.y),min(1.-cf.x,1.-cf.y)));fc*=.82+.18*ed;fc*=.92+.16*hh(floor(g*13.));
  vec3 fm=vec3(.46,.42,.22);al=mix(al,mix(fm,fc,pf),farm*.85);
  float dun=sin(dot(c,vec2(.8,.6))/60.+vn(c/350.)*7.)*.5+.5;al*=1.-sand*.14*dun*(1.-smoothstep(3000.,20000.,vD));}
 al=mix(al,base*1.05,.28);
 al*=.84+.2*mid+.1*(big-.5)+.08*(grit-.5)+.06*(fine-.5);
 if(vD<260.){float nf=1.-smoothstep(40.,260.,vD);float stn=smoothstep(.6,.7,vn(c*3.1));float lt=smoothstep(.68,.78,vn(c*5.3+3.7));al*=1.-.3*stn*nf;al=mix(al,al*1.4,lt*nf*.7);}
 al=mix(al,snowC*(.9+.1*mid),clamp(snow,0.,1.));
 // дарё
 float rv=texture2D(tRiv,uv).r;float nR=vn(c*.00022)*.6+vn(c*.0009)*.3+vn(c*.004)*.1;float ridge=abs(nR-.5);float wR=max(.007,1.7*fwidth(nR));float riv=(1.-smoothstep(wR*.55,wR,ridge))*smoothstep(.3,.85,rv)*(1.-wt);
 // об
 float rp=vn(c*.9+vec2(uT*.5,uT*.3))*.6+vn(c*2.3-vec2(uT*.7,uT*.4))*.4;
 vec3 wcol=mix(vec3(.04,.2,.45),vec3(.16,.5,.78),rp)+vec3(.6,.7,.8)*pow(smoothstep(.72,.95,vn(c*2.3-vec2(uT*.7,uT*.4))),3.)*.5;
 vec3 rcol=mix(vec3(.10,.30,.42),vec3(.22,.5,.62),vn(c*.35+vec2(uT*1.2,0.)));
 vec3 col=mix(al,rcol,riv);col=mix(col,wcol,wt);
 float l=max(dot(n,uSun),0.);float lit=.05+.95*smoothstep(0.,.25,l)*uDay;
 float sdy=smoothstep(-.12,.3,dot(uUpH,uSun));vec3 o=col*(lit*(.55+.6*l)+.075+.24*sdy*(.55+.45*dot(n,uUpH)));
 if(uLI>.001){vec3 tl=vW-uLP;float dl=length(tl);vec3 dn=tl/dl;float cs=dot(dn,uLD);float sp=smoothstep(.62,.92,cs);float att=1./(1.+dl*dl*.00045);float ndl=max(dot(n,-dn),.12);o+=col*vec3(1.,.96,.88)*sp*att*ndl*uLI*2.2;}
 {float mu=max(dot(normalize(uL0R+vPl),uSunPl),.12);vec3 sp=uL0R+vPl+uSunPl*(2800./mu);float cv=texture2D(tCl,uvOf(sp)).r;float cd=cloudDen(sp,cv,smoothstep(8000.,40000.,vD),uT);o*=1.-.34*cd*uDay;}
 vec3 ins,T;atmo(uCamW,normalize(vW),length(vW),uSun,uRp,uRa,6,ins,T);
 o=o*T+ins*1.15;
 gl_FragColor=vec4(o,uA*(1.-smoothstep(.88*uRmax,uRmax,vD)));}`;
let gmatE=null;
function earthMat(){if(gmatE||!E.ready)return gmatE;const u=gmat.uniforms;
  gmatE=new THREE.ShaderMaterial({vertexShader:EV,fragmentShader:EF,transparent:true,depthWrite:true,extensions:{derivatives:true},
    uniforms:Object.assign({},u,{tDem:{value:E.tex.dem},tRel:{value:E.tex.rel},tWat:{value:E.tex.wat},tTr:{value:E.tex.trait},tCol:{value:E.tex.col},tRiv:{value:E.tex.river},uL0R:{value:new THREE.Vector3()},uUpH:{value:new THREE.Vector3(0,1,0)},tCl:{value:E.tex.cloud},uCamW:{value:new THREE.Vector3(0,6371000,0)},uSunPl:{value:new THREE.Vector3(1,0,0)},uRp:{value:6371000},uRa:{value:6471000},uRmax:{value:4.4e6}})});return gmatE}

const CV2=`#include <common>
#include <logdepthbuf_pars_vertex>
uniform vec3 uCenter,uL0R;uniform mat3 uRot;uniform float uRm,uHc;varying vec3 vC;varying vec3 vW;varying float vD;
void main(){vec3 p=position;vec3 q=uL0R+uRot*p+uCenter;vec3 n=normalize(q);vec3 c=n*(uRm+uHc);vec3 loc=(c-uL0R-uCenter)*uRot;vC=c;vD=length(position.xz);
 vec4 wp=modelMatrix*vec4(loc,1.);vW=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;
#include <logdepthbuf_vertex>
}`;
const CF2=`${ATMO}
${CLD}
#include <common>
#include <logdepthbuf_pars_fragment>
uniform sampler2D tCl;uniform vec3 uSun,uSunPl,uCamW;uniform float uT,uRp,uRa,uCamAlt,uHc,uDay,uA;varying vec3 vC;varying vec3 vW;varying float vD;
vec2 uvOf(vec3 pa){vec3 d=normalize(pa);return vec2(atan(d.x,d.z)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.1415927+.5);}
void main(){
#include <logdepthbuf_fragment>
 float dist=length(vW);float cv=texture2D(tCl,uvOf(vC)).r;float lod=smoothstep(60000.,500000.,dist);
 float dn=cloudDen(vC,cv,lod,uT);if(dn<.01)discard;
 float lit=clamp(dot(normalize(vC),uSunPl)*.55+.5,0.,1.);vec3 col=mix(vec3(.46,.5,.6),vec3(1.,.99,.96),lit);col*=1.-.18*dn;
 vec3 ins,T;atmo(uCamW,normalize(vW),dist,uSun,uRp,uRa,4,ins,T);col=col*T+ins*1.15;
 float a=dn*.9*smoothstep(25.,500.,dist)*smoothstep(0.,650.,abs(uCamAlt-uHc))*uA*(1.-smoothstep(3.6e6,4.3e6,vD));
 gl_FragColor=vec4(col,a);}`;
function cloudMat(g){if(cloudM||!E.ready)return;const u=gmatE.uniforms;
  cmat=new THREE.ShaderMaterial({vertexShader:CV2,fragmentShader:CF2,transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uCenter:u.uCenter,uRot:u.uRot,uL0R:u.uL0R,uRm:{value:6371000},uHc:{value:2800},tCl:u.tCl,uSun:u.uSun,uSunPl:u.uSunPl,uCamW:u.uCamW,uT:u.uT,uRp:u.uRp,uRa:u.uRa,uCamAlt:{value:0},uDay:u.uDay,uA:u.uA}});
  cloudM=new THREE.Mesh(g,cmat);cloudM.renderOrder=-9;cloudM.frustumCulled=false;cloudM.visible=false;ground.parent.add(cloudM)}

let cloudGeo=null,ground,gmat,gRm=0,gRmax=1e5,gId='',sky,smat,cloudM=null,cmat=null;
function setL0(o,groundPos,up,spinQ){const inv=spinQ.clone().invert();S0.o=o;S0.L0=_v.copy(groundPos).sub(o.pos).applyQuaternion(inv).multiplyScalar(1e6).clone();
  const u=up.clone().applyQuaternion(inv);S0.E1.set(1,0,0).addScaledVector(u,-u.x).normalize();if(S0.E1.lengthSq()<.1)S0.E1.set(0,0,1);S0.E1.addScaledVector(u,-S0.E1.dot(u)).normalize();S0.E2.crossVectors(u,S0.E1).normalize();gmat.uniforms.uE1.value.copy(S0.E1);gmat.uniforms.uE2.value.copy(S0.E2)}
export function initSurface(scene,skyScene){
  smat=new THREE.ShaderMaterial({vertexShader:skyV,fragmentShader:skyF,uniforms:{uUp:{value:new THREE.Vector3(0,1,0)},uSun:{value:new THREE.Vector3(1,0,0)},uZen:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uA:{value:0},uDay:{value:1},uCOn:{value:0},uRm:{value:6371000},uAlt:{value:0},uT:{value:0},uMode:{value:0},uRa:{value:6471000},uCamW:{value:new THREE.Vector3(0,6371000,0)},tCl:{value:null},uInv:{value:new THREE.Matrix3()}},side:THREE.BackSide,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false});
  sky=new THREE.Mesh(new THREE.SphereGeometry(1e5,24,16),smat);sky.renderOrder=-20;sky.frustumCulled=false;sky.visible=false;skyScene.add(sky);
  gmat=new THREE.ShaderMaterial({vertexShader:vert,fragmentShader:frag,transparent:true,depthWrite:true,
    uniforms:{uCenter:{value:new THREE.Vector3()},uRot:{value:new THREE.Matrix3()},uNrm:{value:new THREE.Matrix3()},uInvR:{value:0},uE1:{value:new THREE.Vector3(1,0,0)},uE2:{value:new THREE.Vector3(0,0,1)},uSun:{value:new THREE.Vector3(1,0,0)},
      uC1:{value:new THREE.Color()},uC2:{value:new THREE.Color()},uC3:{value:new THREE.Color()},uHaze:{value:new THREE.Color(0,0,0)},uA:{value:0},uDay:{value:1},uWater:{value:0},uT:{value:0},uLP:{value:new THREE.Vector3()},uLD:{value:new THREE.Vector3(0,0,-1)},uLI:{value:0}}});
  ground=new THREE.Mesh(new THREE.BufferGeometry(),gmat);ground.renderOrder=-10;ground.frustumCulled=false;ground.visible=false;scene.add(ground)}
// геометрияи кулоҳак: ҳалқаҳои геометрӣ аз RMIN то RMAX. Хамшавии сайёра: y=−r²/(R+√(R²−r²))
function buildGround(Rm,RINGS=112,SEGS=180,setMax=true){const RMAX=Math.min(RMAX_E,Rm*.999),pos=[],idx=[];const k=Math.pow(RMAX/RMIN,1/(RINGS-1));if(setMax)gRmax=RMAX;
  pos.push(0,0,0);for(let i=0;i<RINGS;i++){const r=RMIN*Math.pow(k,i),d=Rm-Math.sqrt(Math.max(0,Rm*Rm-r*r));for(let j=0;j<SEGS;j++){const a=j/SEGS*Math.PI*2;pos.push(Math.cos(a)*r,-d,Math.sin(a)*r)}}
  for(let j=0;j<SEGS;j++){idx.push(0,1+(j+1)%SEGS,1+j)}
  for(let i=0;i<RINGS-1;i++)for(let j=0;j<SEGS;j++){const a=1+i*SEGS+j,b=1+i*SEGS+(j+1)%SEGS,c=a+SEGS,d=b+SEGS;idx.push(a,b,c,b,d,c)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);return g}
const _c=new THREE.Color(),_m=new THREE.Matrix4(),_m3=new THREE.Matrix3(),_q=new THREE.Quaternion(),_v=new THREE.Vector3();
export const S0={o:null,L0:null,E1:new THREE.Vector3(),E2:new THREE.Vector3()};
// body: ҷисм; up — самти боло дар ҷаҳон; capPos — нуқтаи замин зери бозингар (дар ҷаҳон, воҳиди 1000 км); camPos — камера (ҷаҳон)
// spinQ — гардиши ҷорӣ-и сайёра (ҷаҳон); alt — баландӣ (метр)
export function updateSurface(o,up,fwd,groundPos,camPos,spinQ,sunDir,altM,KH,water){
  if(!o){ground.visible=false;sky.visible=false;return}
  const Rm=o.R*1e6;
  if(gId!==o.id){gId=o.id;gRm=Rm;ground.geometry.dispose();ground.geometry=buildGround(Rm);if(cloudGeo)cloudGeo.dispose();cloudGeo=buildGround(Rm,52,100,false);if(cloudM)cloudM.geometry=cloudGeo;   // абр: шабакаи сабуктарconst pal=GROUND[o.id]||GROUND.default;gmat.uniforms.uC1.value.setHex(pal[0]);gmat.uniforms.uC2.value.setHex(pal[1]);gmat.uniforms.uC3.value.setHex(pal[2]);gmat.uniforms.uInvR.value=1/Rm;
    setL0(o,groundPos,up,spinQ)}
  {const inv0=spinQ.clone().invert(),cen=_v.copy(groundPos).sub(o.pos).applyQuaternion(inv0).multiplyScalar(1e6);if(S0.L0&&cen.distanceTo(S0.L0)>8e4)setL0(o,groundPos,up,spinQ)}
  {const em=(o.id==='earth'&&E.ready)?earthMat():null,want=em||gmat;if(ground.material!==want)ground.material=want}
  if(o.id==='earth'&&gmatE&&!cloudM)cloudMat(cloudGeo);
  // чаҳорчӯба: x=right, y=up, z=back
  const z=fwd.clone().negate(),x=new THREE.Vector3().crossVectors(up,z).normalize();z.crossVectors(x,up).normalize();
  _m.makeBasis(x,up,z);ground.quaternion.setFromRotationMatrix(_m);
  ground.position.copy(groundPos).sub(camPos).multiplyScalar(KH);ground.scale.setScalar(1);
  // тағйироти координата ба чаҳорчӯбаи сайёра
  const inv=spinQ.clone().invert(),R3=new THREE.Matrix4().makeRotationFromQuaternion(inv.clone().multiply(ground.quaternion));gmat.uniforms.uRot.value.setFromMatrix4(R3);
  gmat.uniforms.uCenter.value.copy(_v.copy(groundPos).sub(o.pos).applyQuaternion(inv).multiplyScalar(1e6).sub(S0.L0));
  _m3.setFromMatrix4(_m.makeRotationFromQuaternion(ground.quaternion));gmat.uniforms.uNrm.value.copy(_m3);
  if(gmatE){gmatE.uniforms.uL0R.value.copy(S0.L0);gmatE.uniforms.uUpH.value.copy(up)}
  gmat.uniforms.uWater.value=water?1:0;gmat.uniforms.uT.value=performance.now()/1000%1000;const sd=sunDir,sh=up.dot(sd);gmat.uniforms.uSun.value.copy(sd);gmat.uniforms.uDay.value=1;
  const A=atmOf(o.id),ab=altM,isE=o.id==='earth'&&gmatE;let fade=isE?THREE.MathUtils.clamp((1.5e6-ab)/2e5,0,1):THREE.MathUtils.clamp((140000-ab)/80000,0,1);gmat.uniforms.uA.value=fade;ground.visible=fade>0.01;
  gmat.uniforms.uRmax&&0;
  if(isE){const u=gmatE.uniforms;u.uCamW.value.copy(camPos).sub(o.pos).multiplyScalar(1e6);u.uSunPl.value.copy(sunDir).applyQuaternion(_iq.copy(spinQ).invert());u.uRp.value=Rm;u.uRa.value=Rm+100000;u.uRmax.value=gRmax;
    cmat.uniforms.uRm.value=Rm;cmat.uniforms.uCamAlt.value=ab;cloudM.visible=fade>.01&&true;cloudM.position.copy(ground.position);cloudM.quaternion.copy(ground.quaternion)}
  {const su=smat.uniforms;su.uT.value=performance.now()/1000%5000;su.uAlt.value=ab;su.uRm.value=Rm;su.uCOn.value=0;su.uMode.value=isE?1:0;if(isE){su.uCamW.value.copy(camPos).sub(o.pos).multiplyScalar(1e6);su.uRa.value=Rm+100000;su.uSun.value.copy(sd);su.uUp.value.copy(up);su.uA.value=fade;sky.visible=fade>.01}}
  if(A&&!isE){const f=THREE.MathUtils.clamp(1-ab/A.h,0,1),day=THREE.MathUtils.smoothstep(sh,-.15,.2);smat.uniforms.uZen.value.setRGB(A.c[0],A.c[1],A.c[2]);smat.uniforms.uHor.value.setRGB(A.hz[0],A.hz[1],A.hz[2]);smat.uniforms.uUp.value.copy(up);smat.uniforms.uSun.value.copy(sd);smat.uniforms.uA.value=Math.pow(f,.7)*(.15+.85*Math.max(day,.15))>.001?Math.pow(f,.6):0;sky.visible=f>.005;
    gmat.uniforms.uHaze.value.setRGB(A.hz[0]*.5*(.1+day),A.hz[1]*.5*(.1+day),A.hz[2]*.5*(.1+day));sky.position.set(0,0,0)}
  else if(!isE){sky.visible=false;gmat.uniforms.uHaze.value.setRGB(0,0,0)}
  if(isE)sky.position.set(0,0,0)}
export const hideSurface=()=>{if(ground)ground.visible=false;if(sky)sky.visible=false;if(cloudM)cloudM.visible=false;gId=''};
export const groundVisible=()=>ground&&ground.visible;
export const dbgSky=()=>({v:sky.visible,uA:smat.uniforms.uA.value,z:smat.uniforms.uZen.value.toArray(),up:smat.uniforms.uUp.value.toArray(),sun:smat.uniforms.uSun.value.toArray(),gA:gmat.uniforms.uA.value});

export const setLamp=(p,d,i)=>{if(!gmat)return;gmat.uniforms.uLP.value.copy(p);gmat.uniforms.uLD.value.copy(d);gmat.uniforms.uLI.value=i};

const _w=new THREE.Vector3(),_iq=new THREE.Quaternion();
// баландии замин (метр) дар нуқтаи P (ҷаҳон) — ҳамон формулаи шейдер
export function surfaceH(o,P,sq){if(o.id!=='earth'||!E.ready||!S0.L0||S0.o!==o)return 0;
  _iq.copy(sq).invert();_w.copy(P).sub(o.pos).normalize().multiplyScalar(o.R*1e6).applyQuaternion(_iq);       // нуқтаи сатҳи баҳр дар чаҳорчӯбаи сайёра (м)
  const d=_w.clone().normalize(),lat=Math.asin(Math.max(-1,Math.min(1,d.y)))*180/Math.PI,lon=Math.atan2(d.x,d.z)*180/Math.PI;
  return heightAt(lat,lon,_w.x-S0.L0.x,_w.y-S0.L0.y,_w.z-S0.L0.z)}

// пешакӣ-таёр кардани шейдерҳо ва бофтҳо (то ки ворид шудан ба Замин «лаг» накунад)
export async function prewarmEarth(renderer,heroScene,heroCam,skyScene,extra){
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  try{for(const k of['dem','trait','rel','wat','col','river','cloud'])if(E.tex[k]){renderer.initTexture(E.tex[k]);await wait(60)}
    const em=earthMat();if(!em)return;const prevM=ground.material,pv=ground.visible,ps=sky.visible;
    ground.material=em;ground.visible=true;sky.visible=true;gmat.uniforms.uA.value=1;
    const restore=extra?extra(true):null;
    await renderer.compileAsync(heroScene,heroCam);await renderer.compileAsync(skyScene,heroCam);
    if(extra)extra(false,restore);ground.material=prevM;ground.visible=pv;sky.visible=ps}catch(e){console.warn('prewarm',e)}}
export const dbgSurf=()=>({ground,cloudM,gmatE,smat});
