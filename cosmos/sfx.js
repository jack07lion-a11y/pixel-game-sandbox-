// Садоҳои синтезшуда (бе файл): телепорт — заряд, ҷаҳиш, омадан. AudioContext аз аввалин ламс сохта мешавад
import {musicLevel} from './audio.js';
let ctx=null,out=null;
export function sfxArm(){const go=()=>{try{if(!ctx){const AC=window.AudioContext||window.webkitAudioContext;ctx=new AC();out=ctx.createGain();out.gain.value=.55;out.connect(ctx.destination)}ctx.resume&&ctx.resume()}catch(e){}};
  addEventListener('pointerdown',go,true);addEventListener('keydown',go,true)}
const ok=()=>ctx&&ctx.state==='running'&&musicLevel()>=0;
function noise(sec){const n=ctx.sampleRate*sec|0,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<n;i++){l=l*.6+(Math.random()*2-1)*.4;d[i]=l}const s=ctx.createBufferSource();s.buffer=b;return s}
const env=(g,t0,pts)=>{g.gain.cancelScheduledValues(t0);g.gain.setValueAtTime(pts[0][1],t0+pts[0][0]);for(const[p,v,ex]of pts.slice(1))ex?g.gain.exponentialRampToValueAtTime(Math.max(v,1e-4),t0+p):g.gain.linearRampToValueAtTime(v,t0+p)};
// заряд: тонҳои болорав + шуои шуршуда (3,4 с)
export function sfxCharge(sec=3.4){if(!ok())return;const t=ctx.currentTime,g=ctx.createGain(),f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(300,t);f.frequency.exponentialRampToValueAtTime(5200,t+sec);g.connect(f);f.connect(out);
  const o1=ctx.createOscillator(),o2=ctx.createOscillator(),sub=ctx.createOscillator();o1.type='sawtooth';o2.type='square';sub.type='sine';
  o1.frequency.setValueAtTime(50,t);o1.frequency.exponentialRampToValueAtTime(520,t+sec);o2.frequency.setValueAtTime(75,t);o2.frequency.exponentialRampToValueAtTime(780,t+sec);sub.frequency.setValueAtTime(38,t);sub.frequency.exponentialRampToValueAtTime(95,t+sec);
  const gs=ctx.createGain();gs.gain.value=.9;sub.connect(gs);gs.connect(out);o1.connect(g);o2.connect(g);
  env(g,t,[[0,.0001],[sec*.5,.22,1],[sec,.5,1]]);env(gs,t,[[0,.0001],[sec,.8,1],[sec+.15,.0001,1]]);
  const n=noise(sec+.3),nf=ctx.createBiquadFilter(),ng=ctx.createGain();nf.type='bandpass';nf.Q.value=1.2;nf.frequency.setValueAtTime(400,t);nf.frequency.exponentialRampToValueAtTime(7000,t+sec);n.connect(nf);nf.connect(ng);ng.connect(out);env(ng,t,[[0,.0001],[sec,.45,1],[sec+.2,.0001,1]]);
  for(const x of[o1,o2,sub,n])x.start(t);for(const x of[o1,o2,sub])x.stop(t+sec+.2);n.stop(t+sec+.3)}
// ҷаҳиш: тарак + хуш
export function sfxJump(){if(!ok())return;const t=ctx.currentTime;
  const b=ctx.createOscillator(),bg=ctx.createGain();b.type='sine';b.frequency.setValueAtTime(220,t);b.frequency.exponentialRampToValueAtTime(30,t+1.4);bg.gain.setValueAtTime(1,t);bg.gain.exponentialRampToValueAtTime(.001,t+1.6);b.connect(bg);bg.connect(out);b.start(t);b.stop(t+1.7);
  const n=noise(2.2),nf=ctx.createBiquadFilter(),ng=ctx.createGain();nf.type='bandpass';nf.Q.value=.8;nf.frequency.setValueAtTime(300,t);nf.frequency.exponentialRampToValueAtTime(9000,t+.7);nf.frequency.exponentialRampToValueAtTime(600,t+2);n.connect(nf);nf.connect(ng);ng.connect(out);ng.gain.setValueAtTime(.0001,t);ng.gain.exponentialRampToValueAtTime(.9,t+.08);ng.gain.exponentialRampToValueAtTime(.0001,t+2.1);n.start(t);n.stop(t+2.2);
  const z=ctx.createOscillator(),zg=ctx.createGain();z.type='sawtooth';z.frequency.setValueAtTime(180,t);z.frequency.exponentialRampToValueAtTime(3500,t+.5);zg.gain.setValueAtTime(.18,t);zg.gain.exponentialRampToValueAtTime(.0001,t+.7);z.connect(zg);zg.connect(out);z.start(t);z.stop(t+.8)}
