// Назораткунандаи суръат: 60 FPS-ро нигоҳ медорад (ҳалли экранро худкор тағйир медиҳад).
// Мобилӣ: оғоз аз 1,5× (на 2,5×), ҳадди поён 0,9×; дар ҳолати «замин» (шейдерҳои вазнин) — ҳадди боло 1,25×.
const mobile=/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&innerWidth<1100);
export const PERF={mobile,pr:1,max:1,min:1,avg:16.7,low:0,high:0,cpu:0,calls:0,tris:0,surf:false,surfMax:1.25};
export function initPerf(renderer){const dpr=window.devicePixelRatio||1;PERF.max=Math.min(dpr,mobile?1.75:2);PERF.min=Math.min(dpr,mobile?.9:.9);PERF.pr=Math.min(PERF.max,mobile?1.5:1.5);PERF.surfMax=mobile?1.25:1.5;renderer.setPixelRatio(PERF.pr);return PERF}
let last=0,ema=16.7,cool=0;
export function perfTick(now,renderer,resize){if(last){const dt=now-last;if(dt<250){ema=ema*.9+dt*.1;PERF.avg=ema}}last=now;
  const cap=PERF.surf?Math.min(PERF.max,PERF.surfMax):PERF.max;
  if(PERF.pr>cap+.01){PERF.pr=cap;renderer.setPixelRatio(PERF.pr);resize();cool=20;return}       // ҳолати замин: фавран паст
  if(cool>0){cool--;return}
  if(ema>18.2){PERF.low++;PERF.high=0}else if(ema<14.8){PERF.high++;PERF.low=0}else{PERF.low=Math.max(0,PERF.low-1);PERF.high=0}
  if(PERF.low>12&&PERF.pr>PERF.min){PERF.pr=Math.max(PERF.min,PERF.pr*.86);renderer.setPixelRatio(PERF.pr);resize();PERF.low=0;cool=30}
  else if(PERF.high>400&&PERF.pr<cap){PERF.pr=Math.min(cap,PERF.pr*1.08);renderer.setPixelRatio(PERF.pr);resize();PERF.high=0;cool=120}}
