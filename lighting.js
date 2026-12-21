import * as T from 'three'
import packed from './bake/irradiance.js'
import {naveBounce,naveLight,floorLight} from './sun-nave.js'
import {unpack,reduceStrip} from './sun-atlas.js'

// The two saved terms are independent. One multiplies skylight, the
// other controls the key light, leaving specular and fog view dependent.
const project=`
 vec2 terms = vBaked.x<0. ? vec2(-vBaked.x-.01,vBaked.y) : texture2D(occlusionMap,vBaked).rg;
 #ifdef CUENCA_SOLAR
   if(eveningTime==1.)terms.y=sunsetShadow(vCuenca,normal,terms.y);
 #endif
 float visibleSun = mix(.095,1.,terms.y);
 float diffuseAO = mix(.285,1.05,smoothstep(.02,1.,terms.x));
 #ifdef CATHEDRAL
   visibleSun=mix(.43,1.,terms.y);
   diffuseAO=mix(.357,1.127,terms.x);
 #endif
 #ifdef CUENCA_DUSK
   #ifdef CATHEDRAL
     reflectedLight.indirectDiffuse*=mix(vec3(.889,.962,1.083),vec3(1.),terms.y);
   #else
     // Near sunset the low western sun reaches only upper, exposed
     // walls. The shaded faces still get skylight from the whole dome.
     // At blue hour the direction is a soft rim, independent of the
     // daytime visibility baked into the second channel.
     if(eveningTime==1.){
       reflectedLight.indirectDiffuse*=mix(vec3(.838,.949,1.102),vec3(1.),terms.y);
     }else{
       visibleSun=.53+.41*terms.x;
       reflectedLight.indirectDiffuse*=vec3(.911,.958,1.);
     }
   #endif
 #else
   #ifdef CATHEDRAL
     ${naveLight}
     #ifdef MARBLE_AISLE
       ${floorLight}
     #endif
   #else
     // Occluded walls receive cool skylight, including a face turned
     // completely away from the key (the bake omits rays on back faces).
     float northLight=smoothstep(.0,.46,dot(normal,directionalLights[0].direction))*terms.y;
     vec3 skyTint=mix(vec3(.816,.926,1.127),vec3(1.),northLight);
     reflectedLight.indirectDiffuse*=skyTint*mix(.868,1.106,skyAccess);
   #endif
 #endif
 reflectedLight.indirectDiffuse*=diffuseAO;
 reflectedLight.directDiffuse*=visibleSun*mix(.64,1.,terms.x);
 reflectedLight.directSpecular*=visibleSun;
 reflectedLight.indirectSpecular*=diffuseAO;
`
// The atlas leaves a two-texel border around every chart, so zero is
// never a valid U. Preserve both 16-bit UV coordinates exactly. Encode two
// independent vertex light bytes in V when U is zero. Decode before raster
// interpolation to keep each lighting channel continuous across a triangle.
const decode=`
   vec2 pair=bakedIrradiance;
   float packedLight=pair.y*(1./256.);
   vBaked=pair.x>0.
       ? pair*(1./65535.)
       : vec2(-floor(packedLight)/255.-.01,fract(packedLight)*(256./255.));
`
function receive(m,lightmap,interior,aisle,bounce,rose){
 const old=m.onBeforeCompile,baseKey=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>baseKey+'-bake'+(aisle?'a':interior?'n':'p')
 m.onBeforeCompile=function(shader,renderer){
   old.call(this,shader,renderer)
   shader.uniforms.occlusionMap={value:lightmap}
   let pass='varying vec2 vBaked;\n',sample=''
   let fragment=interior?'#define CATHEDRAL\n':''
   // Three r170 keeps one uniform table per material across all cached
   // programs. Include the daylight samplers when compiling dusk too.
   if(interior){
      shader.uniforms.naveField={value:bounce}
      if(aisle&&rose)shader.uniforms.naveRose={value:rose}
   }
   if(!this.defines?.CUENCA_DUSK){
      if(interior){
         pass+='varying vec3 navePoint;\n'
         sample='navePoint=position;'
         fragment+='uniform highp sampler3D naveField;\n'
         if(aisle&&rose){
            fragment+='#define MARBLE_AISLE\nuniform sampler2D naveRose;\n'
         }
      }else{
         pass+='varying float skyAccess;\n'
         sample='skyAccess=smoothstep(.32,21.,position.y);'
      }
   }
   shader.vertexShader=pass+'attribute vec2 bakedIrradiance;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+decode+sample)
   shader.fragmentShader=pass+fragment+'uniform sampler2D occlusionMap;\n'+shader.fragmentShader.replace('#include <aomap_fragment>','#include <aomap_fragment>\n'+project)
 }
}
function assign(mesh,colors,faces){
 const original=mesh.geometry
 const idx=original.index?.array
 // Only split vertices on UV seams. All small details remain indexed.
 const n=original.attributes.position.count
 const extra=faces.length/8*3
 const uv=new Uint16Array((n+(idx?extra:0))*2)
 for(let i=0;i<n;i++){
   uv[i*2+1]=colors[i*2]*256+colors[i*2+1]
 }
 const g=original
 let indices
 if(idx&&extra){
   indices=n+extra<=65535?new Uint16Array(idx):new Uint32Array(idx)
   g.setIndex(new T.BufferAttribute(indices,1))
   for(const [key,att] of Object.entries(g.attributes)){
     const w=att.itemSize,raw=att.array
     const data=new raw.constructor((n+extra)*w)
     data.set(raw)
     let dst=n*w
     for(let i=0;i<faces.length;i+=8){
        const j=faces[i]+65536*faces[i+1]
        for(let k=j;k<j+3;k++){
          let base=idx[k]*w
          for(let h=0;h<w;h++)data[dst++]=raw[base++]
        }
     }
     g.setAttribute(key,new T.BufferAttribute(data,w,att.normalized))
   }
 }
 let next=n
 for(let i=0;i<faces.length;i+=8){
   const j=faces[i]+65536*faces[i+1]
   for(let k=0;k<3;k++){
     const vertex=indices?(indices[j+k]=next++):j+k
     uv[vertex*2]=faces[i+2+2*k]
     uv[vertex*2+1]=faces[i+3+2*k]
   }
 }
 g.setAttribute('bakedIrradiance',new T.BufferAttribute(uv,2))
}
export async function readLighting(limit=Infinity){
 if(!packed||!globalThis.DecompressionStream)return null
 try{return await unpack(packed,limit)}catch(e){console.warn('Using unbaked lights.',e);return null}
}
export function installLighting(groups,data,maxSize){
 if(!data)return 0
 let {size,pixels}=data
 while(size>maxSize){
   const d=size/2,o=new Uint8Array(d*d*2)
   reduceStrip(pixels,size,o,0)
   pixels=o;size=d
 }
 const tex=new T.DataTexture(pixels,size,size,T.RGFormat)
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
 const materials=new Set(),geometries=new Set()
 const room=groups.find(g=>g.obj.name==='Nave · floor')?.obj.parent
 const rose=room?.getObjectByName('Nave · rose')?.material.map
 const bounce=naveBounce()
 let n=0
 for(const {id,obj,layer} of groups){
   const r=data.models.get(id)
   const g=obj.geometry,m=obj.material
   if(!r||r.n!==g.attributes.position.count||r.m!==(g.index?.count??g.attributes.position.count))continue
   if(geometries.has(g))continue
   geometries.add(g)
   assign(obj,r.colors,r.faces)
   if(!materials.has(m)){receive(m,tex,layer===5,obj.name==='Nave · floor',bounce,rose);materials.add(m)}
   n++
 }
 return n
}

