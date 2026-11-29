// Коинот: ҳамаи модулҳоро ба ЯК файли html ҷамъ мекунад → dist/cosmos.html
import {build} from 'esbuild';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const r=await build({entryPoints:[path.join(root,'cosmos/main.js')],bundle:true,minify:true,format:'iife',target:['safari14','chrome90'],write:false,legalComments:'none',
  alias:{three:path.join(root,'cosmos/three.module.min.js')}});
let html=fs.readFileSync(path.join(root,'cosmos.html'),'utf8');
html=html.replace(/<script type="importmap">[\s\S]*?<\/script>\s*/,'').replace(/<script type="module" src="[^"]*"><\/script>/,()=>'<script>'+r.outputFiles[0].text.replace(/<\/script/g,'<\\/script')+'</script>');
fs.mkdirSync(path.join(root,'dist'),{recursive:true});fs.writeFileSync(path.join(root,'dist/cosmos.html'),html);
console.log('dist/cosmos.html',(html.length/1024).toFixed(0)+' KB');
