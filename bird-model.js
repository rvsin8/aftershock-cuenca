import * as T from 'three'
import {mix,sat,shapes} from './bird-shapes.js'
import {plumage} from './bird-feathers.js'
const {sin,cos,PI,abs,min,max,sqrt}=Math,tau=PI*2
const both=[-1,1]
const evergreen=0x134a3a,teal=0x097b5c,green=0x257c43,lime=0x478338
const violet=0x3e1e8b,cobalt=0x0c287f,peacock=0x08606a
const slate=0x463735,walnut=0x362928
const horn=0x241d22
const near=(v,c,r)=>Math.exp(-((v-c)**2)/(r*r))
// Cross sections from rump to throat and nape to bill, respectively.
// Each row gives distance along the axis, two radii and the dorsal offset.
const chest=[
 [-32,1.4,2,2],[-29,6.6,6.9,1.3],[-25,9,9.7,1],[-20,10.2,11,.4],
 [-15,11.9,12.1,.1],[-10,13,13.2,0],[-4,14.3,14.5,0],[2,14.8,15.6,0],
 [7,14.6,15.8,-.1],[12,13.4,14.8,-.1],[16,11.8,12.6,.2],
 [20,10.3,11.3,1.5],[24,8.65,9,2.3],[28,5.3,5.7,2.9],[31,1.2,1.6,3]
]
const skull=[
 [-15.2,.7,1.6,0],[-14,5.8,5.5,.8],[-12,8.45,8.3,1.1],[-9,10.5,10,1.12],
 [-6,11.6,11.7,.96],[-3,12.3,12.5,.75],[0,12.7,12.7,.4],[3,12.4,12.25,.1],
 [6.5,11.38,11.32,-.23],[9,10.34,9.6,-.56],[11.5,8.26,8.1,-.84],
 [13.6,5.92,6.11,-.98],[15,3.42,3.62,-.75],[16,1.45,1.66,-.69]
]
function section(data,s){
 let i=1
 while(i<data.length-1&&data[i][0]<s)i++
 const a=data[i-1],b=data[i],f=sat((s-a[0])/(b[0]-a[0]))
 return [mix(a[1],b[1],f),mix(a[2],b[2],f),mix(a[3],b[3],f)]
}
function tint(head,phi,t){
 const y=cos(phi)
 if(!head&&y<-.76&&t> -15&&t<6)return [t< -8?cobalt:violet,2]
 if(head&&y<-.71&&t> -2)return [cobalt,2]
 if(y>.42)return [head?green:lime,1]
 if(y>-.35)return [head?teal:green,1]
 return [head?evergreen:teal,1]
}
function contour(g,b,data,isHead){
 const {grid}=g
 // The body is a closed volume. Staggered coverts sit over it with the
 // root of each feather embedded under the preceding row.
 grid(b,24,data.length-1,(u,v,i,j)=>{
    const [s,w,h,y]=data[j],a=u*tau
    const [color,kind]=tint(isHead,a,s)
    const f=.75+.09*sin(9*a+j*.73)+.1*cos(a)
    return [sin(a)*w,cos(a)*h+y,-s,color,f,kind,sin(a*9),v*2]
 },true)
 const rows=isHead?5:8,cols=isHead?13:15
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const p=tau*(i+.5*(j%2))/cols+.047*cos(i*4+j*.73)
   const s=(isHead?12.4-j*4.48:20.5-j*5.78)+.861*cos(i*8.3+j*2.19)
   const v=sin(p)
   if(isHead&&s>-9.5&&s<12.45&&abs(v)>.62)continue
   if(!isHead&&s< -12&&abs(v)>.74)continue
   const [hex,kind]=tint(isHead,p,s-3)
   const grain=1+.162*cos(i*7.12+j*1.29)
   const radius=tau*(.55+.113*sin(7.147*i+j))/cols
   const size=(isHead?6.25:8.53)*(1+.071*cos(i*11.9+j*2.38))
   grid(b,2,3,(u,t)=>{
     const q=2*u-1,k=s-size*t*(1-.225*q*q)
     const [w,h,y]=section(data,k)
     const phi=p+radius*q*(.58+.42*sin(PI*t))+.034*sin(p*3)*t
     const raised=mix(-.43,.72,t)+.29*sin(PI*t)-.24*q*q
     const bright=(.43+.617*t+.147*abs(q))*grain
     return [sin(phi)*(w+raised),cos(phi)*(h+raised)+y,-k,hex,bright,kind,q,t]
   })
 }
}
function face(g,head){
 const {bone,grid,oval,pipe}=g
 const eyes=bone(head,0,2.19,-5.6)
 for(let side of both){
   const x=side*11.44
   // A chestnut iris surrounds a dark cornea, with a slim postocular dot.
   oval(eyes,x,0,0,2.24,3.14,3.31,0x201a22,0,11,6)
   oval(eyes,x+side*.59,.01,-.02,2.12,2.61,2.75,0x75472d,4,10,6)
   oval(eyes,x+side*1.04,.12,-.07,1.92,2.28,2.32,0x0b0810,5,11,7)
   oval(eyes,x+side*2.84,.86,-.26,.29,.42,.36,0xe1efff,0,6,4)
   pipe(head,[[side*12.99,1.4,-1.67,.28],[side*12.93,1.73,-1,.49],
    [side*12.89,1.7,-.2,.31]],0xc4dcc2,5)
   pipe(head,[[side*12.29,2.61,-8,.55],[side*10.49,2.18,-10.2,1.1],
     [side*7.14,1.18,-13.2,1.26],[side*3.47,.21,-15.2,.93]],0x10292d,6)
   // Layered violet auricular feathers flare out from below each eye.
   for(let i=0;i<9;i++){
     const r=i/8,end=-9.8+2.06*cos(PI*r)-3.51*sin(PI*r)+1.46*sin(8*i)
     grid(head,2,4,(u,v)=>{
        const q=u*2-1
        const s=mix(6.85-4.41*r,end,v)+3.14*abs(q)*v*v
        const [a,h,y]=section(skull,s)
        const Y=mix(-4.7+3.61*r,-8.54+12.39*r,v)+q*(.86+.568*sin(PI*v))
        const d=a*sqrt(max(.07,1-((Y-y)/h)**2))
        return [side*(d+.41+1.16*sin(PI*v)+.83*v-.365*q*q),Y,-s,
           i<3||i>7?cobalt:violet,.45+.753*v+.061*i-.23*q*q,2,q,v]
     })
   }
 }
 // The culmen has a slight downward curve. The lower mandible leaves a
 // narrow warm seam, ending beneath the tapered tip and forked tongue.
 const mandible=bone(head,0,-.82,-13.45)
 const tongue=bone(head,0,-1.86,-38.9)
 for(let high of [true,false]){
    const jaw=high?head:mandible
    const z0=high?-13.45:0,y0=high?-.82:0
    grid(jaw,9,8,(u,v)=>{
       const a=u*tau
       const w=(2.38*(1-v)**1.67+.224)*(1+near(v,0,.16)*.36)
       const r=(high?.774:.562)*w
       const y=y0-.62*v-.982*v**3
       return [sin(a)*w,y+cos(a)*r+(high?1:-1)*r*.893,z0-v*(high?27.13:26.61),
          high?0x160f17:0x443238,.93+.24*cos(a),4,u,v]
    },true)
 }
 for(let s of both){
   oval(head,s*1.96,.61,-16.67,.67,.59,1.65,0x07070b,0,6,4)
   pipe(tongue,[[0,-.4,4,.31],[0,-.52,-.4,.28],[s*.18,-.75,-2.3,.114]],0xec6b63,4)
 }
 return {eyes,mandible,tongue}
}
function tailFan(g,trunk){
 const {bone,grid}=g
 const root=bone(trunk,0,2.83,22.6),feathers=[]
 for(let i=0;i<10;i++){
   const a=(i-4.5)/4.5
   const b=bone(root,3.29*a,.41-abs(a)*2.715,0)
   const length=39+2.84*abs(a)
   grid(b,3,7,(u,v,k,j)=>{
      const q=2*u-1
      const w=3.2*(.33+.63*sin(PI*.76*v)+.23*v)
      const r=j===7?.33:j===6?.92:1
      const col=j===7?0x6d937a:j===6||j===5?0x13152c:j===4?0x086080:peacock
      return [w*r*q+.78*a*v*v,-.95*v*v+.19*sin(v*PI)-.27*q*q,length*v-.7*q*q,
         col,.825+.217*cos(PI*q),3,q,v]
   })
   feathers.push({b,a})
 }
 return {root,feathers}
}
function wing(g,trunk,side){
 const {grid,bone}=g
 const joint=bone(trunk,side*10.75,7.01,-6.27)
 const wrist=bone(joint,side*20,0,0),end=bone(wrist,side*21,0,0)
 function point(x,y,z,col,lux,kind,u,v){
   const offset=.00175*x*x
   const leaf=[x*side,y-.56e-3*x*x,z+offset,col,lux,kind,u,v]
   if(x<33)return [...leaf,sat((x-9)/22),wrist]
   return [...leaf,sat((x-33)/35),end,wrist]
 }
 // Smooth leading edge, overlaid with the lesser and median coverts.
 grid(joint,10,8,(u,v)=>{
   const a=u*tau,t=v
   return point(v*36,cos(a)*(4.74-3.22*v-1.41*v**5),
      4.8-2.7*t+sin(a)*(8.7-3*t-5.1*t**5),t>.77?evergreen:green,
      .597+.25*cos(a)+.28*v,1,sin(a),v)
 },true)
 // Ten asymmetrical primaries extend from the wrist, with short
 // secondaries attached nearer the shoulder. The wrist leads the tips.
 for(let i=0;i<16;i++){
   const primary=i<10
   const f=primary?i/9:(i-10)/5
   const start=primary?29-12*f:15.3-14.6*f
   const reach=primary?72-29*f**1.44:39-23*f
   const y=(primary?-.34-.37*f:-.77-.52*f)
   const rear=primary?-5+28*f:22.27-4.39*f
   const col=primary?(i%3?slate:0x514243):i%2?0x43403a:walnut
   grid(joint,3,7,(u,v)=>{
      const q=2*u-1
      const width=(primary?3.6:4.74)*(.13+.96*sin(PI*v)**.54)
      const x=mix(start,reach,v)-q*width*(primary?.36*f:f*.81)
      const z=mix(2+5*f,rear,v)+(q+.12)*width*(1-(primary?.29:.71)*f)+2.9*sin(PI*v)
      const h=y-.58*v*v+.487*cos(PI*q/2)+.341*sin(PI*v)
      return point(x,h,z,col,.611+.4*v+.19*abs(q)+.045*(i%2),3,q,v)
   })
 }
 for(let i=0;i<19;i++){
   const top=i<10,r=top?i/9:(i-10)/8
   const start=2.21+22*r
   grid(joint,2,3,(u,v)=>{
      const q=u*2-1,reach=v*(1-.263*abs(q))
      const x=start+reach*(top?14:20)*(1+.24*r)-q*2.7
      const y=(top?4.91:1.53)-.12*x-.36*q*q+.472*sin(PI*v)
      const z=mix(top?.17:6.72,(top?12.5:18.86)-7.86*r*r,reach)+.91*q
      return point(x,y,z,top?i%2?evergreen:green:0x354738,.68+.421*v,top?1:3,q,v)
   })
 }
 for(let i=0;i<10;i++){
    const start=1.1+i*2.69
    grid(joint,2,3,(u,v)=>{
      const q=u*2-1,reach=v*(1-.358*abs(q))
      const x=start+reach*12-q*2.19
      const y=-4.65+.105*x+.36*q*q-.422*sin(PI*v)
      const z=mix(-.89,13.84-.295*start,reach)+.43*q
      return point(x,y,z,i%3?evergreen:0x3a6036,.53+.35*v+.15*q*q,1,q,v)
    })
 }
 return {joint,wrist,end,side}
}
function feet(g,root){
 const {bone,pipe}=g
 const pair=bone(root)
 for(let side of both){
   const x=4.37*side
   pipe(pair,[[x,1.6,.11,1.31],[x*.92,-6.97,2.58,.83],[x,-12.1,.34,.71]],0x493636,6)
   for(let i=-1;i<=1;i++){
      pipe(pair,[[x,-11.52,.56,.613],[x+i,-11.93,-1.53,.493],
       [x+i*1.46,-12.7,-2.61,.411],[x+i*1.62,-14.74,-2.97,.255],
       [x+i*1.55,-15.87,-2.25,.092]],horn,4)
   }
   pipe(pair,[[x,-11.6,.48,.623],[x,-12.38,2.46,.517],[x,-14.08,3,.306],
    [x,-15.6,2.11,.101]],horn,5)
 }
 return pair
}
export function makeBird(){
 const g=shapes(),root=g.bone(null),trunk=g.bone(root),head=g.bone(trunk,0,1,-29)
 contour(g,trunk,chest,false)
 contour(g,head,skull,true)
 const {eyes,mandible,tongue}=face(g,head)
 const wings=both.map(s=>wing(g,trunk,s))
 const tail=tailFan(g,trunk)
 const legs=feet(g,root)
 const material=plumage()
 const mesh=g.finish(material,'Sparkling violetear',true)
 const orient=new T.Quaternion(),rot=new T.Euler()
 function pose(p,hour){
   const {pitch,roll,yaw,pan,tilt,feed,time:t,blink,beat,fan,perched}=p
   material.uniforms.skyHour.value=hour
   mesh.position.set(p.x,p.y,-p.d)
   mesh.rotation.y=yaw
   trunk.rotation.set(pitch,0,roll,'ZXY')
   // Hold the bill on the corolla even while the breast and shoulders
   // pitch forward. The wrist reverses pitch before the wingtip does.
   head.quaternion.copy(trunk.quaternion).invert().multiply(orient.setFromEuler(rot.set(tilt,pan,.04*sin(4*t),'YXZ')))
   eyes.scale.y=1-.959*blink
   const lap=.5+.5*sin(98.6*t)
   mandible.rotation.x=feed*(-.018-.026*lap)
   tongue.position.z=-36.24-5.65*feed*lap
   const c=cos(beat),h=sin(beat)
   for(const {joint,wrist,end,side:s} of wings){
      if(perched){
        joint.rotation.set(.937,-1.553*s,.033*s,'YZX')
        wrist.rotation.set(.09,-.023*s,.03*s)
        end.rotation.set(-.12,-.032*s,-.095*s)
      }else{
        const sweep=-.322-.911*c
        const lift=.245+.468*c+.132*sin(2*beat+.44)-.226*roll*s
        const twist=.281+1.189*sin(beat+.18)
        orient.setFromEuler(rot.set(twist,s*sweep,s*lift,'YZX'))
        joint.quaternion.copy(trunk.quaternion).invert().multiply(orient)
        wrist.rotation.set(.117*cos(beat+.564),-.163*h*s,s*.13*cos(beat+.87))
        end.rotation.set(-.172*cos(beat-.41),-.226*h*s,s*.183*cos(beat-.27))
      }
   }
   tail.root.rotation.set(-.095+.146*sin(5.94*t)*fan,.027*cos(4.6*t),roll*.92+(perched?0:.123+.097*sin(2.64*t)))
   for(let {b,a} of tail.feathers){
     b.rotation.set(.041*abs(a),a*(.102+.476*fan),a*.123)
   }
   if(perched){
      legs.position.set(0,-11.62,0)
      legs.rotation.x=0
   }else{
      legs.position.set(0,-7.51,7.21)
      legs.rotation.x=-1.23
   }
 }
 return {mesh,pose}
}
