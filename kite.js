// Bonus photo tool. Viewpoint stays above the roofs and bell towers.
// Camera coordinates, bounds and acceleration use the same local metres
// as walking. Takeoff and touchdown preserve the original street pose.
import {Walker,lookAt} from './walker.js'
import {clamp,mix} from './common.js'
const {sin,cos,hypot,exp}=Math
export class Kite extends Walker{
 constructor(){
    super()
    this.x=-69;this.d=109;this.ground=64-1.64
    this.tile={exterior:true,area:'park',surface:'air'}
    this.lift=0;this.automatic=false;this.aimCity()
 }
 aimCity(){
    const target=this.d>158?[-15,113,6]:[0,17,22]
    Object.assign(this,lookAt({x:this.x,d:this.d,y:this.ground+1.64},target))
 }
 advance(dt,input,p){
   this.t+=dt
   const {forward,right,sprint,crouch,jump}=input
   this.rotate(dt*input.pan*.019*p.sensitivity,dt*input.look*.014*p.sensitivity*(p.invert?-1:1))
   const s=sin(this.yaw),c=cos(this.yaw)
   const amount=(sprint?22:10)/Math.max(1,hypot(forward,right))
   const k=1-exp(-5.35*dt)
   this.vx=mix(this.vx,(right*c-forward*s)*amount,k)
   this.vd=mix(this.vd,(right*s+forward*c)*amount,k)
   this.lift=mix(this.lift,(Number(!!jump)-Number(!!crouch))*8.95,k)
   this.x=clamp(this.x+dt*this.vx,-109,88)
   this.d=clamp(this.d+dt*this.vd,-69,209)
   this.ground=clamp(this.ground+dt*this.lift,53.6,113.8)
 }
 pose(p,aspect,dt=0,focus=0){
   const frame=super.pose(p,aspect,dt,focus||53)
   return {...frame,exterior:true,inspection:true,grounded:false,speed:0,walk:false,aerial:true}
 }
}
