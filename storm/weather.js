import * as T from 'three'
import {factory} from './street.js'

const noise=`
float h(vec2 p){ vec3 u=fract(p.xyx*.1031);u+=dot(u,u.yxz+33.33);return fract((u.x+u.y)*u.z); }
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);
}
float fbm(vec2 p){
  mat2 m=mat2(1.69,1.13,-1.13,1.69);
  return noise(p)*.5+noise(m*p)*.25+noise(m*m*p)*.13+noise(m*m*m*p)*.07+noise(m*m*m*m*p)*.05;
}`
function stormClouds(scene,clock,flash){
 const sky=new T.Mesh(new T.SphereGeometry(260,24,12),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:{clock,flash},
   vertexShader:`varying vec3 P; void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float clock,flash; varying vec3 P;
   ${noise}
   void main(){
     vec3 dir=normalize(P-cameraPosition);
     vec2 uv=dir.xz*1.6/max(.12,dir.y+.03);
     float billow=fbm(uv+vec2(clock*.013,2.9));
     float v=fbm(uv*2.+2.*billow);
     float light=clamp((billow+.24*v)*1.4-.22,.0,1.);
     vec3 shade=mix(vec3(.006,.011,.044),vec3(.046,.155,.336),light*light);
     shade*=.59-.53*smoothstep(.16,.39,dir.y);
     float moon=exp(-4.*length(dir.xy-vec2(-.093,.245)));
     shade+=moon*(vec3(.029,.076,.124)+flash*vec3(.32,.54,.86))*(1.4-.72*light);
     gl_FragColor=vec4(mix(shade,vec3(.039,.126,.19),1.-smoothstep(.0,.33,dir.y)),1.);
   }`
 }))
 sky.renderOrder=100
 scene.add(sky)
}
function streaks(scene,clock,flash){
 const rng=factory(128)
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 const count=7900
 const marks=new Float32Array(count*4)
 for(let i=0;i<count;i++)marks.set([rng(),rng(),rng(),rng()],i*4)
 geo.setAttribute('seed',new T.InstancedBufferAttribute(marks,4));geo.instanceCount=count
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock,flash},
   vertexShader:`uniform float clock,flash;
   attribute vec4 seed; varying vec2 v; varying vec3 tint;
   void main(){
     v=uv;
     float t=seed.y-clock*(.37+.23*seed.w);
     float z=4.82-32.*seed.z*seed.z;
     float x=-5.7+fract(seed.x+.327*floor(t))*16.;
     float y=fract(t)*16.;
     x+=(y-8.)*(.105+.054*sin(clock*.56+.1*z));
     float dist=6.-z;
     float size=.063+seed.w*seed.w*.23;
     float width=.004+dist*.0018;
     vec2 q=vec2(position.x*width+position.y*size*.11,position.y*size);
     vec3 p=vec3(x+q.x,y+q.y,z);
     float ripple=exp(-.35*length(p-vec3(-1.86,8.48,1.39)));
     float teal=exp(-.16*length(p-vec3(6.75,9.15,-5.9)));
     tint=vec3(.119,.181,.256)+vec3(.15,.37,.49)*teal+vec3(1.2,.49,.1)*ripple+flash*.5;
     tint*=(.3+seed.w*.7)*smoothstep(.5,3.,dist)*(1.-smoothstep(12.,39.,dist))*.48;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
   fragmentShader:`varying vec2 v; varying vec3 tint;
    void main(){vec2 q=1.-abs(v*2.-1.);gl_FragColor=vec4(tint,q.x*q.y);}`
 })
 const m=new T.Mesh(geo,mat)
 m.frustumCulled=false;m.renderOrder=80;m.layers.set(1);scene.add(m)
}
function plume(scene,clock,origin,size,tone,strength,count,duration){
 const rng=factory(77185)
 const bill=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 const seeds=new Float32Array(count*4)
 for(let i=0;i<count;i++)seeds.set([rng()-.5,rng()-.5,rng()-.5,i/count],i*4)
 bill.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4))
 bill.instanceCount=count
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{clock,origin:{value:new T.Vector3(...origin)},size:{value:new T.Vector3(...size)},tone:{value:new T.Color(...tone)},strength:{value:strength},period:{value:duration}},
  vertexShader:`attribute vec4 seed;uniform vec3 origin,size;uniform float clock,period;
    varying vec3 s;
    varying float age;
    void main(){
      age=fract(clock/period+seed.w);
      s=vec3(uv,seed.x+seed.w);
      float wind=sin(2.1*age+clock*.88+seed.z*.76);
      vec3 center=origin+vec3((seed.x*.43+age*(wind*.37-.22))*size.x,(.15*seed.y+age)*size.y,seed.z*size.z);
      vec4 q=viewMatrix*vec4(center,1.);
      q.xy+=position.xy*vec2(size.x,size.y)*(.5+age*.91);
      gl_Position=projectionMatrix*q;
    }`,
  fragmentShader:`uniform float strength,clock;uniform vec3 tone;
    varying vec3 s;varying float age;
    ${noise}
    void main(){
      float w=length(s.xy-.5);
      if(w>.5)discard;
      float n=fbm(s.xy*3.5+vec2(.23*clock,s.z*12.-clock*.23));
      float a=smoothstep(.0,.13,age)*(1.-smoothstep(.2,1.,age));
      gl_FragColor=vec4(tone,a*strength*(1.-smoothstep(.05,.5,w))*smoothstep(.21,.82,n));
    }`
 })
 const m=new T.Mesh(bill,mat)
 m.frustumCulled=false;m.renderOrder=50;scene.add(m)
}
function glowMap(){
 const c=document.createElement('canvas');c.width=c.height=192
 const g=c.getContext('2d')
 const grad=g.createRadialGradient(96,96,0,96,96,96)
 for(const [r,o] of [[0,1],[.09,.78],[.25,.405],[.53,.127],[.82,.016],[1,0]])grad.addColorStop(r,'rgba(255,255,255,'+o+')')
 g.fillStyle=grad;g.fillRect(0,0,192,192)
 return new T.CanvasTexture(c)
}
export function weather(scene,lobes,hemi,key){
 const clock={value:0},flash={value:0}
 stormClouds(scene,clock,flash)
 streaks(scene,clock,flash)
 plume(scene,clock,[.35,6.1,.0],[.57,.9,.29],[.42,.523,.883],.43,15,2.26)
 plume(scene,clock,[-1.3,.74,-19],[4.85,5.46,2],[.115,.213,.42],.112,10,6.1)
 plume(scene,clock,[3.6,1,-30],[9,7,5],[.361,.205,.275],.16,10,9.2)
 plume(scene,clock,[2.,3,-49],[15,11,6],[.122,.306,.62],.27,12,10.1)
 const map=glowMap()
 function glow(point,color,radius,intensity){
   const mat=new T.SpriteMaterial({color,map,opacity:intensity,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})
   const s=new T.Sprite(mat)
   s.position.set(...point);s.position.z+=.27
   s.scale.setScalar(radius);s.renderOrder=65
   scene.add(s)
 }
 for(const l of lobes)glow(l,0xff8b38,4.2,.49)
 glow([-1.85,8.4,1.43],0xff7622,2.6,.32)
 glow([5.81,8.5,-5.9],0x12baff,7,.119)
 glow([6.04,6,-10.6],0xff1697,6,.175)
 const bolt=(t,a,k)=>Math.exp(-Math.pow((t-a)*k,2))
 return t=>{
   clock.value=t
   const x=(t%21)
   const l=bolt(x,5.52,4.1)+.28*bolt(x,5.93,6.)
   flash.value=l
   key.intensity=.83+1.84*l
   hemi.intensity=.49+.51*l
   scene.fog.color.setRGB(.031+.039*l,.083+.053*l,.177+.082*l)
 }
}
