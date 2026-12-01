// Садоҳои Замин (ҳама синтез, бе файл): шамол, мавҷ, паррандагон, чирчиракҳо, наъраи динозаврҳо, қадамҳо,
// оташ, дойра ва сурнай дар деҳа (тӯй), ғурриши воридшавӣ ба атмосфера, мусиқии ороми Замин (калимба)
import {sfxCtx} from './sfx.js';
import {musicLevel,musicDuck} from './audio.js';
let A=null;
const cl=(x,a,b)=>x<a?a:x>b?b:x,rnd=(a,b)=>a+Math.random()*(b-a);
function noiseBuf(ctx,sec,col=.6){const n=ctx.sampleRate*sec|0,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<n;i++){l=l*col+(Math.random()*2-1)*(1-col);d[i]=l}return b}
function loop(ctx,buf){const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;s.start();return s}
function init(){const c=sfxCtx();if(!c||!c.ctx||c.ctx.state!=='running')return false;const ctx=c.ctx;
  const bus=ctx.createGain();bus.gain.value=0;bus.connect(c.out);
  // ревербератор (импулси сунъӣ)
  const rv=ctx.createConvolver(),L=ctx.sampleRate*2.6|0,ib=ctx.createBuffer(2,L,ctx.sampleRate);for(let ch=0;ch<2;ch++){const d=ib.getChannelData(ch);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/L,3.2)}rv.buffer=ib;const rg=ctx.createGain();rg.gain.value=.35;rv.connect(rg);rg.connect(bus);
  const wb=noiseBuf(ctx,4,.985),pink=noiseBuf(ctx,4,.9),white=noiseBuf(ctx,2,0);
  const mk=(src,type,f,q)=>{const fl=ctx.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q||.7;const g=ctx.createGain();g.gain.value=0;src.connect(fl);fl.connect(g);g.connect(bus);return{fl,g}};
  const wind=mk(loop(ctx,wb),'bandpass',420,.5),sea=mk(loop(ctx,pink),'lowpass',520,.5),rush=mk(loop(ctx,pink),'lowpass',300,.7),hiss=mk(loop(ctx,white),'highpass',2500,.5);
  // чирчирак: тони баланд × импулсҳо
  const co=ctx.createOscillator();co.frequency.value=4300;const am=ctx.createGain();am.gain.value=0;const lfo=ctx.createOscillator();lfo.type='square';lfo.frequency.value=17;const lg=ctx.createGain();lg.gain.value=.5;lfo.connect(lg);lg.connect(am.gain);co.connect(am);const crk=ctx.createGain();crk.gain.value=0;am.connect(crk);crk.connect(bus);co.start();lfo.start();
  const rum=ctx.createOscillator();rum.type='sawtooth';rum.frequency.value=38;const rl=ctx.createBiquadFilter();rl.type='lowpass';rl.frequency.value=120;const rgn=ctx.createGain();rgn.gain.value=0;rum.connect(rl);rl.connect(rgn);rgn.connect(bus);rum.start();
  A={ctx,out:c.out,bus,rv,wind,sea,rush,hiss,crk,rgn,t:{bird:2,owl:8,fire:0,drum:0,kal:3,sur:0},beat:0};return true}
