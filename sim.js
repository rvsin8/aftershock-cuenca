import {hurdles,checkpoints,path,ground,high,length,speed,lead} from './path.js'
export {hurdles,checkpoints,zones,length,speed,lead} from './path.js'
import {hits} from './path.js'
const {sin,cos,PI,min,max}=Math
const clamp=(x,a=0,b=1)=>min(b,max(a,x))
const smooth=(a,b,x)=>{let u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
export const swingMotion=u=>{
 const angle=-.803*cos(Math.PI*u/1.06)
 return {s:40.6+4.6*sin(angle),height:high+3.36-4.6*(cos(angle)-cos(.803))}
}
export class Mission{
 constructor(event=()=>{},demo=false,start=0,skip=false){
  Object.assign(this,{event,demo,t:skip?lead:0,d:start,x:0,v:0,elapsed:0,next:hurdles.findIndex(([d])=>d>start),air:-1,duck:-1,landing:-1,hit:-1,status:skip?'ready':'intro',end:0,section:Math.max(0,checkpoints.indexOf(start)),phase:0,pace:0,auto:demo,buffer:0,slideBuffer:0,grip:0,action:'',hold:0,release:-1,impacts:new Float64Array(hits.length).fill(-1)})
  if(!skip)event('intro',0)
 }
 advance(dt,keys={}){
   while(dt>1e-8){const step=min(1/120,dt);this.tick(step,keys);dt-=step}
 }
 jump(){if(this.status==='run'||this.status==='ready')this.buffer=.19}
 slide(){if(this.status==='run')this.slideBuffer=.49}
 // At the first launch cue the swinging bar is still 0.74 s away.
 // Honor a tap made immediately after takeoff until the hand reaches it.
 grab(){if(this.status==='run')this.grip=.8}
 lose(reason){this.status='fail';this.reason=reason;this.event('fail',this.t)}
 tick(dt,k){
  let was=this.t
  this.t+=dt
  if(this.status==='intro'){
   if(was<1.7&&this.t>=1.7)this.event('quake',this.t)
   if(this.t<lead)return
   this.status='ready'
  }
  if(this.status==='ready'&&(this.auto||k.run)){this.status='run';this.event('run',this.t)}
  if(this.status==='ready'){this.buffer=max(0,this.buffer-dt);return}
  if(this.status!=='run'){this.end+=dt;return}
  this.elapsed+=dt
  let prev=this.d,h=hurdles[this.next],dist=h?h[0]-prev:999,type=h?.[1]
  this.buffer=max(0,this.buffer-dt);this.grip=max(0,this.grip-dt);this.slideBuffer=max(0,this.slideBuffer-dt)
  if(this.landing>=0)this.landing+=dt
  if(this.hit>=0)this.hit+=dt
  if(this.release>=0)this.release+=dt
  if(this.action){
    this.hold+=dt
    let u=this.hold
    if(this.action==='hang'){
     if((this.demo?u>=.62:this.buffer>0&&u>.1)){
       this.action='pull';this.hold=0;this.buffer=0;this.event('pull',this.t)
     }else if(u>5)this.lose('hang')
    }else if(this.action==='pull'){
     this.d=h[0]-.46+.97*smooth(.5,1,smooth(0,.88,u))
     if(u>=.88){
       this.next++;this.pace=.44;this.action='';this.hold=0;this.landing=0;this.event('land',this.t)
     }
    }else if(this.action==='swing'){
     this.d=swingMotion(u).s-.42
     if((this.demo?u>.91:this.buffer>0)&&this.d>41.65){
       this.buffer=0;this.release=0;this.air=0;this.action='';this.next++;this.pace=1;this.event('jump',this.t)
     }else if(u>5.45)this.lose('swing')
    }
    return
  }
  const cue=this.demo&&type!=="left"&&type!=="right"&&dist<({jump:4.9,gap:3.4,slide:4.85,climb:4.9,swing:3.48}[type]||0)
  if(this.duck>=0){
    this.duck+=dt
    if(this.duck>.88&&k.slide&&!this.demo)this.duck=.88
    if(this.duck>=1.15)this.duck=-1
  }
  if(this.air>=0){
    this.air+=dt*(this.release>=0&&this.release<1?1.31:1)
    if(this.air>=1.05){this.air=-1;this.landing=0;this.event('land',this.t)}
  }
  if(this.air<0&&this.duck<0){
    if((!this.demo&&this.buffer>0)||(cue&&type!=='slide')){
      this.air=0;this.event('jump',this.t);this.buffer=0
    }else if((!this.demo&&(k.slide||this.slideBuffer>0))||(cue&&type==='slide')){
      this.duck=0;this.slideBuffer=0;this.event('slide',this.t)
    }
  }
  const running=this.auto||k.run||this.air>=0||this.duck>=0
  this.pace=clamp(this.pace+dt*(running?5:-4))
  let target=(k.right?1:0)-(k.left?1:0)
  if(this.demo){
    let lane=2.07*(smooth(70,79,prev)-smooth(83,91,prev)-smooth(121,130,prev)+smooth(134,142,prev))
    target=clamp((lane-this.x)*2.1,-1,1)
  }else if(!target&&(!['left','right'].includes(type)||dist>12))target=clamp(-this.x*.49,-.65,.65)
  this.v+=(target*6.3-this.v)*(1-Math.exp(-dt*16))
  this.x=clamp(this.x+this.v*dt,-2.55,2.55)
  this.d+=speed*this.pace*dt
  this.section=checkpoints.reduce((j,s,i)=>this.d>=s?i:j,0)
  for(let i=0;i<hits.length;i++){
    const [trigger,side]=hits[i]
    if(prev<trigger&&this.d>=trigger){
      this.event('crash',this.t,side,this.d)
      this.impacts[i]=this.t;this.hit=0
    }
  }
  let ph=this.phase
  this.phase+=this.pace*10.92*dt
  if(this.air<0&&this.duck<0&&Math.floor(ph/PI)<Math.floor(this.phase/PI))this.event('step',this.t,0,this.d)
  if(h){
    let offset=this.d-h[0]
    let lost=false
    if(type==='climb'||type==='swing'){
      const contact=type==='climb'?-.46:swingMotion(0).s-.42-36
      if(offset>=contact){
        if(this.air<0) return this.lose('takeoff')
        if(!(this.demo||k.grab||this.grip>0))return this.lose('grip')
        this.d=h[0]+contact
        this.action=type==='climb'?'hang':'swing'
        this.hold=0;this.air=-1;this.buffer=this.grip=0;this.pace=this.v=0
        this.event(this.action==='hang'?'grab':'swing',this.t)
      }
    }else if(type==='gap'){
      if(offset>.4&&offset<3.7&&this.air<0)lost=true
      if(offset>=3.7)this.next++
    }else if(type==='jump'){
      if(offset>=.08){if(this.air<0)lost=true;else this.next++}
    }else if(type==='slide'){
      if(offset>-.4&&offset<.56&&this.duck<0)lost=true
      if(offset>=.56)this.next++
    }else{
      if(offset>-.83&&offset<1.15&&(type==='right'?this.x:-this.x)<1.14)lost=true
      if(offset>=1.15)this.next++
    }
    if(lost)this.lose(type)
  }
  if(this.d>=length){this.status='win';this.event('win',this.t)}
 }
 get launchReady(){return this.action==='swing'&&this.d>41.65}
 get swingProgress(){return this.action==='swing'?clamp((this.d-36.8)/6.7):0}
 get swingVelocity(){return this.action==='swing'?Math.abs(4.6*.803*Math.PI/1.06*sin(Math.PI*this.hold/1.06)):0}
 pose(motion=1){
  let {t,d,x,phase,pace,air,duck,v,hit,landing,end,status,action,hold,release}=this
  let p={inspection:false,t,d,x,y:1.66,pitch:-.102,yaw:0,roll:0,fov:68,quake:.84,phase,run:pace,jump:0,slide:0,typing:0,lean:0,hidden:0,qtime:t-1.7,distance:d,impacts:this.impacts,grab:0,pull:0}
  if(t<2.75){
    const a=t/2.75
    Object.assign(p,{exterior:true,x:-58+23*a,d:91+6*a,y:39-21*a,pitch:-.28+.43*a,yaw:-2.46-.18*a,quake:smooth(1.68,1.85,t),fov:57+4*a,hidden:1})
  }else if(t<lead){
    const u=smooth(3.15,5.17,t)
    Object.assign(p,{x:0,d:0,y:1.66,pitch:.37-.472*u+.29*sin(PI*u),yaw:PI*(1-u),hidden:1-smooth(4.65,5.25,t)})
  }else{
    const slide=duck<0?0:smooth(0,.2,duck)*(1-smooth(.88,1.15,duck))
    const jump=air<0?0:sin(PI*air/1.05),planted=(1-jump)*(1-slide)
    const bounce=landing<0?0:Math.exp(-landing*9)*sin(landing*19)
    let base=ground(d)
    p.y+=base+jump*1.47-slide*1.03+planted*motion*(sin(phase*2)*.042*pace-bounce*.21)
    p.run=pace*planted;p.slide=slide;p.jump=jump;p.lean=v/6.3
    const ahead=path(d+2.4),behind=path(d-.6)
    p.yaw=(ahead.yaw+behind.yaw)*.5+motion*(-.013*v+.009*sin(phase)*pace)
    p.pitch+=motion*(.008*sin(phase*2+.34)*pace+slide*.105-jump*.125-.045*bounce)
    if(air>0)p.pitch+=motion*sin(air*2*PI)*.105
    p.roll=motion*(-.014*v+.015*sin(phase-.6)*pace+slide*.065+jump*.052+clamp((ahead.yaw-behind.yaw)*.18,-.08,.08))
    p.fov+=motion*(pace*4+3*slide)
    p.pitch-=.18*(smooth(51,55,d)-smooth(61,65,d)+smooth(166,170,d)-smooth(174,177,d))
    const next=hurdles[this.next]
    if(next&&['swing','climb'].includes(next[1])&&!action){
      p.pitch+=.19*smooth(12,3,next[0]-d)
      if(air>=0){
        p.grab=smooth(3,.5,next[0]-d)*.73;p.swinging=next[1]==='swing'
        // Ease the last two metres of the leap into the exact grab pose.
        // The eye, hands and horizontal rail then meet in the same frame.
        const bar=p.swinging?swingMotion(0):null
        const contact=bar?bar.s-.42:next[0]-.46
        // A late jump starts inside that range. Begin from the running pose.
        const rise=smooth(0,.92,air*speed/(max(0,contact-d)+air*speed+1e-6))
        const u=min(rise,smooth(2.1,.08,contact-d))
        p.grab=min(p.grab,.73*rise)
        p.y+=((bar?bar.height-.39:high-.1)-p.y)*u
        p.pitch+=((bar?.29:.085)-p.pitch)*u
        p.fov+=((bar?74:68)-p.fov)*u
        p.yaw+=(path(contact).yaw-p.yaw)*u
        p.roll*=1-u
      }
    }
    if(action==='hang'||action==='pull'){
      const u=action==='pull'?smooth(0,.88,hold):0
      p.y=.04+high-.14+1.78*smooth(0,.7,u)
      p.yaw=path(d).yaw;p.roll=0;p.pitch=.085-.425*smooth(0,.45,u)+.24*smooth(.45,1,u)
      p.grab=(action==='hang'?.74+.26*smooth(0,.14,hold):1)*(1-smooth(.75,1,u))
      p.pull=u;p.jump=action==='hang'?1-smooth(0,.15,hold):0
    }
    if(action==='swing'){
      p.y=swingMotion(hold).height-.39
      p.grab=.74+.26*smooth(0,.11,hold);p.swinging=true;p.pitch=.29;p.roll=0;p.yaw=0
      p.fov=74+motion*6*sin(hold*PI/1.06)**2
      p.bar=swingMotion(hold)
    }else if(release>=0&&release<.41){
      p.grab=1-smooth(0,.21,release);p.swinging=true
      const fly=smooth(.075,.31,release)
      p.y+=(swingMotion(hold+release).height-.39-p.y)*(1-fly)
      const follow=1-smooth(.005,.32,release)
      p.pitch+=(.29-p.pitch)*follow
      p.fov+=(74+motion*6*sin(hold*PI/1.06)**2-p.fov)*follow
      p.roll*=1-follow
    }
    if(release>=0){p.bar=swingMotion(hold+release);p.release=release}
    if(status==='win'){
      const e=smooth(0,1.23,end)
      d+=e*2;p.pitch+=.393*e;p.yaw-=1.22*e;p.run*=1-e;p.hidden=e;p.fov-=9*e
    }
    if(status==='fail'){
      const fall=['gap','swing'].includes(this.reason)||next?.[1]==='swing'
      let u=smooth(0,.66,end)
      d+=fall?u*.28:-u*2.48;p.y=Math.max(.38,p.y-u*(fall?4:.72));p.roll-=u*motion*(fall?.54:.28);p.pitch+=u*motion*(fall?-.77:.1)
      p.run=0;p.jump=.6*u;p.grab*=1-u
    }
    let pos=path(d,x+motion*sin(phase)*.058*pace);p.x=pos.x;p.d=pos.d
  }
  let shake=t<lead?(.2+.7*Math.exp(-Math.max(p.qtime,0)*1.8)+(t>2.75?.4*Math.exp(-(t-2.75)*2.4):0)):hit>=0?.1+.7*Math.exp(-hit*3.6):.1
  shake*=motion*p.quake*(action?.05:1)
  p.x+=shake*.062*sin(t*52)
  p.y+=shake*.057*sin(t*62)
  p.roll+=shake*(.035*sin(37*t)+.013*cos(49*t))
  p.pitch+=shake*.029*sin(49*t)
  return p
 }
}
export function hero(t,aspect){
 const portrait=aspect<1
 return {hero:true,exterior:true,t,d:86+sin(t*.21)*.54,x:-57,y:32.2+.14*sin(t*.56),pitch:portrait?-.132:-.1,yaw:portrait?-2.46:-2.06,roll:-.045,fov:portrait?78:59,quake:1,phase:2,run:0,jump:.78,slide:0,typing:0,lean:0,hidden:0,qtime:12}
}
