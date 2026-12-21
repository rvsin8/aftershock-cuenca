// Visibility for the static, material-batched architecture. The scene graph,
// material IDs and baked vertex attributes are unchanged. The per-frame
// submission changes only which original triangles are sent to the GPU.
import * as T from 'three'
import {actors} from './visibility-motion.js'
import {sampleFilter} from './visibility-samples.js'
import {districtBatches} from './cull-district.js'

const {abs,min,max,sqrt}=Math
const STRIDE=8 // center, half-size, first and last index

// Each row describes a conservative world box for a contiguous range.
// Preserve the source draw order. This matters on the gilded inlays,
// layered stonework, painted signs and alpha-tested tree cards.
function scan(g,matrix,span,pad){
 const p=g.attributes.position.array,ix=g.index.array
 const rows=[],e=matrix.elements
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity
 let left=0
 function emit(i){
   const x=(x1+x0)*.5,y=(y1+y0)*.5,z=(z1+z0)*.5
   const w=(x1-x0)*.5,h=(y1-y0)*.5,l=(z1-z0)*.5
   rows.push(e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14],
             abs(e[0])*w+abs(e[4])*h+abs(e[8])*l+pad,abs(e[1])*w+abs(e[5])*h+abs(e[9])*l+pad,abs(e[2])*w+abs(e[6])*h+abs(e[10])*l+pad,left,i)
   left=i
 }
 for(let i=0;i<ix.length;i+=3){
   const a=3*ix[i],b=3*ix[i+1],c=3*ix[i+2]
   const lx=min(p[a],p[b],p[c]),rx=max(p[a],p[b],p[c])
   const ly=min(p[a+1],p[b+1],p[c+1]),ry=max(p[a+1],p[b+1],p[c+1])
   const lz=min(p[a+2],p[b+2],p[c+2]),rz=max(p[a+2],p[b+2],p[c+2])
   if(i-left>=3*96||i-left>=3*6&&
     (rx-x0>span||x1-lx>span||ry-y0>span||y1-ly>span||rz-z0>span||z1-lz>span)){
     emit(i)
     x0=lx;x1=rx;y0=ly;y1=ry;z0=lz;z1=rz
   }else{
     x0=min(x0,lx);x1=max(x1,rx);y0=min(y0,ly);y1=max(y1,ry);z0=min(z0,lz);z1=max(z1,rz)
   }
 }
 emit(ix.length)
 return new Float32Array(rows)
}

function bounds(rows){
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity
 for(let i=0;i<rows.length;i+=STRIDE){
   const x=rows[i],y=rows[i+1],z=rows[i+2],w=rows[i+3],h=rows[i+4],l=rows[i+5]
   x0=min(x0,x-w);x1=max(x1,x+w);y0=min(y0,y-h);y1=max(y1,y+h);z0=min(z0,z-l);z1=max(z1,z+l)
 }
 return new Float32Array([(x1+x0)*.5,(y1+y0)*.5,(z1+z0)*.5,(x1-x0)*.5,(y1-y0)*.5,(z1-z0)*.5])
}

function plane(q,j,a,b,c,k){
 if(j>=42){
   const scale=1/sqrt(a*a+b*b+c*c)
   a*=scale;b*=scale;c*=scale;k*=scale
 }
 q[j]=a;q[j+1]=b;q[j+2]=c;q[j+3]=k
 q[j+4]=abs(a);q[j+5]=abs(b);q[j+6]=abs(c)
}

// The room's east wall in nave.js is solid stone for 46 m except the
// central entrance arch. Limit the *park* pass to its rectangular opening,
// with an extra half metre around the silhouette. Keep the ordinary camera
// frustum at the threshold itself and for any high or outdoor camera.
function throughDoor(q,{x,y,z}){
 if(z< -64||z>15||abs(x)>20||y>8||y<.1)return 42
 const a=65.74+z
 const left=-5.05-x,right=5.05-x,high=13.8-y
 plane(q,42,a,0,left,-x*a-left*z)
 plane(q,49,-a,0,-right,x*a+right*z)
 plane(q,56,0,-a,-high,y*a+high*z)
 return 63
}