const vol=()=>{const l=musicLevel();return l<=0?0:[0,.55,.8,1][l]||1};
const set=(p,v,tc=.3)=>p.setTargetAtTime(v,A.ctx.currentTime,tc);
// ---------- садои ҷойгиршуда ----------
function spot(dist,pan=0){const g=A.ctx.createGain(),f=A.ctx.createBiquadFilter(),p=A.ctx.createStereoPanner();f.type='lowpass';f.frequency.value=cl(14000/(1+dist/35),500,14000);g.gain.value=1/(1+dist/28);p.pan.value=cl(pan,-.9,.9);g.connect(f);f.connect(p);p.connect(A.bus);const sr=A.ctx.createGain();sr.gain.value=.35+cl(dist/200,0,.6);p.connect(sr);sr.connect(A.rv);return g}
const env=(g,t,a,h,r,v)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v,t+a+h);g.gain.exponentialRampToValueAtTime(.0001,t+a+h+r)};
let lastRoar=0;
export function roar(kind,dist,a){if(!A||!vol())return;const now=A.ctx.currentTime;if(now-lastRoar<1.2)return;lastRoar=now;if(dist>700)return;const out=spot(dist,a?Math.sin((a.x||0)*.01):0),t=now;
  if(kind==='trex'){const len=2.4;const g=A.ctx.createGain();g.connect(out);env(g,t,.25,1.4,.8,.9);
    for(const[f0,ty,gv]of[[62,'sawtooth',.6],[93,'sawtooth',.35],[41,'square',.3]]){const o=A.ctx.createOscillator();o.type=ty;o.frequency.setValueAtTime(f0*1.2,t);o.frequency.linearRampToValueAtTime(f0,t+.6);o.frequency.linearRampToValueAtTime(f0*.8,t+len);const v=A.ctx.createOscillator(),vg=A.ctx.createGain();v.frequency.value=7.5;vg.gain.value=f0*.08;v.connect(vg);vg.connect(o.frequency);
      const bp=A.ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=380;bp.Q.value=1.4;const og=A.ctx.createGain();og.gain.value=gv;o.connect(bp);bp.connect(og);og.connect(g);o.start(t);v.start(t);o.stop(t+len+.2);v.stop(t+len+.2)}
    const n=A.ctx.createBufferSource();n.buffer=noiseBuf(A.ctx,3,.8);const nb=A.ctx.createBiquadFilter();nb.type='bandpass';nb.frequency.value=700;nb.Q.value=.9;const ng=A.ctx.createGain();env(ng,t,.2,1.5,.8,.5);n.connect(nb);nb.connect(ng);ng.connect(out);n.start(t);n.stop(t+3);return}
  if(kind==='brachio'){const g=A.ctx.createGain();g.connect(out);env(g,t,.6,1.6,1.4,.8);for(const f0 of[48,96,144]){const o=A.ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(f0,t);o.frequency.linearRampToValueAtTime(f0*1.35,t+1.2);o.frequency.linearRampToValueAtTime(f0*.9,t+3.5);const og=A.ctx.createGain();og.gain.value=f0<50?.7:.25;o.connect(og);og.connect(g);o.start(t);o.stop(t+3.8)}return}
  if(kind==='trike'||kind==='para'){const hi=kind==='para';const g=A.ctx.createGain();g.connect(out);env(g,t,.08,hi?.9:.35,.4,.6);const o=A.ctx.createOscillator();o.type=hi?'triangle':'square';o.frequency.setValueAtTime(hi?190:105,t);o.frequency.linearRampToValueAtTime(hi?150:80,t+1);const lp=A.ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=hi?900:420;o.connect(lp);lp.connect(g);o.start(t);o.stop(t+1.6);return}
  if(kind==='ptera'){const g=A.ctx.createGain();g.connect(out);env(g,t,.03,.25,.3,.35);const o=A.ctx.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(950,t);o.frequency.linearRampToValueAtTime(1500,t+.15);o.frequency.linearRampToValueAtTime(700,t+.55);const bp=A.ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1600;bp.Q.value=4;o.connect(bp);bp.connect(g);o.start(t);o.stop(t+.7);return}
  if(kind==='raptor'){for(let k=0;k<2;k++){const t0=t+k*.22,g=A.ctx.createGain();g.connect(out);env(g,t0,.01,.08,.1,.4);const o=A.ctx.createOscillator();o.type='square';o.frequency.setValueAtTime(700,t0);o.frequency.exponentialRampToValueAtTime(320,t0+.18);const bp=A.ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=900;bp.Q.value=2;o.connect(bp);bp.connect(g);o.start(t0);o.stop(t0+.25)}return}
  if(kind==='wolf'){const g=A.ctx.createGain();g.connect(out);env(g,t,.5,1.8,1.2,.35);const o=A.ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(380,t);o.frequency.linearRampToValueAtTime(620,t+1);o.frequency.linearRampToValueAtTime(520,t+3.2);const v=A.ctx.createOscillator(),vg=A.ctx.createGain();v.frequency.value=5;vg.gain.value=8;v.connect(vg);vg.connect(o.frequency);o.connect(g);o.start(t);v.start(t);o.stop(t+3.6);v.stop(t+3.6)}}
