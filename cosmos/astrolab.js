// Лабораторияи анимацияи кайҳоннавард (ТАНҲО барои таҳиягар): кушодан — `?lab` дар URL ё localStorage.cosmosLab=1. Дар бозии оддӣ нест.
import * as THREE from 'three';
import * as fl from './flight.js';
import {STATES,POSES,SEQS} from './astronaut.js';
const V=fl.V;
export const labOn=()=>{try{return /[?&]lab\b/.test(location.search)||localStorage.getItem('cosmosLab')==='1'}catch(e){return false}};
export function initLab(){if(document.getElementById('lab'))return;
  const css=document.createElement('style');css.textContent=`#lab{position:fixed;left:6px;top:60px;z-index:50;width:250px;max-height:calc(100vh - 80px);overflow:auto;background:rgba(8,6,24,.92);color:#e9e4ff;font:11px system-ui;border:1px solid #6a5cff;border-radius:10px;padding:6px;touch-action:pan-y;user-select:none}
#lab h4{margin:6px 0 3px;font-size:11px;color:#ffcf4a}#lab button{font:inherit;color:#fff;background:#2a2060;border:1px solid #5a4cc0;border-radius:6px;padding:3px 6px;margin:1px;cursor:pointer}#lab button.on{background:#ff8a3d;color:#200}
#lab label{display:flex;align-items:center;gap:6px;margin:2px 0}#lab input[type=range]{flex:1}#lab .bones{font:10px ui-monospace,monospace;white-space:pre;color:#a9a0d8;max-height:140px;overflow:auto}#lab .x{float:right}`;document.head.appendChild(css);
  const el=document.createElement('div');el.id='lab';document.body.appendChild(el);
  const L=V.lab;L.p=L.p||{};let helper=null,cur=null;
  const grp={'Клип (худи модел)':['idle','float','wave','moon_walk'],'Ҳаракат':['gait','air','land','swim','swim_u','jet'],'Вазъият':['crouch','kneel','sit_ground','sit_seat','lie','rest','balance','tired'],'Ҳамкорӣ':['reach','pick_up','carry','press_button','push','pull','open_door','climb_a','climb_b','vault','enter_ship'],'Афтидан/ҷароҳат':['stumble','fall_f','fall_b','fall_s','hit','weak','collapse_a','unconscious','dead'],'Пайдарпай':Object.keys(SEQS)};
  const render=()=>{const ctl=V.ctl;if(!ctl){el.textContent='…';return}
    let h='<b>🧪 Лаб</b> <button class="x" id="lx">✕</button><h4>Ҳолат ('+(L.state||'худкор')+')</h4><button id="lauto" class="'+(L.state?'':'on')+'">худкор</button>';
    for(const g in grp){h+='<h4>'+g+'</h4>';for(const s of grp[g])h+=`<button data-s="${s}" class="${L.state===s?'on':''}">${s}</button>`}
    h+=`<h4>Пахш</h4><button id="lpause">${ctl.paused?'▶ давом':'⏸ таваққуф'}</button><label>тезӣ <input id="lspd" type="range" min=".1" max="2.5" step=".05" value="${ctl.timeScale}"><span>${ctl.timeScale}</span></label><label><input id="lloop" type="checkbox" ${L.loop?'checked':''}> такрор (пайдарпай)</label>
<h4>Ҷаҳон</h4><label>гравитатсия <select id="lg"><option value="">аз сайёра</option><option>9.8</option><option>3.7</option><option>1.6</option><option>0</option></select></label>
<label>хастагӣ <input id="lfat" type="range" min="0" max="1" step=".05" value="${L.fatigue||0}"></label><label>нишаст <input id="lcr" type="range" min="0" max="1" step=".05" value="${L.crouch||0}"></label>
<label><input id="lcar" type="checkbox" ${L.carry?'checked':''}> боргирӣ</label>
<h4>Озмоиш</h4><button data-m="walk">пиёда</button><button data-m="run">давидан</button><button data-m="jump">ҷаҳиш</button><button data-m="swim">шино</button><button data-m="zg">беваздӣ</button><button data-m="jet">ҷетпак</button><button data-m="stop">⟲ тоза</button>
<h4>Гузариш A→B</h4><select id="ta">${STATES.map(s=>`<option>${s}</option>`).join('')}</select> → <select id="tb">${STATES.map(s=>`<option>${s}</option>`).join('')}</select> <button id="tgo">иҷро</button>
<h4>Скелет</h4><label><input id="lsk" type="checkbox" ${helper?'checked':''}> SkeletonHelper</label><details><summary>Устухонҳо (${ctl.rig.order.length})</summary><div class="bones">${ctl.rig.order.map(I=>'  '.repeat(I.depth)+I.name).join('\n')}</div></details>
<details><summary>Клипҳо</summary><div class="bones">${Object.entries(ctl.acts).map(([n,a])=>n+' '+a.getClip().duration.toFixed(2)+'s '+a.getClip().tracks.length+' tracks').join('\n')}</div></details>`;
    el.innerHTML=h;
    el.querySelector('#lx').onclick=()=>{el.remove()};
    el.querySelector('#lauto').onclick=()=>{L.state=null;L.p={};render()};
    el.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{L.state=b.dataset.s;ctl.paused=false;ctl.t=0;ctl.seqDone=false;render()});
    el.querySelector('#lpause').onclick=()=>{ctl.paused=!ctl.paused;render()};
    el.querySelector('#lspd').oninput=e=>{ctl.timeScale=+e.target.value;e.target.nextSibling.textContent=ctl.timeScale};
    el.querySelector('#lloop').onchange=e=>{L.loop=e.target.checked};
    el.querySelector('#lg').onchange=e=>{L.p.g=e.target.value===''?undefined:+e.target.value;if(L.p.g===undefined)delete L.p.g};
    el.querySelector('#lfat').oninput=e=>{L.fatigue=+e.target.value;ctl.fatigue=L.fatigue};el.querySelector('#lcr').oninput=e=>{L.crouch=+e.target.value};
    el.querySelector('#lcar').onchange=e=>{L.carry=e.target.checked};
    el.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{const m=b.dataset.m;L.state=null;
      if(m==='stop'){L.p={};}
      else if(m==='walk')L.p={vf:2.1,vl:0,grounded:true,mode:'ground'};else if(m==='run')L.p={vf:5.4,vl:0,grounded:true,mode:'ground'};
      else if(m==='jump')L.p={vf:0,vl:0,grounded:false,vy:3,mode:'ground'};else if(m==='swim')L.p={mode:'swim',vf:1.2,vl:0,grounded:true};
      else if(m==='zg')L.p={mode:'zg',vf:0,vl:0,thrust:0,g:0};else if(m==='jet')L.p={mode:'zg',vf:6,vl:0,thrust:1,g:0};
      render()});
    el.querySelector('#tgo').onclick=()=>{const a=el.querySelector('#ta').value,b2=el.querySelector('#tb').value;L.state=a;ctl.paused=false;setTimeout(()=>{L.state=b2;ctl.paused=false;ctl.t=0;render()},1500);render()};
    el.querySelector('#lsk').onchange=e=>{if(e.target.checked){const root=V.astroModel.userData.skel.bones[0];helper=new THREE.SkeletonHelper(root.parent||root);helper.material.depthTest=false;helper.material.linewidth=2;V.astro.add(helper)}else if(helper){helper.removeFromParent();helper=null}}};
  render();
  // такрори пайдарпайҳо
  setInterval(()=>{const c=V.ctl;if(c&&L.loop&&L.state&&SEQS[L.state]&&c.seqDone){c.t=0;c.seqDone=false}},200);
  window.__lab={V,L};}
