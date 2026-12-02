import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {metalRough,dedup,prune,join,weld,simplify,textureCompress,flatten,resample} from '@gltf-transform/functions';
import {MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const SRC=process.argv[2],OUT=process.argv[3],RATIO=+process.argv[4]||.3,TS=+process.argv[5]||1024;
const doc=await io.read(SRC);const root=doc.getRoot();
console.log('before: tex',root.listTextures().map(t=>t.getMimeType()+' '+t.getSize()?.join('x')+' '+(t.getImage().byteLength/1024|0)+'K'));
await doc.transform(metalRough());
for(const m of root.listMaterials()){for(const e of m.listExtensions())if(/specular|ior/.test(e.extensionName))m.setExtension(e.extensionName,null)}   // specular-текстураҳо хотираро беҳуда мегиранд
// майдони иловагии UV ва тангентҳоро нест кун (лозим нестанд)
let tri0=0,tri1=0;
for(const m of root.listMeshes())for(const p of m.listPrimitives()){for(const sem of p.listSemantics()){if(/^TEXCOORD_[1-9]$/.test(sem)||sem==='TANGENT')p.setAttribute(sem,null)}tri0+=p.getIndices().getCount()/3}
await doc.transform(prune(),dedup(),weld({tolerance:1e-5}));
await MeshoptSimplifier.ready;
await doc.transform(simplify({simplifier:MeshoptSimplifier,ratio:RATIO,error:.02,lockBorder:false}));
for(const m of root.listMeshes())for(const p of m.listPrimitives())tri1+=p.getIndices().getCount()/3;
await doc.transform(textureCompress({encoder:sharp,targetFormat:'jpeg',resize:[TS,TS],quality:84,slots:/baseColor/}),textureCompress({encoder:sharp,targetFormat:'jpeg',resize:[TS/2,TS/2],quality:84,slots:/^(?!baseColor)/}),prune());   // база 1024, боқӣ 512 (хотира)
for(const t of root.listTextures()){if(t.listParents().filter(x=>x.propertyType!=='Root').length===0)t.dispose()}   // сарбории беиёнсола
for(const n of root.listNodes()){n.setName(n.getName().replace(/\.\d+_\d+$/,''))}
await io.write(OUT,doc);
{const d=await io.read(OUT);let n=0;for(const t of d.getRoot().listTextures()){if(!t.listParents().filter(x=>x.propertyType!=='Root').length){t.dispose();n++}}if(n)await io.write(OUT,d)}   // сарбории беиёнсола (баъди хониш)
const d2=await io.read(OUT);
console.log('tris',tri0,'->',tri1,'tex',d2.getRoot().listTextures().map(t=>t.getMimeType()+' '+t.getSize()?.join('x')+' '+(t.getImage().byteLength/1024|0)+'K'));
console.log('mats',d2.getRoot().listMaterials().map(m=>m.getName()+' base:'+!!m.getBaseColorTexture()+' mr:'+!!m.getMetallicRoughnessTexture()+' n:'+!!m.getNormalTexture()+' e:'+!!m.getEmissiveTexture()+' ao:'+!!m.getOcclusionTexture()+' alpha:'+m.getAlphaMode()));
console.log('anims',d2.getRoot().listAnimations().map(a=>a.getName()+' '+a.listChannels().length));
