// Телепорт: рӯ ба нишон → заряд → кӯчак шуда рафтан → омадан бо суръат ва оҳиста истодан. node tests/cosmos_warp.js [outDir] (DIST=1 → dist/)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=process.env.DIST?path.resolve(__dirname,'..','dist'):path.resolve(__dirname,'..');const out=process.argv[2]||'/tmp';
const MIME={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary'};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await(await b.newContext({viewport:{width:844,height:390},hasTouch:true})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?(process.env.DIST?'index.html':'cosmos.html'):u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:MIME[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
 await pg.goto('http://cosmos.local/');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:60000});
 await pg.evaluate(()=>COSMOS.focus('earth',true));await pg.waitForTimeout(800);await pg.evaluate(()=>COSMOS.setMode('fly'));await pg.waitForFunction(()=>document.querySelector('#spv'));await pg.waitForTimeout(3500);
 await pg.evaluate(()=>{const F=COSMOS.flight.F,H=COSMOS.H;H.pos.copy(COSMOS.B.earth.pos).add(H.pos.clone().set(0,0,8));COSMOS.flight.setWaypoint('mars');H.yaw+=2.6;F.thr=0});
 await pg.evaluate(()=>{COSMOS.flight.F.cine=null});await pg.waitForTimeout(1500);
 const ang=()=>pg.evaluate(()=>{const H=COSMOS.H,o=COSMOS.B.mars,to=o.pos.clone().sub(H.pos).normalize();const ty=Math.atan2(-to.x,-to.z);let d=ty-H.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));return +d.toFixed(3)});
 console.log('angle to target before',await ang());await pg.evaluate(()=>COSMOS.flight.startWarp());
 let shot=0;for(let i=0;i<70;i++){await pg.waitForTimeout(350);const s=await pg.evaluate(()=>{const F=COSMOS.flight.F,w=F.warp;return w?JSON.stringify({ph:w.ph,t:+w.t.toFixed(2),sc:+COSMOS.flight.V.ship.scale.x.toFixed(3),vis:COSMOS.flight.V.ship.visible,kms:Math.round(F.speedKms),d:Math.round(COSMOS.H.pos.distanceTo(COSMOS.B.mars.pos)),v:+F.vel.length().toFixed(1),arr:!!w.arr,cine:!!F.cine,land:!!F.landed,ap:!!F.ap,form:F.form}):'done'});
  if(i%2===0)console.log(i,s,'ang',await ang());if(s.includes('"jump"')&&shot==0){shot=1;await pg.screenshot({path:out+'/warp_jump.png'})}if(s.includes('arrive')&&shot==1){shot=2;await pg.screenshot({path:out+'/warp_arr.png'})}if(s==='done')break}
 console.log('errors',errs.slice(0,4));await b.close()})();
