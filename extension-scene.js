// Place the detailed district only where a street or a mission roof opens
// a sight line. Keep the distant mesh in its authored state in every other
// mode. In particular the gallery's pre-existing Carmen replacement may
// switch independently on approach or when leaving a photo.
import * as T from 'three'
import district from './district.json' with {type:'json'}
import {paintPlaza} from './extension-art.js'
import {paving,faroles,fixtures} from './extension-square.js'
import {pileta} from './extension-fountain.js'
import {letters} from './extension-letters.js'
import {mercado,ceramica} from './extension-market.js'
import {forja} from './extension-forja.js'
import {portales,calle,cordovaStreet} from './extension-streets.js'
import {leon} from './extension-leon.js'
import {iglesia} from './extension-iglesia.js'

function oldBuilding(x,d,poly){
 let inside=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
   const [a,b]=poly[j],[c,h]=poly[i],u=c-a,v=h-b
   if((d>b)!==(d>h)&&x<a+(d-b)*u/v)inside=!inside
   const t=Math.max(0,Math.min(1,((x-a)*u+(d-b)*v)/(u*u+v*v)))
   if((x-a-u*t)**2+(d-b-v*t)**2<.055)return true
 }
 return inside
}
function stockModels(scene){
 const church=district.blocks.find(([id])=>id===673333866)[2]
 const entries=[]
 const root=scene.getObjectByName('Centro Histórico · manzanas')
 root?.traverse(o=>{
   if(!o.isMesh||!o.geometry.index||!/^Barrio [01] \/ -[12]$/.test(o.parent?.name))return
   entries.push({obj:o,variants:new WeakMap()})
 })
 function clip(main){
   const P=main.attributes.position,I=main.index.array,keep=[]
   for(let i=0;i<I.length;i+=3){
     const a=I[i],b=I[i+1],c=I[i+2]
     const x=(P.getX(a)+P.getX(b)+P.getX(c))/3
     const d=-(P.getZ(a)+P.getZ(b)+P.getZ(c))/3
     const plaza=d< -48&&d> -146&&x>86.82&&x<132.39&&(x>88||d< -120)
     const shrine=x>153.5&&x<176.34&&d> -110&&d< -54&&oldBuilding(x,d,church)
     const arch=x>139&&x<140.2&&d< -118.49&&d> -135.5
     if(!(plaza||shrine||arch))keep.push(a,b,c)
   }
   if(keep.length===I.length)return main
   const g=new T.BufferGeometry()
   for(const [k,v] of Object.entries(main.attributes))g.setAttribute(k,v)
   g.setIndex(keep)
   return g
 }
 // Copy only indices. Each source keeps its exact baked attributes, index
 // order and draw state, including when switching between gallery photos.
 return visible=>{
   for(const e of entries){
     const obj=e.obj
     if(!visible){
       if(e.replacement&&obj.geometry===e.replacement)obj.geometry=e.source
       e.source=e.replacement=null
     }else if(obj.geometry!==e.replacement){
       e.source=obj.geometry
       let g=e.variants.get(e.source)
       if(!g){g=clip(e.source);e.variants.set(e.source,g)}
       obj.geometry=e.replacement=g
     }
   }
 }
}
export function installFrancisco(scene){
 let materials,replacements,shown=false
 const layers=[]
 const layer=(build,test=()=>true,cast=true)=>layers.push({build,test,cast})
 layer(iglesia)
 layer(letters)
 layer(leon,p=>!p.south&&p.d< -68)
 layer(calle,p=>p.d> -92)
 layer(portales,p=>p.x>55||p.south)
 layer(cordovaStreet,p=>p.x>48||p.south)
 layer(forja,p=>!p.south&&p.d> -66&&p.x<96&&p.x>43)
 layer(mercado)
 layer(ceramica,p=>!p.south&&p.d< -100)
 layer(pileta,p=>!p.south&&p.x>50,false)
 layer(paving,undefined,false)
 layer(faroles)
 layer(fixtures,p=>!p.south&&p.x>47)
 return p=>{
   const on=!!(p.francisco||p.plazaBake||p.south||p.walk&&p.exterior&&(p.d< -31||p.x>15&&p.d< -11))
   if(!on&&!shown)return
   if(on){
     materials??=paintPlaza()
     replacements??=stockModels(scene)
   }
   replacements?.(on)
   shown=on
   for(const entry of layers){
     const active=!!(on&&(p.plazaBake||entry.test(p)))
     if(active&&!entry.root){
       const root=entry.root=entry.build(materials)
       scene.add(root)
       if(entry.cast)materials.shade(root)
     }
     if(entry.root)entry.root.visible=active
     if(active)entry.root.userData.animate?.(p)
   }
 }
}
