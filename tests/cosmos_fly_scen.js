module.exports=async(pg,shot,ev,scen)=>{
  const W=ms=>pg.waitForTimeout(ms),F=()=>ev(()=>{const F=COSMOS.flight.F;return JSON.stringify({form:F.form,thr:+F.thr.toFixed(2),altKm:+(F.alt*1000).toFixed(3),near:F.nearest&&F.nearest.id,landed:F.landed&&F.landed.id,gnd:F.eva.gnd&&F.eva.gnd.id,kms:+F.speedKms.toFixed(3),warp:F.warp&&F.warp.ph,wp:F.wp})});
  await pg.waitForFunction(()=>COSMOS.earth&&COSMOS.earth.ready,null,{timeout:90000}).catch(()=>console.log('EARTH NOT READY'));
  const FOC=scen.startsWith('sun')?'sun':'earth';await ev(f=>{COSMOS.focus(f,true)},FOC);await W(600);
  await ev(()=>COSMOS.setMode('fly'));await pg.waitForFunction(()=>document.querySelector('#spv'));await W(5000);
  await shot('s0');
  const parts=scen.startsWith('land:')?scen.slice(5).split(':'):['moon'],BODY=parts[0],LL=parts.length>2?[+parts[1],+parts[2]]:null;
  if(scen==='land'||scen.startsWith('land:')){ // ба Моҳ нишастан
    await ev(([b,ll])=>{window.__LL=ll;window.__B=b;COSMOS.flight.setWaypoint(b)},[BODY,LL]);
    await ev(()=>{const B=COSMOS.B,H=COSMOS.H,m=B[window.__B];const sd=COSMOS.B.sun.pos.clone().sub(m.pos).normalize();H.pos.copy(m.pos).addScaledVector(sd,m.R*1.6);if(window.__LL){const [la,lo]=window.__LL.map(x=>x*Math.PI/180),v=H.pos.clone().set(Math.cos(la)*Math.sin(lo),Math.sin(la),Math.cos(la)*Math.cos(lo)).multiplyScalar(1.0006);H.pos.copy(m.spinG.localToWorld(v))}{const to=m.pos.clone().sub(H.pos).normalize();H.yaw=Math.atan2(-to.x,-to.z);H.pitch=Math.asin(to.y)}COSMOS.flight.F.thr=.8;COSMOS.flight.F.vel.set(0,0,0)});
    for(let i=0;i<24;i++){await W(1500);const f=await F();console.log(f,await ev(()=>{const m=COSMOS.B[window.__B],H=COSMOS.H,F=COSMOS.flight.F;return 'altM='+((H.pos.distanceTo(m.pos)-m.R)*1e6).toFixed(2)+' R='+m.R+' velM/s='+(F.vel.length()*1e6).toFixed(2)}));if(f.includes('"landed":"'+BODY+'"'))break}
    await W(1500);console.log('sky',JSON.stringify(await ev(()=>COSMOS.flight.dbgSky())));await shot('landed');if(process.env.SKYDBG){await ev(()=>{const s=COSMOS.flight.skyScene.children[0];s.material.fragmentShader='void main(){gl_FragColor=vec4(1.,0.,0.,1.);}';s.material.needsUpdate=true});await W(800);await shot('skydbg')}
    console.log('geo',await ev(()=>document.querySelector('#geo').textContent+' | utc '+new Date(COSMOS.S.t*1000+Date.now()).toISOString()));console.log('pre-eva',await F());await ev(()=>COSMOS.flight.toggleEva());for(let i=0;i<4;i++){await W(700);console.log('eva',await F(),await ev(()=>{const F=COSMOS.flight.F,m=COSMOS.B[window.__B];return 'dEva(km)='+(F.eva.p.distanceTo(m.pos)-m.R).toFixed(4)+' dShip='+(COSMOS.H.pos.distanceTo(m.pos)-m.R).toFixed(4)+' vu='+F.eva.vu+' grounded='+F.eva.grounded}))}await shot('eva0');
    await ev(()=>{COSMOS.keys.w=1});await W(3000);await shot('eva1');await ev(()=>{COSMOS.keys.w=0;COSMOS.keys[' ']=1});await W(500);await shot('eva2');await ev(()=>{COSMOS.keys[' ']=0});
    console.log(await F());
    await ev(()=>COSMOS.flight.toggleEva());await W(800);console.log('board',await F());
    await ev(()=>{COSMOS.flight.F.thr=.3});await W(4000);console.log('takeoff',await F());await shot('takeoff');
    console.log('perf',await ev(()=>JSON.stringify({js:COSMOS.PERF.js,cpu:COSMOS.PERF.cpu,calls:COSMOS.PERF.calls,tri:COSMOS.PERF.tris})));
  }
  if(scen==='sun'){await ev(()=>{const s=COSMOS.B.sun,H=COSMOS.H,F=COSMOS.flight.F;H.pos.copy(s.pos).add({x:s.R*1.25,y:s.R*.3,z:s.R*1.1});const to=s.pos.clone().sub(H.pos).normalize();H.yaw=Math.atan2(-to.x,-to.z);H.pitch=Math.asin(to.y);F.vel.set(0,0,0)});await W(2500);await shot('sunclose')}
  if(scen.startsWith('ter:')){const [la,lo]=scen.slice(4).split(':').map(Number);await ev(([la,lo])=>{const m=COSMOS.B.earth,H=COSMOS.H;COSMOS.flight.setWaypoint('earth');const a=la*Math.PI/180,b=lo*Math.PI/180,v=H.pos.clone().set(Math.cos(a)*Math.sin(b),Math.sin(a),Math.cos(a)*Math.cos(b)).multiplyScalar(1.0006);H.pos.copy(m.spinG.localToWorld(v));const to=m.pos.clone().sub(H.pos).normalize();H.yaw=Math.atan2(-to.x,-to.z);H.pitch=Math.asin(to.y);COSMOS.flight.F.vel.set(0,0,0);COSMOS.flight.F.thr=.8},[la,lo]);
    for(let i=0;i<20;i++){await W(1500);const f=await F();if(f.includes('"landed":"earth"'))break}
    await W(1200);await ev(()=>COSMOS.flight.toggleEva());await W(1800);await ev(()=>{COSMOS.H.pitch=.12});await W(500);await shot('ter_'+la+'_'+lo);console.log('geo',await ev(()=>document.querySelector('#geo').textContent));console.log('sum',await ev(()=>{const r={};const cnt=(sc,name)=>{let s=0,n=0;sc.traverse(o=>{if((o.isMesh)&&o.visible){let p=o.parent,vis=true;while(p){if(!p.visible){vis=false;break}p=p.parent}if(!vis)return;const g=o.geometry;s+=(o.isInstancedMesh?o.count:1)*(g.index?g.index.count/3:g.attributes.position.count/3);n++}});r[name]=[Math.round(s),n]};cnt(COSMOS.scene,'near');cnt(COSMOS.flight.heroScene,'hero');cnt(COSMOS.farScene,'far');return JSON.stringify(r)}));console.log('inst',await ev(()=>{const o=[];COSMOS.scene.traverse(m=>{if(m.isInstancedMesh)o.push([m.count,m.visible,m.parent&&m.parent.type,m.geometry.attributes.position.count/3])});return JSON.stringify(o)}));console.log('byid',await ev(()=>JSON.stringify(COSMOS.list.filter(o=>o.mesh&&o.anchor.visible).map(o=>[o.id,Math.round(o.mesh.geometry.attributes.position.count/3),o.mesh.visible,o.ol&&o.ol.visible]).sort((a,b)=>b[1]-a[1]).slice(0,8))));console.log('top',await ev(()=>{const out=[];const cnt=(sc,name)=>sc.traverseVisible(o=>{if((o.isMesh||o.isPoints)&&o.visible){let p=o.parent,vis=true;while(p){if(!p.visible){vis=false;break}p=p.parent}if(!vis)return;const g=o.geometry;const n=o.isInstancedMesh?(g.index?g.index.count/3:g.attributes.position.count/3)*o.count:(g.index?g.index.count/3:g.attributes.position.count/3);out.push([name+':'+(o.name||o.type),Math.round(n)])}});cnt(COSMOS.scene,'near');cnt(COSMOS.flight.heroScene,'hero');cnt(COSMOS.farScene,'far');out.sort((a,b)=>b[1]-a[1]);return JSON.stringify(out.slice(0,10))}));console.log('perf',await ev(()=>JSON.stringify({js:+COSMOS.PERF.js.toFixed(1),cpu:+COSMOS.PERF.cpu.toFixed(1),calls:COSMOS.PERF.calls,tri:COSMOS.PERF.tris|0})))}
  if(scen==='ap'){ // Замин: харита → автопилот → нишастани кино → парвоз
    await ev(()=>{const m=COSMOS.B.earth,H=COSMOS.H,F=COSMOS.flight.F;F.landedOnce=true;const v=H.pos.clone().set(Math.cos(0.6)*Math.sin(1.2),Math.sin(0.6),Math.cos(0.6)*Math.cos(1.2)).multiplyScalar(1+300/6371);H.pos.copy(m.spinG.localToWorld(v));const to=m.pos.clone().sub(H.pos).normalize();H.yaw=Math.atan2(-to.x,-to.z);H.pitch=Math.asin(to.y);F.vel.set(0,0,0);F.thr=0});
    await W(2500);console.log('start',await F());
    console.log('ap',await ev(()=>COSMOS.flight.startAP(40,70)));
    for(let i=0;i<90;i++){await W(1500);const s=await ev(()=>{const F=COSMOS.flight.F;return JSON.stringify({ap:!!F.ap,cine:F.cine&&F.cine.k,t:F.cine&&+F.cine.t.toFixed(1),landed:F.landed&&F.landed.id,alt:Math.round(F.alt*1e6),kms:+F.speedKms.toFixed(2),heat:+F.heat.toFixed(2),dcine:document.body.dataset.cine,dbg:F.ap&&F.ap.dbg})});if(i%6===0)console.log(s);if(i===3)await shot('ap_mid');
      const o=JSON.parse(s);if(o.cine==='land'&&o.t>2&&!globalThis.__s1){globalThis.__s1=1;await shot('cine_a')}if(o.cine==='land'&&o.t>4.5&&!globalThis.__s2){globalThis.__s2=1;await shot('cine_b')}if(o.landed){break}}
    await W(2500);await shot('landed2');console.log('landed',await F());
    await ev(()=>COSMOS.flight.startTake());
    for(let i=0;i<14;i++){await W(1000);const s=await ev(()=>{const F=COSMOS.flight.F;return JSON.stringify({cine:F.cine&&F.cine.k,t:F.cine&&+F.cine.t.toFixed(1),landed:F.landed&&F.landed.id,alt:Math.round(F.alt*1e6)})});console.log(s);if(i===3)await shot('take_a');if(!JSON.parse(s).cine&&i>2)break}
    await W(2000);await shot('hover');console.log('after take',await F(),await ev(()=>JSON.stringify({canLand:COSMOS.flight.F.canLand,cine:document.body.dataset.cine})));
  }
  if(scen.startsWith('to:')){const T=scen.slice(3);await ev(id=>COSMOS.flight.setWaypoint(id),T);await ev(()=>COSMOS.flight.startWarp());
    for(let i=0;i<22;i++){await W(1000);const f=await F();if(i%4===3)console.log(f);if(f.includes('"warp":null'))break}
    await W(2500);await shot('arr');
    const st=()=>ev(()=>{const F=COSMOS.flight.F,V=COSMOS.flight.V,H=COSMOS.H,c=COSMOS.camera;return JSON.stringify({ship:V.ship.position.toArray().map(x=>+x.toFixed(1)),vis:V.ship.visible,camq:c.quaternion.toArray().map(x=>+x.toFixed(3)),yaw:+H.yaw.toFixed(3),hi:H.pos.toArray().map(x=>+x.toExponential(3))})});
    console.log('state0',await st());
    for(let k=0;k<4;k++){await ev(()=>{COSMOS.H.yaw+=0.05});await W(300);console.log('turn',k,await st())}
    await ev(()=>{COSMOS.flight.F.thr=.3});await W(2500);console.log('thr.3',await F(),await st())}
  if(scen==='warp'){
    await ev(()=>COSMOS.flight.setWaypoint('mars'));await W(500);await shot('wp');
    await ev(()=>COSMOS.flight.startWarp());
    for(let i=0;i<14;i++){await W(1000);console.log(await F());if(i===2)await shot('charge');if(i===4)await shot('jump');if(i===8)await shot('arrive1');}
    await W(3000);await shot('arrive2');console.log(await F());
  }
};
