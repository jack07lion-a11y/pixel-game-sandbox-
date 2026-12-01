// Қайси объектҳо draw call медиҳанд. node tests/cosmos_probe.js <id>
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');const root=path.resolve(__dirname,'..');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const pg=await(await b.newContext({viewport:{width:600,height:300}})).newPage();
await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?'cosmos.html':u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':f.endsWith('.json')?'application/json':'application/octet-stream',body:fs.readFileSync(f)})});
await pg.goto('http://cosmos.local/');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready);await pg.waitForTimeout(1500);
for(const id of process.argv.slice(2)){await pg.evaluate(i=>COSMOS.focus(i,true),id);await pg.waitForTimeout(800);
const r=await pg.evaluate(()=>{const cnt={};let tot=0;const vis=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true};
 for(const o of COSMOS.list){let n=0;o.anchor.traverse(c=>{if((c.isMesh||c.isPoints||c.isLine)&&vis(c))n++});if(n){const k=o.d.type+(o.far?'*':'');cnt[k]=(cnt[k]||0)+n;tot+=n}}
 let all=0;for(const sc of[COSMOS.farScene,COSMOS.scene])sc.traverse(c=>{if((c.isMesh||c.isPoints||c.isLine)&&vis(c))all++});
 return{calls:COSMOS.PERF.calls,tot,all,cnt}});console.log(id,JSON.stringify(r))}
await b.close()})();
