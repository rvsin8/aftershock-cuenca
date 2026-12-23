// Resolution budget is independent from the CSS and HUD. Adapt in steps,
// with a cooldown after a change to avoid reacting to resize stalls.
import {clamp,$} from './common.js'

export function qualityController(d,p){
  let mode='home',factor=1,last=0,frameDeadline=0
  let age=0,total=0,samples=0,adaptAge=0,adaptCost=0
  let triggered=0
  const stats=document.createElement('output')
  stats.id='frameCounter';stats.hidden=true
  $('game').appendChild(stats)
  const target=()=>p.limit||60
  function resolution(){
    const {compact,slow,maxTexture=4096}=d.stats||{}
    const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
    const desktop=!compact
    const photos=mode==='camera'||mode==='gallery'
    const auto=p.quality==='balanced'
    const light=p.quality==='economy'
    const limit=photos?slow?1270000:desktop?4960000:2300000
      :slow?(light?170000:auto?335000:1600000)
      :light?(compact?720000:1220000)
      :auto?(compact?1330000:3060000)
      :(compact?2620000:8294400)
    const quality=photos?1:(auto?factor:1)
    const scalar=Math.min(2,devicePixelRatio||1,Math.sqrt(limit/(w*h)))*p.scale*.01*quality
    const scale=Math.min(scalar,maxTexture/Math.max(w,h))
    d.resize(Math.max(2,Math.round(w*scale)),Math.max(2,Math.round(h*scale)))
  }
  const shown=()=>mode==='walk'||mode==='play'
  function reset(next){
    if(next)mode=next
    if(p.quality!=='balanced')factor=1
    last=age=total=frameDeadline=samples=adaptAge=adaptCost=triggered=0
    stats.hidden=!p.frameTime||!shown()
    stats.textContent=''
    resolution()
  }
  function frame(now,drawn=true){
    if(p.limit&&now<frameDeadline-.85)return -1
    if(p.limit){
      const period=1000/p.limit
      if(frameDeadline<now-period||!frameDeadline)frameDeadline=now
      frameDeadline+=period
    }
    if(!last){last=now;return 0}
    const elapsed=Math.max(0,now-last);last=now
    if(drawn&&shown()&&elapsed>0){
       age+=elapsed;total++;samples++
       if(p.frameTime&&age>550){
          stats.textContent=Math.round(total*1000/age)+' FPS  ·  '+d.width+' × '+d.height
          age=total=0
       }
       const software=!!d.stats?.slow
       if(samples>(software?4:9)&&p.quality==='balanced'){
         adaptCost+=Math.min(100,elapsed);adaptAge++
         if(adaptAge>=(software?12:38)){
           const avg=adaptCost/adaptAge,desired=1000/target()
           const prior=factor
           if(avg>(software?55:Math.max(25,desired*1.36))){
             factor=Math.max(software?.68:.58,factor-(software?.16:.105));triggered=0
           }else if(avg<(software?31:Math.max(18.4,desired*1.07))){
             if(++triggered>1){factor=Math.min(1,factor+.07);triggered=0}
           }else triggered=0
           if(Math.abs(prior-factor)>.001){resolution();samples=5}
           adaptCost=adaptAge=0
         }
       }
    }
    return clamp(elapsed*.001,0,d.stats?.slow?.125:.087)
  }
  return {reset,resolution,frame}
}
