import {createWalkmesh,walkStops} from './walkmesh.js'
import {clamp,mix} from './common.js'
const {abs,cos,sin,tan,atan2,hypot,exp,min,max,PI}=Math
export const bearing=(x,d,toX,toD)=>atan2(x-toX,toD-d)
export const turn=(a,b)=>atan2(sin(b-a),cos(b-a))
const damp=(from,to,rate,dt)=>to+(from-to)*exp(-rate*dt)
export function lookAt(from,to){
 const [x,d,y]=to
 return {yaw:bearing(from.x,from.d,x,d),pitch:atan2(y-from.y,hypot(x-from.x,d-from.d))}
}
export function project(pose,target){
 const [x,d,y]=target
 const u=x-pose.x,v=d-pose.d,w=y-pose.y
 const c=cos(pose.yaw),s=sin(pose.yaw),a=cos(pose.pitch),b=sin(pose.pitch)
 const right=c*u+s*v,forward=c*v-s*u,z=forward*a+w*b,up=w*a-forward*b
 const k=.5/(max(.001,z)*tan(pose.fov*PI/360))
 return {u:.5+right*k/pose.aspect,v:.5-up*k,z,dist:hypot(u,v,w)}
}
export class Walker{
 constructor(start=walkStops[0]){
   this.mesh=createWalkmesh()
   this.t=0
   this.steps=0
   this.teleport(start)
 }
 teleport(start){
    const tile=this.mesh.nearest(start.x,start.d)
    Object.assign(this,{x:tile.x,d:tile.d,ground:tile.y,tile,yaw:start.yaw||0,
      pitch:clamp(start.pitch||0,-1.47,1.54),vx:0,vd:0,speed:0,
      phase:0,jump:0,launch:0,land:0,crouch:0,target:null,bank:0})
 }
 aim(target,instant=false){
    this.target=target
    if(instant){
       const e=lookAt({x:this.x,d:this.d,y:this.ground+1.64-.65*this.crouch+this.jump},target)
       this.yaw=e.yaw;this.pitch=e.pitch
       this.target=null
    }
 }
 leap(){
   if(this.jump>0||this.launch>0||this.crouch>.06)return
   this.launch=4.72
 }
 rotate(x,y){
   if(x===0&&y===0)return
   this.target=null
   this.yaw-=x
   this.pitch=clamp(this.pitch-y,-1.49,1.54)
 }
 advance(dt,input,p){
    if(!(dt>0))return
    this.t+=dt
    const m=d=>d*dt*p.sensitivity*.01
    this.rotate(m(input.pan*2.07),m(input.look*1.68)*(p.invert?-1:1))
    const {forward,right,sprint,crouch}=input
    const l=max(hypot(forward,right),1)
    const speed=(crouch?1.62:sprint?5.63:3.08)/l
    if(Math.abs(right)+Math.abs(forward)>.05)this.target=null
    const c=cos(this.yaw),s=sin(this.yaw)
    const targetX=speed*(right*c-forward*s),targetD=speed*(forward*c+right*s)
    const wasX=this.x,wasD=this.d
    let step=dt
    while(step>1e-6){
      const h=min(1/60,step)
      step-=h
      const k=this.jump>0?5:sprint?12:16
      this.vx=damp(this.vx,targetX,k,h)
      this.vd=damp(this.vd,targetD,k,h)
      if(abs(this.vx)+abs(this.vd)>.001){
         const tile=this.mesh.move(this.x,this.d,this.vx*h,this.vd*h)
         this.tile=tile
         this.x=tile.x;this.d=tile.d
      }
      this.ground=damp(this.ground,this.tile.y,20,h)
      this.crouch=damp(this.crouch,crouch&&this.jump===0?1:0,13,h)
      this.land*=exp(-13*h)
      if(this.jump||this.launch){
         this.launch-=12.5*h
         this.jump+=this.launch*h
         if(this.jump<=0){this.launch=this.jump=0;this.land=.094}
      }
    }
    const distance=hypot(wasX-this.x,wasD-this.d)
    this.speed=distance/dt;this.steps+=distance
    const ratio=clamp(this.speed/4)
    this.phase+=this.jump?0:distance*(3.3-.73*ratio)
    this.bank=damp(this.bank,right*ratio,12,dt)
    if(this.target){
      const angle=lookAt({x:this.x,d:this.d,y:this.ground+1.64-.65*this.crouch},this.target)
      const delta=turn(this.yaw,angle.yaw)
      const k=p.reduced?1:1-exp(-10.4*dt)
      this.yaw+=delta*k
      this.pitch=mix(this.pitch,clamp(angle.pitch,-1.49,1.54),k)
      if(abs(delta)<.001&&abs(this.pitch-angle.pitch)<.003)this.target=null
    }
 }
 pose(p,aspect,dt=0,focus=0){
    const ratio=clamp(this.speed/4),motion=p.reduced||focus?0:p.shake*.01
    const bob=.028*ratio*motion*(this.jump?.08:1)
    const y=this.ground+1.64-.65*this.crouch+this.jump+cos(2*this.phase)*bob-this.land*motion
    return {
      inspection:true,walk:true,exterior:this.tile.exterior,t:this.t,qtime:-1,x:this.x,d:this.d,y,
      yaw:this.yaw,pitch:this.pitch+sin(2*this.phase)*bob*.139,
      roll:-this.bank*.011*motion+sin(this.phase)*bob*.184,
      fov:focus||p.walkFov+Math.min(1,Math.max(0,1.13-aspect))*19+max(0,this.speed-3.6)*1.35*motion,
      aspect,sky:p.clock,quality:p.quality,quake:0,run:0,speed:focus?0:this.speed,
      grounded:this.jump===0,surface:this.tile.surface,dt,phase:0,jump:0,slide:0,lean:0,
      typing:0,hidden:1,grab:0,pull:0
    }
 }
}
export function movement(keys,axis,touch){
 const analog=axis||{},joy=touch||{}
 const signed=(pos,neg)=>(pos?1:0)-(neg?1:0)
 return {
  forward:signed(keys.run,keys.back)-(analog.y||0)-(joy.y||0),
  right:signed(keys.right,keys.left)+(analog.x||0)+(joy.x||0),
  sprint:keys.sprint||joy.sprint,crouch:keys.slide,
  pan:signed(keys.turnRight,keys.turnLeft)+(analog.rx||0),
  look:signed(keys.down,keys.up)+(analog.ry||0)
 }
}
