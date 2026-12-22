import * as T from 'three'
import {runner} from './runner.js'
import {balcony} from './balcony.js'
import {domes} from './domes.js'
import {fronts} from './fronts.js'
import {traffic} from './traffic.js'
import {street} from './street.js'
import {weather} from './weather.js'

function target(hdr,depth=false,samples=0){
 return new T.WebGLRenderTarget(8,8,{type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:depth,samples})
}
const fullscreen=`varying vec2 v;
 void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
const diffuse=`varying vec2 v; uniform sampler2D inputMap; uniform vec2 tap;uniform bool threshold;
 void main(){
  vec3 a=texture2D(inputMap,v+tap).rgb+texture2D(inputMap,v-tap).rgb;
  vec2 b=vec2(tap.x,-tap.y);
  a+=texture2D(inputMap,v+b).rgb+texture2D(inputMap,v-b).rgb;
  a=a*.25;
  if(threshold)a*=smoothstep(.28,1.12,max(a.x,max(a.y,a.z)));
  gl_FragColor=vec4(min(a,vec3(7.)),1.);
 }`
const grade=`varying vec2 v;uniform sampler2D frame,haze1,haze2,haze3,haze4,haze5; uniform float clock;
 float dither(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 void main(){
  vec2 uv=v;
  vec2 edge=v-.5;
  float radius=dot(edge,edge);
  vec2 a=edge*radius*.0031;
  vec3 col=texture2D(frame,uv).rgb;
  col.r=texture2D(frame,uv+a).r;
  col.b=texture2D(frame,uv-a).b;
  vec3 glow=texture2D(haze1,v).rgb*.145+texture2D(haze2,v).rgb*.145+texture2D(haze3,v).rgb*.18+texture2D(haze4,v).rgb*.27+texture2D(haze5,v).rgb*.26;
  col=col*vec3(.86,.977,1.03)+glow*.355;
  col*=1.04-smoothstep(.02,.50,radius)*.69;
  col=max(vec3(0.),col-vec3(.0013,.0014,.001));
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb=(gl_FragColor.rgb-.42)*1.055+.42;
  gl_FragColor.rgb+=vec3(.009,.02,.026)+.019*(dither(gl_FragCoord.xy+floor(clock*24.))-.5);
 }`
function lens(renderer,hdr,main){
 const plate=new T.Scene(),cam=new T.Camera()
 const passes=Array.from({length:5},()=>target(hdr))
 const uniforms={clock:{value:0},frame:{value:main.texture}}
 passes.forEach((p,i)=>uniforms['haze'+(i+1)]={value:p.texture})
 const result=new T.ShaderMaterial({uniforms,vertexShader:fullscreen,fragmentShader:grade,depthWrite:false,depthTest:false})
 const reduce=new T.ShaderMaterial({uniforms:{inputMap:{value:null},tap:{value:new T.Vector2()},threshold:{value:false}},vertexShader:fullscreen,fragmentShader:diffuse,depthWrite:false,depthTest:false})
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),reduce);quad.frustumCulled=false;plate.add(quad)
 function draw(t){
   let src=main
   quad.material=reduce
   for(let i=0;i<passes.length;i++){
     const dst=passes[i]
     dst.setSize(Math.max(2,src.width>>1),Math.max(2,src.height>>1))
     renderer.setRenderTarget(dst)
     const u=reduce.uniforms
     u.inputMap.value=src.texture;u.threshold.value=i===0
     u.tap.value.set(.79/src.width,.79/src.height)
     renderer.render(plate,cam)
     src=dst
   }
   quad.material=result
   uniforms.clock.value=t
   renderer.setRenderTarget(null)
   renderer.render(plate,cam)
 }
 draw.dispose=()=>{passes.forEach(p=>p.dispose());quad.geometry.dispose();result.dispose();reduce.dispose()}
 return draw
}
export function shot(canvas,{film=false}={}){
 const renderer=new T.WebGLRenderer({canvas,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:film})
 const scene=new T.Scene()
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.835
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const gl=renderer.getContext()
 const fast=/swiftshader|llvmpipe/i.test(gl.getExtension('WEBGL_debug_renderer_info')?gl.getParameter(37446):'')
 const mirror=target(hdr,true)
 const samples=film||!fast&&navigator.deviceMemory>=8?4:0
 const main=target(hdr,true,samples)
 const finish=lens(renderer,hdr,main)
 scene.background=new T.Color(0x123468);scene.fog=new T.FogExp2(0x254d86,.011)
 const camera=new T.PerspectiveCamera(47,1,.04,360)
 camera.layers.enable(1)
 const reflected=new T.PerspectiveCamera(47,1,.04,360)
 const sky=new T.HemisphereLight(0x9fbaff,0x61434b,.65)
 const key=new T.DirectionalLight(0x72baff,1.1);key.position.set(4,15,-8)
 function point(hex,c,d,x,y,z){
   const l=new T.PointLight(hex,c,d,2)
   l.position.set(x,y,z);scene.add(l)
 }
 scene.add(key,sky)
 point(0xff611b,4.52,6.5,-1.8,8.4,1.4)
 point(0x1bbcff,8.8,9.,2.9,9.2,.16)
 point(0x0bc4ff,39.,12.,6.4,8.94,-5.78)
 point(0xff1962,23.,9.,6.1,5.71,-10.26)
 point(0xff4e10,2.28,2.02,-1.74,8.32,2.35)
 const road=street(scene,mirror)
 const church=domes(scene)
 church.root.position.z=-80
 const steps=[fronts(scene),church,traffic(scene),weather(scene,road.lobes,sky,key)]
 const close=new T.Group()
 steps.push(balcony(close),runner(close))
 close.traverse(o=>o.layers.set(1));scene.add(close)
 let w,h
 function resize(width,height){
   w=Math.max(4,Math.round(width));h=Math.max(4,Math.round(height))
   renderer.setSize(w,h,false);main.setSize(w,h)
   const factor=film?.67:.45
   mirror.setSize(Math.round(w*factor),Math.round(h*factor))
   reflected.aspect=camera.aspect=w/h
 }
 function draw(t,pointerX=0,pointerY=0){
   const a=(1-Math.cos(t*Math.PI/5.65))*.5
   const tall=T.MathUtils.clamp((1.47-camera.aspect)/.95,0,1)
   const x=.053+a*.024+.093*pointerX-.37*tall
   camera.position.set(x,7.617-.043*a+Math.sin(t*.88)*.008+pointerY*.048,5.36-.352*a+.54*tall)
   camera.rotation.set(-.055-.012*a-pointerY*.053,-.009-.027*a-pointerX*.091+.063*tall,0,'YXZ')
   camera.fov=47-1.05*a+12*tall;camera.updateProjectionMatrix()
   reflected.position.copy(camera.position);reflected.position.y*=-1
   reflected.rotation.set(-camera.rotation.x,camera.rotation.y,0,'YXZ')
   reflected.fov=camera.fov;reflected.updateProjectionMatrix()
   for(const update of steps)update(t)
   road.step(t,w,h)
   renderer.setRenderTarget(mirror)
   renderer.render(scene,reflected)
   renderer.setRenderTarget(main)
   renderer.render(scene,camera)
   finish(t)
 }
 function dispose(){
   const materials=new Set(),maps=new Set()
   scene.traverse(obj=>{
     if(obj.geometry)obj.geometry.dispose()
     if(obj.material)for(const mat of [obj.material].flat())materials.add(mat)
   })
   for(const mat of materials){
     for(const attr of Object.values(mat))if(attr?.isTexture)maps.add(attr)
     for(const {value} of Object.values(mat.uniforms||{}))if(value?.isTexture)maps.add(value)
     mat.dispose()
   }
   for(const map of maps)map.dispose()
   finish.dispose();main.dispose();mirror.dispose()
   renderer.dispose();renderer.forceContextLoss()
 }
 return {draw,resize,dispose,fast}
}