function intersects(q,end,b,i,slack=0){
 const x=b[i],y=b[i+1],z=b[i+2],w=b[i+3],h=b[i+4],l=b[i+5]
 for(let j=0;j<end;j+=7){
   if(q[j]*x+q[j+1]*y+q[j+2]*z+q[j+3]+q[j+4]*w+q[j+5]*h+q[j+6]*l< -slack)return false
 }
 return true
}

// Most of these façades are assembled from solid reliefs. For a one-sided
// finish, a camera can see at most one half of each solid. Store a compact
// oriented plane per triangle so the GPU needn't shade its back vertices.
// Two-sided cards, characters and displaced meshes keep both sides.
const EYE=1.25
function planes(obj,layer){
 const g=obj.geometry
 if(layer>5||g.index.count<3*1500||obj.material.side===T.DoubleSide)return null
 const p=g.attributes.position.array,ix=g.index.array
 const face=new Int8Array(ix.length),offset=new Int16Array(ix.length/3)
 const dir=obj.material.side===T.BackSide?-1:1
 for(let i=0;i<ix.length;i+=3){
   const a=3*ix[i],b=3*ix[i+1],c=3*ix[i+2]
   const x=p[a],y=p[a+1],z=p[a+2]
   const u=p[b]-x,v=p[b+1]-y,w=p[b+2]-z
   const l=p[c]-x,m=p[c+1]-y,n=p[c+2]-z
   const nx=v*n-w*m,ny=w*l-u*n,nz=u*m-v*l
   const len=sqrt(nx*nx+ny*ny+nz*nz)
   if(len<1e-10)continue
   const r=dir/len,d=-(nx*x+ny*y+nz*z)*r
   if(abs(d)>=1023)continue
   face[i]=Math.round(nx*r*127)
   face[i+1]=Math.round(ny*r*127)
   face[i+2]=Math.round(nz*r*127)
   offset[i/3]=Math.round(d*32)
 }
 const local=obj.matrixWorld.clone().invert()
 const m=local.elements
 // The 1 and infinity norms bound the largest singular value, and are
 // exact for unrotated architecture including the fitted cathedral.
 const columns=max(abs(m[0])+abs(m[1])+abs(m[2]),abs(m[4])+abs(m[5])+abs(m[6]),abs(m[8])+abs(m[9])+abs(m[10]))
 const rows=max(abs(m[0])+abs(m[4])+abs(m[8]),abs(m[1])+abs(m[5])+abs(m[9]),abs(m[2])+abs(m[6])+abs(m[10]))
 return {face,offset,local,scale:sqrt(columns*rows),origin:new T.Vector3(),count:0}
}

const position=new T.Vector3()
function orient(f,eye,r,j,source,output){
 const p=position.copy(eye).applyMatrix4(f.local)
 const x=p.x,y=p.y,z=p.z
 // Keeping near-edge triangles prevents cracks between consecutive updates.
 // The final two terms also cover normal and offset quantization errors.
 const limit=-(EYE+L)*f.scale*127-(abs(x)+abs(y)+abs(z))*.5-2.1
 const plane=f.face,offset=f.offset
 let n=0
 for(let i=0;i<j;i+=2){
   for(let a=r[i],end=r[i+1],k=a/3;a<end;a+=3,k++){
     if(plane[a]*x+plane[a+1]*y+plane[a+2]*z+offset[k]*(127/32)<limit)continue
     output[n++]=source[a]
     output[n++]=source[a+1]
     output[n++]=source[a+2]
   }
 }
 f.origin.copy(eye)
 f.count=n
 return n
}

