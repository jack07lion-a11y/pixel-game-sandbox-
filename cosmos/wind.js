// Шамол: як манбаъ барои алаф, дарахтон ва буттаҳо (вершина-шейдер, бе хароҷоти CPU)
export const WIND={t:{value:0},s:{value:1}};
// k — андозаи ларзиш (метр дар баландии h0)
export function addWind(mat,k=.15,h0=6){const prev=mat.onBeforeCompile;mat.onBeforeCompile=(sh,r)=>{prev&&prev(sh,r);sh.uniforms.uWT=WIND.t;sh.uniforms.uWS=WIND.s;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uWT,uWS;')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
   {vec3 ip=vec3(0.);
   #ifdef USE_INSTANCING
    ip=instanceMatrix[3].xyz;
   #endif
    float hy=max(transformed.y,0.)/${h0.toFixed(2)};float bend=hy*hy;
    float g=sin(uWT*.7+ip.x*.011+ip.z*.007)*.5+.5;
    float w=sin(uWT*1.9+ip.x*.31+ip.z*.23)+.45*sin(uWT*3.7+ip.x*.73-ip.z*.41);
    transformed.x+=bend*${k.toFixed(3)}*uWS*(w*.6+g*1.1);transformed.z+=bend*${k.toFixed(3)}*uWS*.45*sin(uWT*1.3+ip.z*.19);}`)};
  mat.customProgramCacheKey=()=>'wind'+k+'_'+h0;return mat}
