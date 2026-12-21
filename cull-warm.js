import {Group, WebGLRenderTarget} from 'three'
import {Mission} from './sim.js'
import {RoofMission} from './roof.js'

// Yield to the message queue between *every* batch. A posted draw can
// preempt this sequence. Never leave a private framebuffer bound on await.
const nextTask=()=>new Promise(resolve=>setTimeout(resolve,0))

async function drained(gl,cancelled){
 if(!gl.fenceSync||cancelled())return
 const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
 if(!fence)return
 try{
   gl.flush()
   // A zero timeout polls without stalling the input thread. A slower GPU
   // can finish its work before another background batch is enqueued.
   while(!cancelled()&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED){
     await new Promise(resolve=>setTimeout(resolve,6))
   }
 }finally{gl.deleteSync(fence)}
}

function programs(scene){
 const batch=[],seen=new Set()
 scene.traverse(o=>{
   if(!o.isMesh&&!o.isPoints&&!o.isLine&&!o.isSprite)return
   const m=o.material
   if(!m||seen.has(m))return
   batch.push(o)
   seen.add(m)
 })
 return batch
}

// Upload direct material maps in small groups ahead of the first draw. On
// compact devices stage.js downsizes large canvas sources on first use.
// Skip those originals here so no full-size copy reaches the GPU.
function textures(jobs,compact){
 const maps=new Set()
 for(const {material:m} of jobs){
   for(const key of ['map','bumpMap','alphaMap','normalMap']){
     const t=m[key]
     if(!t?.image?.width||!t.image.height||!t.version)continue
     if(compact&&t.isCanvasTexture&&t.image.width*t.image.height>1048576)continue
     maps.add(t)
   }
 }
 return [...maps]
}

async function prime(world,stop,compact,progress){
 const {renderer,scene,camera}=world,gl=renderer.getContext()
 const jobs=programs(scene),batchSize=compact?7:11
 if(renderer.compile){
   const parallel=!!renderer.compileAsync&&renderer.extensions.has('KHR_parallel_shader_compile')
   const group=new Group()
   for(let i=0;i<jobs.length;i+=batchSize){
     // Reference the objects without reparenting them. The real target
     // scene supplies its light rig and fog to every compiled program.
     group.children=jobs.slice(i,i+batchSize)
     if(parallel)await renderer.compileAsync(group,camera,scene)
     else renderer.compile(group,camera,scene)
     if(stop())return false
     progress(.12*Math.min(1,(i+batchSize)/jobs.length))
     await nextTask()
     if(stop())return false
   }
 }
 const maps=textures(jobs,compact)
 for(let i=0;i<maps.length;){
   let pixels=0
   while(i<maps.length&&pixels<1.2*1024*1024){
     const t=maps[i++]
     renderer.initTexture(t)
     pixels+=t.image.width*t.image.height
   }
   await drained(gl,stop)
   if(stop())return false
   progress(.12+.54*i/maps.length)
   await nextTask()
   if(stop())return false
 }
 return true
}

const walking={
 x:0,d:0,y:1.64,yaw:Math.PI,pitch:.44,fov:71,roll:0,
 aspect:16/9,exterior:false,t:0,inspection:true,walk:true,
 props:false,hidden:1,qtime:-1,run:0,slide:0,jump:0,typing:0,lean:0,phase:0,quake:0
}

function walkViews(views,pose,compact){
 views.push({...walking,...pose})
 if(compact)return
 // Enter the north passage and the park separately so a real user request
 // can preempt between creating the two independent sets of local models.
 views.push({...walking,exterior:true,x:-26,d:68.2,pitch:.08})
 views.push({...walking,exterior:true,x:-19.4,d:94,pitch:.05,yaw:0})
}

function escapeViews(views,compact){
 const run=new Mission(()=>{},true)
 for(const t of compact?[1.28,3.17,5.78,13.5]:[1.28,3.17,5.78,13.5,19.72,26.4]){
   run.advance(t-run.t)
   views.push(run.pose())
 }
}

function roofViews(views){
 const run=new RoofMission(()=>{},true)
 run.advance(.72)
 views.push(run.pose())
 run.advance(4.88)
 views.push(run.pose())
}

const active=new WeakMap()
async function prepare(world,{cancelled=()=>false,progress=()=>{},compact=false,extras=!compact,pose},walkOnly){
 const {renderer}=world,gl=renderer.getContext()
 const job={}
 active.set(world,job)
 const stop=()=>active.get(world)!==job||cancelled()||gl.isContextLost()
 if(stop())return false
 progress(0)
 await nextTask()
 if(stop())return false
 const views=[]
 const start=walkOnly?0:.60
 if(walkOnly){
   walkViews(views,pose,!extras)
 }else{
   if(!await prime(world,stop,compact,v=>progress(v*start/.66)))return false
   escapeViews(views,compact)
   if(extras){
     walkViews(views,null,false)
     roofViews(views)
   }
 }
 const target=new WebGLRenderTarget(32,18)
 // Three r170 distinguishes display surfaces from linear intermediate
 // buffers by this flag. Use the display shaders with the same tone curve
 // and output encoding as the real canvas. No XR session is used.
 target.isXRRenderTarget=true
 target.texture.colorSpace=renderer.outputColorSpace
 try{
   for(let i=0;i<views.length;i++){
     if(stop())return false
     const p=views[i]
     p.quality??=compact?'economy':'balanced'
     p.aspect??=16/9
     const stored=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel()
     try{
       renderer.setRenderTarget(target)
       world.draw(p)
     }finally{renderer.setRenderTarget(stored,face,mip)}
     await drained(gl,stop)
     if(stop())return false
     if(i+1<views.length){
       progress(start+(1-start)*(i+1)/views.length)
       await nextTask()
     }
   }
 }finally{target.dispose()}
 progress(1)
 return true
}

// Launch once while the title is visible. Latch cancellation when the
// first real view or photo is requested. Only private mission instances
// are advanced. No timer, checkpoint, input or audio state is touched.
export function warmup(world,options={}){
 return prepare(world,options,false)
}

// Walk instructions can prioritize a selected destination. Starting this
// pass supersedes any earlier background warmup on the same renderer.
export function warmWalk(world,options={}){
 return prepare(world,options,true)
}
