// Record the buttons reaching the simulation, independently of the screen
// refresh rate. No raw keys, identifying information or video is retained.
// A 120 Hz tick number and an eleven-bit command occupy one integer. The
// upper three command bits represent a return to a checkpoint, so we retain
// only successful sections, including their stationary starts.
export const hz=120, step=1/hz
const stride=2048,mask=stride-1,maxTime=300,maxChanges=6000
const tick=t=>Math.round(t*hz)
export class Recorder{
  constructor(){
    this.data=[]
    this.cut(0,0)
  }
  cut(elapsed,from){
    const at=tick(elapsed)*stride
    while(this.data.length&&this.data.at(-1)>=at)this.data.pop()
    this.prev=-1
    this.stage=from
    this.jump=this.slide=this.grip=0
  }
  before(m,k){
    if(m.elapsed>maxTime||this.data.length>maxChanges)return
    const held=+(m.auto||!!k.run)|(+!!k.left<<1)|(+!!k.right<<2)|(+!!k.grab<<3)|(+!!k.slide<<4)
    const taps=(m.buffer>this.jump&&m.buffer>step?32:0)|
      (m.grip>this.grip?64:0)|(m.slideBuffer>this.slide?128:0)
    if(held!==this.prev||taps||this.stage){
       this.data.push(tick(m.elapsed)*stride+(this.stage<<8)+held+taps)
       this.prev=held
       this.stage=0
    }
  }
  after(m){
    this.jump=m.buffer;this.grip=m.grip;this.slide=m.slideBuffer
  }
  finish(t){
    return t<=maxTime&&this.data.length<=maxChanges?{v:1,frames:tick(t),commands:this.data.slice()}:null
  }
}
export class Player{
  constructor(Type,course,file){
    this.Type=Type
    this.course=course
    this.data=file.commands
    this.n=this.i=0
    this.buttons={run:false,left:false,right:false,grab:false,slide:false}
  }
  advance(m){
    const command=this.data[this.i]
    const keys=this.buttons
    if(command!==undefined&&(command>>>11)===this.n){
      this.i++
      const flags=command&mask
      const section=flags>>8
      if(section){
        if(section!==m.section||section>=this.course.checkpoints.length)return false
        const elapsed=m.elapsed,guided=m.guided
        Object.assign(m,new this.Type(m.event,false,this.course.checkpoints[section],true),{elapsed,guided,section})
      }
      keys.run=!!(flags&1);keys.left=!!(flags&2);keys.right=!!(flags&4)
      keys.grab=!!(flags&8);keys.slide=!!(flags&16)
      if(flags&32)m.jump()
      if(flags&64)m.grab()
      if(flags&128)m.slide()
    }
    this.n++
    m.tick(step,keys)
    return true
  }
}
// Play the file through the actual mission before offering it in the menu.
// Also build a comparison curve at each quarter meter. A swing can pass a
// point more than once, so each entry retains its first forward crossing.
export function validate(Type,course,record){
  const file=record?.replay
  if(!file||file.v!==1||!Number.isInteger(file.frames)||file.frames<=0||file.frames>hz*maxTime||
      tick(record.best)!==file.frames||!Array.isArray(file.commands)||!file.commands.length||
      file.commands.length>maxChanges)return null
  let prior=-1
  for(const c of file.commands){
    if(!Number.isSafeInteger(c)||c<0||c>=file.frames*stride||(c>>>11)<=prior)return null
    prior=c>>>11
  }
  const m=new Type(()=>{},false,0,true)
  const reader=new Player(Type,course,file)
  const pace=new Float32Array(course.length*4+1)
  let index=1
  for(let i=0;i<file.frames;i++){
     const before=m.d
     if(!reader.advance(m)||m.status==='fail'||m.status==='ready'||(m.status==='win'&&i<file.frames-1))return null
     while(index<pace.length&&m.d*4>=index){
       const alpha=Math.min(1,Math.max(0,(index/4-before)/Math.max(.0001,m.d-before)))
       pace[index++]=(i+alpha)*step
     }
  }
  if(m.status!=='win'||tick(m.elapsed)!==file.frames)return null
  return {file,pace}
}
export function deltaAt(pace,m){
  if(!pace||m.d<3||m.status!=='run'||m.action)return null
  const slot=Math.min(m.d*4,pace.length-1),lo=Math.floor(slot)
  const t0=pace[lo],t1=pace[Math.min(lo+1,pace.length-1)]
  if(!t0||!t1||t1-t0>.3)return null
  const delta=m.elapsed-(t0+(t1-t0)*(slot-lo))
  return Math.abs(delta)<.005?0:delta
}