// омадан: ғурриши кайҳонӣ, оҳиста паст
export function sfxArrive(){if(!ok())return;const t=ctx.currentTime;
  const n=noise(6),nf=ctx.createBiquadFilter(),ng=ctx.createGain();nf.type='lowpass';nf.frequency.setValueAtTime(6000,t);nf.frequency.exponentialRampToValueAtTime(140,t+5);n.connect(nf);nf.connect(ng);ng.connect(out);ng.gain.setValueAtTime(.0001,t);ng.gain.exponentialRampToValueAtTime(.75,t+.4);ng.gain.exponentialRampToValueAtTime(.0001,t+5.6);n.start(t);n.stop(t+6);
  const o=ctx.createOscillator(),og=ctx.createGain();o.type='sawtooth';o.frequency.setValueAtTime(420,t);o.frequency.exponentialRampToValueAtTime(48,t+4.5);const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900;o.connect(lp);lp.connect(og);og.connect(out);og.gain.setValueAtTime(.0001,t);og.gain.exponentialRampToValueAtTime(.3,t+.5);og.gain.exponentialRampToValueAtTime(.0001,t+5);o.start(t);o.stop(t+5.2)}

// мотор: ғуррос бо баландшавии оҳиста; танҳо як овоз дар як вақт
let eng=null;
export function sfxEngine(on,sec=3){if(!ctx||ctx.state!=='running')return;const t=ctx.currentTime;
  if(!on){if(eng){const e=eng;eng=null;e.g.gain.cancelScheduledValues(t);e.g.gain.setValueAtTime(e.g.gain.value,t);e.g.gain.linearRampToValueAtTime(0,t+sec);setTimeout(()=>{try{e.o1.stop();e.o2.stop();e.n.stop()}catch(x){}},sec*1000+120)}return}
  if(eng)return;const g=ctx.createGain(),lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(180,t);lp.frequency.exponentialRampToValueAtTime(1600,t+sec);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.55,t+sec*.7);
  const o1=ctx.createOscillator(),o2=ctx.createOscillator();o1.type='sawtooth';o2.type='square';o1.frequency.setValueAtTime(34,t);o1.frequency.exponentialRampToValueAtTime(92,t+sec);o2.frequency.setValueAtTime(51,t);o2.frequency.exponentialRampToValueAtTime(131,t+sec);
  const n=noise(4);n.loop=true;const nf=ctx.createBiquadFilter();nf.type='bandpass';nf.Q.value=.7;nf.frequency.setValueAtTime(300,t);nf.frequency.exponentialRampToValueAtTime(1800,t+sec);const ng=ctx.createGain();ng.gain.value=.5;
  o1.connect(lp);o2.connect(lp);n.connect(nf);nf.connect(ng);ng.connect(lp);lp.connect(g);g.connect(out);o1.start(t);o2.start(t);n.start(t);eng={g,o1,o2,n}}
export function sfxThud(){if(!ok())return;const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(90,t);o.frequency.exponentialRampToValueAtTime(28,t+.5);g.gain.setValueAtTime(.9,t);g.gain.exponentialRampToValueAtTime(.001,t+.7);o.connect(g);g.connect(out);o.start(t);o.stop(t+.8)}

// воридшавӣ ба атмосфера: ғурриши шуои шуршуда + ларзиши паст (шиддат аз 0..1)
let re=null;
export function sfxReentry(k){if(!ctx||ctx.state!=='running')return;const t=ctx.currentTime;
  if(k>.03&&!re&&ok()){const n=noise(4);n.loop=true;const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.Q.value=.6;bp.frequency.value=500;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2400;const g=ctx.createGain();g.gain.value=.0001;
    const o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=38;const og=ctx.createGain();og.gain.value=.3;o.connect(og);og.connect(lp);n.connect(bp);bp.connect(lp);lp.connect(g);g.connect(out);n.start(t);o.start(t);re={g,bp,n,o,og}}
  if(!re)return;
  if(k<.02){const e=re;re=null;e.g.gain.cancelScheduledValues(t);e.g.gain.setTargetAtTime(0,t,.25);setTimeout(()=>{try{e.n.stop();e.o.stop()}catch(x){}},1500);return}
  re.g.gain.setTargetAtTime(Math.min(.8,.05+.9*Math.pow(k,1.1)),t,.2);re.bp.frequency.setTargetAtTime(350+900*k,t,.3);re.og.gain.setTargetAtTime(.1+.5*k,t,.3)}
