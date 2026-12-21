import {AttachedBindMode,Matrix4} from 'three'

// Skeleton matrices already combine the current bone pose and inverse rest
// pose. Both resident casts bind in world coordinates before entering the
// scene. The live GPU still runs the original skin and material code.
const identity=new Matrix4()
export function actors(scene,stats){
 const cached=new WeakMap()
 let positions=new Float32Array()
 function add(o,camera,frustum,ready,refine){
   if(!o.isMesh||o.isInstancedMesh)return
   const g=o.geometry
   if(!g.index||g.drawRange.start||g.drawRange.count<g.index.count||g.attributes.position.itemSize!==3)return
   if(o.isSkinnedMesh){
      if(o.bindMode!==AttachedBindMode||!o.bindMatrix.equals(identity)||!g.attributes.skinIndex||!g.attributes.skinWeight)return
   }else if(o.name!=='Palm and metacarpals'&&o.name!=='Fingers')return
   o.updateWorldMatrix(true,o.isSkinnedMesh)
   if(o.frustumCulled&&!frustum.intersectsObject(o))return
   let e=cached.get(g)
   if(!e){
      e={obj:o,geometry:g,previous:g.index,originalStart:0,originalCount:g.drawRange.count,layer:9}
      cached.set(g,e)
   }
   if(e.obj!==o||e.previous!==g.index)return
   e.drawStart=0;e.drawCount=g.index.count;e.drawIndex=null
   if(o.isSkinnedMesh){
     o.skeleton.update()
     const A=g.attributes
     if(positions.length<A.position.array.length){
       stats.storage-=positions.byteLength
       positions=new Float32Array(A.position.array.length)
       stats.storage+=positions.byteLength
     }
     posed(A.position.array,A.skinIndex.array,A.skinWeight.array,A.skinWeight.normalized?1/65535:1,o.skeleton.boneMatrices,positions)
   }
   refine(e,camera,g.index.array,0,g.index.count,o.isSkinnedMesh?positions:null)
   stats.input+=e.drawCount/3
   ready.push(e)
 }
 return function gather(camera,frustum,ready,refine){
   for(const node of scene.children){
     if(!node.visible)continue
     if(node===camera){
       camera.traverseVisible(o=>add(o,camera,frustum,ready,refine))
     }else if(node.name==='Cathedral visitors'||node.name==='Residents of Cuenca'){
       for(const o of node.children)if(o.visible&&o.isSkinnedMesh)add(o,camera,frustum,ready,refine)
     }
   }
 }
}

function posed(p,index,weight,scale,bones,out){
 for(let i=0,j=0;i<p.length;i+=3,j+=4){
   const x=p[i],y=p[i+1],z=p[i+2]
   const a=index[j]*16
   let X=bones[a]*x+bones[a+4]*y+bones[a+8]*z+bones[a+12]
   let Y=bones[a+1]*x+bones[a+5]*y+bones[a+9]*z+bones[a+13]
   let Z=bones[a+2]*x+bones[a+6]*y+bones[a+10]*z+bones[a+14]
   if(weight[j]*scale!==1){
     const w=weight[j]*scale
     X*=w;Y*=w;Z*=w
     for(let k=j+1;k<j+4;k++){
       const d=weight[k]*scale
       if(!d)continue
       const b=index[k]*16
       X+=(bones[b]*x+bones[b+4]*y+bones[b+8]*z+bones[b+12])*d
       Y+=(bones[b+1]*x+bones[b+5]*y+bones[b+9]*z+bones[b+13])*d
       Z+=(bones[b+2]*x+bones[b+6]*y+bones[b+10]*z+bones[b+14])*d
     }
   }
   out[i]=X;out[i+1]=Y;out[i+2]=Z
 }
}
