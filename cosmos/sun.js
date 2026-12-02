// Офтоби воқеӣ: грануляцияи ҷӯшон (конвексия), доғҳо, торикшавии канор, хромосфера, тоҷ бо шуоъҳои нарм (на «нӯгтез»)
import * as THREE from 'three';

const NOISE=`
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb3(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn3(p);p*=2.03;a*=.5;}return s;}
vec3 h33(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
float worley(vec3 p){vec3 i=floor(p),f=fract(p);float d=8.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 g=vec3(float(x),float(y),float(z));vec3 o=h33(i+g);o=.5+.5*sin(6.2831*o+uTT*.35);d=min(d,length(g+o-f));}return d;}
`;
const SV=`#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vD;varying vec3 vN;varying vec3 vV;
void main(){vD=position;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=-mv.xyz;gl_Position=projectionMatrix*mv;
#include <logdepthbuf_vertex>
}`;
function granTex(){const N=256,C=14,d=new Uint8Array(N*N*4),rnd=(()=>{let x=12345;return()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296}})();
  const px=[],py=[];for(let j=0;j<C;j++)for(let i=0;i<C;i++){px.push((i+.15+.7*rnd())/C);py.push((j+.15+.7*rnd())/C)}
  // шуми қиматӣ (tileable) барои канал G
  const G=32,gv=new Float32Array(G*G);for(let i=0;i<G*G;i++)gv[i]=rnd();const vn=(x,y,f)=>{x*=f;y*=f;const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy),g=(a,b)=>gv[((b%G+G)%G)*G+((a%G+G)%G)];return(g(i,j)*(1-ux)+g(i+1,j)*ux)*(1-uy)+(g(i,j+1)*(1-ux)+g(i+1,j+1)*ux)*uy};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N,v=y/N,ci=Math.floor(u*C),cj=Math.floor(v*C);let m=9;
    for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ii=(ci+di+C)%C,jj=(cj+dj+C)%C;let dx=px[jj*C+ii]-u+Math.round(((ci+di)-ii)/C)*0,dy=py[jj*C+ii]-v;const ox=ci+di,oy=cj+dj;dx=(px[jj*C+ii]+(ox-ii)/C)-u;dy=(py[jj*C+ii]+(oy-jj)/C)-v;const dd=Math.hypot(dx,dy)*C;if(dd<m)m=dd}
    const n=vn(u*G/4,v*G/4,1)*.55+vn(u*G/4,v*G/4,2)*.3+vn(u*G/4,v*G/4,4)*.15;
    const o=(y*N+x)*4;d[o]=Math.min(255,m*210);d[o+1]=Math.min(255,n*255);d[o+2]=128;d[o+3]=255}
  const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
const SF=`#include <common>
#include <logdepthbuf_pars_fragment>
uniform float uTT;uniform sampler2D uG;varying vec3 vD;varying vec3 vN;varying vec3 vV;
${NOISE}
vec2 tri(vec3 p,vec3 w){return texture2D(uG,p.yz).rg*w.x+texture2D(uG,p.zx).rg*w.y+texture2D(uG,p.xy).rg*w.z;}
float spot(vec3 p,vec3 c,float r){float cr=cos(r);return smoothstep(cr,cos(r*.55),dot(p,normalize(c)));}
vec3 heat(float h){                                    // ҳарорат → ранг: сурхи тира → норанҷӣ → зарду → сафеди гарм
 vec3 c=mix(vec3(.30,.02,.0),vec3(.9,.22,.01),smoothstep(.0,.38,h));c=mix(c,vec3(1.,.52,.04),smoothstep(.3,.62,h));c=mix(c,vec3(1.,.8,.22),smoothstep(.55,.88,h));c=mix(c,vec3(1.,.97,.78),smoothstep(.85,1.15,h));return c;}
void main(){
#include <logdepthbuf_fragment>
 vec3 p=normalize(vD);float t=uTT;
 float ang=t*.01*(1.-.25*p.y*p.y);float ca=cos(ang),sa=sin(ang);vec3 q=vec3(ca*p.x+sa*p.z,p.y,-sa*p.x+ca*p.z);
 vec3 w=pow(abs(q),vec3(4.));w/=w.x+w.y+w.z;
 // ҷараёни плазма: шуми бо тобиш (domain warp), оҳиста ҳаракат мекунад
 vec3 s1=q*2.6;vec3 wp=vec3(fb3(s1+vec3(0.,t*.05,0.)),fb3(s1+vec3(5.2,1.3,t*.04)),fb3(s1+vec3(2.1,t*.045,7.7)))-.5;
 float flow=fb3(q*2.6+wp*2.6+vec3(t*.03,-t*.02,t*.025));
 float flow2=fb3(q*8.+wp*1.5+vec3(-t*.06,t*.05,0.));
 // грануляция (ҳуҷайраҳои конвексия): аз бофта
 vec2 a=tri(q*7.2+vec3(0.,0.,t*.006),w),b=tri(q*7.9+vec3(t*.007,.3,0.),w);float k=.5+.5*sin(t*.4);float g=mix(a.r,b.r,k);
 float gran=1.-smoothstep(.10,.55,g);
 float fine=tri(q*20.,w).g;
 float hv=.02+.80*flow+.26*(flow2-.5)+.17*gran+.06*(fine-.5);
 hv+=.30*smoothstep(.66,.92,flow);                       // ҷойҳои хеле гарм
 // доғҳои офтобӣ
 float um=0.,pe=0.;
 vec3 S[4];S[0]=vec3(.55,.18,.8);S[1]=vec3(-.6,.22,.75);S[2]=vec3(.1,-.3,.95);S[3]=vec3(-.2,.12,-.97);
 for(int i=0;i<4;i++){float r=.05+.02*float(i%3);vec3 c=S[i];c=vec3(ca*c.x-sa*c.z,c.y,sa*c.x+ca*c.z);um=max(um,spot(p,c,r));pe=max(pe,spot(p,c,r*2.0));}
 hv-=.7*um+.18*(pe-um);
 vec3 n=normalize(vN);float mu=clamp(dot(n,normalize(vV)),0.,1.);
 hv*=.78+.30*pow(mu,.6);                                  // каме торикшавии канор
 vec3 col=heat(hv);
 col*=1.0+.15*smoothstep(.4,1.,hv);
 // канори зарринии равшан (хромосфера)
 float rim=pow(1.-mu,3.4);col+=vec3(1.,.5,.08)*rim*.8+vec3(1.,.82,.35)*pow(1.-mu,10.)*.7;
 gl_FragColor=vec4(col,1.);}`;
