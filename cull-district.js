// Combine neighbourhood batches that share the very same finish, UVs and
// light atlas. The source scene is retained for exports and street-level
// building substitutions. Only the transient render visibility changes.
import {Mesh,Matrix4,StaticDrawUsage,BufferGeometry,BufferAttribute} from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export function districtBatches(set,stats){
 const common=new Map(),draws=[],identity=new Matrix4()
 for(const {layer,obj} of set.groups){
   if(layer!==3||!obj.parent?.name?.startsWith('Barrio ')&&obj.parent?.name!=='Calles')continue
   if(!obj.matrixWorld.equals(identity)||obj.material.transparent||obj.renderOrder||!obj.geometry.index)continue
   // Packed normal/color variants need separate vertex streams.
   const g=obj.geometry
   const id=[obj.material.id,...Object.entries(g.attributes).map(([name,a])=>[name,a.itemSize,a.array.constructor.name,a.normalized].join(':'))].join('/')
   if(!common.has(id))common.set(id,[])
   common.get(id).push(obj)
 }
 for(const nodes of common.values()){
   if(nodes.length<3)continue
   // Keep the swappable market block at the tail of the draw. Its
   // close-up can leave that block out without copying the city.
   const index=nodes.findIndex(o=>o.parent.name==='Barrio 0 / -1')
   if(index>=0)nodes.push(...nodes.splice(index,1))
   const sources=nodes.map(o=>o.geometry)
   const merged=mergeGeometries(sources)
   if(!merged)continue
   const mesh=new Mesh(merged,nodes[0].material)
   mesh.name='Centro Histórico · manzanas agrupadas'
   mesh.visible=false
   set.distant.add(mesh)
   stats.storage+=merged.index.array.byteLength
   // Share immutable vertex streams with the original meshes. Their local
   // indices, vertex counts and attribute objects stay unchanged, including
   // in the photography pass where the district is rendered separately.
   for(const [key,a] of Object.entries(merged.attributes)){
     let offset=0
     for(const source of sources){
       const attr=source.attributes[key],length=attr.array.length
       if(attr.usage===StaticDrawUsage&&!attr.isInterleavedBufferAttribute){
         attr.array=a.array.subarray(offset,offset+length)
       }else stats.storage+=attr.array.byteLength
       offset+=length
     }
   }
   const market=index<0?null:nodes.pop()
   const stock=market?sources.pop():null
   draws.push({nodes,sources,mesh,merged,market,stock,active:false})
 }
 function update(quality){
   if(!set.distant.visible||quality==='ultra')return
   for(const d of draws){
     if(d.nodes.some((o,i)=>!o.visible||!o.parent.visible||o.geometry!==d.sources[i]||o.material!==d.mesh.material))continue
     if(d.market){
       const m=d.market
       d.whole=m.visible&&m.parent.visible&&m.material===d.mesh.material&&m.geometry===d.stock
       if(d.whole){
         m.visible=false
         d.mesh.geometry=d.merged
       }else{
         if(!d.partial){
           const g=d.partial=new BufferGeometry()
           for(const [key,a] of Object.entries(d.merged.attributes))g.setAttribute(key,a)
           const index=d.merged.index.array
           g.setIndex(new BufferAttribute(index.subarray(0,index.length-d.stock.index.count),1))
         }
         d.mesh.geometry=d.partial
       }
     }
     d.active=d.mesh.visible=true
     for(const o of d.nodes)o.visible=false
   }
 }
 function reset(){
   for(const d of draws)if(d.active){
     d.active=d.mesh.visible=false
     if(d.whole)d.market.visible=true
     for(const o of d.nodes)o.visible=true
   }
 }
 return {meshes:draws.map(d=>d.mesh),update,reset}
}
