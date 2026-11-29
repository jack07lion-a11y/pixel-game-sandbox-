// Мусиқии фонӣ: ду <audio> бо кроссфейди 12 сония — гардиш (loop) бе «чок» (шов), садо паст ва ором
const KEY='cosmosMusic';const LV=[0,.16,.3,.5];
let ctx=null,master=null,P=[],cur=0,started=false,crossing=false,lv=2,timer=0;
const X=12;
try{const s=localStorage.getItem(KEY);if(s!=null)lv=Math.max(0,Math.min(3,+s))}catch(e){}
export const musicLevel=()=>lv;
function make(){const a=new Audio((typeof window!=='undefined'&&window.COSMOS_MUSIC_URL)||'music.m4a');a.preload='auto';a.playsInline=true;a.setAttribute('playsinline','');
  const src=ctx.createMediaElementSource(a),g=ctx.createGain();g.gain.value=0;src.connect(g);g.connect(master);return{a,g}}
function ramp(g,to,sec){const t=ctx.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(to,t+sec)}
function tick(){const A=P[cur],B=P[1-cur];if(!A||!A.a.duration||crossing||A.a.paused)return;
  if(A.a.currentTime>A.a.duration-X){crossing=true;B.a.currentTime=0;B.a.play().catch(()=>{});ramp(A.g,0,X);ramp(B.g,1,X);
    setTimeout(()=>{A.a.pause();cur=1-cur;crossing=false},X*1000+200)}}
const say=m=>{try{const t=document.querySelector('#toast');t.style.background='rgba(190,60,60,.92)';t.textContent=m;t.classList.add('on');setTimeout(()=>t.classList.remove('on'),4000)}catch(e){}};
export function startMusic(){if(started)return;started=true;
  try{if(navigator.audioSession)navigator.audioSession.type='playback'; // iOS: бе назардошти тугмаи «хомӯш»
    const AC=window.AudioContext||window.webkitAudioContext;ctx=new AC();master=ctx.createGain();master.gain.value=LV[lv];master.connect(ctx.destination);
    P=[make(),make()];ctx.resume&&ctx.resume();P[0].a.play().then(()=>ramp(P[0].g,1,4)).catch(e=>{started=false;armMusic();say('Садо оғоз нашуд — боз як маротиба ламс кунед ('+(e&&e.name||'err')+')')});P[0].a.addEventListener('error',()=>say('Файли мусиқӣ боргирӣ нашуд'));timer=setInterval(tick,400);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ctx&&ctx.state!=='running')ctx.resume()})}catch(e){started=false}}
export function cycleMusic(){lv=(lv+1)%LV.length;try{localStorage.setItem(KEY,lv)}catch(e){}
  if(master){const t=ctx.currentTime;master.gain.cancelScheduledValues(t);master.gain.setValueAtTime(master.gain.value,t);master.gain.linearRampToValueAtTime(LV[lv],t+.4)}
  if(lv>0&&!started)startMusic();return lv}
// аввалин лams/калид → оғоз (iOS бе амали корбар садо намедиҳад)
export function armMusic(){const go=()=>{removeEventListener('pointerdown',go,true);removeEventListener('keydown',go,true);if(lv>0)startMusic()};addEventListener('pointerdown',go,true);addEventListener('keydown',go,true)}
