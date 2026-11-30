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
const SF=`#include <common>
#include <logdepthbuf_pars_fragment>
uniform float uTT;varying vec3 vD;varying vec3 vN;varying vec3 vV;
${NOISE}
float spot(vec3 p,vec3 c,float r){return 1.-smoothstep(r*.55,r,acos(clamp(dot(p,normalize(c)),-1.,1.)));}
void main(){
#include <logdepthbuf_fragment>
 vec3 p=normalize(vD);float t=uTT;
 // гардиши дифференсиалӣ: экватор тезтар
 float lat=p.y,ang=t*.012*(1.-.25*lat*lat);float ca=cos(ang),sa=sin(ang);vec3 q=vec3(ca*p.x+sa*p.z,p.y,-sa*p.x+ca*p.z);
 // грануляция (ҳуҷайраҳои конвексия): маркази равшан, роҳҳои торик
 vec3 w=q*46.+fb3(q*9.+t*.05)*1.1;float g=worley(w);float gran=1.-smoothstep(.12,.82,g);
 float sg=fb3(q*7.+vec3(0.,t*.02,0.));                  // абргранулҳо
 float fine=vn3(q*150.+t*.2);
 float I=.6+.46*gran+.16*(sg-.5)+.06*(fine-.5);
 // доғҳо: тории (умбра) + нимтории (пенумбра); факулаҳои равшан дар гирдаш
 float um=0.,pe=0.,fa=0.;
 vec3 S[5];S[0]=vec3(.55,.18,.8);S[1]=vec3(-.6,.22,.75);S[2]=vec3(.1,-.3,.95);S[3]=vec3(-.2,.12,-.97);S[4]=vec3(.8,-.15,-.58);
 for(int i=0;i<5;i++){float r=.045+.02*float(i%3);vec3 c=S[i];c=vec3(ca*c.x-sa*c.z,c.y,sa*c.x+ca*c.z);float s=spot(p,c,r);float s2=spot(p,c,r*2.1);um=max(um,s);pe=max(pe,s2);fa=max(fa,spot(p,c,r*3.4)-s2*.0);}
 I*=1.-.82*um-.35*(pe-um)*step(.001,pe);I+=.12*fa*(1.-pe)*gran;
 // торикшавии канор
 vec3 n=normalize(vN);float mu=clamp(dot(n,normalize(vV)),0.,1.);
 float ld=1.-.55*(1.-mu)-.22*(1.-mu)*(1.-mu);
 vec3 core=vec3(1.,.86,.5),edge=vec3(.95,.42,.1);
 vec3 col=mix(edge,core,pow(mu,.55))*I*ld*1.12;
 col+=vec3(.5,.18,.04)*pow(1.-mu,3.)*.35;
 gl_FragColor=vec4(col,1.);}`;
export function sunMaterial(){return new THREE.ShaderMaterial({uniforms:{uTT:{value:0}},vertexShader:SV,fragmentShader:SF,toneMapped:false})}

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
const _mats=new Set();export const regSun=m=>{_mats.add(m);return m};
export function tickSun(){const t=performance.now()/1000%5000;for(const m of _mats)m.uniforms.uTT.value=t}
