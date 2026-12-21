import {strict as assert} from 'node:assert'
import {RoofMission,length,lead,speed,hurdles,checkpoints,path,ground} from './roof.js'
import {swings,pendulum,grade,quakes,sections} from './roof-path.js'

let wins=0,misses=0
function complete(dt,{demo=false,omit='',miss=-1,skip=false,from=0,early=false,held=false,timing=0,delay=0}={}){
 const controls=[],m=new RoofMission((name,time,side,s)=>controls.push([name,time,side,s]),demo,from,skip)
 let activated=-1,gripped=-1
 for(let f=0;f<Math.ceil(70/dt);f++){
   const k={run:true}
   if(!demo&&miss!==m.next){
     const [s,type]=hurdles[m.next]??[1e4,'']
     const dx=s-m.d
     if(m.action==='hang'){
       if(m.hold>.25+delay&&omit!=='pull')m.jump()
     }else if(m.action==='swing'){
       if(m.launchReady&&m.hold>delay&&omit!=='launch')m.jump()
     }else{
       const cue={jump:early?8:5.5,climb:early?6.7:5,swing:early?5.75:4,
                  left:8.2,right:8.2,slide:early?7.2:5.35,gap:early?5.2:3.53}
       if(dx<cue[type]+timing){
         if(type==='left'||type==='right')k[type]=true
         else if(activated!==m.next){
           if(type==='slide')m.slide()
           else m.jump()
           activated=m.next
         }
       }
       if((type==='climb'||type==='swing')&&omit!==type){
         if(held&&dx<7)k.grab=true
         else if((early?activated===m.next:m.air>=0&&dx<2.8)&&gripped!==m.next){
           m.grab();gripped=m.next
         }
       }
     }
   }
   m.advance(dt,k)
   assert(Math.abs(m.x)<=2.25)
   assert(m.d>=0&&m.d<=length)
   if(m.status==='fail'||m.status==='win')break
 }
 const params=JSON.stringify({dt,from,early,miss,demo,timing,held,skip,delay,omit,next:m.next,d:m.d,reason:m.reason})
 if(miss>=0||omit){
    assert.equal(m.status,'fail',params)
    if(miss>=0)assert.equal(m.next,miss,params)
    if(omit)assert.equal(m.reason,({pull:'hang',swing:'grip',climb:'grip',launch:'swing'})[omit],params)
    const safe=m.pose()
    m.advance(.69)
    const p=m.pose()
    assert(p.y<=safe.y&&p.y>0,params)
    assert(Number.isFinite(p.d+p.x+p.y+p.yaw+p.roll+p.pitch+p.fov),params)
    misses++
 }else{
    assert.equal(m.status,'win',params)
    assert.equal(m.next,hurdles.length)
    assert.equal(m.section,checkpoints.length-1)
    if(!from)for(const [name,n] of Object.entries({swing:2,pull:3,grab:3,slide:3,jump:12,win:1})){
       assert.equal(controls.filter(([event])=>event===name).length,n,params+' '+name)
    }
    if(!skip&&demo){
       assert.equal(controls.filter(([name])=>name==='crash').length,quakes.length)
       for(const [name,t,pan,s] of controls){
          if(!['slide','pull','jump','land','step','grab','swing','crash'].includes(name))continue
          assert(Number.isFinite(t+pan+s)&&s>=0&&s<=length,name+' event should be spatially located')
       }
    }
    wins++
 }
}
for(const dt of [1/144,1/60,1/30,1/24,1/15,.085,.128]){
 complete(dt,{demo:true})
 complete(dt,{early:true})
 for(const timing of [-1,0,1]){
   complete(dt,{timing})
   for(const from of checkpoints)complete(dt,{from,held:true,skip:true,timing})
 }
 complete(dt,{delay:2.1,skip:true})
 for(let miss=0;miss<hurdles.length;miss++)complete(dt,{miss,skip:true})
 for(const omit of ['climb','pull','swing','launch'])complete(dt,{omit,skip:true})
}
const idle=new RoofMission()
idle.advance(28)
assert.equal(idle.status,'ready')
assert.equal(idle.d,0)
idle.jump();idle.advance(1);idle.advance(.2,{run:true})
assert(idle.air<0)
idle.jump();idle.advance(.15,{run:true,right:true})
assert(idle.air>=0&&idle.x>.4)
idle.advance(.3,{run:true,left:true})
assert(idle.air>=0&&idle.x<0)
assert.equal(length,303)
assert.equal(hurdles.length,16)
for(const [s,type] of hurdles){
 if(type!=='gap'&&type!=='swing')continue
 const deck=sections.find(([,end])=>end===s)
 assert(deck)
 if(type==='gap'){
    const q=quakes.find(q=>q.site===s&&q.kind==='gap')
    assert(q&&(s-q.s)/speed>.9)
 }
}
for(let s=0;s<length;s+=.125){
 const a=path(s),b=path(s+.125),edge=path(s,2)
 assert(Math.abs(Math.hypot(b.x-a.x,b.d-a.d)-.125)<.001)
 assert(Math.abs(Math.hypot(edge.x-a.x,edge.d-a.d)-2)<.001)
 assert(Math.abs(grade(s))<.65&&ground(s)>=0)
}
for(const bar of swings)for(let t=0;t<5.45;t+=1/120){
 const b=pendulum(bar,t)
 assert(Math.abs(Math.hypot(b.s-bar.pivot,b.height-bar.h)-bar.span)<1e-7)
 assert(b.progress>=0&&b.progress<=1)
}
for(let shake of [1,0]){
 const m=new RoofMission(undefined,true)
 let old=m.pose(shake)
 const peaks={}
 for(let i=0;i<48*120;i++){
   m.advance(1/120)
   const p=m.pose(shake)
   for(const key of ['x','y','d','pitch','yaw','roll','jump','slide','grab','pull','fov'])assert(Number.isFinite(p[key]),key)
   if(!shake)assert.equal(Math.abs(p.roll),0)
   if(m.t>lead+.02){
    for(const [key,limit] of Object.entries({pitch:.052,yaw:.045,roll:.043,x:.17,y:.086,d:.17,fov:1.9})){
      let change=Math.abs(p[key]-old[key])
      if((peaks[key]?.[0]??0)<change)peaks[key]=[change,m.t]
      assert(change<limit,key+' discontinuity at '+m.t+'s, delta '+change)
    }
   }
   old=p
 }
 assert.equal(m.status,'win')
 if(process.env.TRACE)console.log({shake,peaks})
}
console.log(wins+' successful roof runs and '+misses+' deliberate misses. Timers, replay, retry, pendulums and both camera modes passed.')
