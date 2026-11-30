// Аудит: ҳар объект фокус (instant), гузариши кино, парвоз+телепорт ба намунаи объектҳо; NaN/хато/ноаён будани киштӣ
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const root=path.resolve(__dirname,'..');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const pg=await(await b.newContext({viewport:{width:844,height:390},hasTouch:true})).newPage();const errs=[];pg.on('pageerror',e=>errs.push('PAGE '+e.message+' '+(e.stack||'').split('\n')[1]));pg.on('console',m=>{if(m.type()==='error')errs.push('CON '+m.text().slice(0,200))});
await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?'cosmos.html':u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':f.endsWith('.glb')?'model/gltf-binary':'application/octet-stream',body:fs.readFileSync(f)})});
await pg.goto('http://cosmos.local/');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready);await pg.waitForTimeout(1500);
const ids=await pg.evaluate(()=>COSMOS.list.map(o=>[o.id,o.d.type]));console.log('objects',ids.length);
// 1. фокус ҳамаро
const bad=[];for(const [id,t] of ids){const r=await pg.evaluate(i=>{COSMOS.focus(i,true);const o=COSMOS.B[i],S=COSMOS.S;const ok=Number.isFinite(S.dist)&&S.dist>0&&[o.pos.x,o.pos.y,o.pos.z,o.R].every(Number.isFinite);return ok?null:JSON.stringify({d:S.dist,p:o.pos.toArray(),R:o.R})},id);if(r)bad.push([id,t,r])}
console.log('focus bad',JSON.stringify(bad));await pg.waitForTimeout(500);
// 2. гузариши кино (намуна)
const sample=[];const types={};for(const [id,t] of ids){types[t]=(types[t]||0)+1;if(types[t]<=2)sample.push([id,t])}
console.log('sample',sample.length);
const cineBad=[];for(const [id,t] of sample){await pg.evaluate(()=>COSMOS.focus('earth',true));await pg.waitForTimeout(150);await pg.evaluate(i=>COSMOS.focus(i),id);let done=false;for(let k=0;k<24;k++){await pg.waitForTimeout(500);if(await pg.evaluate(()=>!COSMOS.S.tw)){done=true;break}}
  const r=await pg.evaluate(i=>{const c=COSMOS.camera,o=COSMOS.B[i];const d=c.position.distanceTo(o.pos);return JSON.stringify({d,R:o.R,fin:[c.position.x,c.position.y,c.position.z,c.quaternion.x].every(Number.isFinite)})},id);cineBad.push([id,t,done,r])}
console.log('cine',JSON.stringify(cineBad.filter(x=>!x[2]||x[3].includes('false'))));
console.log('errors so far',JSON.stringify(errs.slice(0,8)));
fs.writeFileSync('/tmp/claude-0/audit1.json',JSON.stringify({bad,cineBad,errs}));await b.close()})();
