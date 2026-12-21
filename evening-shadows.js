import * as T from 'three'
import bake from './evening-sun.js'
import {inflated} from './sun-atlas.js'

// The data is optional, like the main irradiance atlas. On unsupported
// browsers retain the normal ambient occlusion and baked daylight shadows.
export async function sunlightMap(target){
 if(!globalThis.DecompressionStream)return false
 try{
    const {data,W,H}=bake
    const stream=inflated(data)
    const decoded=new Uint8Array(await new Response(stream).arrayBuffer())
    if(decoded.length!==W*H)return false
    if(bake.left)for(let i=1;i<decoded.length;i++)decoded[i]+=decoded[i-1]
    const depth=new T.DataTexture(decoded,W,H,T.RedFormat)
    depth.minFilter=depth.magFilter=T.NearestFilter
    depth.needsUpdate=true
    target.value=depth
    target.ready.value=1
    return true
 }catch{
    return false
 }
}

const sunCode=`
  uniform sampler2D sunField;
  uniform float sunReady;
  float sunsetShadow(vec3 world,vec3 eyeNormal,float day) {
    if(sunReady<.5)return day;
    // An offset along the receiving normal suppresses self-shadow on the
    // brick cornices while preserving contact at the base of a column.
    vec3 n=(vec4(eyeNormal,0.)*viewMatrix).xyz;
    if(dot(n,vec3(31.,24.,94.))<=0.)return 0.;
    vec3 p=world+vec3(n.xy,-n.z)*.114;
    vec2 uv=(p.xy+p.z*vec2(${bake.sx},${bake.sy})-vec2(${bake.x0}.,${bake.y0}.))/vec2(${bake.span}.,${bake.height}.);
    vec2 edge=min(uv,1.-uv);
    float valid=smoothstep(.0,.051,min(edge.x,edge.y));
    if(valid<.001)return day;
    // Four exact level-zero depths, bilinearly mixing visibility only
    // after each comparison. No derivative calculation or mip selection.
    vec2 cell=uv*vec2(${bake.W}.,${bake.H}.)-.5;
    vec2 offset=fract(cell);
    ivec2 base=ivec2(floor(cell));
    vec4 z=vec4(
        texelFetch(sunField,base,0).r,
        texelFetchOffset(sunField,base,0,ivec2(1,0)).r,
        texelFetchOffset(sunField,base,0,ivec2(0,1)).r,
        texelFetchOffset(sunField,base,0,ivec2(1,1)).r
    )*(255./${bake.precision}.);
    vec4 softness=smoothstep(vec4(.117),vec4(.41),z-p.y);
    vec2 rows=mix(softness.xz,softness.yw,offset.x);
    return mix(day,1.-mix(rows.x,rows.y,offset.y),valid);
  }
`

export function shadowPass(shader){
 let code=shader.fragmentShader
 if(shader.uniforms.occlusionMap){
   code='#define CUENCA_SOLAR\n'+code
 }else{
   code=code.replace('#include <aomap_fragment>',`
      #include <aomap_fragment>
      if(eveningTime==1.){
        float mask=mix(.069,1.,sunsetShadow(vCuenca,normal,1.));
        reflectedLight.directDiffuse*=mask;
        reflectedLight.directSpecular*=mask;
      }`)
 }
 shader.fragmentShader=code.replace('uniform float eveningTime;','uniform float eveningTime;\n'+sunCode)
}
