// Аудит 2: парвоз+телепорт ба намунаи объектҳо; киштӣ намоён, камера дақиқ, суръати кадр
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const root=path.resolve(__dirname,'..');
const pick=(process.argv[2]||'spica,sirius,andromeda,jupiter,moon,halley,sagittarius_a,orion_nebula,pluto,proxima').split(',');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const pg=await(await b.newContext({viewport:{width:844,height:390},hasTouch:true})).newPage();const errs=[];pg.on('pageerror',e=>errs.push('PAGE '+e.message+' '+(e.stack||'').split('\n')[1]));pg.on('console',m=>{if(m.type()==='error')errs.push('CON '+m.text().slice(0,200))});
await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?'cosmos.html':u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':f.endsWith('.glb')?'model/gltf-binary':'application/octet-stream',body:fs.readFileSync(f)})});
await pg.goto('http://cosmos.local/');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready);await pg.waitForTimeout(1500);
const all=await pg.evaluate(()=>COSMOS.list.map(o=>o.id));
await pg.evaluate(()=>{COSMOS.focus('earth',true);COSMOS.setMode('fly')});await pg.waitForFunction(()=>COSMOS.flight.V.ready,null,{timeout:60000});await pg.waitForTimeout(1500);
for(const id of pick){if(!all.includes(id)){console.log(id,'— нест');continue}
  await pg.evaluate(i=>{COSMOS.flight.setWaypoint(i);COSMOS.flight.startWarp()},id);
  let fin=false;for(let k=0;k<30;k++){await pg.waitForTimeout(1000);if(await pg.evaluate(()=>!COSMOS.flight.F.warp)){fin=true;break}}
  await pg.waitForTimeout(1500);
  const r=await pg.evaluate(()=>{const F=COSMOS.flight.F,V=COSMOS.flight.V,c=COSMOS.camera,P=COSMOS.PERF,sp=V.ship.position;return JSON.stringify({near:F.nearest&&F.nearest.id,ship:[sp.x,sp.y,sp.z].map(x=>+x.toFixed(1)),vis:V.ship.visible,fin:[c.position.x,c.position.y,c.position.z,c.quaternion.w].every(Number.isFinite),js:+P.js.toFixed(1),cpu:+P.cpu.toFixed(1),calls:P.calls,tri:P.tris|0,kms:+F.speedKms.toFixed(2)})});
  console.log(id,fin?'':'WARP-НАТАМОМ',r);
  // гардиш
  const q=[];for(let k=0;k<3;k++){await pg.evaluate(()=>{COSMOS.H.yaw+=.2});await pg.waitForTimeout(250);q.push(await pg.evaluate(()=>COSMOS.camera.quaternion.w.toFixed(3)))}console.log('  turn',q.join(' '));
  await pg.screenshot({path:`/tmp/claude-0/viewer/aud_${id}.png`})}
console.log('errors',JSON.stringify(errs.slice(0,8)));await b.close()})();
