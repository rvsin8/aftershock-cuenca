// Cross-section of the route, in metres. X points south, D east. The
// survey shares the cathedral, El Carmen and Parque Calderón coordinates
// used in the walking environment. The works and escape lines are fiction.
const {sin,cos,PI,min,max,atan2,hypot,tan,abs}=Math
export const clamp=(x,a=0,b=1)=>min(b,max(a,x))
export function smooth(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
export const speed=8.5,lead=5.25
const corners=[
 [16,49],[16,-27,7.3],[78,-27,7.6],[78,38,8.5],[46,38,7.1],
 [46,-25.5,6.4],[27.74,-25.5,6.6],[30.73,47.6,8.2],
 [59.16,55.3,7.3],[59.16,67.9,7.2],[31.33,71.9,10],[31,116.3]
]
// Each corner is the intersection of two tangents. The segment length
// lost at the tangent point is R tan(angle / 2) even on skewed streets.
const runs=[]
export const bends=[]
let station=0,heading=PI,inset=0
for(let i=1;i<corners.length;i++){
  const [x,d]=corners[i-1],[u,v,r]=corners[i]
  const [a,b]=corners[i+1]??corners[i]
  const yaw=heading,length=hypot(u-x,v-d)
  let delta=atan2(u-a,b-v)-heading
  delta=atan2(sin(delta),cos(delta))
  const cut=r?r*tan(abs(delta)*.5):0
  runs.push({s:station,x:x-inset*sin(yaw),d:d+inset*cos(yaw),yaw,k:0})
  station+=length-inset-cut
  if(!r)continue
  const k=Math.sign(delta)/r
  runs.push({s:station,x:u+cut*sin(yaw),d:v-cut*cos(yaw),yaw,k})
  bends.push({s:station,exit:station+delta/k,bend:Math.sign(delta),r})
  station+=delta/k;heading+=delta;inset=cut
}
export const length=Math.round(station)
export function path(s,lateral=0){
  let i=runs.length-1
  while(i>0&&runs[i].s>s)i--
  const {s:start,x,d,yaw:a,k}=runs[i],t=s-start,yaw=a+k*t
  const dx=k?(cos(yaw)-cos(a))/k:-sin(a)*t
  const dd=k?(sin(yaw)-sin(a))/k:cos(a)*t
  return {x:x+dx+lateral*cos(yaw),d:d+dd+lateral*sin(yaw),yaw,y:ground(s),bend:Math.sign(k)}
}
export const checkpoints=[0,51,130,199,282,340,392,428]
export const zones=['Catedral Nueva','Cúpulas','El Carmen','Claustro','Las Flores','Mariscal Sucre','Benigno Malo','Calderón']
export const hurdles=[
 [12,'jump'],[28,'left'],[44,'climb'],[64,'slide'],[85,'zip'],
 [142,'right'],[163,'swing'],[194,'gap'],[210,'climb'],[235,'zip'],
 [293,'jump'],[313,'slide'],[330,'left'],[351,'climb'],[368,'gap'],
 [384,'right'],[403,'slide'],[421,'gap'],[441,'left'],[458,'jump']
]
export const rise=2.82,gapLength=3.42
export const ramps=[
 [279,294,4.9,.09],
 [428,439,2.91,.09]
]
// Vertical construction datums. Bezier run-ins on each linear ramp ease
// the transition into a descent while keeping the actual grade bounded.
export function ground(s){
  for(const [a,b,start,end] of ramps){
    if(s<a||s>b)continue
    const L=b-a,f=min(2.4,L*.22),t=s-a
    const q=t<f?.5*t*t/f:t>L-f?(L-f)-.5*(L-t)**2/f:t-.5*f
    return start+(end-start)*(q/(L-f))
  }
  return s<44?24.22:s<85?27.04:s<121?27.04-(s-85)*14.96/36:
         s<210?12.08:s<235?14.9:s<276?14.9-(s-235)*10/41:
         s<279?4.9:s<351?.09:s<428?2.91:.09
}
export function grade(s){
  for(const [a,b,start,end] of ramps){
    if(s<a||s>b)continue
    const L=b-a,f=min(2.4,L*.22)
    return (end-start)*min(1,(s-a)/f,(b-s)/f)/(L-f)
  }
  return 0
}
export const sections=[
 [-1.8,44,'Nave sur','stone'],
 [44,85,'Galería de campanas','plank'],
 [121,139,'El Carmen','tile'],
 [139,163,'Los patios','plank'],
 [178.53,194,'Terraza','tile'],
 [194+gapLength,210,'Galería norte','tile'],
 [210,235,'Andamio','metal'],
 [276,295,'Mercado de flores','plank'],
 [295,351,'Mariscal Sucre','stone'],
 [351,368,'Camión','metal'],
 [368+gapLength,384,'Acopio','metal'],
 [384,421,'Pasarela','plank'],
 [421+gapLength,439,'Desvío','metal'],
 [439,length+3,'Parque Calderón','stone']
]
export const swings=[
 {s:163,span:8.05,angle:.861,reach:1.14,duration:1.49,deck:15.53}
]
for(const bar of swings){
  bar.half=bar.span*sin(bar.angle)
  bar.pivot=bar.s+bar.reach+bar.half
  bar.h=ground(bar.s)+3.22+bar.span*cos(bar.angle)
}
export function pendulum(bar,u){
  const phase=u*PI/bar.duration,angle=-bar.angle*cos(phase)
  const ds=bar.span*sin(angle)
  return {s:bar.pivot+ds,height:bar.h-bar.span*cos(angle),
          progress:clamp(.5+ds/(2*bar.half)),angle,
          velocity:bar.span*cos(angle)*bar.angle*PI/bar.duration*sin(phase)}
}
// A block running on a guy cable. The handgrip starts at jumping reach.
// Horizontal acceleration is constant until the brake guide, then a
// spring stop decelerates the pulley to a complete halt. The line's sag
// is the small-deflection parabolic approximation to a catenary.
export const zips=[
 {s:85,reach:1.14,span:31.91,deck:36,duration:3.32,sag:1.26},
 {s:235,reach:1.14,span:36.91,deck:41,duration:3.68,sag:1.13}
]
for(const z of zips){
  z.origin=z.s+z.reach
  z.h=ground(z.s)+3.22
  z.delta=ground(z.s+z.deck)-ground(z.s)
  z.brake=z.duration-.78
  z.launch=z.duration-.58
  z.peak=(2*z.span-speed*z.brake)/z.duration
  z.accel=(z.peak-speed)/z.brake
}
export function cable(z,s){
  const u=(s-z.origin)/z.span
  return {height:z.h+z.delta*u-4*z.sag*u*(1-u),grade:(z.delta+4*z.sag*(2*u-1))/z.span}
}
export function trolley(z,u){
  const t=clamp(u,0,z.duration),remain=z.duration-t
  const brake=t>=z.brake
  const velocity=brake?z.peak*remain/.78:speed+z.accel*t
  const ds=brake?z.span-velocity*remain*.5:(speed+velocity)*t*.5
  const s=z.origin+ds,{height,grade}=cable(z,s)
  return {s,height,velocity,progress:ds/z.span,angle:Math.atan(grade),brake}
}
export const pinnacleAt=4.795
export const quakes=[
 [0,-1,12,'pinnacle'],[17,1,28,'roof'],[33,-1],[50,1,64,'hoist'],
 [71,-1],[82,1],[99,-1,109,'roof'],
 [130,-1,142,'roof'],[151,1],[183,1,194,'gap'],[202,-1],[219,1],
 [229,-1],[260,1,271,'flowers'],
 [282,-1,293,'flowers'],[300,1,313,'hoist'],[317,1,330,'water'],
 [336,-1,351,'truck'],[357,-1,368,'gap'],[373,-1,384,'truck'],
 [392,1,403,'awning'],[410,-1,421,'gap'],[430,-1,441,'water'],[445,1,458,'flowers']
].map(([s,sign,at,kind],i)=>({s,sign,site:at??(s+8.6+(i%3)*.7),kind}))