let lastStep=0;
export function step(size,dist){if(!A||!vol())return;const t=A.ctx.currentTime;if(t-lastStep<.18)return;lastStep=t;const out=spot(dist*.6),g=A.ctx.createGain();g.connect(out);env(g,t,.01,.05,.5,.9*size);const o=A.ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(70*size+20,t);o.frequency.exponentialRampToValueAtTime(26,t+.45);o.connect(g);o.start(t);o.stop(t+.6)}
let lastShout=0;
export function shout(dist){if(!A||!vol())return;const t=A.ctx.currentTime;if(t-lastShout<6)return;lastShout=t;for(let k=0;k<3;k++){const t0=t+k*.35+rnd(0,.1),g=A.ctx.createGain();g.connect(spot(dist+rnd(0,15),rnd(-.5,.5)));env(g,t0,.03,.15,.2,.25);const o=A.ctx.createOscillator();o.type='sawtooth';const f=rnd(260,420);o.frequency.setValueAtTime(f,t0);o.frequency.linearRampToValueAtTime(f*1.3,t0+.12);o.frequency.linearRampToValueAtTime(f*.9,t0+.35);const bp=A.ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=900;bp.Q.value=1.5;o.connect(bp);bp.connect(g);o.start(t0);o.stop(t0+.45)}}
export function spout(dist){if(!A||!vol())return;const t=A.ctx.currentTime,n=A.ctx.createBufferSource();n.buffer=noiseBuf(A.ctx,2,.3);const f=A.ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=1200;f.Q.value=.6;const g=A.ctx.createGain();env(g,t,.05,.3,1.1,.5);n.connect(f);f.connect(g);g.connect(spot(dist));n.start(t);n.stop(t+2)}
// ---------- воқеаҳои тасодуфӣ ----------
function chirp(dist){const t=A.ctx.currentTime,n=2+(Math.random()*5|0),b=rnd(2200,4200),out=spot(dist,rnd(-.8,.8));for(let i=0;i<n;i++){const t0=t+i*rnd(.07,.14),g=A.ctx.createGain();g.connect(out);env(g,t0,.005,.03,.05,.12);const o=A.ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(b*rnd(.85,1.1),t0);o.frequency.exponentialRampToValueAtTime(b*rnd(1.15,1.5),t0+.05);o.frequency.exponentialRampToValueAtTime(b*rnd(.7,.95),t0+.09);o.connect(g);o.start(t0);o.stop(t0+.12)}}
function owl(){const t=A.ctx.currentTime,out=spot(rnd(60,160),rnd(-.7,.7));for(const[d,f]of[[0,420],[.45,400],[.75,380]]){const g=A.ctx.createGain();g.connect(out);env(g,t+d,.04,.12,.18,.3);const o=A.ctx.createOscillator();o.type='sine';o.frequency.value=f;o.connect(g);o.start(t+d);o.stop(t+d+.4)}}
function crackle(dist){const t=A.ctx.currentTime;for(let i=0;i<3;i++){const t0=t+rnd(0,.4),n=A.ctx.createBufferSource();n.buffer=noiseBuf(A.ctx,.05,0);const f=A.ctx.createBiquadFilter();f.type='highpass';f.frequency.value=rnd(1500,4000);const g=A.ctx.createGain();g.gain.value=rnd(.05,.18);n.connect(f);f.connect(g);g.connect(spot(dist));n.start(t0)}}
// дойра (зарб) ва сурнай — мусиқии деҳа (тӯй)
const SUR=[0,2,3,5,7,8,10,12];
function drum(dist,strong){const t=A.ctx.currentTime,out=spot(dist),g=A.ctx.createGain();g.connect(out);env(g,t,.005,.03,.25,strong?.7:.35);const o=A.ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(strong?95:180,t);o.frequency.exponentialRampToValueAtTime(strong?55:120,t+.2);o.connect(g);o.start(t);o.stop(t+.35);
  const n=A.ctx.createBufferSource();n.buffer=noiseBuf(A.ctx,.15,0);const f=A.ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=strong?2500:6500;f.Q.value=1;const ng=A.ctx.createGain();env(ng,t,.002,.02,.09,strong?.12:.2);n.connect(f);f.connect(ng);ng.connect(out);n.start(t)}
function surnay(dist){const t=A.ctx.currentTime,out=spot(dist+10),base=293.66;let tt=t;for(let i=0;i<6;i++){const d=rnd(.18,.45),f=base*Math.pow(2,SUR[(Math.random()*SUR.length)|0]/12);const g=A.ctx.createGain();g.connect(out);env(g,tt,.02,d*.7,.08,.12);const o=A.ctx.createOscillator();o.type='sawtooth';o.frequency.value=f;const v=A.ctx.createOscillator(),vg=A.ctx.createGain();v.frequency.value=6;vg.gain.value=4;v.connect(vg);vg.connect(o.frequency);const bp=A.ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1400;bp.Q.value=1.2;o.connect(bp);bp.connect(g);o.start(tt);v.start(tt);o.stop(tt+d+.15);v.stop(tt+d+.15);tt+=d}}
// мусиқии ороми Замин: калимба (пентатоника) — бо тасодуф, вобаста ба рӯз/шаб
const KAL=[0,3,5,7,10,12,15,17,19,22];
function kalimba(night){const t=A.ctx.currentTime,base=night?196:220,n=KAL[(Math.random()*KAL.length)|0],f=base*Math.pow(2,n/12),g=A.ctx.createGain();g.connect(A.bus);const s=A.ctx.createGain();s.gain.value=.6;g.connect(s);s.connect(A.rv);env(g,t,.004,.02,night?2.2:1.4,.07);
  const o=A.ctx.createOscillator(),m=A.ctx.createOscillator(),mg=A.ctx.createGain();o.type='sine';o.frequency.value=f;m.frequency.value=f*3.5;mg.gain.setValueAtTime(f*1.2,t);mg.gain.exponentialRampToValueAtTime(1,t+.4);m.connect(mg);mg.connect(o.frequency);o.connect(g);o.start(t);m.start(t);o.stop(t+2.6);m.stop(t+2.6)}
