// A recirculating splash pad. Each strand and its flight time are generated
// once. The upward pressure pulse travels down the arc under gravity and is
// shared with the droplets. No CPU mesh edits during playback.
import * as T from 'three'
import {artisan,tau,bronze,stone,slate} from './extension-geometry.js'
import {poolX as x,poolD as d} from './extension-plan.js'
const {sin,cos,PI}=Math
const varying=`
 varying vec3 v;
 varying vec2 q;
 uniform float clock,sky;
`
const sprayVertex=varying+`
 attribute vec4 source;
 attribute vec4 flight;
 void main(){
   float t=flight.x;
   if(source.w>0.) t=fract(t+clock*flight.y);
   float pressure=clock-1.24*t;
   float lift=1.+.14*sin(pressure*1.938+flight.w)+.079*cos(pressure*2.33+flight.w);
   float height=4.*t*(1.-t)*source.z*lift;
   vec3 p=position;
   p.xz+=t*source.xy;
   p.y+=height;
   p.xz+=.016*height*vec2(sin(29.*t-9.*clock+flight.w),cos(23.*t+3.*clock));
   if(source.w>0.) {
     p.xz+=t*source.w*vec2(sin(flight.w*24.),cos(flight.w*24.));
     p+=(vec3(uv.x,uv.y,0.)*mat3(viewMatrix))*flight.z;
   }
   v=vec3(t,flight.w,source.w);
   q=uv;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`
const sprayFrag=varying+`
 void main(){
    float t=v.x;
    float glint=.5+.5*sin(v.y+108.*t-25.*clock);
    float a=.72-.23*t+.186*glint;
    float f=fract(glint+2.*q.x);
    if(v.z>0.){if(dot(q,q)>.944)discard;a=.75;}
    vec3 light=sky<.5?vec3(.41,.71,.87):sky<1.5?vec3(.592,.446,.36):vec3(.092,.477,.83);
    gl_FragColor=vec4(light*(.63+f*.53)+pow(glint,5.)*.61,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
 }`
const poolVertex=varying+`
 void main(){
   v=position;
   q=(position.xz-vec2(110.97,96.72));
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
const poolFrag=varying+`
 void main(){
   float r=length(q);
   float a=atan(q.x,q.y);
   float t=clock;
   float wave=sin(31.*q.y+6.*q.x+3.3*t)+cos(26.*q.x-2.7*t+5.*q.y)+sin(55.*q.y-3.63*t-12.*q.x);
   vec3 eye=normalize(cameraPosition-v);
   float fresnel=pow(clamp(1.-eye.y+.036*wave,0.,1.),3.);
   float caustic=.5+.5*sin(r*24.-t*7.+wave);
   float sun=pow(caustic,6.);
   vec2 uv=q+.026*wave;
   float dist=length(fract(uv*3.)-.5);
   float tile=.92+.135*sin(3.47*floor(uv.x*3.)+6.19*floor(uv.y*3.))+.066*dist;
   vec3 bed=vec3(.063,.212,.229)*tile;
   vec3 day=vec3(.49,.666,.781);
   if(sky>.5) day=sky>1.5?vec3(.054,.081,.132):vec3(.68,.344,.227);
   vec3 water=mix(sky>1.5?bed*.36:bed,day,fresnel);
   float flares=smoothstep(.897,1.,cos(a*12.)*.5+.5)*exp(-abs(r-1.68)*4.);
   float spray=exp(-r*4.)+flares+exp(-abs(r-2.91)*16.)*.235;
   water+=vec3(.44,.69,.74)*(.081*sun+spray*(.49+sun+.084*wave));
   if(sky>1.5)water+=vec3(.16,.573,.93)*spray;
   gl_FragColor=vec4(water*mix(.61,1.,smoothstep(3.08,3.32,6.39-r)),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`

export function pileta(materials){
 const g=artisan('Pileta',materials,7430)
 const {r,turn}=g
 const uniforms={clock:{value:0},sky:{value:0}}
 const group=new T.Group()
 group.name='Plaza de San Francisco · Agua'
 group.userData.animate=p=>{uniforms.clock.value=p.t||0;uniforms.sky.value=p.sky||0}
 function build(vertexShader,fragmentShader,transparent,fields,I){
   const mat=new T.ShaderMaterial({name:'Agua de San Francisco',vertexShader,fragmentShader,
     transparent,depthWrite:!transparent,side:T.DoubleSide,uniforms})
   mat.forceSinglePass=true
   const geo=new T.BufferGeometry()
   for (const [name,array] of Object.entries(fields)){
     geo.setAttribute(name,new T.Float32BufferAttribute(array,name==='position'?3:name==='uv'?2:4))
   }
   geo.setIndex(I)
   geo.boundingSphere=new T.Sphere(new T.Vector3(x,1,-d),4.998)
   const mesh=new T.Mesh(geo,mat)
   mesh.userData.dynamic=true
   group.add(mesh)
 }
 const surface=[x,.032,-d],floor=[]
 for(let i=0;i<=96;i++){
   surface.push(x+3.38*cos(tau*i/96),.032,-d+3.38*sin(tau*i/96))
   if(i>0)floor.push(0,i,i+1)
 }
 build(poolVertex,poolFrag,false,{position:surface},floor)
 const position=[],uv=[],source=[],flight=[],I=[]
 function stream(a,rad,end,Y,w,phase){
   const dx=sin(a),dz=cos(a),u=x+rad*dx,v=-d+rad*dz
   turn(u,-v,.029,[[0,.089],[.014,.093,slate],[.028,.053,bronze],[.035,0,stone]],9)
   const vertex=(t,p,q,drop=0,spread=0,height=Y,seed=phase)=>{
     const s=position.length/3
     position.push(u+(drop?0:p*w),.048,v+(drop?0:q*w))
     uv.push(p,q)
     source.push((end-rad)*dx,(end-rad)*dz,height,spread)
     flight.push(t,1/Math.sqrt(8*height/9.81),drop,seed)
     return s
   }
   for(let i=0;i<=24;i++)for(let j=0;j<4;j++){
     const t=i/24,f=j*PI*.5
     const s=vertex(t,cos(f),sin(f))
     if(i){
       const n=j===3?s-3:s+1
       I.push(s-4,n-4,n,s-4,n,s)
     }
   }
   for(let i=0;i<34;i++){
     const t=r(),radius=.008+r()*.027,spray=.073+r()*.333,h=Y*(.44+.64*r()),seed=phase+r()
     const s=position.length/3
     for(const [p,q] of [[-1,-1],[1,-1],[1,1],[-1,1]])vertex(t,p,q,radius,spray,h,seed)
     I.push(s,s+1,s+2,s,s+2,s+3)
   }
 }
 for(let i=0;i<12;i++)stream(i*tau/12,2.91,1.68,.926,.027,i*PI/3)
 for(let i=0;i<8;i++)stream(i*tau/8,.63,1.9,1.66,.039,0)
 for(let i=0;i<5;i++)stream(i*tau/5,.087,.422,2.81,.054,i*.397)
 build(sprayVertex,sprayFrag,true,{position,uv,source,flight},I)
 group.add(g.finish())
 return group
}
