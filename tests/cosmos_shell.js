// Artifact-и ба монанд: бозӣ дар iframe(srcdoc) бо COSMOS_ASSETS — оё кушода мешавад? node tests/cosmos_shell.js
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const root=path.resolve(__dirname,'..','dist');
const MIME={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary'};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await(await b.newContext({viewport:{width:844,height:390},hasTouch:true})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?'index.html':u.pathname);if(u.pathname==='/shell'){return r.fulfill({status:200,contentType:'text/html',body:'<body style="margin:0"><iframe id=f style="width:100vw;height:100vh;border:0"></iframe>'})}
  if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:MIME[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
 await pg.goto('http://cosmos.local/shell');
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),B='http://cosmos.local/';
 const assets={ship:B+'models/ship.glb',astronaut:B+'models/astronaut.glb',earth:{color:B+'earth/color.jpg',water:B+'earth/water.jpg',dem:B+'earth/dem.jpg',clouds:B+'earth/clouds.png',rivers:B+'earth/rivers.json',stars:B+'earth/stars.json',sats:B+'earth/sats.json',gday:B+'earth/gday.jpg',gnight:B+'earth/gnight.jpg',gcloud:B+'earth/gcloud.png'}};
 const t0=Date.now();
 await pg.evaluate(([h,a])=>{const f=document.getElementById('f');f.srcdoc=h.replace('<head>','<head><style>html:root{--safe:0px!important;--sb:0px!important;--sl:0px!important;--sr:0px!important;--tl:60px!important;--tr:132px!important}</style><script>window.COSMOS_MUSIC_REMOTE=true;window.COSMOS_ASSETS='+JSON.stringify(a)+'<\/script>')},[html,assets]);
 const fr=()=>pg.frames().find(f=>f!==pg.mainFrame());
 for(let i=0;i<120;i++){await pg.waitForTimeout(1000);const s=await fr().evaluate(()=>({splash:!!document.getElementById('splash'),ready:!!(window.COSMOS&&COSMOS.ready),v:!!(window.COSMOS&&COSMOS.flight&&COSMOS.flight.V.ready)})).catch(()=>null);if(s&&!s.splash&&s.ready){console.log('opened after',Date.now()-t0,'ms',JSON.stringify(s));break}if(i%10===9)console.log(i,JSON.stringify(s))}
 await pg.screenshot({path:process.argv[2]||'/tmp/shell.png'});console.log('errors',errs.slice(0,5));await b.close()})();