// ---------- ҳар кадр ----------
let lastSurf=0,boomArm=0;
export function tick(p){if(!A&&!init())return;const v=vol(),dt=1/60;
  const surf=p.surf?1:0;lastSurf+=(surf-lastSurf)*.05;set(A.bus.gain,v*(surf?1:.0)+(A.air||0)*v,.4);musicDuck(1-.55*lastSurf);
  if(!surf){set(A.wind.g.gain,0);set(A.sea.g.gain,0);set(A.crk.gain,0);return}
  const alt=p.alt||0,hi=cl(alt/800,0,1);
  set(A.wind.g.gain,.05+.22*hi+.05*(1-p.veg));set(A.wind.fl.frequency,300+500*hi+120*Math.sin(A.ctx.currentTime*.13),.8);
  const sw=.5+.5*Math.sin(A.ctx.currentTime*2*Math.PI/8.5);set(A.sea.g.gain,p.sea*(.18+.22*sw)*(1-hi*.7),.4);
  set(A.crk.gain,p.night&&p.veg>.12?.012*(1-hi):0,1);
  const T=A.t;for(const k in T)T[k]-=dt;
  if(T.bird<0){T.bird=p.day>.4?rnd(.6,3.2)/(.4+p.veg):rnd(5,12);if(p.day>.35&&alt<300)chirp(rnd(15,70))}
  if(T.owl<0){T.owl=rnd(9,22);if(p.night&&p.veg>.2)owl()}
  if(p.vill>0){if(T.fire<0){T.fire=rnd(.15,.6);crackle(10+(1-p.vill)*200)}
    if((p.eve||p.wed&&!p.night)&&T.drum<0){A.beat=(A.beat+1)%8;T.drum=p.wed?.26:.42;const pat=p.wed?[1,0,1,1,0,1,1,0]:[1,0,0,1,0,0,1,0];if(pat[A.beat])drum(20+(1-p.vill)*220,A.beat%4===0);if(p.wed&&A.beat===0&&Math.random()<.6)surnay(20+(1-p.vill)*220)}}
  if(T.kal<0){T.kal=rnd(.9,3.4)*(p.night?1.6:1);if(alt<1200&&!(p.eve&&p.vill>.3))kalimba(p.night)}}
// парвоз дар атмосфера: ғуррос аз фишори ҳаво (зичӣ × v²), гармшавӣ (плазма), зарбаи садо (Мах 1)
let wasSuper=false;
export function flightTick(f){if(!A&&!init())return;const v=vol(),alt=f.altM,rho=f.atm?Math.exp(-Math.max(0,alt)/8500):0,kms=f.kms,q=cl(rho*Math.pow(kms/1.2,2),0,1.5),heat=f.heat||0;
  A.air=cl(q*.8+heat,0,1.2);set(A.rush.g.gain,v*cl(q*.5+heat*.6,0,.9),.15);set(A.rush.fl.frequency,200+cl(q,0,1)*1800+heat*1500,.2);set(A.hiss.g.gain,v*heat*.18,.2);set(A.rgn.gain,v*cl(heat*.5+q*.2,0,.6),.2);
  const sup=f.atm&&kms>.343&&alt<45000;if(sup!==wasSuper){wasSuper=sup;if(v&&f.atm&&alt<30000)boom(v)}}
function boom(v){const t=A.ctx.currentTime;for(const d of[0,.12]){const g=A.ctx.createGain();g.connect(A.out);env(g,t+d,.005,.05,1.2,.9*v);const o=A.ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(60,t+d);o.frequency.exponentialRampToValueAtTime(22,t+d+1);o.connect(g);o.start(t+d);o.stop(t+d+1.3);const n=A.ctx.createBufferSource();n.buffer=noiseBuf(A.ctx,1.4,.7);const ng=A.ctx.createGain();env(ng,t+d,.003,.04,.9,.6*v);const lp=A.ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900;n.connect(lp);lp.connect(ng);ng.connect(A.out);n.start(t+d)}}