function entry(obj,layer,stats){
 const geometry=obj.geometry
 const span=[2.4,3.8,3.5,25,2.6,3.5,1.25,50,80][layer]
 const boxes=scan(geometry,layer>=7?new T.Matrix4():obj.matrixWorld,span,layer===6?.24:layer===7?1:.018)
 const size=boxes.length/STRIDE
 const ranges=new Uint32Array(size*2)
 const mask=new Uint8Array(size)
 const face=planes(obj,layer)
 if(face)stats.storage+=face.face.byteLength+face.offset.byteLength
 stats.meshes++;stats.boxes+=size
 stats.storage+=boxes.byteLength+ranges.byteLength+mask.byteLength
 return {obj,layer,geometry,face,boxes,box:bounds(boxes),index:null,mask,ranges,previous:geometry.index,
   originalStart:geometry.drawRange.start,originalCount:geometry.drawRange.count,hidden:false,start:0,count:-1,packed:false,shared:false}
}

// One persistent element buffer per large batch. A static view, or camera
// motion within the same set of visible ranges, needs no upload. A single
// range uses the source index directly. Many disjoint runs still render
// in a single draw, without copying any of the larger vertex attributes.
// Keep a small conservative margin outside the current frustum. When the
// eye moves at most L metres and each plane rotates by at most A (change
// in its unit normal), its signed distance at a point p can increase by
// at most L + A * |p-eye|. This permits exact reuse across nearby frames.
const L=.48,A=.037
function coverage(){
 const last=new Float64Array(63),origin=new T.Vector3()
 let n=0,stamp=0
 return {
   origin,
   stamp(q,end,eye){
     let fresh=end!==n||origin.distanceToSquared(eye)>L*L
     if(!fresh)for(let j=0;j<end;j+=7){
       const x=q[j]-last[j],y=q[j+1]-last[j+1],z=q[j+2]-last[j+2]
       if(x*x+y*y+z*z>A*A){fresh=true;break}
       // Far/near planes can translate independently of the camera.
       if(j===28||j===35){
         const d=q[j]*eye.x+q[j+1]*eye.y+q[j+2]*eye.z+q[j+3]
         const prev=last[j]*origin.x+last[j+1]*origin.y+last[j+2]*origin.z+last[j+3]
         if(abs(d-prev)>1e-5){fresh=true;break}
       }
     }
     if(fresh){origin.copy(eye);last.set(q);n=end;stamp++}
     return stamp
   },planes:last
 }
}
function select(e,q,end,stats,eye,test){

 const {boxes:b,ranges:r,mask}=e
 const n=e.previous.count
 if(mask.length===1||e.shared)return n
 let count=0,j=0,last=-1,dirty=test!==e.test
 e.test=test
 for(let i=0,k=0;i<b.length;i+=STRIDE,k++){
   let pad=0
   if(eye){
     const dx=abs(b[i]-eye.x)+b[i+3],dy=abs(b[i+1]-eye.y)+b[i+4],dz=abs(b[i+2]-eye.z)+b[i+5]
     pad=L+A*sqrt(dx*dx+dy*dy+dz*dz)
   }
   const render=intersects(q,end,b,i,pad)?1:0
   if(mask[k]!==render){dirty=true;mask[k]=render}
   if(!render)continue
   const a=b[i+6],c=b[i+7]
   if(a===last)r[j-1]=c
   else {r[j++]=a;r[j++]=c}
   count+=c-a;last=c
 }
 if(!count)return 0
 const facing=test&&e.face
 if(!facing&&count===n)return n
 e.packed=j>2||!!facing
 if(!e.packed){
   e.start=r[0]
 }else{
   const source=e.previous.array
   if(!e.index){
     e.index=new T.BufferAttribute(new source.constructor(source.length),1).setUsage(T.DynamicDrawUsage)
     stats.storage+=source.byteLength
   }
   const dest=e.index,output=dest.array
   if(facing){
     if(dirty||facing.origin.distanceToSquared(eye)>EYE*EYE){
       count=orient(facing,eye,r,j,source,output)
       dirty=true
     }else count=facing.count
   }else if(dirty){
     let p=0
     for(let i=0;i<j;i+=2){
       for(let a=r[i],end=r[i+1];a<end;a++)output[p++]=source[a]
     }
   }
   if(dirty&&count){
     dest.clearUpdateRanges()
     dest.addUpdateRange(0,count)
     dest.needsUpdate=true
     stats.upload+=count*output.BYTES_PER_ELEMENT
   }
   e.start=0
 }
 return count
}

