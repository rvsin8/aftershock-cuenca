import {smooth,hurdles,path,ground,grade,speed,lead,pinnacleAt,pendulum,trolley} from './south-path.js'

const {sin,cos,PI,exp,max,min}=Math
const mix=(a,b,t)=>a+(b-a)*t
const arc=u=>{const v=4*u*(1-u);return v*(.66+.34*v)}

// The pulley and the point of view are sampled from independent clocks.
// Continue tracking the real bar during the first fraction of a second
// after jumping, until the fingers have opened and cleared it.
function ride(m,p,shake){
  const {action,pivot,flyStart,release,hold,x,d}=m
  const attached=action==='swing',u=attached?0:release,elapsed=hold+u
  const zip=attached?m.zip:flyStart.zip
  const bar=zip?trolley(pivot,elapsed):pendulum(pivot,elapsed)
  const contact=1-smooth(.025,.37,u)
  const travel=zip?smooth(.13,1.24,elapsed)*(1-smooth(pivot.brake-.37,pivot.duration,elapsed)):
     sin(PI*elapsed/pivot.duration)
  const pitch=zip?.285-.482*travel-.074*smooth(pivot.brake,pivot.duration,elapsed):.285-.055*travel
  p.y=bar.height-.39;p.swinging=true;p.zip=zip
  p.grab=attached?.74+.26*smooth(0,.11,hold):1-smooth(0,.21,u)
  p.pitch=mix(p.pitch,pitch,contact)
  p.roll*=1-contact
  if(zip)p.roll+=.029*shake*travel*sin(4.2*elapsed)*contact
  p.yaw=mix(p.yaw,path(pivot.s).yaw,contact)
  p.fov=mix(p.fov,70+shake*(4+(zip?11:6)*travel**2),contact)
  if(!attached){
    const w=u/1.05,landing=flyStart.d+speed*1.05
    // The runout beneath a stopped trolley must clear the T-bar. A swing
    // projects the body higher as the bar travels away and rises.
    const lift=zip?.45*sin(w*PI)-.14*sin(2*PI*w):arc(w)*1.33
    // Early releases leave the trolley moving. Dip the runner's head
    // through its path until the trailing handle clears the shoulders.
    const clear=zip?.265*smooth(pivot.brake+.68,pivot.launch,hold)*smooth(.048,.246,u)*smooth(.746,.332,u):0
    const y=mix(flyStart.y,ground(landing)+1.66,w)+lift-clear
    p.y=mix(p.y,y,smooth(.015,.19,u));p.release=u
  }
  p.bar={s:path(d,x).d+(bar.s-d),height:bar.height}
}

