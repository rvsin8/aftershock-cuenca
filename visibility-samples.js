import {occlude} from './visibility-depth.js'
import {Matrix4,BufferAttribute,DynamicDrawUsage,DoubleSide,BackSide,LessEqualDepth,Vector4} from 'three'

const {abs,min,max,ceil,floor}=Math
const block=65536

// Single-sample software rendering has one sample at the centre of each pixel.
// Keep hardware, MSAA, photography and offscreen render passes on the usual
// object/cluster path. No queries, readbacks or extra GPU draws are required.
export function sampleFilter(renderer,stats){
 const gl=renderer?.getContext?.(),dbg=gl?.getExtension?.('WEBGL_debug_renderer_info')
 if(!dbg||!/(SwiftShader|llvmpipe|software)/i.test(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))||gl.getContextAttributes()?.antialias||gl.getParameter(gl.SUBPIXEL_BITS)<4||gl.getParameter(gl.DEPTH_BITS)<24)return null
 const pending=[],staticEntries=[],previous=new Matrix4(),viewProjection=new Matrix4()
 const viewport=new Vector4(),view=new Matrix4(),matrix=new Float32Array(16)
 let depth=new Float32Array(),records=new Float32Array(),projected=new Float32Array()
 let offset=0,seq=0,width,height,F,G,U,V,near,sameView,valid=false
 const budget={pixels:0}
 function grow(a,n){
   if(a.length>=n)return a
   const b=new Float32Array(ceil(n/block)*block)
   stats.storage+=b.byteLength-a.byteLength
   return b
 }
 function begin(camera,p){
   const a=camera.projectionMatrix.elements
   if(!camera.isPerspectiveCamera||renderer.getRenderTarget()||p.photo||a[1]||a[2]||a[3]||a[4]||a[6]||a[7]||a[11]!==-1||a[12]||a[13]||a[15])return false
   const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
   renderer.getViewport(viewport)
   if(viewport.x||viewport.y||viewport.z!==w||viewport.w!==h||!w||!h||w*h>700000||camera.near<.024||camera.far<510)return false
   viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   sameView=valid&&w===width&&h===height&&previous.equals(viewProjection)
   valid=false
   previous.copy(viewProjection)
   width=w;height=h
   budget.pixels=width*height*16
   U=.5*width*(1-a[8])-.5;V=.5*height*(1-a[9])-.5
   F=.5*width*a[0];G=.5*height*a[5]
   near=camera.near
   pending.length=offset=0
   depth=grow(depth,width*height)
   return true
 }
 // Reuse the opaque depth and the static indices only for the exact same
 // projection and visible batches. A geometry swap, material change or
 // alternation between portal and exterior passes invalidates the set.
 // Rigid cuffs, skin and fingers are always sampled from the live pose.
 function apply(camera,ready){
   let i=0
   for(const e of ready)if(e.layer<7&&e.drawCount){
     const index=e.drawCount===e.previous.count?e.previous:e.drawIndex||e.previous
     const material=e.obj.material
     const state=material.side+4*material.visible+8*material.depthTest+16*material.depthWrite+
       32*material.transparent+64*!!material.alphaTest+128*material.polygonOffset+256*material.alphaHash
     if(sameView&&(staticEntries[i]!==e||index!==e.source||index.version!==e.indexVersion||
        e.drawStart!==e.lastStart||e.drawCount!==e.lastCount||
        e.material!==material||material.version!==e.materialVersion||e.flags!==state))sameView=false
     staticEntries[i++]=e
     e.source=index;e.indexVersion=index.version
     e.lastStart=e.drawStart;e.lastCount=e.drawCount
     e.material=material;e.materialVersion=material.version;e.flags=state
   }
   if(i!==staticEntries.length)sameView=false
   staticEntries.length=i
   if(!sameView)depth.fill(0,0,width*height)
   for(const e of ready)if(e.drawCount){
     if(sameView&&e.layer<7){
       if(e.refined){
         e.drawIndex=e.sample.index;e.drawStart=0;e.drawCount=e.sample.count
       }
       continue
     }
     e.refined=false
     const all=e.drawCount===e.previous.count
     const src=all?e.previous:e.drawIndex||e.previous
     refine(e,camera,src.array,all?0:e.start,e.drawCount)
   }
 }
 function refine(e,camera,source,start,count,world){
   if(e.shared||count<240||e.layer===8)return
   const o=e.obj,m=o.material
   if(m.isShaderMaterial||m.displacementMap||m.wireframe||m.isMeshBasicMaterial||o.name==='Plaza de las Flores · crown'||!m.visible||!m.depthTest||m.depthFunc!==LessEqualDepth||m.polygonOffset)return
   const P=e.geometry.attributes.position
   if(P.normalized||P.isInterleavedBufferAttribute||!(P.array instanceof Float32Array))return
   let d=e.sample
   projected=grow(projected,4*P.count)
   if(++seq>=16777215){seq=1;projected.fill(0)}
   if(world)view.copy(camera.matrixWorldInverse)
   else view.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld)
   matrix.set(view.elements)
   if(!d){
     const index=new BufferAttribute(new source.constructor(e.previous.count),1).setUsage(DynamicDrawUsage)
     stats.storage+=index.array.byteLength
     d=e.sample={index,count:0}
   }
   const side=(m.side===DoubleSide?0:(m.side===BackSide?-1:1))*(o.matrixWorld.determinant()<0?-1:1)
   const occluder=e.layer<7&&m.depthWrite&&!m.transparent&&!m.alphaTest&&!m.alphaHash&&!m.clippingPlanes&&o.layers.test(camera.layers)&&!o.name.startsWith('Seminario y convento · ')
   const size=offset+count/3*4
   if(size>records.length){
     const b=grow(records,size+block)
     b.set(records);records=b
   }
   const wind=o.name.startsWith('Las Flores · ')?e.geometry.attributes.trim?.array:null
   const n=filter(world||P.array,source,start,start+count,d.index.array,matrix,projected,seq,F,G,U,V,width,height,near,side,occluder,depth,records,offset,wind,budget)
   d.offset=offset;d.count=n
   offset+=n/3*4
   pending.push(e)
 }
 function finish(){
   for(const e of pending){
     const d=e.sample
     const n=reduce(d.index.array,d.count,d.offset,records,depth,width)
     d.count=n;e.refined=true
     e.drawCount=n
     e.drawIndex=d.index
     e.drawStart=0
     if(n){
       d.index.clearUpdateRanges()
       d.index.addUpdateRange(0,n)
       d.index.needsUpdate=true
       stats.upload+=n*d.index.array.BYTES_PER_ELEMENT
     }
   }
   valid=true
 }
 return {begin,apply,refine,finish,invalidate(){valid=false}}
}

