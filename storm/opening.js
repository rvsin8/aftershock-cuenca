import {shot} from './shot.js'
import {$} from '../common.js'

// A still frame from the same camera is shown while the shaders compile,
// on reduced-motion devices and on software WebGL. On request, even slow
// machines can return to the balcony and look around in real time.
export function opening(p,loc,mode){
 let frame=$('balconyView')
 const toggle=$('unframe'),panel=$('home')
 let scene,t=0,last=0,dx=0,dy=0,x=0,y=0,shown=false,due=false,bad=false,restrained=false
 let queued=0,probed=false
 function software(){
   const test=document.createElement('canvas').getContext('webgl2')
   if(!test)return true
   const info=test.getExtension('WEBGL_debug_renderer_info')
   const low=info&&/swiftshader|llvmpipe/i.test(test.getParameter(info.UNMASKED_RENDERER_WEBGL))
   test.getExtension('WEBGL_lose_context')?.loseContext()
   return low
 }
 function help(){
   const title=loc('View the storm · H','Ver la tormenta · H')
   toggle.setAttribute('aria-label',title);toggle.title=title
   frame.setAttribute('aria-label',loc('Click or press H to return to the menu','Toca o pulsa H para volver al menú'))
 }
 function exit(){
   shown=false;document.body.classList.remove('balcony')
   dx=dy=0
   if(mode()==='home')schedule()
 }
 function enter(){
   if(shown){exit();return}
   shown=true
   document.body.classList.add('balcony')
   toggle.blur()
   schedule()
 }
 function fit(){
   if(!scene)return
   const budget=scene.fast?510000:(p.quality==='ultra'?2880000:p.quality==='economy'?850000:1800000)
   const factor=Math.min(devicePixelRatio,Math.sqrt(budget/(innerWidth*innerHeight)))
   scene.resize(innerWidth*factor,innerHeight*factor);due=true
 }
 function tick(now){
   queued=0
   if(document.hidden||mode()!=='home'||bad)return
   if(!probed&&!shown){probed=true;restrained=software()}
   if(!shown&&(restrained||p.reduced||p.quality==='economy')){
     frame.classList.remove('lit');last=0;return
   }
   try{
     if(!scene){
       scene=shot(frame)
       restrained=scene.fast
       if(!shown&&restrained)return
       fit()
     }
     if(!frame.classList.contains('lit'))fit()
     const step=Math.min(.6,(now-(last||now))/1000)
     if(!last||step>=.032||due){
       last=now
       t+=step
       const ease=1-Math.exp(-step*4.35)
       x+=(dx-x)*ease;y+=(dy-y)*ease
       scene.draw(t,shown?x:0,shown?y:0)
       frame.classList.add('lit')
       due=false
     }
     schedule()
   }catch(e){
     bad=true;frame.classList.remove('lit')
     console.warn('Balcony image fallback',e.message)
   }
 }
 function schedule(){if(!queued)queued=requestAnimationFrame(tick)}
 function change(view){
   if(view!=='home'){
     exit()
     cancelAnimationFrame(queued);queued=0;last=0
     frame.classList.remove('lit')
     if(scene){
       scene.dispose();scene=null
       // A context explicitly released on a canvas cannot be reopened.
       const next=frame.cloneNode(false)
       frame.replaceWith(next);frame=next;bind()
     }
   }else {help();schedule()}
 }
 function bind(){
   frame.addEventListener('pointermove',e=>{
     if(!shown)return
     dx=Math.max(-1,Math.min(1,2*e.clientX/innerWidth-1))
     dy=Math.max(-1,Math.min(1,2*e.clientY/innerHeight-1))
   })
   frame.onclick=exit
 }
 function key(e){
   if(mode()!=='home'||e.altKey||e.ctrlKey||e.metaKey)return false
   if(e.code==='KeyH'||shown&&!['KeyM','KeyF'].includes(e.code)){
     e.preventDefault()
     if(!e.repeat)enter()
     return true
   }
   return false
 }
 bind()
 toggle.onclick=enter
 panel.addEventListener('click',e=>{if(e.target===panel)enter()})
 addEventListener('resize',()=>{if(mode()==='home'){fit();schedule()}})
 document.addEventListener('visibilitychange',()=>{last=0;if(!document.hidden&&mode()==='home')schedule()})
 return {change,key,help,exit,get shown(){return shown}}
}
