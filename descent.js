// Surface detail for the route above Santa Ana, down to Parque Calderon.
// Scanned materials (ambientCG, CC0) and the leaf sheet are baked offline by
// bake/descent.py. Shared park materials only change while this route is on
// screen, through one uniform and a texture swap. Their geometry, UVs and
// baked light stay as they are. Compact devices keep the original surfaces.
import * as T from 'three'
import roofColor from './art/descent/roof.webp'
import roofSlope from './art/descent/roof-n.jpg'
import rockColor from './art/descent/rock.webp'
import rockSlope from './art/descent/rock-n.jpg'
import gardenColor from './art/descent/garden.webp'
import gardenSlope from './art/descent/garden-n.jpg'
import leafColor from './art/descent/leaves.webp'
import leafSlope from './art/descent/leaves-n.jpg'
import {random} from './route.js'
import {path} from './roof-path.js'
import {weatherTime} from './roof-shading.js'

const sheets={roofColor,roofSlope,rockColor,rockSlope,gardenColor,gardenSlope,leafColor,leafSlope}

// Only the camera and the drawn frame read this module. The mission, its
// collisions and the replay data never do.
export function loadDescent(anisotropy=4){
 const loader=new T.TextureLoader()
 const jobs=Object.entries(sheets).map(async([name,url])=>{
   const t=await loader.loadAsync(url)
   t.anisotropy=anisotropy
   if(name.endsWith('Color'))t.colorSpace=T.SRGBColorSpace
   if(/^(rock|garden)/.test(name))t.wrapS=t.wrapT=T.RepeatWrapping
   return [name,t]
 })
 return Promise.all(jobs).then(Object.fromEntries)
}

const frame=`
 // Tangents from screen derivatives. No extra vertex attributes.
 vec3 onSlope(vec2 slope,vec2 uv,vec3 n){
   vec3 p=dFdx(vViewPosition),q=dFdy(vViewPosition);
   vec2 s=dFdx(uv),t=dFdy(uv);
   vec3 a=cross(q,n),b=cross(n,p);
   vec3 u=a*s.x+b*t.x,v=a*s.y+b*t.y;
   float k=inversesqrt(max(max(dot(u,u),dot(v,v)),1e-20));
   return normalize(-(u*slope.x+v*slope.y)*k+n*sqrt(max(.06,1.-dot(slope,slope))));
 }
 float grainAt(vec2 p){
   vec2 a=floor(p),f=fract(p);f*=f*(3.-2.*f);
   vec4 h=fract(sin(vec4(dot(a,vec2(27.1,61.7)),dot(a+vec2(1,0),vec2(27.1,61.7)),dot(a+vec2(0,1),vec2(27.1,61.7)),dot(a+1.,vec2(27.1,61.7))))*4375.85);
   return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
 }`
