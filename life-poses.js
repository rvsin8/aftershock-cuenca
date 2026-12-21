// Articulated gestures, gait and conversation. Solve legs to planted
// footfalls. Both hands track a common grip frame. All IK targets are in the local parent frame.
import {Vector3,Quaternion,Euler} from 'three'
import {blend,smooth,sat} from './life-rig.js'
import {thighLength,shinLength,heel,upper,foreLength} from './life-tailor.js'
const {PI,sin,cos,max,min,sqrt}=Math
const down=new Vector3(0,-1,0),goal=new Vector3(),bend=new Vector3(),first=new Vector3(),second=new Vector3()
const q1=new Quaternion(),q2=new Quaternion(),e=new Euler()
const savedArm=new Quaternion(),savedFore=new Quaternion(),savedHand=new Quaternion()
function align(pivot,a,b,poleX,poleY,poleZ,dest,distal,terminal,tipX,tipY,tipZ,frame){
  goal.subVectors(dest,pivot.position)
  const r=max(1,min(a+b-.2,goal.length())),along=(a*a-b*b+r*r)/(2*r)
  goal.normalize()
  bend.set(poleX,poleY,poleZ)
  bend.addScaledVector(goal,-goal.dot(bend)).normalize()
  first.copy(goal).multiplyScalar(along).addScaledVector(bend,sqrt(max(0,a*a-along*along)))
  second.copy(goal).multiplyScalar(r).sub(first).normalize()
  first.normalize()
  pivot.quaternion.setFromUnitVectors(down,first)
  q1.setFromUnitVectors(down,second)
  distal.quaternion.copy(pivot.quaternion).invert().multiply(q1)
  q2.setFromEuler(e.set(tipX,tipY,tipZ,'YXZ'))
  if(frame)q2.premultiply(frame)
  terminal.quaternion.copy(q1).invert().multiply(q2)
}
const v=new Vector3()
const pulse=(a,b,c,d,t)=>smooth(a,b,t)*smooth(d,c,t)
function blink(eyelid,t,s){
 const cycle=3.245+(s.face%5)*.268
 const u=(t+s.face*1.126)%cycle
 const shut=pulse(.28,.352,.391,.489,u)+.68*(s.face%3===1?pulse(.57,.62,.642,.705,u):0)
 eyelid.scale.y=.05+.95*shut
 eyelid.position.z=-75-7*shut
}
function stride(limb,a,load,seated,y,x,s){
 const {thigh,calf,foot,side}=limb
 const walk=(a+(side<0?.5:0))%1
 const z0=-278,z1=374
 const phase=walk/.577
 const swing=sat((walk-.577)/.423)
 const restPoint=side*(s.bias||42)
 const strideOffset=phase<1?blend(z0,z1,phase):
    blend(z1,z0,smooth(.05,.96,swing))+56*sin(2*PI*swing)
 let roll=load*(.097*(smooth(.89,1,walk)+smooth(.108,0,walk))-
       .585*pulse(.404,.614,.659,.898,walk))
 let z=blend(restPoint,strideOffset,load)
 const lift=load*71*sin(PI*swing)**2
 const idleWidth=s.skirt?114:s.prop==='camera'?161:s.feminine?99:132
 let fx=side*blend(idleWidth,62,load),yaw=-side*blend(.135,.037,load)
 if(seated){fx=side*138;z=-497+side*78;roll=0;yaw=-side*.206}
 const fy=heel*cos(roll)+max(64*sin(roll),-200*sin(roll))+.7+lift
 v.set(fx-x,fy-y,z)
 align(thigh,thighLength,shinLength,.078*side,0,-1,v,calf,foot,roll,yaw,0)
}
function carry(p,kind,t,raise,breath,offer){
 // The carried object's origin is its grip point. Moving the grip
 // defines the arm trajectories, including a shutter press and a glance
 // down at the rear display between exposures.
 if(kind==='camera'){
   const y=blend(191,623,raise)+breath*.58
   const z=blend(-326,-185,raise)-66*sin(PI*raise)
   p.position.set(blend(14+10*sin(t*.73),-9,raise),y,z)
   p.rotation.set(blend(-.74,.236,raise)+.05*sin(1.2*t),.085*sin(t*.95),.013*cos(2.3*t),'YXZ')
 }else if(kind==='bouquet'){
   p.position.set(-22+35*sin(t*.83),188+breath*1.22+36*offer,-322-17*cos(1.5*t)-59*offer)
   p.rotation.set(-.287+.094*sin(t*.62),t*.28,.1+.111*cos(.74*t),'YXZ')
 }else if(kind==='folded'){
   p.position.set(-14+17*sin(t*.61),207+breath+58*offer,-276-18*cos(t)-52*offer)
   p.rotation.set(-.42+.14*cos(.9*t),.2*sin(t*.76),.08*sin(t*.57),'YXZ')
 }else if(kind==='basket'){
   p.position.set(303+10*sin(t*.63),-227+7*sin(t*.84),-57+31*sin(.72*t))
   p.rotation.set(.061*cos(t*.72),.058*sin(t*.73),.022*sin(t*1.02),'YXZ')
 }else if(kind==='book'){
   p.position.set(9+17*sin(t*.41),123+breath,-389+16*sin(.86*t))
   p.rotation.set(-.758+.11*sin(t*.67),.141*sin(t*.67),.055*sin(t*.59),'YXZ')
   if(p.leaf){
     const u=t%14.23
     const angle=PI*smooth(3.22,4.73,u)
     p.leaf.fold.rotation.y=-angle
     p.leaf.edge.rotation.y=.371*sin(angle)
     p.leaf.hold=pulse(2.72,3.27,4.06,4.88,u)
     p.leaf.release=sin(PI*smooth(4.04,4.88,u))
   }
 }else{
   p.position.set(-32+22*sin(t*.58),238+21*sin(t*.84),-391+26*sin(t*.74))
   p.rotation.set(-.317+.086*sin(t*.71),.1*sin(t*.94),.03*cos(t),'YXZ')
 }
}
function grasp(limb,p,kind,raise){
 const {arm,fore,wrist,side}=limb
 let twistX=1.36,twistY=.37*side,twistZ=.04*side
 if(kind==='camera'){
   v.set(97*side,-6,84)
   twistX=1.572
   twistY=side*.11
   if(side===1){v.z-=2;v.y-=7}
 }else if(kind==='bouquet'){
   v.set(side*75,side*39,57);twistX=1.43;twistY=.41*side
   // The florist rotates the bouquet between their fingers.
   v.add(p.position)
 }else if(kind==='book'){
   v.set(154*side,-30,62);twistX=1.08;twistY=.086*side
   if(p.leaf&&side>0&&p.leaf.hold){
      const angle=-p.leaf.fold.rotation.y,hold=p.leaf.hold
      const tip=angle-p.leaf.edge.rotation.y
      v.x=blend(v.x,52+67*cos(angle)+52*cos(tip),hold)
      v.y=blend(v.y,-38+13*sin(angle),hold)
      v.z=blend(v.z,87+67*sin(angle)+52*sin(tip),hold)+54*p.leaf.release
      twistX+=.21*hold
      twistY+=.34*hold
   }
 }else if(kind==='folded'){
   v.set(156*side,-20,68);twistX=1.35;twistY=.14*side
 }else if(kind==='basket'){
   v.set(22,97,24);twistX=.146;twistY=.098;twistZ=.04
 }else if(kind==='phone'){
   v.set(-68,-79,42);twistX=2.39;twistY=-.58
 }
 if(kind!=='bouquet')v.applyQuaternion(p.quaternion).add(p.position)
 align(arm,upper,foreLength,(.54-.28*raise)*side,-1,.68-.88*raise,v,fore,wrist,twistX,twistY,twistZ,kind==='camera'?p.quaternion:null)
}
function free(limb,t,s,wave,talk,speed,phase){
 const {arm,fore,wrist,side}=limb
 const leg=side*cos(phase+.45)
 const breath=sin(2.34*t)
 const loose=sin(t*.89+side)+.19*sin(2.7*t+side)
 const gesture=side<0?talk:.16*talk
 const wide=s.purse&&side<0?.26:s.puffer||s.apron||s.shawl?.21:s.skirt?.23:.15
 arm.rotation.set(-.094-.27*speed*leg+.092*loose+.397*gesture,
   side*(.24+.027*breath+.294*gesture),side*(wide+.042*loose+.11*gesture+.075*speed),'YXZ')
 fore.rotation.set(.212+speed*.16+.052*loose+.022*breath+gesture*(1.16+.22*breath),side*.021,-side*(.068+.31*gesture),'YXZ')
 wrist.rotation.set(.071+.04*breath+.27*gesture*sin(t*5.26),.031*side-.27*gesture*side,.23*gesture*side)
 if(s.seated){
    v.set(162*side,36+12*sin(.5*t),-378)
    align(arm,upper,foreLength,.69*side,-1,.62,v,fore,wrist,.83,.47*side,.05)
 }
 if(limb.digits){
   for(let i=0;i<4;i++){
     const loosen=wave*(.89+.11*sin(7.8*t+.23*i))
     limb.digits[i].rotation.set((1.5-i)*.121*loosen,0,side*(.274*loosen-.012))
   }
 }
 if((s.prop==='basket'?side<0:side===1)&&wave>0){
    // An elbow-first salutation. The forearm leads the hand by a fraction
    // of a beat and the opposite hand maintains a relaxed gait.
    const a=savedArm.copy(arm.quaternion),b=savedFore.copy(fore.quaternion),c=savedHand.copy(wrist.quaternion)
    const sway=sin(10.5*t),sweep=sin(10.5*t-.73)
    v.set(side*(356+32*sway),541+22*cos(10.5*t),-279)
    align(arm,upper,foreLength,.46*side,-1,-.01,v,fore,wrist,-PI,-1.33*side,.39*sweep*side)
    arm.quaternion.slerp(a,1-wave)
    fore.quaternion.slerp(b,1-wave)
    wrist.quaternion.slerp(c,1-wave)
 }
}
export function pose(actor){
 const {rig,s,clock:t,speed,step,gaze,look,lookUp,wave,nod,yaw,x,d,y}=actor
 const {mesh,spine,head,limbs,pelvis,eyelid,mandible,cheeks,brow,prop}=rig
 const breathing=sin(t*1.62+.13*sin(t*.76))
 const phrase=(t-s.index*3.797+(s.response?4.12:0)+(s.partner?5.12:s.index<2?5.6:1.32))%8.24
 const speaking=!!s.talk?pulse(.13,.72,3.22,4.11,phrase):0
 const listen=!!s.talk?pulse(4.32,4.74,7.81,8.19,phrase):0
 const talk=speaking*(.81+.19*sin(1.461*t))+.241*listen
 const raise=s.prop==='camera'?pulse(.63,1.84,5.34,6.79,t%9.41):0
 const sit=!!s.seated,load=speed
 const cycle=step*2*PI
 const hipY=(!sit?blend(915+1*breathing,879-20*cos(2*cycle+.31),load):(.395/s.scale*1000+94))
 const hipX=!sit?blend(11*sin(.72*t)+9*sin(1.08*t),24*sin(cycle+.2),load):4
 pelvis.position.set(hipX,hipY,0)
 const shift=sin(.79*t)+.59*sin(1.71*t+.581)
 const spin=.042*shift-.154*load*cos(cycle)+.164*talk+look*.22*gaze
 let flex=-.027-.013*breathing-.056*load
 if(sit)flex=s.prop==='book'?-.125:.044
 if(raise>0)flex+=.044*raise
 if(s.prop==='bouquet')flex-=.079+.062*sin(t)
 spine.rotation.set(flex,spin,-.018*shift-.034*load*sin(cycle+.32)+.032*wave,'YXZ')
 spine.position.y=60+breathing*3.45
 const glances=.17*sin(t*.813)+.26*cos(t*.53+1.4)+.068*sin(1.61*t)
 let tilt=.03-.06*sin(t*.76)-.045*speaking*sin(t*6.39)+listen*.058*sin(6*t)
 let pan=glances*(s.talk?.4:1)-spin*.64
 if(s.prop==='camera'){tilt=blend(-.48,.147,raise);pan*=.237}
 if(s.prop==='book'||s.prop==='phone'){tilt=-.367+.057*shift;pan*=.33}
 if(s.prop==='bouquet')tilt-=.139*pulse(2,3.8,7.9,9,t%9.22)
 if(s.prop==='folded')tilt-=.088
 if(s.partner){
   const turn=(t-s.index*3.797+9.74+3.01)%9.74
   pan-=s.partner*(.12+pulse(1.84,2.53,4.9,6,turn)*.49)
 }
 if(s.talk&&!s.partner){
   const eyeOffset=s.index===4?-.096:s.index===5?.096:s.index===1?-.083:.025
   tilt+=eyeOffset
 }
 const contact=gaze*(1-raise)
 head.rotation.set(blend(tilt,lookUp-flex,contact)-nod,blend(pan,look-spin,contact),.034*shift+.027*speaking,'YXZ')
 blink(eyelid,t,s)
 if(cheeks){
    const smile=sat(.127*talk+.27*contact*(s.quiet?.14:1)+.86*wave+.96*nod)
    cheeks[0].position.set(-3.17*smile,6.19*smile,2.04*smile)
    cheeks[1].position.set(3.03*smile,5.8*smile,2.07*smile)
    brow.position.y=1.22*smile+4*nod+.41*speaking+.36*sin(2.19*t)
 }
 mandible.rotation.x=-.069*speaking*(.57+.25*sin(16*t)+.16*cos(27*t))
 if(prop)carry(prop,s.prop,t,raise,6*breathing,contact)
 for(let limb of limbs){
    stride(limb,step,load,sit,hipY,hipX,s)
    if(prop&&!(s.prop==='phone'&&limb.side===1)&&!(s.prop==='basket'&&limb.side<0))grasp(limb,prop,s.prop,raise)
    else free(limb,t,s,wave,talk,load,cycle)
 }
 mesh.position.set(x,y,-d)
 mesh.rotation.y=yaw
}
