// Замини зинда: нишастан дар назди қабила, баромадан, суратҳо. node tests/cosmos_life.js <lat> <lon> <outDir> [civYears] [localHour]
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const root=path.resolve(__dirname,'..');
const [la,lo,out,civ,lh]=[+(process.argv[2]||39.707),+(process.argv[3]||66.903),process.argv[4]||'/tmp',process.argv[5]||'',+(process.argv[6]||10.5)];
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg'};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const cx=await b.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true}),pg=await cx.newPage();
  const errs=[];pg.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n').slice(1,3).join('|')));pg.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text().slice(0,300))});
  await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?'cosmos.html':u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:MIME[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
  await pg.goto('http://cosmos.local/'+(civ?'?civ='+civ:''));await pg.evaluate(v=>{window.__VD=v},process.env.VD||'14');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:60000});
  const ev=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms),shot=async n=>{await pg.screenshot({path:path.join(out,`life_${n}.png`)});console.log('shot',n)};
  await pg.waitForFunction(()=>COSMOS.earth&&COSMOS.earth.ready,null,{timeout:90000});
  // вақти маҳаллӣ → S.t
  await ev(([lo,lh])=>{const d=new Date(),utc=d.getUTCHours()+d.getUTCMinutes()/60,want=((lh-lo/15)%24+24)%24;let dh=want-utc;dh=((dh%24)+24)%24;COSMOS.S.t+=dh*3600},[lo,lh]);
  await ev(()=>{COSMOS.focus('earth',true)});await W(500);await ev(()=>COSMOS.setMode('fly'));await pg.waitForFunction(()=>COSMOS.flight.V.ready,null,{timeout:60000});await W(2000);
  await ev(([la,lo])=>{const m=COSMOS.B.earth,H=COSMOS.H;const a=la*Math.PI/180,b=lo*Math.PI/180,v=H.pos.clone().set(Math.cos(a)*Math.sin(b),Math.sin(a),Math.cos(a)*Math.cos(b)).multiplyScalar(1.00012);H.pos.copy(m.spinG.localToWorld(v));const to=m.pos.clone().sub(H.pos).normalize();H.yaw=Math.atan2(-to.x,-to.z);H.pitch=Math.asin(to.y);COSMOS.flight.F.vel.set(0,0,0);COSMOS.flight.F.thr=.8},[la,lo]);
  for(let i=0;i<70;i++){await W(1200);const f=await ev(()=>{const F=COSMOS.flight.F;return JSON.stringify({landed:F.landed&&F.landed.id,alt:Math.round(F.dN*1e6),kms:+F.speedKms.toFixed(4),form:F.form,thr:F.thr,galt:Math.round(F.alt*1e6),geoH:Math.round(F.geoH||0),cine:F.cine&&F.cine.k,can:F.canLand,lo:F.landedOnce,v:Math.round(F.vel.length()*1e6)})});if(i%4==0)console.log(f);if(i>3)await ev(()=>{const F=COSMOS.flight.F,H=COSMOS.H,m=COSMOS.B.earth;F.thr=0;if(!F.cine&&F.alt*1e6>27){const up=H.pos.clone().sub(m.pos).normalize();H.pos.addScaledVector(up,-Math.min(40,Math.max(4,F.alt*1e6*.3))*1e-6)}COSMOS.flight.askLand()});if(f.includes('"landed":"earth"'))break}
  await W(1500);await shot('ship');
  await ev(()=>COSMOS.flight.toggleEva());await W(2500);console.log('form',await ev(()=>COSMOS.flight.F.form+' h='+(COSMOS.LIFE&&COSMOS.LIFE.on)));
  const info=()=>ev(()=>{const P=COSMOS.PERF;return JSON.stringify({js:+P.js.toFixed(1),cpu:+P.cpu.toFixed(1),calls:P.calls,ktri:(P.tris/1000)|0,fps:Math.round(COSMOS.fps),pill:(document.querySelector('#lifePill')||{}).textContent})});
  console.log('eva',await info());
  if(process.env.SPAWN){for(const it of process.env.SPAWN.split(',')){const[k,d,a]=it.split(':');console.log('spawn',k,await ev(([k,d,a])=>COSMOS.LIFE.dbgSpawn(k,+d,+a),[k,d,a]))}await W(1500)}
  // ба сӯи деҳа рафтан
  await ev(()=>{const vg=COSMOS.LIFE.dbgVillageHero();if(!vg)return;const F=COSMOS.flight.F,m=COSMOS.B.earth,up=F.eva.p.clone().sub(m.pos).normalize(),v=vg.clone().normalize(),hd=v.sub(up.clone().multiplyScalar(v.dot(up))).normalize();F.eva.hd.copy(hd);F.eva.face.copy(hd);COSMOS.H.yaw=Math.atan2(-hd.x,-hd.z);const vd=vg.length();F.eva.p.addScaledVector(hd,Math.max(0,vd-(+window.__VD||14))*1e-6);F.eva.p.addScaledVector(up,3e-6);COSMOS.keys.w=1});await W(+(process.env.WALK||3500));await ev(()=>{COSMOS.keys.w=0});await W(800);await shot('walk');
  for(let k=0;k<4;k++){await ev(k=>{COSMOS.H.pitch=.05;COSMOS.H.yaw+=k?1.57:0},k);await W(1800);await shot('v'+k)}
  await ev(()=>document.querySelector('#lifePill').click());await W(900);await shot('panel');
  console.log('dbg',await ev(()=>JSON.stringify(COSMOS.LIFE.dbg())));
  console.log('agents',await ev(()=>JSON.stringify(Object.entries(COSMOS.LIFE?COSMOS.LIFE.near:{}))));
  console.log('fps',await info(),'errors',JSON.stringify(errs.slice(0,8)));await b.close()})();
