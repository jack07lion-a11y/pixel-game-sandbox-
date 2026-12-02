// Санҷиши анимацияҳои кайҳоннавард: node tests/cosmos_astro.js <outDir> [state,state,...]  (DIST=1 → dist/)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=process.env.DIST?path.resolve(__dirname,'..','dist'):path.resolve(__dirname,'..');const out=process.argv[2]||'/tmp';const only=process.argv[3]?process.argv[3].split('|'):null;
const MIME={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary'};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await(await b.newContext({viewport:{width:640,height:400},hasTouch:true})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?(process.env.DIST?'index.html':'cosmos.html'):u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:MIME[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
 await pg.goto('http://cosmos.local/');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:60000});
 await pg.waitForFunction(()=>COSMOS.earth&&COSMOS.earth.ready,null,{timeout:90000}).catch(()=>{});await pg.evaluate(()=>COSMOS.focus('earth',true));await pg.waitForTimeout(600);
 await pg.evaluate(()=>COSMOS.setMode('fly'));await pg.waitForFunction(()=>document.querySelector('#spv'));await pg.waitForTimeout(4000);
 await pg.evaluate(()=>{const m=COSMOS.B.earth,H=COSMOS.H,F=COSMOS.flight.F;F.landedOnce=true;const a=43*Math.PI/180,b=103*Math.PI/180;const v=H.pos.clone().set(Math.cos(a)*Math.sin(b),Math.sin(a),Math.cos(a)*Math.cos(b)).multiplyScalar(1+1/6371);H.pos.copy(m.spinG.localToWorld(v));const to=m.pos.clone().sub(H.pos).normalize();H.yaw=Math.atan2(-to.x,-to.z);H.pitch=Math.asin(to.y);F.vel.set(0,0,0);F.thr=0;F.landed=m});
 await pg.waitForTimeout(3000);await pg.evaluate(()=>COSMOS.flight.loadAstro());await pg.waitForFunction(()=>COSMOS.flight.V.ctl,null,{timeout:90000});await pg.evaluate(()=>COSMOS.flight.toggleEva());await pg.waitForTimeout(3500);
 await pg.evaluate(()=>{document.body.classList.add('shot');COSMOS.flight.F.camR=4.2;COSMOS.H.pitch=.12;COSMOS.H.yaw+=Math.PI/2});await pg.waitForTimeout(1500);
 const states=only||await pg.evaluate(()=>window.__astroStates||[]);
 const list=only||(await pg.evaluate(()=>COSMOS.flight.V.ctl&&Object.keys(COSMOS.flight.V.ctl.acts))).concat(['air','land','swim','jet','crouch','kneel','sit_ground','lie','reach','pick_up','carry','push','climb_a','stumble','fall_f','fall_b','fall_s','hit','weak','collapse_a','unconscious','tired','gait']);
 console.log('clips',await pg.evaluate(()=>Object.keys(COSMOS.flight.V.ctl.acts)));
 let i=0;for(const s of list){if(s==='flip'){await pg.evaluate(()=>{COSMOS.H.yaw+=Math.PI});await pg.waitForTimeout(900);continue}
 if(s.startsWith('p:')){await pg.evaluate(s=>{const L=COSMOS.flight.V.lab;L.state=null;L.p=JSON.parse(s.slice(2));COSMOS.keys.w=0},s);await pg.waitForTimeout(800);for(let j=0;j<5;j++){await pg.waitForTimeout(260);await pg.screenshot({clip:{x:170,y:30,width:300,height:340},path:`${out}/ast_${String(i++).padStart(2,'0')}_${s.slice(2,18).replace(/[^a-z0-9]/gi,'_')}.png`})}continue}
 await pg.evaluate(s=>{const L=COSMOS.flight.V.lab;L.state=s==='gait'?null:s;if(s==='gait'){COSMOS.keys.w=1}else COSMOS.keys.w=0;if(s==='air'||s==='land'||s==='swim')L.state=s},s);await pg.waitForTimeout(s==='gait'?2500:1400);await pg.screenshot({clip:{x:170,y:30,width:300,height:340},path:`${out}/ast_${String(i++).padStart(2,'0')}_${s}.png`})}
 await pg.evaluate(()=>{COSMOS.keys.w=0});console.log('errors',errs.slice(0,6));await b.close()})();
