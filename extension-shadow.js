// A one-channel, orthographically projected height field. New street
// geometry contributes once on creation, never on ordinary camera moves.
// Touching only newly occupied texels keeps the plaza independent of
// renderer shadow passes and preserves the original cathedral lightmaps.
import * as T from 'three'
const {min,max,ceil,floor,abs,round}=Math
const width=1664,height=1408,scale=10,ox=30,od=-166
const ax=80/104,ad=57/104
function cast(mesh,pixels){
 const g=mesh.geometry,I=g.index?.array,p=g.attributes.position.array
 if(!I||mesh.material.transparent||mesh.userData.dynamic)return
 for(let i=0;i<I.length;i+=3){
   const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3
   const ya=p[a+1],yb=p[b+1],yc=p[c+1]
   if(max(ya,yb,yc)<.285)continue
   const u=(p[a]+ax*ya-ox)*scale-.5,v=(-p[a+2]+ad*ya-od)*scale-.5
   const j=(p[b]+ax*yb-ox)*scale-.5,k=(-p[b+2]+ad*yb-od)*scale-.5
   const r=(p[c]+ax*yc-ox)*scale-.5,s=(-p[c+2]+ad*yc-od)*scale-.5
   const D=(k-s)*(u-r)+(r-j)*(v-s)
   if(abs(D)<.285)continue
   const u0=max(0,ceil(min(u,j,r))),u1=min(width-1,floor(max(u,j,r)))
   const v0=max(0,ceil(min(v,k,s))),v1=min(height-1,floor(max(v,k,s)))
   const fx=(k-s)/D,fy=(r-j)/D,gx=(s-v)/D,gy=(u-r)/D
   for(let y=v0;y<=v1;y++){
     let f=fx*(u0-r)+fy*(y-s),q=gx*(u0-r)+gy*(y-s)
     let pos=y*width+u0
     for(let x=u0;x<=u1;x++,pos++,f+=fx,q+=gx){
       if(f<-.001||q<-.001||f+q>1.001)continue
       const v=round((yc+f*(ya-yc)+q*(yb-yc))*6)
       if(v>pixels[pos])pixels[pos]=min(255,v)
     }
   }
 }
}
const position=`
    vec2 st=vec2(position.x,-position.z)+position.y*vec2(.76923077,.54807692);
    plazaSun=vec3((st-vec2(30.,-166.))*10.-.5,(position.y+.237)*6./255.);
`
const shadow=`
    vec2 origin=floor(plazaSun.xy);
    vec2 f=fract(plazaSun.xy);
    vec2 texel=vec2(1./1664.,1./1408.);
    vec2 pt=(origin+.5)*texel;
    vec4 z=vec4(texture2D(plazaMap,pt).r,texture2D(plazaMap,pt+vec2(texel.x,0.)).r,
      texture2D(plazaMap,pt+vec2(0.,texel.y)).r,texture2D(plazaMap,pt+texel).r);
    vec4 hit=step(z,vec4(plazaSun.z));
    float lit=mix(mix(hit.x,hit.y,f.x),mix(hit.z,hit.w,f.x),f.y);
    reflectedLight.directDiffuse*=.089+.911*lit;
    reflectedLight.directSpecular*=.13+.87*lit;
    reflectedLight.indirectDiffuse*=mix(vec3(.784,.843,.93),vec3(.98,.99,1.),lit);
`
export function dayShadow(materials){
 const pixels=new Uint8Array(width*height)
 const map=new T.DataTexture(pixels,width,height,T.RedFormat)
 map.needsUpdate=true
 for(const m of Object.values(materials))if(m.isMeshLambertMaterial||m.isMeshPhongMaterial){
   const old=m.onBeforeCompile
   const key=m.customProgramCacheKey()
   m.customProgramCacheKey=()=>key+'-plaza'
   m.onBeforeCompile=function(shader,renderer){
     old.call(this,shader,renderer)
     shader.uniforms.plazaMap={value:map}
     if(this.defines?.CUENCA_DUSK)return
     const varying='varying vec3 plazaSun;\n'
     shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+position)
     shader.fragmentShader=varying+'uniform sampler2D plazaMap;\n'+shader.fragmentShader.replace('#include <aomap_fragment>','#include <aomap_fragment>\n'+shadow)
   }
 }
 return group=>{
   for(const mesh of group.children)if(mesh.isMesh)cast(mesh,pixels)
   map.needsUpdate=true
 }
}
