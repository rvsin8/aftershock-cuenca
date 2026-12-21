import {clamp,smooth,checkpoints,hurdles,length,speed,lead,quakes,pinnacleAt,
        swings,pendulum,gapLength,zips,trolley} from './south-path.js'
import {camera} from './south-camera.js'
export {checkpoints,hurdles,path,ground,length,speed,lead,zones} from './south-path.js'

const {PI,abs,exp,max,min,floor}=Math
const autoCue={jump:4.5,gap:3.03,climb:4.85,swing:3.86,zip:3.86,slide:4.9}
const stageAt=s=>checkpoints.reduce((n,x,i)=>s>=x?i:n,0)
const dodges=hurdles.filter(([,kind])=>kind==='left'||kind==='right')
const clocks=entries=>new Float64Array(entries.length).fill(-1)

// Flight over Las Flores. Actions and timers follow the same fixed-rate
// contract as the other courses. World-space placement lives in south-path.
export class SouthMission {
 constructor(event=()=>{},demo=false,start=0,skip=false){
   Object.assign(this,{event,demo,south:true,roof:false,t:skip?lead:0,d:start,x:0,v:0,
      section:stageAt(start),next:hurdles.findIndex(([s])=>s>start),
      status:skip?'ready':'intro',elapsed:0,auto:demo,end:0,
      phase:0,pace:0,hold:0,grip:0,buffer:0,slideBuffer:0,action:'',
      air:-1,duck:-1,hit:-1,landing:-1,release:-1,
      swings:clocks(swings),zips:clocks(zips),impacts:clocks(quakes)})
   if(this.next<0)this.next=hurdles.length
   if(!skip)event('intro',0)
   else {
      this.impacts[0]=start?0:pinnacleAt
      // Practice and checkpoint retries inherit the settled damage.
      for(const list of ['swings','zips','impacts']){
        const points=list==='swings'?swings:list==='zips'?zips:quakes
        points.forEach(({s},i)=>{if(s<start)this[list][i]=0})
      }
   }
 }
 advance(dt,k={}){
   while(dt>1e-8){
     const step=min(dt,1/120)
     this.tick(step,k)
     dt-=step
   }
 }
 jump(){if(this.status==='run'||this.status==='ready')this.buffer=.22}
 grab(){if(this.status==='run')this.grip=.95}
 slide(){if(this.status==='run')this.slideBuffer=.42}
 lose(reason){this.status='fail';this.reason=reason;this.event('fail',this.t,0,this.d)}
 get zip(){return this.action==='swing'&&this.pivot.launch!=null}
 get swingProgress(){return this.action==='swing'?this.bar.progress:0}
 get swingVelocity(){return this.action==='swing'?abs(this.bar.velocity):0}
 get launchReady(){return this.zip?this.hold>=this.pivot.launch:this.swingProgress>.835}
 // Crossing a trigger on a zip is equivalent to crossing it on foot.
 // A pendulum may pass a trigger repeatedly but the damage happens once.
 advanceTo(pos){
   this.d=min(length,pos)
   this.section=stageAt(this.d)
   for(let i=1;i<quakes.length;i++){
     if(this.impacts[i]>=0||this.d<=quakes[i].s)continue
     this.impacts[i]=this.t;this.hit=0
     this.event('crash',this.t,quakes[i].sign*4,this.d)
   }
 }
 tick(dt,k={}){
   const was=this.t
   this.t+=dt
   if(this.status==='intro'){
     if(was<1.7&&this.t>=1.7)this.event('quake',this.t)
     if(was<pinnacleAt&&this.t>=pinnacleAt){
       this.impacts[0]=this.t;this.event('crash',this.t,-4,0)
     }
     if(this.t<lead)return
     this.status='ready'
   }
   if(this.status==='ready'){
     if(this.auto||k.run){this.status='run';this.event('run',this.t)}
     else{this.buffer=max(0,this.buffer-dt);return}
   }
   if(this.status!=='run'){this.end+=dt;return}
   this.elapsed+=dt
   this.buffer=max(0,this.buffer-dt)
   this.grip=max(0,this.grip-dt)
   this.slideBuffer=max(0,this.slideBuffer-dt)
   if(this.landing>=0)this.landing+=dt
   if(this.hit>=0)this.hit+=dt
   if(this.release>=0)this.release+=dt
   const s=this.d,[target,type]=hurdles[this.next]??[1e5,'']
   const left=target-s
   if(this.action){
     this.hold+=dt
     if(this.action==='hang'){
       if(this.demo?this.hold>.42:this.buffer>0&&this.hold>.1){
         this.action='pull';this.hold=this.buffer=0;this.event('pull',this.t,0,this.d)
       }else if(this.hold>5)this.lose('hang')
     }else if(this.action==='pull'){
       this.advanceTo(target-.46+.97*smooth(.49,1,smooth(0,.88,this.hold)))
       if(this.hold>=.88){
         this.action='';this.next++;this.hold=0;this.pace=.47;this.landing=0
         this.event('land',this.t,0,this.d)
       }
     }else{
       const {pivot,hold,zip}=this
       this.bar=zip?trolley(pivot,hold):pendulum(pivot,hold)
       this.advanceTo(this.bar.s-.42)
       if(zip&&hold>=pivot.brake&&hold-dt<pivot.brake)this.event('brake',this.t,0,this.d)
       const launchAt=pivot.duration*(zip?.916:.87)
       if(this.launchReady&&(this.demo?hold>launchAt:this.buffer>0)){
         this.action='';this.next++;this.pace=1;this.buffer=0
         this.release=this.air=0
         this.flyStart={d:this.d,y:this.bar.height-.39,zip}
         this.event('jump',this.t,0,this.d)
       }else if(zip?hold>pivot.duration+1.35:hold>5.45)this.lose(zip?'zip':'swing')
     }
     return
   }
   if(this.air>=0){
     this.air+=dt
     if(this.air>=1.05){this.air=-1;this.landing=0;this.event('land',this.t,0,this.d)}
   }
   if(this.duck>=0){
     this.duck+=dt
     if(this.duck>.88&&k.slide&&!this.demo)this.duck=.88
     if(this.duck>=1.15)this.duck=-1
   }
   if(this.air<0&&this.duck<0){
     const cue=this.demo&&left<autoCue[type]
     if(this.demo?cue&&type!=='slide':this.buffer>0){
       this.air=0;this.release=-1;this.event('jump',this.t,0,this.d);this.buffer=0
     }else if(this.demo?cue:k.slide||this.slideBuffer>0){
       this.duck=0;this.event('slide',this.t,0,this.d);this.slideBuffer=0
     }
   }
   const moving=this.auto||k.run||this.air>=0||this.duck>=0
   this.pace=clamp(this.pace+dt*(moving?5:-4))
   const dodge=type==='left'||type==='right'
   let turn=(k.right?1:0)-(k.left?1:0)
   if(this.demo){
     let lane=0
     for(const [at,side] of dodges){
       const u=s-at
       lane+=(side==='right'?1.92:-1.92)*(smooth(-8.8,-1,u)-smooth(2,9.8,u))
     }
     turn=clamp((lane-this.x)*2.1,-1,1)
   }else if(!turn&&(!dodge||left>12))turn=clamp(-this.x*.56,-.65,.65)
   this.v+=(turn*6.2-this.v)*(1-exp(-dt*16))
   this.x=clamp(this.x+this.v*dt,-2.25,2.25)
   // Narrow the approach around the trolley handles. The pendulum has a
   // full-width bar, so a swing can still start in any lane.
   if(type==='zip'){
     const u=smooth(11,1,left)
     const w=2.25*(1-u)
     this.x=clamp(this.x,-w,w)
     this.v*=1-u
   }
   this.advanceTo(s+speed*this.pace*dt)
   const ph=this.phase
   this.phase+=this.pace*10.84*dt
   if(this.air<0&&this.duck<0&&floor(ph/PI)<floor(this.phase/PI))this.event('step',this.t,0,this.d)
   const offset=this.d-target
   if(type==='swing'||type==='zip'||type==='climb'){
     const bar=type!=='climb',zip=type==='zip',contact=bar?.72:-.46
     if(offset<contact)return
     if(this.air<0)return this.lose('takeoff')
     if(!this.demo&&!k.grab&&this.grip<=0)return this.lose('grip')
     this.d=target+contact
     this.action=bar?'swing':'hang'
     this.air=this.release=-1;this.hold=this.pace=this.buffer=this.grip=this.v=0
     if(bar){
       const list=zip?zips:swings
       this.pivot=list.find(b=>b.s===target)
       this.bar=zip?trolley(this.pivot,0):pendulum(this.pivot,0)
       const starts=zip?this.zips:this.swings
       starts[list.indexOf(this.pivot)]=this.t
     }
     this.event(bar?type:'grab',this.t,0,this.d)
   }else if(type==='jump'){
     if(offset>=.08){
       if(this.air<0)return this.lose(type)
       this.next++
     }
   }else if(type==='gap'){
     if(offset>.32&&offset<gapLength-.16&&this.air<0)return this.lose(type)
     if(offset>=gapLength-.16)this.next++
   }else if(type==='slide'){
     if(offset>-.36&&offset<.55&&this.duck<0)return this.lose(type)
     if(offset>=.55)this.next++
   }else if(dodge){
     if(offset>-.83&&offset<1.15&&(type==='right'?this.x:-this.x)<1.14)return this.lose(type)
     if(offset>=1.15)this.next++
   }
   if(this.d>=length){this.status='win';this.event('win',this.t,0,this.d)}
 }
 pose(shake=1){return camera(this,shake)}
}
