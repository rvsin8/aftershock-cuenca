import * as T from 'three'

// A faint veil of high cloud, projected onto a plane above the camera.
// It covers the top of the panorama without the pinching of a polar UV.
// Filter the six octaves together here instead of running noise per pixel.
function cirrus(){
 const n=256
 const value=new Float32Array(n*n),data=new Uint8Array(n*n)
 let seed=782
 for(let s=4;s<=128;s*=2){
   const lattice=new Float32Array(s*s)
   for(let i=0;i<s*s;i++)lattice[i]=(seed=seed*16807%2147483647)/2147483647
   const amp=(s/4)**-.78
   for(let j=0;j<n;j++){
     const v=j*s/n,b=Math.floor(v),d=v-b,y=d*d*(3-2*d)
     const row=b*s,next=((b+1)%s)*s
     for(let i=0;i<n;i++){
       const u=i*s/n,a=Math.floor(u),f=u-a,x=f*f*(3-2*f),c=(a+1)%s
       const lo=lattice[row+a]*(1-x)+lattice[row+c]*x
       const hi=lattice[next+a]*(1-x)+lattice[next+c]*x
       value[j*n+i]+=amp*(lo*(1-y)+hi*y-.5)
     }
   }
 }
 for(let i=0;i<data.length;i++)data[i]=Math.max(0,Math.min(255,Math.round(128+value[i]*172)))
 const map=new T.DataTexture(data,n,n,T.RedFormat)
 map.magFilter=map.minFilter=T.LinearFilter
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.needsUpdate=true
 return map
}

// The source covers half a turn. A second patch of the same cloud deck
// crosses each mirror plane. Keep the actual ridge line and foothills intact.
export const panoramaCode=`
 vec3 skyPlate(sampler2D plate,vec2 uv,float h){
    vec3 source=texture2D(plate,uv).rgb;
    float seam=abs(fract(uv.x+.5)-.5);
    float cover=(1.-smoothstep(.04,.244,seam))*smoothstep(.139,.293,h);
    vec2 dx=dFdx(uv),dy=dFdy(uv);
    if(cover>.0){
       vec2 shifted=uv+vec2(.436,0.);
       source=mix(source,textureGrad(plate,shifted,dx,dy).rgb,cover);
    }
    return source;
 }`

const daylight=`
 vec3 ray=normalize(skyRay);
 float h=ray.y;
 vec3 c=skyPlate(map,vMapUv,h);
 // Blend into the valley haze below the actual peaks. Use a cooler blue in
 // the sunlit openings so daylight still reads distinctly from sunset.
 float haze=1.-smoothstep(-.249,.123,h);
 c=mix(c,vec3(.45,.481,.485),haze*.678);
 float facing=max(0.,dot(ray,keyDirection));
 float openness=smoothstep(.092,.49,h);
 vec3 blue=vec3(.828,.951,1.036);
 c*=mix(vec3(1.),mix(blue,vec3(1.03,1.,.963),facing*facing),openness);
 if(h>.283){
    // Work on a horizontal plane for the high, wind-stretched layers.
    // The perspective cap fully covers the last panorama row before the
    // projection can pinch at the zenith or smear at the vertical clamp.
    vec2 p=ray.xz/(h+.19);
    vec2 uv=p*vec2(.218,.508);
    float mass=texture2D(highCloud,uv).r;
    float filament=texture2D(highCloud,uv*vec2(1.93,2.74)+.323*mass).r;
    float ice=smoothstep(.471,.886,.814*mass+.287*filament);
    ice*=smoothstep(.283,.675,h);
    vec3 air=mix(vec3(.074,.276,.55),vec3(.017,.103,.267),smoothstep(.493,1.,h));
    c=mix(c,air,smoothstep(.476,.68,h));
    c=mix(c,vec3(.827,.848,.91),ice*.321);
    float d=1.-min(facing,1.);
    float solar=.226*exp(-d*4.9)+.399*exp(-d*28.)+1.04*exp(-d*181.);
    solar*=smoothstep(.283,.594,h);
    // Cloud softens the disk without moving an unoccluded frame's sun.
    float disk=1.-smoothstep(.000037,.000069,d);
    c=mix(c,vec3(1.,.9,.699),solar/(1.+solar));
    c+=vec3(.347,.319,.218)*exp(-d*409.)*(1.-ice*.41);
    c=mix(c,vec3(1.,.996,.914),disk*(1.-.53*ice));
    float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
    c+=.005*dither*sqrt(c);
 }
 diffuseColor.rgb*=c;
`

export function mountainSky(scene,skyTex,sunlight){
 skyTex.colorSpace=T.SRGBColorSpace
 skyTex.wrapS=T.MirroredRepeatWrapping
 skyTex.repeat.x=2
 const shell=new T.SphereGeometry(610,96,48)
 const uv=shell.attributes.uv,xyz=shell.attributes.position
 for(let i=0;i<uv.count;i++){
    const y=xyz.getY(i)/610
    uv.setXY(i,uv.getX(i)-.037,T.MathUtils.clamp(.194+.8*y/Math.sqrt(Math.max(.01,1-y*y)),0,1))
 }
 const highCloud=cirrus()
 const dome=new T.MeshBasicMaterial({map:skyTex,side:T.BackSide,fog:false,toneMapped:false,depthWrite:false})
 dome.onBeforeCompile=shader=>{
   shader.uniforms.highCloud={value:highCloud}
   shader.uniforms.keyDirection={value:new T.Vector3(...sunlight).normalize()}
   shader.vertexShader='varying vec3 skyRay;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n skyRay=position/610.;')
   shader.fragmentShader='varying vec3 skyRay; uniform vec3 keyDirection; uniform sampler2D highCloud;\n'+
      panoramaCode+'\n'+shader.fragmentShader.replace('#include <map_fragment>',daylight)
 }
 const sky=new T.Mesh(shell,dome)
 sky.userData.cirrus=highCloud
 sky.renderOrder=10
 scene.add(sky)
 return sky
}
