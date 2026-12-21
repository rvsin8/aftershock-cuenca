// One render engine is bundled for both the worker and local fallback paths.
// Only the main thread handles player input, saves, and audio.
import * as T from 'three'
import {edgeResolve} from './clarity.js'
import {warmup} from './cull-warm.js'
import {world} from './world.js'
import {additions} from './stage.js'

const worker=typeof window==='undefined'
if(worker){
  const make=tag=>{
    if(tag!=='canvas')throw new Error('Expected a procedural canvas')
    return new OffscreenCanvas(1,1)
  }
  globalThis.document={createElement:make,createElementNS:(_,tag)=>make(tag)}
  // Canvas-backed textures use the renderer’s normal unpack and Y-flip path.
  // Decode the few authored bitmaps in memory. Never issue a network request.
  T.ImageLoader.prototype.load=function(url,ok,_,fail){
    const image=make('canvas')
    const bin=url.indexOf(',')
    const type=url.slice(5,url.indexOf(';'))
    const bytes=atob(url.slice(bin+1))
    const raw=new Uint8Array(bytes.length)
    for(let i=0;i<bytes.length;i++)raw[i]=bytes.charCodeAt(i)
    createImageBitmap(new Blob([raw],{type})).then(bitmap=>{
      try{
        image.width=bitmap.width;image.height=bitmap.height
        image.getContext('2d').drawImage(bitmap,0,0)
      }finally{bitmap.close()}
      ok?.(image)
    }).catch(err=>{if(fail)fail(err);else console.warn(err.message)})
    return image
  }
}

function software(gl){
  const ext=gl.getExtension('WEBGL_debug_renderer_info')
  return !!(ext&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)))
}

function snapshot(canvas,width,height){
  // The export pass is immediately followed by a new interactive frame.
  // Transfer ownership of the finished bitmap directly when possible.
  // This skips a full-size 2D surface and another copy on the worker.
  if(worker){
    try{return canvas.transferToImageBitmap()}
    catch(e){
      if(canvas.getContext('webgl2').isContextLost())throw e
    }
  }
  const capture=document.createElement('canvas')
  capture.width=width;capture.height=height
  capture.getContext('2d').drawImage(canvas,0,0)
  return worker?capture.transferToImageBitmap():capture
}

// Three r170 creates a new set of GPU caches on restoration. Its old
// disposal callbacks otherwise remain on every retained mesh and texture,
// holding previous caches alive. Drop just the GPU allocations before the
// caches change. Buffer attributes, image sources and bone data stay intact.
function releaseDevice({scene,renderer},parked,skies){
  const meshes=new Set(),materials=new Set(skies),maps=new Set()
  const texture=t=>{if(t?.isTexture&&!t.isRenderTargetTexture)maps.add(t)}
  function collect(o){
    if(o.geometry)meshes.add(o.geometry)
    if(o.isInstancedMesh&&!o.morphTexture)o.dispose()
    if(o.skeleton)texture(o.skeleton.boneTexture)
    if(Array.isArray(o.material))for(const m of o.material)materials.add(m)
    else if(o.material)materials.add(o.material)
  }
  scene.traverse(collect)
  for(const o of parked)collect(o)
  parked.clear()
  for(const m of materials){
    for(const t of Object.values(m))texture(t)
    // Lighting also installs custom samplers during shader compilation.
    const uniforms=renderer.properties.get(m).uniforms||m.uniforms
    if(uniforms)for(const u of Object.values(uniforms))texture(u?.value)
  }
  for(const g of meshes)g.dispose()
  for(const t of maps)t.dispose()
}