// Smooth highlight compression keeps the detail on marble in direct sun.
// Fade the white balance from indoor bounce lighting to a cooler sky.
export function lighting(renderer,scene,sunlight){
 T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace(
   'vec3 CustomToneMapping( vec3 color ) { return color; }',
   ['vec3 CustomToneMapping(vec3 color){',
    ' color = max(color * toneMappingExposure, vec3(0.0));',
    ' float peak = max(color.r,max(color.g,color.b));',
    ' float hi = max(peak-.68,0.);',
    ' float shoulder = .68+.32*hi/(.32+hi);',
    ' color *= min(1.0,shoulder/max(.0001,peak));',
    ' color = mix(color,vec3(shoulder),.19*hi/(.53+hi));',
    ' float body = smoothstep(.006,.195,dot(color,vec3(.259,.618,.123)));',
    ' return mix(color*vec3(.887,.932,.994)+vec3(.00112,.00148,.00224),color,body);',
    '}'].join('\n'))
 renderer.toneMapping=T.CustomToneMapping
 const fill=new T.HemisphereLight(0xfffcff,0xf4c9b4,1.7)
 const key=new T.DirectionalLight(0xffe7c5,2.38)
 key.position.set(...sunlight)
 scene.add(fill,key,key.target)
 const skylight=new T.Color(0xe4efff),bounce=new T.Color(0xf1f6ff)
 const dust=new T.Color(0xf4debd),mist=new T.Color(0xb4b8bf)
 return p=>{
   const a=p.exterior?1:T.MathUtils.smoothstep(p.d,50,70)
   fill.color.copy(bounce).lerp(skylight,a)
   fill.intensity=1.448+.018*a
   key.intensity=2.316+.822*a
   renderer.toneMappingExposure=1.118-.054*a
   scene.fog.color.copy(dust).lerp(mist,a)
   scene.fog.density=.00435-.00171*a
 }
}
