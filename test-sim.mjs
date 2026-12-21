import {strict as assert} from 'node:assert'
import {Mission,length,checkpoints,hurdles} from './sim.js'
import {path,ground,high,arc} from './path.js'

const results=[]
function testMission(dt,{demo=false,from=0,skip=false,miss=-1,timing=0,omit='',delay=0,held=false,earlyGrab=false}={}){
 const events=[]
 const m=new Mission((name,t)=>events.push([name,t]),demo,from,skip)
 let takeoff=-1,grip=-1
 for(let i=0;i<Math.ceil(47/dt);i++){
   const k={run:true}
   const [d,type]=hurdles[m.next]||[1000,'']
   const delta=d-m.d
   if(!demo&&m.next!==miss){
     if(m.action==='hang'){
       if(m.hold>.3+delay && omit!=='pull')m.jump()
     }else if(m.action==='swing'){
       if(m.d>42.2&&m.hold>delay&&omit!=='launch')m.jump()
     }else if(!m.action){
       const trigger={jump:5.45,gap:3.8,slide:5.6,climb:earlyGrab?6.7:4.9,swing:earlyGrab?5.75:3.95,right:8.5,left:8.5}[type]
       if(delta<trigger+timing){
         if(type==='left'||type==='right')k[type]=true
         else if(m.next!==takeoff){
           if(type==='slide')m.slide()
           else m.jump()
           takeoff=m.next
         }
       }
       if((type==='climb'||type==='swing')&&omit!==type){
        if(held&&delta<6.9)k.grab=true
        else if((earlyGrab?takeoff===m.next:delta<2.6&&m.air>=0)&&grip!==m.next){m.grab();grip=m.next}
       }
     }
   }
   m.advance(dt,k)
   const p=m.pose()
   for(const prop of ['x','y','d','pitch','yaw','roll','jump','slide','pull','grab'])assert(Number.isFinite(p[prop]))
   assert(Math.abs(m.x)<=2.55)
   if(['win','fail'].includes(m.status))break
 }
 const debug=JSON.stringify({dt,skip,from,demo,timing,held,delay,omit,miss,next:m.next,at:m.d,cause:m.reason})
 if(miss>=0||omit){
   assert.equal(m.status,'fail',debug)
   if(miss>=0)assert.equal(m.next,miss,debug)
   if(omit)assert.equal(m.reason,({swing:'grip',climb:'grip',pull:'hang',launch:'swing'})[omit],debug)
 }else{
   assert.equal(m.status,'win',debug)
   assert(m.d>=length)
   if(from===0){
     for(const [ev,count] of Object.entries({jump:7,slide:2,grab:2,pull:2,swing:1,win:1}))
       assert.equal(events.filter(([n])=>n===ev).length,count,ev+' '+debug)
   }
 }
 results.push(m.status)
}

for(const dt of [1/144,1/60,1/30,1/24,1/15,.085,.128]){
 testMission(dt,{demo:true})
 testMission(dt,{earlyGrab:true})
 for(const timing of [-1,0,1]){
   testMission(dt,{timing})
   for(const from of checkpoints)testMission(dt,{skip:true,from,timing,held:true})
 }
 testMission(dt,{skip:true,delay:2.05})
 for(let miss=0;miss<hurdles.length;miss++)testMission(dt,{skip:true,miss})
 for(const omit of ['swing','climb','pull','launch'])testMission(dt,{skip:true,omit})
}
const idle=new Mission()
idle.advance(30)
assert.equal(idle.status,'ready')
assert.equal(idle.d,0)
idle.jump()
idle.advance(1)
idle.advance(.1,{run:true})
assert(idle.air<0)
idle.jump()
idle.advance(.15,{right:true,run:true})
assert(idle.air>0&&idle.x>.4)
idle.advance(.3,{left:true,run:true})
assert(idle.air>0&&idle.x<0)
assert.equal(length,177)
assert(Math.abs(path(0).d)<.01)
assert(Math.abs(path(arc(161)).d-161)<.01)
assert(Math.abs(path(length).d-161)<=.5)
for(let s=0;s<length;s+=.25){
 const a=path(s),b=path(s+.25)
 assert(Math.abs(Math.hypot(b.x-a.x,b.d-a.d)-.25)<.005)
 assert(ground(s)>=0&&ground(s)<=high)
}
console.log('Passed '+results.length+' simulations ('+results.filter(e=>e==='fail').length+' deliberate misses), idle start, scale and route continuity.')

// Camera continuity matters during grip and release: a short delta error
// at 120 Hz is a visible jump at any presentation rate.
const traversal=new Mission(()=>{},true)
let lastPose=traversal.pose()
for(let k=1;k<=30*120;k++){
 traversal.advance(1/120)
 const current=traversal.pose()
 if(traversal.t>5.3){
    for(const [prop,limit] of [['pitch',.05],['yaw',.045],['y',.08],['fov',1.9]]){
       assert(Math.abs(current[prop]-lastPose[prop])<limit,prop+' discontinuity at '+traversal.t)
    }
 }
 lastPose=current
}
assert.equal(traversal.status,'win')
const {dolly,duration,sequence}=await import('./tour-path.js')
const {views,vantage}=await import('./views.js')
const {captionsES}=await import('./language.js')
const music=await import('./score.json',{with:{type:'json'}})
assert.equal(duration,music.default.bars.length*120/music.default.bpm)
for(const bar of music.default.bars){
  assert.equal(bar.line.reduce((n,[,size])=>n+size,0),6)
  for(const [i] of bar.line)assert(music.default.midi[i]>0)
}
assert.equal(new Set(views.map(v=>v[0])).size,views.length)
for(const [name] of views)assert(captionsES[name],'No Spanish caption for '+name)
for(let i=0;i<views.length;i++){
  for(let k=0;k<=20;k++){
    const p=vantage(i,k/20)
    for(const v of [p.x,p.y,p.d,p.pitch,p.yaw,p.fov])assert(Number.isFinite(v))
    assert(p.fov>10&&p.fov<95)
    const [x,d,y]=views[i][2]
    assert(Math.hypot(x-p.x,y-p.y,d-p.d)>.06)
  }
}
for(let t=0;t<duration;t+=1/60)for(let aspect of [390/844,4/3,16/9,2.35]){
   let {p,id}=dolly(t,aspect)
   assert(views[id])
   for(let v of [p.x,p.d,p.y,p.yaw,p.fov,p.pitch])assert(Number.isFinite(v))
}
console.log('Camera continuity, '+views.length+' captions, '+sequence.length+' camera shots and the '+duration+' s score passed.')
