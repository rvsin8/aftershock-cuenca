import * as T from 'three'

// The rain volume wraps around the viewer, but streaks keep a world position.
// This keeps them from following the camera during a swing or a fast turn.
export function squall(scene,light){
 const n=light?2600:4550
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 const drops=new Float32Array(n*4)
 let seed=17860
 for(let i=0;i<drops.length;i++)drops[i]=((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 geo.setAttribute('droplet',new T.InstancedBufferAttribute(drops,4))
 const uniforms={seconds:{value:0},intensity:{value:0},street:{value:false}}
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute vec4 droplet;
    uniform float seconds; uniform float intensity; uniform bool street;
    varying vec2 q; varying float a;
    void main(){
      float speed=7.2+droplet.w*4.3;
      vec3 delta=vec3(-1.32,-speed,-.41);
      vec3 span=vec3(23.,11.,23.);
      vec3 point=mod(droplet.xyz*span+seconds*delta-cameraPosition+.5*span,span)-.5*span;
      vec3 p=cameraPosition+point;
      float dist=length(point);
      float inFront=smoothstep(1.3,3.8,dist)*(1.-smoothstep(8.6,11.4,dist));
      a=intensity*inFront*(.28+.72*droplet.w);
      if(street)a*=smoothstep(61.5,64.5,-p.z);
      vec4 eye=viewMatrix*vec4(p-delta*position.y*(.011+.009*droplet.x),1.);
      eye.x+=position.x*(.006+.0025*dist);
      gl_Position=projectionMatrix*eye;
      q=uv;
    }`,
  fragmentShader:`varying vec2 q; varying float a;
    void main(){
      vec2 fall=1.-abs(q*2.-1.);
      gl_FragColor=vec4(.39,.642,.91,a*fall.x*fall.y);
      #include <colorspace_fragment>
    }`
 })
 const curtain=new T.Mesh(geo,mat)
 curtain.frustumCulled=false;curtain.renderOrder=32
 curtain.name='Aguacero'
 scene.add(curtain)
 return p=>{
   const street=!(p.exterior||p.south||p.roof)
   curtain.visible=!!p.storm&&(!street||p.d>52)
   if(!curtain.visible)return
   uniforms.street.value=street
   uniforms.seconds.value=p.t
   uniforms.intensity.value=p.softRain?.127:.295
   geo.instanceCount=Math.round(n*(p.softRain?.37:p.quality==='economy'?.66:1))
 }
}