function mount(emit){
  let g,canvas,w=0,h=0
  const parked=new Set(),skies=new Set()
  // life.js detaches offscreen outfits while retaining them for the next
  // visit. Both daylight and evening sky materials are also reused.
  function decorate(parts,compact){
    const update=additions(parts,{compact})
    const {scene,sky}=parts
    const resident=({child})=>{if(child.isSkinnedMesh)parked.add(child)}
    scene.addEventListener('childadded',({child})=>{
      if(child.name==='Residents of Cuenca')child.addEventListener('childremoved',resident)
    })
    skies.add(sky.material)
    const apply=p=>{update(p);skies.add(sky.material)}
    apply.ready=update.ready
    return apply
  }
  function size(x,y){
     if(x===w&&y===h)return
     g.resize(x,y);w=x;h=y
  }
  let slow=false,msaa=false,resolve,filtered=false
  function frame(p,preference){
    // Skip the extra pass with multisampling or Performance graphics.
    // Exports can use the full filter without changing the game budget.
    filtered=preference==='smooth'||(preference!=='native'&&!msaa&&(p.photo||p.quality!=='economy'))
    const stats=g.draw(p)
    if(filtered){
      resolve??=edgeResolve(g.renderer)
      resolve.draw()
    }else resolve?.release()
    return stats
  }
  const pixel=new Uint8Array(4)
  let started=false
  return async message=>{
   const {type,id,p,width,height}=message
   const answer=(data={},transfer=[])=>emit({type,id,...data},transfer)
   try{
     if(type==='init'){
       canvas=message.canvas
       const estimate=typeof navigator.deviceMemory==='number'?navigator.deviceMemory:8
       const compact=message.compact||estimate<=4
       // Only desktop needs a driver check before choosing antialiasing.
       // Compact devices can go directly to their single WebGL context.
       if(!compact){
         const probe=document.createElement('canvas').getContext('webgl2')
         if(!probe)throw new Error('WebGL 2 unavailable')
         slow=software(probe)
         probe.getExtension('WEBGL_lose_context')?.loseContext()
       }
       const begin=performance.now()
       const progress=value=>emit({type:'progress',value})
       progress(4)
       g=await world(canvas,slow||compact,{
         lightLimit:compact?4096:8192,progress,
         extras:parts=>decorate(parts,compact)
       })
       if(!g)throw new Error('World unavailable')
       const gl=g.renderer.getContext()
       if(gl.isContextLost())throw new Error('Graphics device lost during startup')
       slow=software(gl)
       msaa=!!gl.getContextAttributes()?.antialias
       const viewport=gl.getParameter(gl.MAX_VIEWPORT_DIMS)
       const maxTexture=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),...viewport)
       gl.canvas.addEventListener('webglcontextlost',e=>{
         e.preventDefault()
         started=true
         emit({type:'lost'})
         releaseDevice(g,parked,skies)
       })
       gl.canvas.addEventListener('webglcontextrestored',()=>emit({type:'restored'}))
       progress(94)
       answer({slow,worker,compact,msaa,ms:Math.round(performance.now()-begin),baked:g.baked,groups:g.set.groups.length,maxTexture})
       if(worker)warmup(g,{compact,extras:!compact,cancelled:()=>started}).catch(e=>console.warn('Warmup',e.message))
       return
     }
     started=true
     if(!g)throw new Error('The scene is still loading')
     if(type==='photo'){
       const gl=g.renderer.getContext()
       if(gl.isContextLost())throw new Error('The graphics device is unavailable')
       const oldW=w,oldH=h
       try{
         size(width,height)
         if(gl.drawingBufferWidth!==width||gl.drawingBufferHeight!==height)throw new Error('Photo dimensions unavailable')
         // A still has one frame to resolve every nearby resident. Bypass
         // the one-outfit-per-frame budget used during ordinary movement.
         frame({...p,quality:'ultra',photo:true},message.edges)
         // Snapshot in this turn, before the non-preserved graphics buffer
         // can be recycled. The capture is a real high-resolution rerender.
         if(gl.isContextLost())throw new Error('The graphics device is unavailable')
         const image=snapshot(canvas,width,height)
         try{answer({image},worker?[image]:[])}
         catch(e){image.close?.();throw e}
       }finally{
         if(oldW>0&&oldH>0){size(oldW,oldH);if(!gl.isContextLost())frame(p,message.edges)}
       }
       return
     }
     if(type==='draw'){
       const t=performance.now()
       if(g.renderer.getContext().isContextLost()){
         answer({calls:0,triangles:0,ms:0,textures:0,geometries:0})
         return
       }
       size(width,height)
       const {calls,triangles}=frame(p,message.edges)
       // Waiting for a single pixel on scene entry makes the new view
       // available before the curtain lifts. Limit the software GPU to
       // one submitted frame, or it can trail input by several seconds.
       if(slow||message.first){
          const gl=g.renderer.getContext()
          gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
       }
       const stats=g.renderer.info
       answer({calls,triangles,filtered,ms:performance.now()-t,textures:stats.memory.textures,geometries:stats.memory.geometries})
       return
     }
     throw new Error('Unknown draw request')
   }catch(err){answer({error:err.message,stack:err.stack})}
  }
}
if(worker){
  const dispatch=mount((m,x)=>postMessage(m,x||[]))
  self.onmessage=e=>dispatch(e.data)
  self.postMessage({type:'hello',ok:typeof OffscreenCanvas==='function'&&
    typeof OffscreenCanvas.prototype.transferToImageBitmap==='function'&&typeof createImageBitmap==='function'})
}else{
  window.startCuencaRenderer=mount
}
