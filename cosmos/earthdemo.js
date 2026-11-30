// «Замин» студияси: ?earth — олам Заминро нишон медиҳад, тугма → киштӣ худкор сарнагун ба поён мефарояд,
// дар 100 км UI пайдо мешавад; тугма → нишастан → кайҳоннавард бар рӯи Замин қадам мезанад.
import {S,B,H} from './state.js';
import {Vector3 as V3,Quaternion as Q} from 'three';
import {F,toggleEva} from './flight.js';

export const earthMode=()=>/[?&]earth\b/.test(location.search)||(typeof window!=='undefined'&&window.COSMOS_MODE==='earth');
const T={
  dive:'⬇ Yerga sho\'ng\'ish',land:'👨‍🚀 Kosmonavt bo\'lib yerga tushish',back:'↺ Orbitaga qaytish',
  hintLook:'Yerni aylantiring · ikki barmoq bilan zoom · yaqinlashing',hintDive:'Kema avtomatik yerga qarab sho\'ng\'iyapti…',hintHold:'100 km balandlik. Pastga tushish uchun tugmani bosing',
  hintLand:'Atmosferaga kirilmoqda va qo\'nilmoqda…',hintWalk:'Kosmonavt yerda · WASD yoki joystik — yurish · Space — sakrash'};
const css=`#labels{display:none!important}
#edemo{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:30;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none}
#edemo button{pointer-events:auto;font:800 15px system-ui;color:#2a1300;background:linear-gradient(135deg,#ffd45c,#ff8a3d);border:1px solid rgba(255,255,255,.6);border-radius:99px;padding:13px 24px;box-shadow:0 0 22px rgba(255,160,60,.55);cursor:pointer}
#edemo button.sec{background:rgba(30,20,60,.7);color:#fff;font-size:13px;padding:9px 16px;box-shadow:none}
#edemo .h{font:600 12px system-ui;color:#fff;background:rgba(10,8,30,.6);padding:5px 12px;border-radius:99px;max-width:92vw;text-align:center}`;
export function initEarthDemo(){
  if(!earthMode())return;
  try{window.COSMOS.setLang('uz')}catch(e){}
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  const box=document.createElement('div');box.id='edemo';box.innerHTML='<div class="h" id="eh"></div><button id="eDive"></button><button id="eLand" style="display:none"></button><button id="eBack" class="sec" style="display:none"></button>';document.body.appendChild(box);
  const $=s=>box.querySelector(s),hint=m=>{$('#eh').textContent=m};
  $('#eDive').textContent=T.dive;$('#eLand').textContent=T.land;$('#eBack').textContent=T.back;
  let phase='look',tH=0,tW=0;
  const show=(a,b,c)=>{$('#eDive').style.display=a?'':'none';$('#eLand').style.display=b?'':'none';$('#eBack').style.display=c?'':'none'};
  const toLook=()=>{phase='look';window.COSMOS.setMode('look');window.COSMOS.focus('earth',true);S.dist=S.distGoal=B.earth.R*3.1;F.landedOnce=false;show(1,0,0);hint(T.hintLook)};
  hint(T.hintLook);
  {const w=setInterval(()=>{if(window.COSMOS&&COSMOS.earth&&COSMOS.earth.ready&&S.mode==='look'){clearInterval(w);COSMOS.focus('earth',true);S.dist=S.distGoal=B.earth.R*3.1}},300)}
  const startAt=()=>{ // нуқтаи оғоз: болои Тоҷикистон, 1200 км
    const m=B.earth,a=40.1*Math.PI/180,b=68.7*Math.PI/180,q=m.spinG.getWorldQuaternion(new Q()),
      v=new V3(Math.cos(a)*Math.sin(b),Math.sin(a),Math.cos(a)*Math.cos(b)).applyQuaternion(q);
    H.pos.copy(m.pos).addScaledVector(v,m.R+1200e3*1e-6);
    const to=m.pos.clone().sub(H.pos).normalize();H.yaw=Math.atan2(-to.x,-to.z);H.pitch=Math.asin(to.y);F.vel.set(0,0,0);F.landedOnce=true;F.thr=.55};
  $('#eDive').onclick=()=>{window.COSMOS.setMode('fly');phase='dive';show(0,0,0);hint(T.hintDive);
    setTimeout(()=>{startAt();clearInterval(tH);tH=setInterval(()=>{
      const km=F.alt*1000;
      if(phase==='dive'&&km<=100){phase='hold';F.thr=0;hint(T.hintHold);setTimeout(()=>{if(phase==='hold')show(0,1,1)},1200)}
      if(phase==='dive'&&F.thr<.5)F.thr=.55;
      if(phase==='land'){if(F.landed&&!F.cine){phase='walk';hint(T.hintWalk);setTimeout(()=>{if(F.form==='ship')toggleEva();show(0,0,1)},1400)}}
    },120)},900)};
  $('#eLand').onclick=()=>{phase='land';show(0,0,0);hint(T.hintLand);F.landReq=true;F.thr=.5};
  $('#eBack').onclick=toLook;
  window.__edemo={get phase(){return phase}};
}
