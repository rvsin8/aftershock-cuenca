// Chainage is horizontal distance in metres. Positive X points across the
// nave to the south, positive D along it to the east (three.js Z is -D).
// Tangential straight spans and exact circular fillets ensure paths, boards,
// guard rails and map markers agree even on the two 180° bends.
const {sin,cos,PI,min,max}=Math
export const clamp=(x,a=0,b=1)=>min(b,max(a,x))
export function smooth(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const corners=[
 [-16,49],[-16,-11],[-65.5,-11],[-65.5,20.5],[-35,20.5],[-35,41],
 [-65.5,41],[-65.5,56.5],[-40.4,56.5],[-40.4,70],[-20,70],[-20,103]
]
const R=6.3
const runs=[]
const turns=[]
let station=0,heading=PI
for(let i=1;i<corners.length;i++){
  const [x,d]=corners[i-1],[u,v]=corners[i]
  const start=i===1?0:R,finish=i===corners.length-1?0:R
  const yaw=heading,length=Math.hypot(u-x,v-d)
  runs.push({s:station,x:x-start*sin(yaw),d:d+start*cos(yaw),yaw,bend:0})
  station+=length-start-finish
  if(!finish)continue
  const [a,b]=corners[i+1]
  const bend=Math.sign((v-d)*(u-a)+(u-x)*(b-v))
  runs.push({s:station,x:u+R*sin(yaw),d:v-R*cos(yaw),yaw,bend})
  turns.push({s:station,exit:station+PI*R/2,bend})
  heading+=PI/2*bend
  station+=PI*R/2
}
export const bends=turns
export const length=Math.round(station),speed=8.5,lead=5.25
export const checkpoints=[0,49,101,152,202,239]
export const zones=['Catedral Nueva','Santa Ana','Seminario','El Patio','San Luis','Benigno Malo']
export const hurdles=[
  [11,'jump'],[27,'slide'],[43,'climb'],
  [64,'swing'],[89,'slide'],
  [113,'right'],[128,'climb'],[148,'gap'],
  [171,'left'],[185,'swing'],
  [213,'jump'],[231,'climb'],
  [248,'slide'],[263,'jump'],[279,'gap'],[295,'right']
]
export const rise=2.82,gapLength=3.42
export const ramps=[
 [76,105,27.04,13.56],
 [153,164,16.38,15.12],
 [205,222,15.12,13.56],
 [242,274,16.38,4.15],
 [283,292,4.15,.055]
]
// Linear across most of the ramp. Short quadratic run-ins round the two
// ends so the camera's pitch can settle before reaching another obstacle.
export function ground(s){
  for(const [a,b,start,end] of ramps){
    if(s<a||s>b)continue
    const L=b-a,f=min(2.4,L*.22),t=s-a
    const q=t<f?.5*t*t/f:t>L-f?(L-f)-.5*(L-t)**2/f:t-.5*f
    return start+(end-start)*(q/(L-f))
  }
  return s<43?24.22:s<76?27.04:s<128?13.56:s<153?16.38:
         s<205?15.12:s<231?13.56:s<242?16.38:s<283?4.15:.055
}
export function grade(s){
  for(const [a,b,start,end] of ramps){
    if(s<a||s>b)continue
    const L=b-a,f=min(2.4,L*.22)
    return (end-start)*min(1,(s-a)/f,(b-s)/f)/(L-f)
  }
  return 0
}
export function path(s,lateral=0){
  let k=runs.length-1
  while(k>0&&runs[k].s>s)k--
  const {s:start,x,d,yaw:a,bend:q}=runs[k]
  const t=s-start,b=a+q*t/R
  const dx=q?q*R*(cos(b)-cos(a)):-sin(a)*t
  const dd=q?q*R*(sin(b)-sin(a)):cos(a)*t
  return {x:x+dx+lateral*cos(b),d:d+dd+lateral*sin(b),yaw:b,y:ground(s),bend:q}
}
export const swings=[
 {s:64,span:5.15,angle:.864,reach:1.14,duration:1.19,deck:11.18},
 {s:185,span:8.05,angle:.861,reach:1.14,duration:1.49,deck:15.53}
]
export const sections=[
 [-1.6,43,'Porch of the domes','stone'],
 [43,64,'West ridge','plank'],
 [64+swings[0].deck,105,'Santa Ana gantry','plank'],
 [105,128,'Clay ridge','tile'],
 [128,148,'West balcony','plank'],
 [148+gapLength,154,'East balcony','plank'],
 [154,185,'Arcade bridge','tile'],
 [185+swings[1].deck,205,'Shore platform','plank'],
 [205,231,'East gallery','plank'],
 [231,253,'Overlook','metal'],
 [253,279,'Street bridge','metal'],
 [279+gapLength,292,'Park landing','plank']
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
// Each impact has a trigger on the course and a site farther ahead.
// The first happens on the opening shot, before the player starts to run.
export const pinnacleAt=4.795
export const quakes=[
 [0,-1,11,'pinnacle'],[17,1,27,'hoist'],[32,-1],[45,1],[55,-1],
 [77,-1,89,'hoist'],[91,1],[104,-1],[122,1],[136,-1,148,'gap'],
 [153,1],[160,1],[177,1],[203,-1],[219,1],[236,-1,248,'hoist'],
 [249,1],[267,1,279,'gap'],[283,-1],[291,-1]
].map(([s,sign,at,kind],i)=>({s,sign,site:at??(s+8.6+(i%3)*.7),kind}))