export function camera(m,shake){
  const {t,x,phase,pace,air,duck,hit,landing,status,action,hold,release,end}=m
  let d=m.d
  const p={south:true,roof:false,inspection:true,exterior:true,sky:1,t,distance:d,
    impacts:m.impacts,swings:m.swings,zips:m.zips,
    x:0,d:0,y:1.66,pitch:-.13,yaw:PI,roll:0,fov:70,phase,run:pace,jump:0,slide:0,
    lean:0,typing:0,hidden:0,grab:0,pull:0,quake:.83,qtime:t-1.7}
  if(t<2.68){
    // Cross the square from above Padre Aguirre, then cut to the ridge
    // beside the eastern dome just as the first wave reaches the roof.
    const u=t/2.68
    p.x=81-20*u;p.d=-62+10*u;p.y=29.7+7.3*u
    p.yaw=Math.atan2(p.x-7,4-p.d)
    p.pitch=-.061-.128*u;p.fov=50+7*u;p.hidden=1
    p.quake=smooth(1.7,1.92,t)
  }else if(t<lead){
    const a=path(0),u=smooth(2.98,5.12,t)
    p.x=a.x;p.d=a.d;p.y+=a.y;p.yaw=PI-.81*(1-u)
    p.pitch+=.79*(1-u);p.hidden=1-smooth(4.62,lead,t)
  }else{
    const slide=duck<0?0:smooth(0,.29,duck)*(1-smooth(.88,1.15,duck))
    const jump=air<0?0:arc(air/1.05),planted=(1-jump)*(1-slide)
    const bounce=landing<0?0:exp(-landing*9)*sin(landing*19)
    const [target,type]=hurdles[m.next]??[1e5,'']
    const yaw=path(d).yaw
    const turn=(path(d+4.8).yaw-path(d-3.8).yaw)*.12
    const aim=.17*path(d-2).yaw+.27*yaw+.34*path(d+2.32).yaw+.22*path(d+5.15).yaw
    const slope=.22*grade(d-2.1)+.39*grade(d+1.8)+.25*grade(d+4.6)+.14*grade(d+7.1)
    const lean=m.v/6.2
    p.y+=ground(d)+jump*1.47-slide*1.03+planted*shake*(sin(phase*2)*.039*pace-bounce*.166)
    p.run=pace*planted;p.jump=jump;p.slide=slide;p.lean=lean
    p.yaw=aim+shake*(-.061*lean+.009*sin(phase)*pace)
    p.pitch+=.88*Math.atan(slope)+.079*slide-jump*.10+shake*(.008*sin(phase*2+.34)*pace-.04*bounce)
    p.roll=shake*(-.066*lean+.014*sin(phase-.6)*pace+slide*.053+jump*.054+turn)
    p.fov+=shake*(3*pace+3*slide+2.8*jump)
    if(type==='gap')p.pitch-=.144*smooth(10,4,target-d)*smooth(-3,-.25,target-d)
    const swing=type==='swing'||type==='zip'
    if(!action&&(swing||type==='climb')){
      p.pitch+=.21*smooth(11,3,target-d)
      if(air>=0){
        const contact=target+(swing?.72:-.46)
        // A late jump starts inside the reach. Begin from the running pose.
        const rise=smooth(0,.92,air*speed/(max(0,contact-d)+air*speed+1e-6))
        const u=min(rise,smooth(2.18,.07,contact-d))
        p.grab=min(rise,smooth(3,.16,contact-d))*.74;p.swinging=swing;p.zip=type==='zip'
        p.y=mix(p.y,ground(target)+(swing?2.83:-.1),u)
        p.pitch=mix(p.pitch,swing?.285:.085,u)
        p.fov=mix(p.fov,70+(swing?4:-2)*shake,u)
        p.yaw=mix(p.yaw,path(contact).yaw,u)
        p.roll*=1-u
      }
    }
    if(action==='hang'||action==='pull'){
      const u=action==='pull'?smooth(0,.88,hold):0
      p.y=ground(target)-.1+1.78*smooth(0,.7,u)
      p.yaw=yaw;p.roll=0;p.pitch=.085-.425*smooth(0,.45,u)+.24*smooth(.45,1,u)
      p.grab=(action==='hang'?.74+.26*smooth(0,.14,hold):1)*(1-smooth(.75,1,u))
      p.pull=u;p.jump=action==='hang'?1-smooth(0,.15,hold):0
      p.fov=70-2*shake
      const blend=smooth(.75,1,u)
      p.yaw=mix(p.yaw,aim,blend);p.pitch=mix(p.pitch,-.13,blend)
      p.fov+=blend*3.41*shake;p.roll+=shake*turn*blend
    }
    if(action==='swing'||release>=0&&release<1.05)ride(m,p,shake)
    if(status==='win'){
      const u=smooth(0,1.4,end)
      d+=u*1.78;p.pitch=mix(p.pitch,.113,u);p.yaw=mix(p.yaw,2.52*PI,u)
      p.run*=1-u;p.hidden=u;p.fov=mix(p.fov,70-shake*13,u);p.roll*=1-u
    }else if(status==='fail'){
      const fall=type==='gap'||swing
      const u=smooth(0,.67,end)
      d+=fall?u*.38:-u*1.85
      p.y=max(.32,p.y-u*(fall?2.79:.78))
      p.roll-=shake*u*(fall?.44:.19);p.pitch+=u*(fall?-.68:.1)
      p.run=0;p.jump=.5*u;p.grab*=1-u
    }
    const a=path(d,x+sin(phase)*.052*pace*shake*(1-p.grab))
    p.x=a.x;p.d=a.d
  }
  const fall=t-pinnacleAt,impact=fall<0?0:.83*exp(-fall*5.3)
  const tremor=t<lead?.11+.74*exp(-max(p.qtime,0)*1.97):hit<0?.07:.08+.61*exp(-hit*3.87)
  const kick=shake*p.quake*(action?.04:1)*(tremor+impact)
  p.x+=kick*.06*sin(t*52);p.y+=kick*.056*sin(t*62)
  p.roll+=kick*(.038*sin(37*t)+.014*cos(49*t))
  p.pitch+=kick*.028*sin(49*t)
  return p
}