function extend(m,key,uniforms,{before='',color='',slope='',light=''}){
 const old=m.onBeforeCompile,name=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>name+'-descent-'+key
 m.onBeforeCompile=function(s,r){
   old.call(this,s,r)
   Object.assign(s.uniforms,uniforms)
   s.vertexShader='varying vec3 vPlace; varying float vMottle;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
     vec4 placed=vec4(transformed,1.);
     #ifdef USE_INSTANCING
       placed=instanceMatrix*placed;
     #endif
     vPlace=(modelMatrix*placed).xyz;
     // Slow drift of tone from spray to spray, worked out per vertex.
     vMottle=.5+.25*sin(vPlace.x*1.3+1.7*sin(vPlace.z*.8))+.25*sin(vPlace.z*1.9+vPlace.y*1.1);`)
   s.fragmentShader='varying vec3 vPlace; varying float vMottle; uniform float descentOn; uniform float rainTime;\n'+before+'\n'+
     s.fragmentShader.replace('#include <clipping_planes_pars_fragment>','#include <clipping_planes_pars_fragment>\n'+frame)
      .replace('#include <map_fragment>','#include <map_fragment>\n'+color)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+slope)
      .replace('#include <aomap_fragment>','#include <aomap_fragment>\n'+light)
 }
 m.needsUpdate=true
}

const recipes={
 Gardens:maps=>({uniforms:{groundTint:{value:maps.gardenColor},groundSlope:{value:maps.gardenSlope}},
   before:'uniform sampler2D groundTint,groundSlope;',
   color:`
    vec2 lawn=vec2(vPlace.x,-vPlace.z)*.37;
    if(descentOn>.5){
      float broad=grainAt(lawn*1.1+3.1);
      vec3 turf=texture2D(groundTint,lawn).rgb;
      // A second, turned scale hides the repeat from the top of the ramp.
      vec3 far=texture2D(groundTint,mat2(.8,.6,-.6,.8)*lawn*.31).rgb;
      turf=mix(turf,far,.42)*mix(.62,1.38,broad);
      // The beds carry a strong green vertex color. Undo it here.
      diffuseColor.rgb=turf*vec3(4.5,3.05,13.);
    }`,
   slope:`
    if(descentOn>.5){
      vec2 s=texture2D(groundSlope,lawn).xy*2.-1.;
      vec3 up=normalize((viewMatrix*vec4(s.x*.8,1.,-s.y*.8,0.)).xyz);
      normal=normalize(mix(normal,up,.8));
    }`}),
 Foliage:maps=>({swap:maps.leafColor,uniforms:{leafSlopes:{value:maps.leafSlope}},
   before:'uniform sampler2D leafSlopes;',
   color:`
    if(descentOn>.5){
      if(sampledDiffuseColor.a<.4)discard;
      diffuseColor.rgb*=mix(vec3(.80,.84,.92),vec3(1.02,1.02,.90),vMottle)/sampledDiffuseColor.a;
    }`,
   slope:`
    vec3 leafLight=vec3(0.,0.,1.);
    if(descentOn>.5){
      leafLight=texture2D(leafSlopes,vMapUv).xyz;
      normal=onSlope((leafLight.xy*2.-1.)*.9,vMapUv,normal);
      float v=dot(diffuseColor.rgb,vec3(.3,.59,.11));
      diffuseColor.rgb=mix(vec3(v),diffuseColor.rgb,.72)*mix(.40,1.22,smoothstep(.22,.78,leafLight.z));
    }`,
   light:`
    #if NUM_DIR_LIGHTS>0
    if(descentOn>.5){
      // Thin leaves pass a little of the light that reaches their backs.
      float through=max(0.,-dot(normal,directionalLights[0].direction));
      reflectedLight.directDiffuse+=.30*through*leafLight.z*diffuseColor.rgb*directionalLights[0].color*RECIPROCAL_PI*vec3(1.1,1.05,.5);
    }
    #endif`}),
 'Rose and grey paving':()=>({uniforms:{},
   slope:`
    if(descentOn>.5){
      // Joints and worn faces read as relief under the lanterns.
      float h=dot(texture2D(map,vMapUv,1.6).rgb,vec3(.4,.45,.15));
      vec3 p=dFdx(-vViewPosition),q=dFdy(-vViewPosition);
      vec3 a=cross(q,normal),b=cross(normal,p);
      float det=dot(p,a);
      float near=1.-smoothstep(.35,1.6,length(fwidth(vMapUv))*150.);
      vec3 g=sign(det)*(dFdx(h)*a+dFdy(h)*b)*.020*near;
      normal=normalize(abs(det)*normal-g);
    }`})
}
recipes['Araucaria']=recipes['Palms']=()=>({uniforms:{},color:`
    if(descentOn>.5){
      float v=dot(diffuseColor.rgb,vec3(.3,.59,.11));
      diffuseColor.rgb=mix(vec3(v),diffuseColor.rgb,.82)*mix(.78,1.12,vMottle);
    }`})

// A closed stone: facets cut from a sphere, then worn. Detail levels share
// the same function, so the outline survives a change of level.
export function stone(detail,seed=1){
 const g=new T.IcosahedronGeometry(1,detail),r=random(seed),p=g.attributes.position,v=new T.Vector3()
 const cuts=Array.from({length:13},()=>{
   const n=new T.Vector3(r()-.5,(r()-.5)*.9,r()-.5).normalize()
   return [n,.63+.27*r()]
 })
 for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).normalize()
   const {x,y,z}=v
   let R=1.05
   for(const [n,d] of cuts){const c=n.dot(v);if(c>.05)R=Math.min(R,d/c)}
   R+=.032*Math.sin(5.1*x+3.7*z)*Math.sin(4.3*y+1.2)+.017*Math.sin(11*x+9*y-7*z)
   p.setXYZ(i,x*R,y*R,z*R)
 }
 // Blend shallow angles and leave the fractured edges crisp.
 g.computeVertexNormals()
 const faces=g.attributes.normal.clone(),near=new Map()
 const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(q=>Math.round(q*4096)).join()
 for(let i=0;i<p.count;i++){const k=key(i);if(!near.has(k))near.set(k,[]);near.get(k).push(i)}
 const a=new T.Vector3(),b=new T.Vector3()
 for(const list of near.values())for(const i of list){
   a.fromBufferAttribute(faces,i);v.copy(a)
   for(const j of list){b.fromBufferAttribute(faces,j);if(j!==i&&a.dot(b)>.80)v.add(b)}
   v.normalize();g.attributes.normal.setXYZ(i,v.x,v.y,v.z)
 }
 return g
}
export function stoneMaterial(maps,on,time,scale=.55){
 const m=new T.MeshLambertMaterial({name:'Andesite'})
 extend(m,'stone',{stoneTint:{value:maps.rockColor},stoneSlope:{value:maps.rockSlope},descentOn:on,rainTime:time},{
   before:'uniform sampler2D stoneTint,stoneSlope; varying vec3 vRock,vRockNormal; varying float vRockSize;',
   color:`
    vec3 w=pow(abs(normalize(vRockNormal)),vec3(5.));w/=w.x+w.y+w.z;
    vec3 k=vRock*${scale.toFixed(3)};
    diffuseColor.rgb*=texture2D(stoneTint,k.zy).rgb*w.x+texture2D(stoneTint,k.xz).rgb*w.y+texture2D(stoneTint,k.xy).rgb*w.z;`,
   slope:`
    vec2 cut=(texture2D(stoneSlope,k.zy).xy*w.x+texture2D(stoneSlope,k.xz).xy*w.y+texture2D(stoneSlope,k.xy).xy*w.z)*2.-1.;
    normal=onSlope(cut*.85,abs(vRockNormal.y)>.6?vRock.xz:abs(vRockNormal.x)>.6?vRock.zy:vRock.xy,normal);
    // Moss settles on level faces of the larger stones.
    vec3 lift=(vec4(normal,0.)*viewMatrix).xyz;
    float moss=smoothstep(.45,.93,lift.y+.35*cut.x)*smoothstep(.16,.42,vRockSize)*smoothstep(.34,.66,grainAt(vPlace.xz*5.+vPlace.y*4.));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.115,.030)*(.7+cut.y),.78*moss);
    if(rainTime>=0.)diffuseColor.rgb*=.74;`,
   light:`
    if(rainTime>=0.){
      vec3 e=normalize(vViewPosition);
      float f=1.-max(0.,dot(e,normal));
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.21,.18,.16)+vec3(.035,.066,.10)*(f*f*f+.09)*smoothstep(-.2,.8,lift.y);
    }`
 })
 const old=m.onBeforeCompile
 m.onBeforeCompile=function(s,r){
   old.call(this,s,r)
   s.vertexShader='varying vec3 vRock,vRockNormal; varying float vRockSize;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     vRockSize=1.;
     #ifdef USE_INSTANCING
       vec3 dim=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
       vRockSize=dim.x;
       vRock=position*max(dim,vec3(.12))+instanceMatrix[3].xyz*.37;
     #else
       vRock=position;
     #endif
     vRockNormal=normal;`)
 }
 return m
}

// Curved, tapering blades. The normals lean upwards, which keeps a tuft
// matched to the lawn below it. The far level is a fifth of the triangles.
function tuft(blades,segments,seed){
 const r=random(seed),position=[],normal=[],color=[],index=[]
 for(let i=0;i<blades;i++){
   const a=i*2.4+r()*.8,lean=.13+.34*r(),h=.55+.45*r(),w=(blades>5?.019:.040)*(.8+.5*r())
   const x=Math.cos(a),z=Math.sin(a),o=.10*Math.sqrt(r()),base=position.length/3
   for(let s=0;s<=segments;s++){
     const t=s/segments,q=o+lean*t*t,half=s===segments?0:w*(1-t*.62)
     for(const side of s===segments?[0]:[-1,1]){
       position.push(x*q-z*half*side,h*t*(1-.17*t),z*q+x*half*side)
       const n=new T.Vector3(x*.34-z*side*.3,1,z*.34+x*side*.3).normalize()
       normal.push(n.x,n.y,n.z)
       const l=.36+.72*t
       color.push(l*(.94+.12*t),l,l*.92)
     }
   }
   for(let s=0;s<segments;s++){
     const j=base+s*2
     index.push(j,j+1,j+2)
     if(s<segments-1)index.push(j+1,j+3,j+2)
   }
 }
 const g=new T.BufferGeometry()
 g.setIndex(index)
 for(const [k,v] of Object.entries({position,normal,color}))g.setAttribute(k,new T.Float32BufferAttribute(v,3))
 return g
}

function dressing(scene,garden,maps,on,fast){
 const root=new T.Group();root.name='Descent · Parque Calderon'
 const time=weatherTime(scene),r=random(90533)
 const sample=[]
 for(let s=246;s<=303;s+=.5)sample.push(path(s))
 const reach=(x,d)=>{
   let v=1e9
   for(const p of sample)v=Math.min(v,(p.x-x)**2+(p.d-d)**2)
   return Math.sqrt(v)
 }
 // Scatter over the real planting beds, by area. Nothing is placed on a
 // walk, so the course outline and its clearances are untouched.
 const p=garden.geometry.attributes.position.array,ix=garden.geometry.index.array
 const m=garden.matrixWorld,a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),q=new T.Vector3()
 const blades=[],rocks=[]
 for(let i=0;i<ix.length;i+=3){
   a.fromArray(p,ix[i]*3).applyMatrix4(m);b.fromArray(p,ix[i+1]*3).applyMatrix4(m);c.fromArray(p,ix[i+2]*3).applyMatrix4(m)
   const area=Math.abs((b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x))*.5
   if(area<.2||Math.max(a.y,b.y,c.y)-Math.min(a.y,b.y,c.y)>.05)continue
   for(let n=Math.floor(area*15+r());n>0;n--){
     let u=r(),v=r();if(u+v>1){u=1-u;v=1-v}
     q.copy(a).addScaledVector(b,u).addScaledVector(c,v).addScaledVector(a,-u-v)
     const k=reach(q.x,-q.z),patch=Math.sin(q.x*1.7+1.3*Math.sin(q.z*.9))*Math.sin(q.z*1.4)
     if(k>25||k<3.2)continue
     if(r()<Math.min(1,13/k)*(.72+.5*patch))blades.push([q.x,q.y,q.z,(.20+.24*r())*(1+.35*patch),r()*6.28,.8+.35*r(),r()])
     if(rocks.length<150&&k>4.4&&k<18&&r()<.009){
       const S=.16+.34*r()**2
       rocks.push([q.x,q.y+S*.18,q.z,S,r()*6.28,.55+.3*r(),r()])
       for(let j=0;j<3;j++){
         const t=r()*6.28,e=S*(.17+.27*r()),d=S*1.1+e*(.6+r())
         rocks.push([q.x+Math.cos(t)*d,q.y+e*.2,q.z+Math.sin(t)*d,e,r()*6.28,.55+.3*r(),r()])
       }
     }
   }
 }
 // Broken cornice swept to the foot of each kerb, clear of the 2.9 m deck.
 for(let i=0;i<34;i++){
   const e=path(284.5+16*r(),(i%2?1:-1)*(3.45+.55*r())),S=.035+.085*r()**2
   rocks.push([e.x,.055+S*.3,-e.d,S,r()*6.28,.6+.3*r(),2+r()])
 }
 const grass=new T.MeshLambertMaterial({name:'Lawn blades',vertexColors:true,side:T.DoubleSide})
 extend(grass,'blades',{descentOn:on,rainTime:time},{slope:'normal*=faceDirection;',light:`
   if(rainTime>=0.)reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.13,.15,.15);`})
 const wind={value:0},sway=grass.onBeforeCompile
 grass.onBeforeCompile=function(s,x){
   sway.call(this,s,x)
   s.uniforms.breeze=wind
   s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     #ifdef USE_INSTANCING
       float gust=sin(breeze*1.9+instanceMatrix[3].x*.7+instanceMatrix[3].z*.5)+.4*sin(breeze*5.3+instanceMatrix[3].x*3.);
       transformed.xz+=vec2(.075,.034)*gust*position.y*position.y;
     #endif`)
 }
 const rock=stoneMaterial(maps,on,time)
 const dummy=new T.Object3D(),tone=new T.Color()
 function layer(items,near,far,material,split,limit,tint,flat){
   const levels=[near,far].map((g,i)=>{
     const mesh=new T.InstancedMesh(g,material,items.length)
     mesh.name=material.name+(i?' · far':' · near')
     mesh.frustumCulled=false;mesh.count=0;mesh.userData.lamplit=true
     mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
     mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(items.length*3),3).setUsage(T.DynamicDrawUsage)
     root.add(mesh)
     return mesh
   })
   const cache=items.map(t=>{
     const [x,y,z,S,turn,ratio,v]=t
     dummy.position.set(x,y,z)
     dummy.rotation.set(flat?0:v*.7,turn,flat?0:v*.5-.2)
     dummy.scale.set(S*(flat?1.2:1),S*(flat?1.35:ratio),S*(flat?1.2:.82+.3*v%1.2))
     dummy.updateMatrix()
     tint(tone,v)
     return {x,z,S,m:dummy.matrix.toArray(),c:tone.toArray()}
   })
   return (e,sin,cos,density)=>{
     levels[0].count=levels[1].count=0
     for(let i=0;i<cache.length;i++){
       const t=cache[i],dx=t.x-e.x,dz=t.z+e.d,k=Math.hypot(dx,dz)
       if(k>limit*(flat?1:.6+t.S*2)||(flat&&(i%100)/100>density*(k<split?1:.8)))continue
       // Drop what lies behind the eye, with slack until the next update.
       if(dx*sin+dz*cos>4.5)continue
       const mesh=levels[k<split*(flat?1:.45+t.S*2)?0:1],n=mesh.count++
       mesh.instanceMatrix.array.set(t.m,n*16);mesh.instanceColor.array.set(t.c,n*3)
     }
     for(const l of levels){
       l.visible=l.count>0
       if(!l.count)continue
       for(const [at,w] of [[l.instanceMatrix,16],[l.instanceColor,3]]){
         at.clearUpdateRanges();at.addUpdateRange(0,l.count*w);at.needsUpdate=true
       }
     }
   }
 }
 const layers=[
   layer(blades,tuft(8,2,71),tuft(4,1,17),grass,8.5,32,(o,v)=>o.setRGB(.085+.085*v,.150+.045*v,.034+.016*v),true),
   layer(rocks,stone(4,5),stone(1,5),rock,13,46,(o,v)=>v>=2?o.setRGB(.92,.62,.46).multiplyScalar(.75+.3*(v-2)):o.setScalar(.72+.42*v),false)
 ]
 scene.add(root)
 let x=1e9,d=1e9,yaw=9,rank=''
 return p=>{
   // Below the terraces only. The gardens cannot be seen from the nave.
   root.visible=!!p.roof&&p.distance>236
   if(!root.visible)return
   wind.value=p.t
   if(Math.hypot(p.x-x,p.d-d)<1.4&&Math.abs(p.yaw-yaw)<.12&&rank===p.quality)return
   x=p.x;d=p.d;yaw=p.yaw;rank=p.quality
   for(const l of layers)l(p,Math.sin(yaw),Math.cos(yaw),(rank==='economy'?.35:rank==='balanced'?.7:1)*(fast?.6:1))
 }
}

export function createDescent(scene,set,maps,fast){
 const on={value:0},time=weatherTime(scene),swaps=[]
 let garden
 set.parkland.traverse(o=>{
   if(!o.isMesh)return
   if(o.name==='Gardens')garden=o
   const recipe=recipes[o.name]?.(maps)
   if(!recipe)return
   extend(o.material,o.name.replace(/\W/g,''),{descentOn:on,rainTime:time,...recipe.uniforms},recipe)
   if(recipe.swap)swaps.push([o.material,o.material.map,recipe.swap])
 })
 const dress=garden&&dressing(scene,garden,maps,on,fast)
 let active=false
 const update=p=>{
   const next=!!p.roof
   if(next!==active){
     active=next;on.value=next?1:0
     for(const [m,a,b] of swaps)m.map=next?b:a
   }
   dress?.(p)
 }
 return update
}

// A light grade, after the hour is set. Distant roofs and hills separate by
// a paler, less saturated haze in place of a flat navy.
export function gradeDescent(scene,p){
 if(!p.roof)return
 const {fog}=scene
 if(p.sky===2){fog.color.setHex(p.storm?0x34506f:0x4a547a);fog.density*=p.storm?.86:.95}
}
