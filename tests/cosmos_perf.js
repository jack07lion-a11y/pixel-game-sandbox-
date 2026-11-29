// Коинот: санҷиши суръат/ҳаракат. node tests/cosmos_perf.js [dist|dev]
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');const root=path.resolve(__dirname,'..');
const useDist=process.argv[2]!=='dev';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const ctx=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:3}),pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 const cdp=await ctx.newCDPSession(pg);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 if(useDist)await pg.goto('file://'+path.join(root,'dist/cosmos.html')+'?perf');else{await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?'cosmos.html':u.pathname);r.fulfill({status:200,contentType:f.endsWith('.js')?'text/javascript':'text/html',body:fs.readFileSync(f)})});await pg.goto('http://cosmos.local/?perf')}
 await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:60000});await pg.waitForTimeout(2000);
 const m=async(name)=>{await pg.waitForTimeout(2500);console.log(name,JSON.stringify(await pg.evaluate(()=>({t:Object.fromEntries(Object.entries(COSMOS.PERF.t||{}).map(([k,v])=>[k,+v.toFixed(1)])),jsMs:+COSMOS.PERF.js.toFixed(2),cpuMs:+COSMOS.PERF.cpu.toFixed(2),calls:COSMOS.PERF.calls,kTri:COSMOS.PERF.tris/1000|0,pr:+COSMOS.PERF.pr.toFixed(2)}))))};
 await m('overview(cpu x4)');
 for(const id of['earth','jupiter','saturn','halley','kuiper'])await pg.evaluate(i=>COSMOS.focus(i,true),id).then(()=>m(id));
 // ҳаракат: бо ангушт кашидан (инерсия) ва зум
 await pg.evaluate(()=>COSMOS.focus('earth',true));await pg.waitForTimeout(500);
 const y0=await pg.evaluate(()=>COSMOS.S.yaw);
 await pg.mouse.move(400,200);await pg.mouse.down();for(let i=0;i<8;i++){await pg.mouse.move(400+i*14,200);await pg.waitForTimeout(16)}await pg.mouse.up();
 const y1=await pg.evaluate(()=>COSMOS.S.yaw);await pg.waitForTimeout(500);const y2=await pg.evaluate(()=>COSMOS.S.yaw);
 console.log('drag yaw',y0.toFixed(2),'→',y1.toFixed(2),'→ inertia',y2.toFixed(2));
 const d0=await pg.evaluate(()=>COSMOS.S.distGoal);await pg.mouse.wheel(0,-300);await pg.waitForTimeout(600);console.log('zoom',d0.toFixed(1),'→',(await pg.evaluate(()=>COSMOS.S.dist)).toFixed(1));
 // парвози камера ба сайёраи ҳаракаткунанда: пас аз расидан масофа бояд = dist бошад
 await pg.evaluate(()=>COSMOS.focus('neptune'));await pg.waitForTimeout(5500);
 const r=await pg.evaluate(()=>{const o=COSMOS.B.neptune;return{gap:Math.abs(COSMOS.camera.position.distanceTo(o.pos)-COSMOS.S.dist)/COSMOS.S.dist,tw:!!COSMOS.S.tw}});console.log('arrive neptune',JSON.stringify(r));
 // парвози қаҳрамон
 await pg.evaluate(()=>COSMOS.focus('earth',true));await pg.evaluate(()=>COSMOS.setMode('fly'));await pg.keyboard.down('w');await pg.waitForTimeout(3000);await pg.keyboard.up('w');
 console.log('fly',JSON.stringify(await pg.evaluate(()=>({speedKms:Math.round(COSMOS.H.speedKms),near:COSMOS.H.nearest&&COSMOS.H.nearest.id,dN_km:Math.round(COSMOS.H.dN*1000),cpu:+COSMOS.PERF.cpu.toFixed(2)}))));
 console.log('errors',JSON.stringify(errs.slice(0,5)));await b.close()})();
