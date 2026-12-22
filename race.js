import {Mission} from './sim.js'
import {RoofMission} from './roof.js'
import {SouthMission} from './south.js'
import * as south from './south-path.js'
import * as park from './path.js'
import * as heights from './roof-path.js'
import {getRecord,recordRun} from './preferences.js'
import {clamp} from './common.js'
import {Recorder,Player,step,hz,validate,deltaAt} from './replay.js'

export const courses=[park,heights,south]
export const titles=[['Cathedral escape','Huida de la Catedral'],['Above Santa Ana','Sobre Santa Ana'],['Flight over Las Flores','Vuelo sobre Las Flores']]
export const difficulties=['guided','standard','expert']
export const levels={
 guided:['Guided','Con ayuda'],
 standard:['Standard','Normal'],
 expert:['Expert','Experto']
}
export function goalTime(route,pace){return [24,41,60][route]+(pace==='guided'?route===2?5:3:0)}
export const moveCue=(m,route=m.south?2:+!!m.roof)=>{
  if(m.status==='ready'||m.status==='intro'&&m.t>=4.69)return {action:'run',tip:'Hold to run forward',active:true,bar:1}
  if(m.status!=='run')return null
  const [at,type]=courses[route].hurdles[m.next]||[1e4,''],left=at-m.d
  if(m.action==='hang')return {action:'jump',tip:'Pull up',bar:clamp(1-m.hold/5),active:true}
  if(m.action==='pull')return {action:'',tip:'Pulling up',bar:clamp(m.hold/.88),active:false}
  if(m.action==='swing'){
    return {action:m.launchReady?'jump':'',tip:m.zip?(m.launchReady?'Release now':'Ride the line'):m.launchReady?'Launch now':'Swing forward',active:m.launchReady,bar:m.swingProgress}
  }
  if(m.pace<.34&&!m.auto)return {action:'run',tip:'Hold to run forward',active:true,bar:1}
  if(left>=14||m.air>=0&&left<4&&!['climb','swing','zip'].includes(type))return null
  const active=left<({jump:7.7,climb:6.85,swing:5.85,zip:5.85,gap:4.87,slide:6.98,left:10.4,right:10.4}[type]||0)
  const steps={
    jump:['jump',active?'Jump now':'Jump ahead'],
    gap:['jump',active?'Jump the gap':'Gap ahead'],
    slide:['slide',active?'Slide now':'Slide ahead'],
    left:['left','Move left'],
    right:['right','Move right'],
    climb:['jump',active?'Leap to ledge':m.guided?'Leap to ledge':'Jump, then grab the ledge'],
    zip:['jump',active||m.guided?'Leap to cable':'Jump, then grab the cable'],
    swing:['jump',active?'Leap to bar':m.guided?'Leap to bar':'Jump, then grab the bar']
  }
  if((type==='climb'||type==='swing'||type==='zip')&&m.air>=0&&left<9.5){
    if(m.guided)return null
    return {action:'grab',tip:type==='zip'?'Grab the cable':type==='swing'?'Grab the bar':'Grab the ledge',active:true,bar:clamp((left+1)/6)}
  }
  if(m.duck>=0&&type==='slide')return {action:'',tip:'Stay low',active:true,bar:clamp(left/7)}
  const [action,tip]=steps[type]
  return {action,tip,active,bar:clamp(left/14)}
}
const TypeAt=route=>[Mission,RoofMission,SouthMission][route]
const verified=new Map()
export function bestRun(route,pace,record=getRecord(route,pace)){
  if(!record?.replay)return null
  const key=route+'-'+pace
  const signature=JSON.stringify([record.best,record.replay])
  const cached=verified.get(key)
  if(cached?.signature===signature)return cached.value
  const value=validate(TypeAt(route),courses[route],record)
  verified.set(key,{signature,value})
  return value
}
export class Race {
 constructor({route=0,pace='standard',practice=-1,demo=false,replay=false,onEvent=()=>{}}={}){
   Object.assign(this,{route,demo,onEvent,course:courses[route],practice,pace:demo?'standard':pace,failures:0})
   this.preview=demo&&practice>=0
   this.splits=[0]
   this.earlier=getRecord(route,this.pace)
   this.reference=!demo&&practice<0?bestRun(route,this.pace,this.earlier):null
   this.replay=!!replay&&!!this.reference
   if(this.replay)this.demo=true
   if(!this.demo&&practice<0)this.recorder=new Recorder()
   this.newRun(Math.max(0,practice),practice>=0||this.replay)
 }
 newRun(from,skip){
   const Type=TypeAt(this.route)
   this.events=[]
   const m=new Type((name,time,side,s)=>{
      this.events.push({name,time,side,s})
      this.onEvent(name,time,side,s)
   },this.demo&&!this.replay,this.course.checkpoints[from],skip)
   m.section=from
   m.elapsed=this.splits[from]||0
   m.guided=this.pace==='guided'
   this.previewDone=false
   this.sectionTime=m.elapsed
   this.m=m;this.clean=false;this.summary=null;this.finished=false
   this.slowdown=1
   this.rest=0
   this.recorder?.cut(m.elapsed,from)
   if(this.replay)this.reader=new Player(Type,this.course,this.reference.file)
   return m
 }
 retry(){
   if(this.m.status!=='fail')return this.restart()
   this.failures++
   const from=this.pace==='expert'&&this.practice<0?0:this.m.section
   this.splits.length=from+1
   if(from===0)this.splits[0]=0
   return this.newRun(from,true)
 }
 restart(){
   if(this.summary){
     this.earlier=this.summary.record
     this.reference=bestRun(this.route,this.pace,this.earlier)
   }
   this.splits=[0]
   this.failures=0
   return this.newRun(Math.max(0,this.practice),true)
 }
 play(dt,keys,auto=false){
   const m=this.m
   m.auto=this.replay?false:auto||m.demo
   let k=keys
   if(m.guided){
      const h=this.course.hurdles[m.next]
      const distance=h?h[0]-m.d:999
      const assist=m.status==='run'&&(m.action==='swing'||!m.action&&distance<10.7&&m.air<0&&m.duck<0)
      const factor=assist?.58:1
      this.slowdown+=(factor-this.slowdown)*(1-Math.exp(-Math.max(0,dt)*13))
      k={...keys,grab:true}
   }
   const previous=m.t
   if(this.preview){
     // The camera lesson always follows the demonstration's exact simulation
     // steps. Only vary the number of ticks displayed per second, never the
     // duration of a tick. This keeps the end of an airborne grip consistent.
     let remaining=dt
     while(remaining>1e-8&&!this.previewDone){
       const cue=moveCue(m,this.route)
       const release=m.action==='swing'&&m.swingProgress>.68
       const slow=release||cue?.active&&(cue.action==='grab'||cue.action==='jump')
       const scale=slow?.32:cue?.active?.58:1
       const budget=Math.min(remaining,(1-this.rest)*step/scale)
       this.slowdown=scale
       this.rest+=budget*scale*hz
       remaining-=budget
       if(this.rest>1-1e-7){
          this.rest=0
          m.tick(step,{})
          this.previewDone=m.section!==this.practice||m.status==='win'||m.status==='fail'
       }
     }
     return previous
   }
   if(this.demo&&!this.replay){
     const zone=m.section
     m.advance(dt,k)
     if(m.section!==zone)this.sectionTime=this.splits[m.section]=m.elapsed
   }else{
     // The input clock stays at 120 Hz even on displays that present a
     // different number of frames. Carry the unused fraction forward.
     this.rest+=dt*this.slowdown*hz
     const ticks=Math.floor(this.rest+1e-8)
     this.rest-=ticks
     for(let i=0;i<ticks;i++){
       const zone=m.section
       if(this.replay){
         this.reader.advance(m)
       }else{
         const capture=this.recorder&&(m.status==='run'||(m.auto||k.run)&&(m.status==='ready'||m.status==='intro'&&m.t+step>=this.course.lead))
         if(capture)this.recorder.before(m,k)
         m.tick(step,k)
         if(capture)this.recorder.after(m)
       }
       if(m.section!==zone)this.sectionTime=this.splits[m.section]=m.elapsed
     }
   }
   if(m.status==='win'&&!this.finished){
     this.finished=true
     this.splits[this.course.zones.length]=m.elapsed
     this.clean=this.failures===0
     if(!this.demo&&this.practice<0)this.summary=recordRun(this.route,this.pace,m.elapsed,this.splits.slice(),this.failures,this.recorder.finish(m.elapsed))
   }
   return previous
 }
 delta(){return this.demo?null:deltaAt(this.reference?.pace,this.m)}
 eventList(){const result=this.events;this.events=[];return result}
 pose(prefs,aspect=16/9){
   const p=this.m.pose(prefs.reduced?0:prefs.shake/100)
   if(prefs.storm){p.storm=true;p.sky=2;p.softRain=!!prefs.reduced}
   p.landing=this.m.landing
   // A vertical phone still needs a clear view of the side lanes.
   if(aspect<1.22)p.fov+=clamp(1.22-aspect)*22
   p.quality=prefs.quality
   return p
 }
}
export const feedbackText={
 grip:'Grab in midair before reaching the marked edge.',
 takeoff:'Jump first, then grab while you’re airborne.',
 hang:'Pull up',
 zip:'Jump at the end of the cable to release your grip.',
 swing:'Jump off the bar when it swings forward.',
 climb:'Jump, grab the ledge, then pull yourself up.',
 gap:'Jump from the striped edge to clear the gap.',
 jump:'Jump when the prompt turns gold to clear the obstacle.',
 slide:'Slide under the beam when the prompt turns gold.',
 left:'Steer left to get past the barricade.',
 right:'Steer right to get past the barricade.'
}
