// A single in-flight frame bounds input latency. A slow renderer can never
// queue seconds of stale frames during a jump or when the tab is hidden.
export function display(canvas,{progress,changed,fail,restore,edges=()=> 'auto'}={}){
 const compact=matchMedia('(pointer:coarse)').matches||navigator.deviceMemory<=4
 const waiting=new Map()
 let thread,dispatch,seq=0,stats=null,locked=0,lost=false,rendering=0
 let w=2,h=2
 let metrics={calls:0,triangles:0,ms:0}
 let ready,lastPose
 function received(m){
   if(m.type==='progress')return progress?.(m.value)
   if(m.type==='lost'||m.type==='restored'){
     lost=m.type==='lost'
     restore?.(lost)
     // A paused view may have no regular frames due. Restore its picture
     // only if the caller hasn't already requested a fresh one.
     if(!lost&&lastPose&&!busy())draw(lastPose)
     return
   }
   const pending=waiting.get(m.id)
   if(!pending){m.image?.close?.();return}
   waiting.delete(m.id)
   if(m.error)pending.reject(new Error(m.stack||m.error))
   else pending.resolve(m)
 }
 function cancel(e){
   for(const {reject} of waiting.values())reject(e)
   waiting.clear()
 }
 function send(type,data={},transfer=[]){
   return new Promise((resolve,reject)=>{
     const id=++seq
     waiting.set(id,{resolve,reject})
     try{dispatch({type,id,...data},transfer)}catch(e){waiting.delete(id);reject(e)}
   })
 }
 function start(){
   // Multiple callers can arrive while the worker is still compiling.
   // Only one can own the transferred canvas.
   return ready??=initialize().catch(error=>{ready=null;throw error})
 }
 async function initialize(){
   const engine=document.getElementById('renderEngine')
   let url,transferred=false
   if(canvas.transferControlToOffscreen&&typeof Worker==='function'&&!location.hash.includes('inline')){
     try{
       url=URL.createObjectURL(new Blob([engine.textContent],{type:'text/javascript'}))
       thread=new Worker(url,{name:'Cuenca'})
       await new Promise((resolve,reject)=>{
         const limit=setTimeout(()=>reject(new Error('Renderer handshake timed out')),12000)
         thread.onmessage=e=>{
           if(e.data.type!=='hello')return
           clearTimeout(limit)
           if(!e.data.ok)reject(new Error('Offscreen graphics unavailable'))
           else resolve()
         }
         thread.onerror=e=>{clearTimeout(limit);reject(new Error(e.message||'Worker not supported'))}
       })
       URL.revokeObjectURL(url);url=null
       thread.onmessage=e=>received(e.data)
       thread.onerror=e=>{
         const err=new Error(e.message||'Renderer stopped')
         cancel(err);if(stats)fail?.(err)
       }
       const target=canvas.transferControlToOffscreen()
       transferred=true
       dispatch=(m,x)=>thread.postMessage(m,x)
       stats=await send('init',{canvas:target,compact},[target])
     }catch(e){
       thread?.terminate();thread=null
       if(url)URL.revokeObjectURL(url)
       console.warn('Switching to local rendering.',e.message)
       if(transferred){
         // Preserve listeners on the original input surface. The replacement
         // draws behind it and pointer events stay on the transparent layer.
         const copy=document.createElement('canvas')
         copy.id='localScene';canvas.before(copy)
         canvas.style.opacity='0'
         canvas=copy
       }
     }
   }
   if(!stats){
     const script=document.createElement('script')
     script.textContent=engine.textContent;document.head.append(script);script.remove()
     dispatch=window.startCuencaRenderer(received)
     stats=await send('init',{canvas,compact})
   }
   // Keep the embedded code available until the fallback has also had a
   // chance to load it. Both renderers restore the existing scene in place.
   engine.textContent=''
   progress?.(100)
   return stats
 }
 const busy=()=>!stats||lost||locked>0||rendering>0
 async function render(p,first=false){
   if(!stats||lost)return
   lastPose=p
   rendering++
   try{
     metrics=await send('draw',{p,width:w,height:h,first,edges:edges()})
     changed?.(metrics)
     return metrics
   }catch(e){fail?.(e);throw e}
   finally{rendering--}
 }
 const draw=p=>{
   if(busy())return false
   render(p).catch(()=>{})
   return true
 }
 async function photo(p,width,height){
   if(!stats||lost)throw new Error('The graphics device is unavailable')
   locked++
   try{
     const {image}=await send('photo',{p,width,height,edges:edges()})
     if(image instanceof HTMLCanvasElement)return image
     try{
       const c=document.createElement('canvas')
       c.width=image.width;c.height=image.height;c.getContext('2d').drawImage(image,0,0)
       return c
     }finally{image.close?.()}
   }finally{locked--}
 }
 function resize(width,height){w=width;h=height}
 return {start,busy,draw,photo,resize,render,get width(){return w},get height(){return h},get stats(){return stats},get last(){return metrics}}
}
