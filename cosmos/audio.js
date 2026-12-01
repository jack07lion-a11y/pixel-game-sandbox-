// Мусиқии фонӣ: ду <audio> бо кроссфейди 12 сония — гардиш (loop) бе «чок» (шов), садо паст ва ором
const KEY='cosmosMusic';const LV=[0,.25,.5,.8];
let mixG=null,mixV=1,base=1,swellT=-1,ctx=null,master=null,P=[],cur=0,started=false,crossing=false,lv=2,timer=0;
const X=12;
try{const s=localStorage.getItem(KEY);if(s!=null)lv=Math.max(0,Math.min(3,+s))}catch(e){}
export const musicLevel=()=>lv;
function make(){const a=new Audio((typeof window!=='undefined'&&window.COSMOS_MUSIC_URL)||'music.m4a');a.preload='auto';a.playsInline=true;a.setAttribute('playsinline','');
  const src=ctx.createMediaElementSource(a),g=ctx.createGain();g.gain.value=0;src.connect(g);g.connect(mixG||master);return{a,g}}
function ramp(g,to,sec){const t=ctx.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(to,t+sec)}
function tick(){const A=P[cur],B=P[1-cur];if(!A||!A.a.duration||crossing||A.a.paused)return;
  if(A.a.currentTime>A.a.duration-X){crossing=true;B.a.currentTime=0;B.a.play().catch(()=>{});ramp(A.g,0,X);ramp(B.g,1,X);
    setTimeout(()=>{A.a.pause();cur=1-cur;crossing=false},X*1000+200)}}
const say=m=>{try{const t=document.querySelector('#toast');t.style.background='rgba(190,60,60,.92)';t.textContent=m;t.classList.add('on');setTimeout(()=>t.classList.remove('on'),4000)}catch(e){}};
const REMOTE=()=>typeof window!=='undefined'&&window.COSMOS_MUSIC_REMOTE&&window.parent&&window.parent!==window;
const post=m=>{try{window.parent.postMessage({cosmosMusic:m},'*')}catch(e){}};
export function startMusic(){if(started)return;started=true;if(REMOTE()){post({cmd:'start',lv:LV[lv],mix:mixV});return}
  try{if(navigator.audioSession)navigator.audioSession.type='playback'; // iOS: бе назардошти тугмаи «хомӯш»
    const AC=window.AudioContext||window.webkitAudioContext;ctx=new AC();master=ctx.createGain();master.gain.value=LV[lv];master.connect(ctx.destination);mixG=ctx.createGain();mixG.gain.value=mixV;mixG.connect(master);
    P=[make(),make()];ctx.resume&&ctx.resume();P[0].a.play().then(()=>ramp(P[0].g,1,4)).catch(e=>{started=false;armMusic();say('Садо оғоз нашуд — боз як маротиба ламс кунед ('+(e&&e.name||'err')+')')});P[0].a.addEventListener('error',()=>say('Файли мусиқӣ боргирӣ нашуд'));timer=setInterval(tick,400);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ctx&&ctx.state!=='running')ctx.resume()})}catch(e){started=false}}
export function cycleMusic(){lv=(lv+1)%LV.length;try{localStorage.setItem(KEY,lv)}catch(e){}
  if(REMOTE()){post({cmd:'level',lv:LV[lv],mix:mixV});if(lv>0&&!started)startMusic();return lv}
  if(master){const t=ctx.currentTime;master.gain.cancelScheduledValues(t);master.gain.setValueAtTime(master.gain.value,t);master.gain.linearRampToValueAtTime(LV[lv],t+.4)}
  if(lv>0&&!started)startMusic();return lv}
// аввалин лams/калид → оғоз (iOS бе амали корбар садо намедиҳад)
export function armMusic(){if(REMOTE()&&lv>0){startMusic();return}
 const go=()=>{removeEventListener('pointerdown',go,true);removeEventListener('keydown',go,true);if(lv>0)startMusic()};addEventListener('pointerdown',go,true);addEventListener('keydown',go,true)}

// ---- динамикаи садо: пойгоҳ (мушоҳида 1, киштӣ паст) + «шӯриш» ҳангоми наздик шудан ба сайёра/ситора: ~12 с баланд, баъд оҳиста паст ----
const SW={up:2,hold:12,down:10,peak:1.7};
let gate=1,duck=1;
export function musicDuck(v){duck=v}
export function musicBase(v){base=v}
export function musicGate(g){gate=g}
export function musicSwell(){if(swellT<0||swellT>SW.up+SW.hold*.5)swellT=0}
export function musicTick(dt){let m=base;let pk0=0;
  if(swellT>=0){swellT+=dt;const t=swellT,pk=Math.max(base,SW.peak);
    if(t<SW.up)m=base+(pk-base)*(t/SW.up);else if(t<SW.up+SW.hold)m=pk;else if(t<SW.up+SW.hold+SW.down)m=pk+(base-pk)*((t-SW.up-SW.hold)/SW.down);else swellT=-1}
  m*=gate*duck;
  if(Math.abs(m-mixV)>.01){mixV=m;if(REMOTE()&&started)post({cmd:'level',lv:LV[lv],mix:m});if(mixG)mixG.gain.setTargetAtTime(m,ctx.currentTime,.25)}}
