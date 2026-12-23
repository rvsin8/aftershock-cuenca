import {clamp,smooth,checkpoints,hurdles,path,ground,grade,length,speed,lead,
        quakes,pinnacleAt,swings,pendulum,gapLength} from './roof-path.js'
export {checkpoints,hurdles,path,ground,length,speed,lead,zones} from './roof-path.js'
const {sin,cos,PI,abs,exp,max,min,floor}=Math
const mix=(a,b,t)=>a+(b-a)*t
const autoCue={jump:4.5,gap:3.03,climb:4.85,swing:3.86,slide:4.9}
const stageAt=s=>checkpoints.reduce((n,x,i)=>s>=x?i:n,0)
const wing=(s,a,b,e)=>smooth(a-e,a,s)-smooth(b,b+e,s)
const arc=u=>{const v=4*u*(1-u);return v*(.66+.34*v)}

// A run from the cathedral's clerestory above the north aisle, across
// Calle Santa Ana and the seminary, to the north path in Parque Calderón.
export class RoofMission{
 constructor(event=()=>{},demo=false,start=0,skip=false){
   Object.assign(this,{event,demo,roof:true,t:skip?lead:0,d:start,x:0,v:0,
      section:stageAt(start),next:hurdles.findIndex(([s])=>s>start),
      status:skip?'ready':'intro',elapsed:0,auto:demo,end:0,
      phase:0,pace:0,hold:0,grip:0,buffer:0,slideBuffer:0,action:'',
      air:-1,duck:-1,hit:-1,landing:-1,release:-1,
      swings:new Float64Array(swings.length).fill(-1),
      impacts:new Float64Array(quakes.length).fill(-1)})
   if(!skip)event('intro',0)
   else if(!start)this.impacts[0]=pinnacleAt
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
 get swingProgress(){return this.action==='swing'?this.bar.progress:0}
 get swingVelocity(){return this.action==='swing'?abs(this.bar.velocity):0}
 get launchReady(){return this.swingProgress>.835}
 tick(dt,k){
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
       this.d=target-.46+.97*smooth(.49,1,smooth(0,.88,this.hold))
       if(this.hold>=.88){
         this.action='';this.next++;this.hold=0;this.pace=.47;this.landing=0
         this.event('land',this.t,0,this.d)
       }
     }else{
       this.bar=pendulum(this.pivot,this.hold)
       this.d=this.bar.s-.42
       if(this.launchReady&&(this.demo?this.hold>.87*this.pivot.duration:this.buffer>0)){
         this.action='';this.next++;this.pace=1;this.buffer=0
         this.release=this.air=0
         this.flyStart={d:this.d,y:this.bar.height-.39}
         this.event('jump',this.t,0,this.d)
       }else if(this.hold>5.45)this.lose('swing')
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
     const lane=1.92*(wing(s,112,115,7.8)-wing(s,170,173,7.8)+wing(s,294,297,7.8))
     turn=clamp((lane-this.x)*2.1,-1,1)
   }else if(!turn&&(!dodge||left>12))turn=clamp(-this.x*.56,-.65,.65)
   this.v+=(turn*6.2-this.v)*(1-exp(-dt*16))
   this.x=clamp(this.x+this.v*dt,-2.25,2.25)
   this.d=min(length,this.d+speed*this.pace*dt)
   this.section=stageAt(this.d)
   for(let i=1;i<quakes.length;i++){
     const {s:trigger,sign}=quakes[i]
     if(s<trigger&&this.d>=trigger){
       this.impacts[i]=this.t;this.hit=0;this.event('crash',this.t,sign*4,this.d)
     }
   }
   const ph=this.phase
   this.phase+=this.pace*10.84*dt
   if(this.air<0&&this.duck<0&&floor(ph/PI)<floor(this.phase/PI))this.event('step',this.t,0,this.d)
   const offset=this.d-target
   if(type==='swing'||type==='climb'){
     const swing=type==='swing',contact=swing?swings[0].reach-.42:-.46
     if(offset<contact)return
     if(this.air<0)return this.lose('takeoff')
     if(!this.demo&&!k.grab&&this.grip<=0)return this.lose('grip')
     this.d=target+contact
     this.action=swing?'swing':'hang'
     this.air=this.release=-1;this.hold=this.pace=this.buffer=this.grip=this.v=0
     if(swing){
       this.pivot=swings.find(bar=>bar.s===target)
       this.bar=pendulum(this.pivot,0)
       this.swings[swings.indexOf(this.pivot)]=this.t
     }
     this.event(swing?'swing':'grab',this.t,0,this.d)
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
 pose(shake=1){
   const {t,x,phase,pace,air,duck,hit,landing,status,action,hold,release,end}=this
   let d=this.d
   const p={roof:true,inspection:true,exterior:true,t,distance:d,impacts:this.impacts,swings:this.swings,
     x:0,d:0,y:1.66,pitch:-.13,yaw:PI,roll:0,fov:70,phase,run:pace,jump:0,slide:0,
     lean:0,typing:0,hidden:0,grab:0,pull:0,quake:.83,qtime:t-1.7}
   if(t<2.68){
     const u=t/2.68
     p.x=-71+u*23;p.d=66-u*11;p.y=43-u*9
     p.yaw=Math.atan2(p.x+10,16-p.d)
     p.pitch=-.2+.11*u;p.fov=51+7*u;p.hidden=1
     p.quake=smooth(1.7,1.92,t)
   }else if(t<lead){
     const a=path(0),u=smooth(3.01,5.16,t)
     p.x=a.x;p.d=a.d;p.y+=a.y;p.yaw=PI+(1-u)*.85
     p.pitch+=.71*(1-u);p.hidden=1-smooth(4.62,lead,t)
   }else{
     const slide=duck<0?0:smooth(0,.29,duck)*(1-smooth(.88,1.15,duck))
     const jump=air<0?0:arc(air/1.05),planted=(1-jump)*(1-slide)
     const bounce=landing<0?0:exp(-landing*9)*sin(landing*19)
     const [target,type]=hurdles[this.next]??[1e5,'']
     // Aim beyond each tangent, with a mild counter-roll instead of a hard
     // cut when the runner transitions between a straight and a curved span.
     const yaw=path(d).yaw
     const turn=(path(d+4.8).yaw-path(d-3.8).yaw)*.12
     const aim=.17*path(d-2).yaw+.27*yaw+.34*path(d+2.32).yaw+.22*path(d+5.15).yaw
     const slope=.22*grade(d-2.1)+.39*grade(d+1.8)+.25*grade(d+4.6)+.14*grade(d+7.1)
     const lean=this.v/6.2
     p.y+=ground(d)+jump*1.47-slide*1.03+planted*shake*(sin(phase*2)*.039*pace-bounce*.166)
     p.run=pace*planted;p.jump=jump;p.slide=slide;p.lean=lean
     p.yaw=aim+shake*(-.061*lean+.009*sin(phase)*pace)
     p.pitch+=.88*Math.atan(slope)+.079*slide-jump*.10+shake*(.008*sin(phase*2+.34)*pace-.04*bounce)
     p.roll=shake*(-.066*lean+.014*sin(phase-.6)*pace+slide*.053+jump*.054+turn)
     p.fov+=shake*(3*pace+3*slide+2.8*jump)
     if(type==='gap')p.pitch-=.144*smooth(10,4,target-d)*smooth(-3,-.25,target-d)
     const swing=type==='swing'
     if(!action&&(swing||type==='climb')){
       p.pitch+=.21*smooth(11,3,target-d)
       if(air>=0){
         const contact=target+(swing?.72:-.46)
         // A late jump starts inside the reach. Begin from the running pose.
         const rise=smooth(0,.92,air*speed/(max(0,contact-d)+air*speed+1e-6))
         const u=min(rise,smooth(2.18,.07,contact-d))
         p.grab=min(rise,smooth(3,.16,contact-d))*.74;p.swinging=swing
         p.y=mix(p.y,ground(target)+(swing?2.83:-.1),u)
         p.pitch=mix(p.pitch,swing?.285:.085,u)
         p.fov=mix(p.fov,70+(swing?4:-2)*shake,u)
         p.yaw=mix(p.yaw,path(contact).yaw,u)
         p.roll*=1-u
       }
     }
     if(action==='hang'||action==='pull'){
       const u=action==='pull'?smooth(0,.88,hold):0
       p.y=ground(target)-.1+1.78*smooth(0,.7,u)
       p.yaw=yaw;p.roll=0;p.pitch=.085-.425*smooth(0,.45,u)+.24*smooth(.45,1,u)
       p.grab=(action==='hang'?.74+.26*smooth(0,.14,hold):1)*(1-smooth(.75,1,u))
       p.pull=u;p.jump=action==='hang'?1-smooth(0,.15,hold):0
       p.fov=70-2*shake
       const blend=smooth(.75,1,u)
       p.yaw=mix(p.yaw,aim,blend);p.pitch=mix(p.pitch,-.13,blend)
       p.fov+=blend*3.41*shake;p.roll+=shake*turn*blend
     }
     if(action==='swing'||release>=0&&release<1.05){
       const attached=action==='swing',u=attached?0:release
       const bar=pendulum(this.pivot,hold+u),contact=1-smooth(.025,.37,u)
       p.y=bar.height-.39;p.swinging=true
       p.grab=attached?.74+.26*smooth(0,.11,hold):1-smooth(0,.21,u)
       p.pitch=mix(p.pitch,.285-.055*sin(PI*(hold+u)/this.pivot.duration),contact)
       p.roll*=1-contact
       p.yaw=mix(p.yaw,path(this.pivot.pivot).yaw,contact)
       p.fov=mix(p.fov,70+shake*(4+6*sin((hold+u)*PI/this.pivot.duration)**2),contact)
       if(!attached){
         const w=u/1.05,landing=this.flyStart.d+speed*1.05
         const y=mix(this.flyStart.y,ground(landing)+1.66,w)+arc(w)*1.33
         p.y=mix(p.y,y,smooth(.015,.19,u));p.release=u
       }
       // Hands use an eye-space forward distance after launch. The bar is
       // rendered in world space from the independent pendulum clock.
       p.bar={s:bar.s-d,height:bar.height}
     }
     if(status==='win'){
       const u=smooth(0,1.24,end)
       // The final sightline rises to the monument in Parque Calderón.
       d+=u*2;p.pitch=mix(p.pitch,.392,u);p.yaw=mix(p.yaw,Math.atan2(x-.37,11.57),u)
       p.run*=1-u;p.hidden=u;p.fov=mix(p.fov,70-shake*13,u);p.roll*=1-u
     }else if(status==='fail'){
       const fall=type==='gap'||swing
       const u=smooth(0,.67,end)
       d+=fall?u*.38:-u*1.85
       p.y-=u*(fall?2.79:.78)
       p.roll-=shake*u*(fall?.44:.19);p.pitch+=u*(fall?-.68:.1)
       p.run=0;p.jump=.5*u;p.grab*=1-u
     }
     const a=path(d,x+sin(phase)*.052*pace*shake)
     p.x=a.x;p.d=a.d
     if(p.bar)p.bar.s+=p.d
   }
   const fall=t-pinnacleAt,impact=fall<0?0:.83*exp(-fall*5.3)
   const tremor=t<lead?.11+.74*exp(-max(p.qtime,0)*1.97):hit<0?.07:.08+.61*exp(-hit*3.87)
   const kick=shake*p.quake*(action?.04:1)*(tremor+impact)
   const lateralKick=kick*.06*sin(t*52)
   p.x+=lateralKick;p.y+=kick*.056*sin(t*62)
   if(p.bar)p.bar.s+=lateralKick*sin(p.yaw)
   p.roll+=kick*(.038*sin(37*t)+.014*cos(49*t))
   p.pitch+=kick*.028*sin(49*t)
   return p
 }
}