function transform(i,p,m,s,id,f,g,u,v){
 const j=4*i,k=3*i
 if(s[j+3]===id)return
 const x=p[k],y=p[k+1],z=p[k+2]
 const d=-(m[2]*x+m[6]*y+m[10]*z+m[14])
 const a=m[0]*x+m[4]*y+m[8]*z+m[12]
 const b=m[1]*x+m[5]*y+m[9]*z+m[13]
 s[j]=u+f*a/d;s[j+1]=v+g*b/d;s[j+2]=d;s[j+3]=id
}

function filter(p,ix,start,end,out,m,s,id,f,g,u,v,width,height,near,side,occluder,depthBuffer,records,j,wind,budget){
 let n=0
 const rounding=.0001*max(f,g)
 for(let i=start;i<end;i+=3){
   const ai=ix[i],bi=ix[i+1],ci=ix[i+2],a=4*ai,b=4*bi,c=4*ci
   // The south course shader flutters cloth marked by trim.y. The
   // neighbouring deck hardware in the same draw remains rigid.
   if(wind&&(wind[ai*2+1]||wind[bi*2+1]||wind[ci*2+1])){
     records[j]=0;j+=4
     out[n++]=ai;out[n++]=bi;out[n++]=ci
     continue
   }
   transform(ai,p,m,s,id,f,g,u,v)
   transform(bi,p,m,s,id,f,g,u,v)
   transform(ci,p,m,s,id,f,g,u,v)
   const az=s[a+2],bz=s[b+2],cz=s[c+2]
   const depth=min(az,bz,cz)
   if(depth<near+.0002){
     if(max(az,bz,cz)<near-.0002)continue
     records[j]=0
   }else{
     const ax=s[a],bx=s[b],cx=s[c]
     const ay=s[a+1],by=s[b+1],cy=s[c+1]
     // SwiftShader snaps to a 1/16-pixel grid. Retain a full cell,
     // plus a projection allowance for the float model-view transform.
     const pad=.064+rounding/depth
     const left=max(0,ceil(min(ax,bx,cx)-pad)),right=min(width-1,floor(max(ax,bx,cx)+pad))
     if(left>right)continue
     const low=max(0,ceil(min(ay,by,cy)-pad)),high=min(height-1,floor(max(ay,by,cy)+pad))
     if(low>high)continue
     const dx=bx-ax,dy=by-ay,dx2=cx-ax,dy2=cy-ay
     const area=dx*dy2-dy*dx2
     const err=pad*((abs(dx)+abs(dy)+abs(dx2)+abs(dy2))*2+pad*8)
     if(area*side< -err)continue
     const pixels=(right-left+1)*(high-low+1)
     // Cap work for heavily overlapping scenery and near-plane close-ups.
     // An untested occluder can only retain more original triangles.
     if(occluder&&pixels<=budget.pixels&&abs(area)>max(24,err*2)&&depth>.15&&max(az,bz,cz)<500){
       budget.pixels-=pixels
       const erosion=pad+(left===0||low===0||right===width-1||high===height-1?.35:.015)
       occlude(ax,ay,az,bx,by,bz,cx,cy,cz,area,erosion,depthBuffer,width,height)
     }
     // Leave viewport-edge queries to the driver. Clipping a slender
     // triangle before rasterization can perturb its depth gradient.
     records[j]=pixels>4096||left<1||low<1||right>=width-1||high>=height-1?0:1/depth
     records[j+1]=low*width+left
     records[j+2]=high*width+left
     records[j+3]=right-left
   }
   j+=4
   out[n++]=ai;out[n++]=bi;out[n++]=ci
 }
 return n
}

// A single unoccluded sample anywhere in the enclosing rectangle keeps
// the entire original primitive, even on a diagonal or a thin edge.
function reduce(indices,count,j,records,depth,width){
 let n=0
 for(let i=0;i<count;i+=3,j+=4){
   const nearest=records[j]
   if(nearest){
     const end=records[j+2],span=records[j+3]
     let y=records[j+1]
     search:for(;y<=end;y+=width){
       for(let p=y;p<=y+span;p++)if(nearest>=depth[p])break search
     }
     if(y>end)continue
   }
   indices[n++]=indices[i]
   indices[n++]=indices[i+1]
   indices[n++]=indices[i+2]
 }
 return n
}
