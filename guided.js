import {bearing,turn,lookAt} from './walker.js'
import {clamp,mix,smooth} from './common.js'
const {exp,hypot,sin,cos,abs,min,max}=Math
const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])
export class GuidedWalk{
  // Follow the collision-checked segments exactly. Eye motion can look
  // ahead around a corner, but feet never cut across a wall or flower bed.
  constructor(w,place){
    this.start=w
    this.place=place
    this.legs=w.mesh.route(w.x,w.d,place.x,place.d)
    this.at=[0]
    for(let i=1;i<this.legs.length;i++){
      this.at.push(this.at[i-1]+dist(this.legs[i-1],this.legs[i]))
    }
    this.length=this.at.at(-1)
    this.yaw=0
    this.s=this.speed=this.age=0
    this.lost=false
    w.target=null;w.vx=w.vd=w.bank=0
  }
  pointAt(s){
    if(s<=0)return this.legs[0]
    if(s>=this.length)return this.legs.at(-1)
    const i=this.at.findIndex(t=>t>=s)
    const u=this.legs[i-1],v=this.legs[i],k=(s-this.at[i-1])/(this.at[i]-this.at[i-1]||1)
    return [mix(u[0],v[0],k),mix(u[1],v[1],k)]
  }
  cancel(){
    const w=this.start
    w.bank=w.speed=0
    w.vx=w.vd=0
  }
  step(dt,fast=false,reduced=false){
    if(this.legs.length<2){this.lost=true;return true}
    let done=false
    const w=this.start
    while(dt>1e-6&&!done){
       const h=min(1/60,dt);dt-=h
       w.t+=h
       this.age+=h
       const forward=this.pointAt(this.s+2.44)
       const leftover=this.length-this.s
       const a=bearing(w.x,w.d,...forward)
       const look=lookAt({x:w.x,d:w.d,y:w.ground+1.64},this.place.target)
       const angle=turn(w.yaw,a)
       const approaching=1-smooth(.25,2.22,leftover)
       const rate=1-exp(-h*(reduced?5:6.7))
       const yaw=a+turn(a,look.yaw)*approaching
       const delta=turn(w.yaw,yaw)
       w.yaw+=clamp(delta*rate,-h*2.64,h*2.64)
       w.pitch=mix(w.pitch,mix(-.042,look.pitch,approaching),rate)
       const turnRate=clamp(1-abs(angle)*.57,.34,1)
       const limit=(fast?4.71:2.88)*turnRate
       const smoothEnd=min(1,Math.sqrt(max(0,leftover*.94))+.15)
       const brake=1-smooth(1.16,2.23,abs(angle))*(1-approaching)
       const maxSpeed=limit*smoothEnd*brake
       this.speed=mix(this.speed,maxSpeed,1-exp(-h*9.3))
       this.s=min(this.length,this.s+h*this.speed)
       const [x,d]=this.pointAt(this.s)
       const tile=w.mesh.sample(x,d)
       if(!tile.valid){this.lost=true;this.cancel();return true}
       const length=hypot(x-w.x,d-w.d)
       w.x=x;w.d=d;w.tile=tile
       w.ground=mix(w.ground,tile.y,1-exp(-20*h))
       w.crouch=w.land=0
       w.jump=w.launch=0
       w.speed=length/h;w.steps+=length;w.phase+=length*(3.3-.73*clamp(w.speed/4))
       if(this.s>=this.length-.001)done=true
       if(this.age>this.length*2+15){this.lost=true;this.cancel();return true}
    }
    if(done){
       w.aim(this.place.target,false)
       this.cancel()
    }
    return done
  }
}
