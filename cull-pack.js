// Optional, once per static scene, after installLighting and before the first
// draw. Keep positions, texture coordinates and light-map coordinates at
// source precision. Dynamic meshes retain all writable Float32 attributes.
import {BufferAttribute,StaticDrawUsage} from 'three'

function fixed(a,signed){
 if(!a || a.normalized || a.usage!==StaticDrawUsage || !(a.array instanceof Float32Array))return a
 const raw=a.array
 const scale=signed?32767:65535
 const out=signed?new Int16Array(raw.length):new Uint16Array(raw.length)
 let cardinal=signed
 for(let i=0;i<raw.length;i++){
   const v=raw[i]
   // Do not clip overbright vertex tints or non-unit normal fields.
   if(!(v>=(signed?-1:0)&&v<=1))return a
   if(cardinal&&v!==0&&v!==1&&v!==-1)cardinal=false
   out[i]=Math.round(v*scale)
 }
 // Flat masonry often has only three normal components, -1, 0 and 1.
 // Signed bytes represent these directions exactly.
 if(cardinal){
   const axes=new Int8Array(raw.length)
   for(let i=0;i<raw.length;i++)axes[i]=127*raw[i]
   return new BufferAttribute(axes,a.itemSize,true)
 }
 return new BufferAttribute(out,a.itemSize,true)
}

export function packGeometry(set){
 let before=0,after=0,packed=0
 const seen=new Set()
 for(const {obj} of set.groups){
   const g=obj.geometry
   if(seen.has(g))continue
   seen.add(g)
   let changed=false
   const ix=g.index
   if(ix){
     before+=ix.array.byteLength
     // 0xffff is reserved for primitive restart by WebGL 2.
     if(ix.array instanceof Uint32Array&&g.attributes.position.count<=65535&&ix.usage===StaticDrawUsage){
       g.setIndex(new BufferAttribute(new Uint16Array(ix.array),1))
       changed=true
     }
     after+=g.index.array.byteLength
   }
   for(const key in g.attributes){
     const a=g.attributes[key]
     before+=a.array.byteLength
     if(key==='normal'||key==='color'){
        const slim=fixed(a,key==='normal')
        if(slim!==a){g.setAttribute(key,slim);changed=true}
     }
     after+=g.attributes[key].array.byteLength
   }
   if(changed)packed++
 }
 return {before,after,saved:before-after,packed}
}
