// Назораткунандаи суръат: 60 FPS-ро нигоҳ медорад (ҳалли экранро худкор тағйир медиҳад)
const mobile=/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&innerWidth<1100);
export const PERF={mobile,pr:1,max:1,min:1,avg:16.7,low:0,high:0,cpu:0,calls:0,tris:0};
export function initPerf(renderer){const dpr=window.devicePixelRatio||1;PERF.max=Math.min(dpr,3);PERF.min=Math.min(dpr,mobile?1.4:1);PERF.pr=Math.min(PERF.max,mobile?2.5:2);renderer.setPixelRatio(PERF.pr);return PERF}
let last=0,ema=16.7,cool=0;
export function perfTick(now,renderer,resize){if(last){const dt=now-last;if(dt<250){ema=ema*.92+dt*.08;PERF.avg=ema}}last=now;if(cool>0){cool--;return}
  if(ema>19.5){PERF.low++;PERF.high=0}else if(ema<15.2){PERF.high++;PERF.low=0}else{PERF.low=Math.max(0,PERF.low-1);PERF.high=0}
  if(PERF.low>25&&PERF.pr>PERF.min){PERF.pr=Math.max(PERF.min,PERF.pr*.88);renderer.setPixelRatio(PERF.pr);resize();PERF.low=0;cool=45}
  else if(PERF.high>240&&PERF.pr<PERF.max){PERF.pr=Math.min(PERF.max,PERF.pr*1.1);renderer.setPixelRatio(PERF.pr);resize();PERF.high=0;cool=90}}