const PV=`#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vD;varying vec3 vN;varying vec3 vV;
void main(){vD=position;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=-mv.xyz;gl_Position=projectionMatrix*mv;
#include <logdepthbuf_vertex>
}`;
const PF=`#include <common>
#include <logdepthbuf_pars_fragment>
uniform float uTT;varying vec3 vD;varying vec3 vN;varying vec3 vV;
${NOISE}
void main(){
#include <logdepthbuf_fragment>
 vec3 n=normalize(vN),v=normalize(vV);float mu=clamp(dot(n,v),0.,1.);const float S=1.24;
 float rho=S*sqrt(1.-mu*mu);if(rho<1.)discard;float h=(rho-1.)/(S-1.);
 vec3 p=normalize(vD);float t=uTT;
 float f=fb3(p*5.+vec3(0.,t*.07,0.))*.65+fb3(p*13.+vec3(t*.18,0.,t*.1))*.35;
 float tongue=smoothstep(h*.9+.0,h*.9+.3,f+.25);
 float al=tongue*pow(1.-h,1.6)*smoothstep(.0,.05,h+.03);
 vec3 col=mix(vec3(1.,.82,.32),vec3(1.,.22,.04),clamp(h*1.2,0.,1.));
 gl_FragColor=vec4(col*al*3.2,1.);}`;
let _gt;export function sunMaterial(){if(!_gt)_gt=granTex();return new THREE.ShaderMaterial({uniforms:{uTT:{value:0},uG:{value:_gt}},vertexShader:SV,fragmentShader:SF,toneMapped:false})}

const CV='uniform float uSize;varying vec2 vUv;\n#include <common>\n#include <logdepthbuf_pars_vertex>\nvoid main(){vUv=uv;vec4 mv=modelViewMatrix[3];mv.xy+=position.xy*uSize;gl_Position=projectionMatrix*mv;\n#include <logdepthbuf_vertex>\n}';
const CF=`uniform float uK;uniform float uTT;uniform float uOp;varying vec2 vUv;
#include <common>
#include <logdepthbuf_pars_fragment>
${NOISE.replace(/uTT\*\.35/,'0.')}
float ha(float x){return fract(sin(x*127.1)*43758.5453);}
float an(float a,float t){float u=a*3.4+t,i=floor(u),f=fract(u);f=f*f*(3.-2.*f);return mix(ha(i),ha(i+1.),f);}
void main(){
#include <logdepthbuf_fragment>
 vec2 c=(vUv-.5)*2.;float r=length(c);float rho=r*uK;           // ρ — радиуси офтобӣ
 float a=atan(c.y,c.x);float t=uTT*.01;
 float disk=smoothstep(.985,1.0,rho);
 float str=.55+.45*an(a,t)*(.6+.4*an(a*2.1+3.,t*1.3));
 float inner=exp(-(rho-1.)*4.2)*.95;
 float mid=exp(-(rho-1.)*1.05)*.34*str;
 float outer=exp(-(rho-1.)*.32)*.10*(.7+.6*an(a*.7,t*.5));
 float chrom=exp(-(rho-1.)*55.)*.8;                              // хромосфера
 vec3 col=vec3(1.,.82,.5)*inner+vec3(1.,.72,.42)*mid+vec3(.85,.62,.42)*outer+vec3(1.,.22,.3)*chrom;
 float edgeFade=1.-smoothstep(.85,1.,r);
 float k=disk*edgeFade;
 gl_FragColor=vec4(col*k*uOp,1.);}`;
export function coronaMesh(R,kRad){const m=new THREE.ShaderMaterial({uniforms:{uSize:{value:1},uK:{value:kRad},uTT:{value:0},uOp:{value:1}},vertexShader:CV,fragmentShader:CF,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
  const g=new THREE.PlaneGeometry(1,1),mesh=new THREE.Mesh(g,m);mesh.scale.setScalar(R*kRad*2);mesh.userData.base=R*kRad*2;
  mesh.onBeforeRender=function(){m.uniforms.uSize.value=this.matrixWorld.getMaxScaleOnAxis();m.uniforms.uTT.value=performance.now()/1000%5000};return mesh}
const _mats=new Set();export function prominenceShell(){const m=new THREE.ShaderMaterial({uniforms:{uTT:{value:0}},vertexShader:PV,fragmentShader:PF,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,side:THREE.FrontSide});regSun(m);
  const me=new THREE.Mesh(new THREE.IcosahedronGeometry(1,4),m);me.scale.setScalar(1.24);me.renderOrder=3;me.frustumCulled=false;return me}
export const regSun=m=>{_mats.add(m);return m};
export function tickSun(){const t=performance.now()/1000%5000;for(const m of _mats)m.uniforms.uTT.value=t}