const detail=/^(?:Sobre Santa Ana|Vuelo sobre Las Flores|Calles del Carmen|Pasaje San Luis|Plaza de San Francisco · |Plaza de las Flores|Calle Santa Ana|Campanario ·|Seminario San Luis ·|Catedral Nueva · mesa del altar|Atril del coro|Velas votivas|Cuenca · paja toquilla|Taxi urbano de Cuenca)/

export function optimize(set,scene,renderer){
 const entries=[],added=new WeakMap(),registered=new WeakMap(),owners=new WeakMap(),changed=[]
 const cover=coverage(),local=new Float64Array(42),clip=new T.Matrix4()
 const stats={meshes:0,boxes:0,storage:0,upload:0,hidden:0,input:0,output:0}
 const samples=sampleFilter(renderer,stats),ready=[]
 const motion=samples&&actors(scene,stats)
 const frustum=new T.Frustum(),projection=new T.Matrix4(),q=new Float64Array(63),eye=new T.Vector3()
 function add(obj,layer){
   if(!obj.isMesh||obj.isInstancedMesh||obj.isSkinnedMesh||obj.userData.moving||obj.userData.dynamic)return
   const g=obj.geometry
   if(added.get(obj)?.has(g)||g.index?.usage!==T.StaticDrawUsage||g.index.count<3||g.attributes.position?.usage!==T.StaticDrawUsage||g.attributes.position.isInterleavedBufferAttribute||g.attributes.position.itemSize!==3)return
   if(Array.isArray(obj.material)||g.drawRange.start!==0||g.drawRange.count<g.index.count)return
   const part=entry(obj,layer,stats)
   // A shared mould (e.g. the four bronze bells) has one index and several
   // transforms. Whole-object rejection is safe, partial ranges are not.
   const existing=owners.get(g)
   if(existing)part.shared=existing.shared=true
   owners.set(g,part)
   if(!added.has(obj))added.set(obj,new WeakSet())
   added.get(obj).add(g)
   entries.push(part)
 }
 scene.updateMatrixWorld(true)
 const district=districtBatches(set,stats)
 for(const o of district.meshes)add(o,3)
 for(const {obj,layer} of set.groups)add(obj,layer)
 set.room.traverse(obj=>add(obj,5))
 for(const node of scene.children){
   if(node.isCamera)node.traverse(o=>{
     if(o.isMesh&&/^(Tailored cuff|Cap-toe Oxford)/.test(o.name))add(o,7)
   })
   if(node.geometry?.type==='SphereGeometry'&&node.geometry.parameters.radius===610)add(node,8)
 }
 // Study models are created lazily. Register them once their geometry is
 // ready. Animated cloth, characters, spray and loose debris stay untouched.
 function registerDetails(){
   for(const node of scene.children){
     if(!node.visible||registered.get(node)===node.children.length||!detail.test(node.name))continue
     node.updateWorldMatrix(true,true)
     // Keep the swing pivots, dropping gantries and tumbling finial live.
     // Decks and railings are direct, stationary children of the root.
     if(node.name==='Sobre Santa Ana'||node.name==='Vuelo sobre Las Flores'){
       for(const o of node.children)add(o,6)
     }else node.traverse(o=>add(o,6))
     registered.set(node,node.children.length)
   }
 }
 function reset(){
   for(const e of changed){
     if(e.hidden){e.obj.visible=true;e.hidden=false}
     else{
       e.geometry.setIndex(e.previous)
       e.geometry.setDrawRange(e.originalStart,e.originalCount)
     }
   }
   district.reset()
   ready.length=changed.length=0
 }
 // Other systems (the flower market replaces part of a convent facade)
 // always see the complete original index, even after a close-up.
 const after=scene.onAfterRender
 scene.onAfterRender=function(...args){
   reset()
   after.apply(this,args)
 }
 // Context loss can interrupt a draw before onAfterRender. Also release
 // dormant wall variants that aren't attached during the scene traversal.
 renderer?.domElement?.addEventListener?.('webglcontextlost',()=>{
   reset()
   samples?.invalidate()
   for(const e of entries)if(e.obj.geometry!==e.geometry)e.geometry.dispose()
 })
 function update(camera,p,quality='balanced'){
   reset()
   camera.updateWorldMatrix(true,false)
   eye.setFromMatrixPosition(camera.matrixWorld)
   frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   for(let i=0;i<6;i++){
     const {normal:n,constant:k}=frustum.planes[i]
     plane(q,i*7,n.x,n.y,n.z,k)
   }
   const portalEnd=p.exterior||!set.room.visible?42:throughDoor(q,eye)
   const stamp=cover.stamp(q,portalEnd,eye)
   registerDetails()
   district.update(quality)
   stats.upload=stats.hidden=stats.input=stats.output=0
   const sampled=quality!=='ultra'&&samples?.begin(camera,p)
   for(const e of entries){
     const o=e.obj
     if(!o.visible)continue
     // Flor plaza and the Mariscal Sucre walk have alternate wall
     // geometries. Cache each version separately on its first appearance.
     if(o.geometry!==e.geometry){add(o,e.layer);continue}
     if(e.geometry.index!==e.previous)continue
     let parent=o.parent
     while(parent&&parent.visible)parent=parent.parent
     if(parent)continue
     const n=e.previous.count
     const end=e.layer===2?portalEnd:42
     let count=0
     if(e.layer>=7){
       // Rigid cuffs and sky use object-space boxes. Flexible palms, fingers
       // and any mesh with dynamic positions are excluded from this pass.
       o.updateWorldMatrix(true,false)
       frustum.setFromProjectionMatrix(clip.multiplyMatrices(projection,o.matrixWorld))
       for(let i=0;i<6;i++){
         const {normal:v,constant:k}=frustum.planes[i]
         plane(local,i*7,v.x,v.y,v.z,k)
       }
       if(intersects(local,42,e.box,0))count=select(e,local,42,stats,null)
     }else if(intersects(q,end,e.box,0)){
       if(e.stamp!==stamp||e.quality!==quality){
         e.count=select(e,cover.planes,end,stats,cover.origin,quality!=='ultra');e.quality=quality
         e.stamp=stamp
       }
       count=e.count
     }
     e.drawIndex=e.packed?e.index:null
     e.drawStart=e.start
     e.drawCount=count
     stats.input+=n/3
     ready.push(e)
   }
   if(sampled){
     samples.apply(camera,ready)
     motion(camera,frustum.setFromProjectionMatrix(projection),ready,samples.refine)
     samples.finish()
   }
   for(const e of ready){
     const count=e.drawCount,draw=e.drawIndex,start=e.drawStart,n=e.previous.count,o=e.obj
     stats.output+=count/3
     if(count===n)continue
     if(!count&&!o.children.length){e.hidden=true;o.visible=false;stats.hidden++}
     else{
       if(e.shared)continue
       if(count&&draw)e.geometry.setIndex(draw)
       e.geometry.setDrawRange(start,count)
     }
     changed.push(e)
   }
   ready.length=0
 }
 return {update,stats}
}
