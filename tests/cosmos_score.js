// Коинот: аудити автоматикӣ бо балл. node tests/cosmos_score.js [dev|dist] [out.json]
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');const root=path.resolve(__dirname,'..');
const useDist=process.argv[2]==='dist';const out=process.argv[3]||'/tmp/score.json';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const ctx=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2}),pg=await ctx.newPage();
 const errs=[],warns=[];pg.on('pageerror',e=>errs.push('PAGE '+e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('CON '+m.text().slice(0,160));else if(m.type()==='warning')warns.push(m.text().slice(0,160))});
 const t0=Date.now();
 if(useDist)await pg.goto('file://'+path.join(root,'dist/cosmos.html')+'?perf');else{await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?'cosmos.html':u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':f.endsWith('.glb')?'model/gltf-binary':f.endsWith('.json')?'application/json':'application/octet-stream',body:fs.readFileSync(f)})});await pg.goto('http://cosmos.local/?perf')}
 await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:90000});const loadMs=Date.now()-t0;await pg.waitForTimeout(2500);
 const ids=await pg.evaluate(()=>COSMOS.list.map(o=>({id:o.id,type:o.type||o.kind||'',far:!!o.far,par:o.parent&&o.parent.id||null})));
 const res=[];const snap=()=>pg.evaluate(()=>{const P=COSMOS.PERF;return{js:+P.js.toFixed(2),cpu:+P.cpu.toFixed(2),calls:P.calls,kTri:+(P.tris/1000).toFixed(1),pr:+P.pr.toFixed(2),nan:[COSMOS.camera.position.x,COSMOS.camera.position.y,COSMOS.camera.position.z,COSMOS.camera.quaternion.w].some(x=>!Number.isFinite(x))}});
 await pg.evaluate(()=>COSMOS.overview&&COSMOS.overview());await pg.waitForTimeout(1200);res.push({id:'#overview',...await snap()});
 for(const o of ids){const e0=errs.length;try{await pg.evaluate(i=>COSMOS.focus(i,true),o.id)}catch(e){errs.push('FOCUS '+o.id+' '+e.message)}await pg.waitForTimeout(300);const s=await snap();res.push({id:o.id,type:o.type,far:o.far,...s,err:errs.length-e0})}
 // ҳолати парвоз ба се нуқта
 const fl=[];await pg.evaluate(()=>{COSMOS.focus('earth',true);COSMOS.setMode('fly')});try{await pg.waitForFunction(()=>COSMOS.flight.V.ready,null,{timeout:60000})}catch(e){errs.push('FLY not ready')}await pg.waitForTimeout(1500);fl.push({id:'#fly-earth',...await snap()});
 for(const id of['moon','jupiter','sirius','andromeda'])try{await pg.evaluate(i=>{COSMOS.flight.setWaypoint(i);COSMOS.flight.startWarp()},id);for(let k=0;k<25;k++){await pg.waitForTimeout(1000);if(await pg.evaluate(()=>!COSMOS.flight.F.warp))break}await pg.waitForTimeout(1200);fl.push({id:'#warp-'+id,...await snap()})}catch(e){errs.push('WARP '+id+' '+e.message)}
 const mem=await pg.evaluate(()=>performance.memory?{mb:+(performance.memory.usedJSHeapSize/1048576).toFixed(0)}:{});
 const info=await pg.evaluate(()=>({geo:COSMOS.renderer.info.memory.geometries,tex:COSMOS.renderer.info.memory.textures,prog:COSMOS.renderer.info.programs&&COSMOS.renderer.info.programs.length}));
 fs.writeFileSync(out,JSON.stringify({loadMs,mem,info,res,fl,errs,warns:warns.slice(0,10)},null,1));
 console.log('load',loadMs,'ms',JSON.stringify(mem),JSON.stringify(info),'bodies',res.length,'errs',errs.length);await b.close()})().catch(e=>{console.error('FAIL',e);process.exit(1)});
