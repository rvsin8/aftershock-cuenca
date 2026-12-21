// Cuenca before the quake. A small persistent population follows sampled
// footpaths and works at the two markets. The shutter freezes walking time,
// keeping expressions, cloth, hands and footsteps still while framing a shot.
import * as T from 'three'
import {createWalkmesh} from './walkmesh.js'
import {cast,locate} from './life-cast.js'
import {material,smooth} from './life-rig.js'
import {dress} from './life-tailor.js'
import {pose} from './life-poses.js'
import {contactLayer} from './life-shade.js'

const {sin,cos,min,max,abs,atan2,hypot,exp,PI}=Math
const turn=a=>atan2(sin(a),cos(a))
const clamp=(a,lo,hi)=>min(hi,max(lo,a))
const approach=(a,b,k,dt)=>a+(b-a)*(1-exp(-dt*k))
const participant=s=>{
  const [x,d,yaw,y]=s.station
  const a={
    s,x,d,y,yaw,travel:0,clock:s.index*3.797,step:s.index*.37%1,speed:+s.walking,
    side:0,swerve:0,look:0,lookUp:0,gaze:0,wave:0,nod:0,noticed:0,hello:-100,attention:-100,
    seen:false,distance:Infinity,rig:null,detail:[null,null],base:{}
  }
  if(s.walking){
    locate(x,d,y,a)
    a.y=0
  }
  return a
}

// If a sprint or fast travel puts the player directly beside a walker,
// take a short radial step. At a wall, sweep a small arc to either side
// and use the closest reachable spot that also clears their companion.
function makeRoom(nav,a,floor,near,also){
  const dx=floor.x-near.x,dd=floor.d-near.d
  const radius=.633
  if(dx*dx+dd*dd>=radius*radius)return floor
  const angle=atan2(dd,dx)
  let best=floor,cost=Infinity
  for(let i=0;i<32;i++){
     const turn=angle+(i&1?i+1:-i)*PI/32
     const x=near.x+radius*cos(turn),d=near.d+radius*sin(turn)
     if(also&&(x-also.x)**2+(d-also.d)**2<radius*radius)continue
     const score=(x-floor.x)**2+(d-floor.d)**2+.48*((x-a.x)**2+(d-a.d)**2)
     if(score>=cost||!nav.visible(floor.x,floor.d,x,d))continue
     best=nav.sample(x,d);cost=score
     if(i===0)return best
  }
  return best
}

// Anticipate crossings before reaching the camera. Offsets are perpendicular
// to each pedestrian's path. At the edge of a garden the walker yields to
// the open side instead of stepping over the rail.
function detour(a,p,all,nav,dt,reset){
  const {s,base:b}=a
  const [route,start,,lane]=s.station
  const u=start+a.travel
  locate(route,u,lane,b)
  const c=cos(b.yaw),l=sin(b.yaw)
  const dx=p.x-b.x,dd=p.d-b.d
  const forward=dd*c-dx*l,right=dx*c+dd*l
  let target=0
  if(abs(right)<(s.partner?2.1:1.25)&&forward>-.97&&forward<3.2){
     const strength=smooth(2.94,.7,forward)*smooth(-.94,-.24,forward)
     const middle=right+lane
     if(!a.side){
       if(s.partner)a.side=abs(middle)<.76?Math.sign(lane):-Math.sign(middle)
       else a.side=right>.14?-1:1
     }
     const together=s.partner&&lane*a.side>0&&middle*a.side<-.58
     const delta=right+.958*a.side+(together?2*lane:0)
     target=clamp(delta*a.side,0,1.12)*strength*a.side
     if(!nav.sample(b.x+target*c,b.d+target*l).valid){
        const other=clamp(right-.916*a.side,-1.2,1.2)*strength
        if(nav.sample(b.x+other*c,b.d+other*l).valid){a.side=-a.side;target=other}
     }
  }else a.side=0
  for(let other of all){
     if(other===a||s.partner&&other.s.partner)continue
     const x=other.x-b.x,d=other.d-b.d
     if(x*x+d*d>4.4)continue
     const h=d*c-x*l,w=x*c+d*l
     if(h<-.62||abs(w)>.88)continue
     const away=smooth(2,.51,h)*smooth(-.62,-.11,h)
     const offset=(abs(w)<.09?1:Math.sign(-w))*(.838-abs(w))*away
     if(abs(offset)>abs(target))target=offset
  }
  a.swerve=reset?target:approach(a.swerve,target,5.3,dt)
  if(a.partner&&a.partner.swerve*lane>0&&target*lane>=0){
     // Pass together when a garden rail closes off one side. Keep room
     // for the other person's shoulders as they move into this lane.
     const side=Math.sign(lane)
     a.swerve=side*max(side*a.swerve,side*a.partner.swerve-.157)
  }
  let floor=abs(a.swerve)<1e-5?nav.sample(b.x,b.d):nav.move(b.x,b.d,a.swerve*c,a.swerve*l)
  floor=makeRoom(nav,a,floor,p)
  if(s.partner<0)floor=makeRoom(nav,a,floor,a.partner,p)
  // Under lateral pressure, keep the stride short when choosing between
  // opposite tangents of the player's collision circle.
  const strideLimit=dt*2.31
  const dxFloor=floor.x-a.x,ddFloor=floor.d-a.d
  const span=hypot(dxFloor,ddFloor)
  if(!reset&&span>strideLimit){
     const k=strideLimit/span
     floor=nav.move(a.x,a.d,dxFloor*k,ddFloor*k)
     floor=makeRoom(nav,a,floor,p)
     if(s.partner<0)floor=makeRoom(nav,a,floor,a.partner,p)
  }
  const mx=floor.x-a.x,md=floor.d-a.d
  const meters=reset?0:min(hypot(mx,md),dt*2.2)
  const stride=1.132*s.scale
  a.step=(a.step+meters/stride)%1
  const heading=meters>.001?atan2(-mx,md):b.yaw
  const angle=b.yaw+clamp(turn(heading-b.yaw),-.49,.49)
  a.yaw=reset?b.yaw:turn(a.yaw+turn(angle-a.yaw)*(1-exp(-dt*12)))
  a.x=floor.x;a.d=floor.d;a.y=floor.y
}

function respond(a,p,dt,calm){
  const {s,clock:t,yaw}=a
  const x=p.x-a.x,d=p.d-a.d,dist=hypot(x,d)
  const angle=turn(atan2(-x,d)-yaw)
  const eye=a.y+s.scale*(s.seated?1.163:1.596)
  const vertical=atan2(p.y-eye,dist)
  const near=abs(angle)<1.14&&dist<4.82&&abs(vertical)<.59
  if(near&&!a.seen){a.seen=true;a.attention=t}
  if(!near&&(abs(angle)>1.29||dist>5.21))a.seen=false
  const time=t-a.attention
  const friendly=s.hello||s.talk&&!s.walking
  const hold=near?smooth(5,2.7,dist)*smooth(1.17,.82,abs(angle))*smooth(friendly?6.51:3.73,2.1,time):0
  a.gaze=approach(a.gaze,hold,6,dt)
  a.look=approach(a.look,clamp(angle,-.88,.88),10,dt)
  a.lookUp=approach(a.lookUp,clamp(vertical,-.41,.34),8,dt)
  if(near&&dist>1.12&&dist<3.8&&abs(angle)<.86&&calm&&time<2.03)a.noticed+=dt
  else a.noticed=0
  if(!s.quiet&&a.noticed>.29&&t-a.hello>17)a.hello=t
  const elapsed=t-a.hello
  a.wave=s.hello?smooth(.04,.51,elapsed)*smooth(1.96,1.47,elapsed):0
  a.nod=(s.hello?.099:.167)*smooth(.04,.31,elapsed)*smooth(.74,.32,elapsed)
}

function onScreen(p,a,sx,sz,halfAngle){
 const dx=a.x-p.x,dd=a.d-p.d
 const along=dx*sx+dd*sz
 const radius=1.47
 if(along+radius<0)return false
 if(abs(dx*sz-dd*sx)>max(0,along)*halfAngle+radius*(1+halfAngle))return false
 if(a.distance>3.48){
   const to=atan2(a.y+(a.s.seated?.69:.97)-p.y,a.distance)
   if(abs(to-p.pitch)>p.fov*PI/360+.31+1.85/a.distance)return false
 }
 return true
}
export function createLife(scene){
 const root=new T.Group()
 root.name='Residents of Cuenca'
 root.userData.dynamic=true
 root.visible=false
 scene.add(root)
 let actors,finish,nav,shade,previous=null,px=0,pd=0
 const counts={visible:0,near:0,loaded:0,vertices:0,triangles:0}
 function prepare(){
   actors=cast.map(participant)
   for(const a of actors)if(a.s.partner)a.partner=actors.find(b=>b.s.partner===-a.s.partner)
   nav=createWalkmesh()
   finish=material()
   shade=contactLayer(root,actors.length)
 }
 function adopt(a,lod){
    if(!a.detail[lod]){
       const rig=dress(finish,a.s,lod)
       a.detail[lod]=rig
       counts.loaded++
       counts.vertices+=rig.mesh.geometry.attributes.position.count
    }
    a.rig=a.detail[lod]
    a.rig.mesh.visible=true
    if(!a.rig.mesh.parent)root.add(a.rig.mesh)
 }
 // Invisible bones still get transformed during scene updates. Keep
 // offscreen outfits cached outside the graph, especially on the escape.
 function park(){
    for(let i=root.children.length-1;i>=0;i--){
       const child=root.children[i]
       if(child.isSkinnedMesh&&(!root.visible||!child.visible)){
          child.visible=false
          root.remove(child)
       }
    }
 }
 function update(p){
   counts.visible=counts.near=counts.triangles=0
   if(!p.walk){
      if(root.visible){root.visible=false;park()}
      previous=null
      return
   }
   if(!actors)prepare()
   root.visible=true
   const first=previous===null||p.t<previous
   const dt=first?0:clamp(p.t-previous,0,.22)
   const reset=first||hypot(px-p.x,pd-p.d)>5
   const calm=!reset&&hypot(px-p.x,pd-p.d)<max(.004,dt*1.78)
   previous=p.t;px=p.x;pd=p.d
   const ultra=p.quality==='ultra',economy=p.quality==='economy'
   const distance=ultra?85:economy?47:68
   const sx=-sin(p.yaw),sz=cos(p.yaw)
   const halfAngle=Math.tan(p.fov*PI/360)*(p.aspect||16/9)
   const magnify=clamp(65/p.fov,1,2.32)
   const detail=(ultra?9.6:economy?4.1:6.1)*magnify
   let made=0
   shade.start(p)
   for(let a of actors){
      if(a.rig)a.rig.mesh.visible=false
      const s=a.s
      a.clock+=dt
      if(s.walking){
         a.travel+=s.station[2]*dt
         if(dt>0||reset)detour(a,p,actors,nav,dt,reset)
      }
      // Pedestrians are visible through the open church doors.
      if(s.quiet?p.exterior:!p.exterior&&!(p.d>52&&p.d<=66&&abs(a.x)<16))continue
      const dx=a.x-p.x,dd=a.d-p.d
      a.distance=hypot(dx,dd)
      if(a.distance>distance||a.distance<.268)continue
      if(dt>0)respond(a,p,dt,calm)
      if(!onScreen(p,a,sx,sz,halfAngle))continue
      // Cache the close rig across shot changes. Hysteresis prevents an
      // animation from swapping between meshes on each stride. Populate
      // one new high-detail outfit per frame on slower devices.
      const d=a.distance
      const near=d<detail+(a.rig?.lod===0?1.45:0)
      const ready=a.detail[0]||made===0||p.photo||d<2.4
      const high=near&&ready
      if(high&&!a.detail[0])made++
      adopt(a,high?0:1)
      if(high)counts.near++
      pose(a)
      shade.resident(a)
      counts.visible++
      counts.triangles+=a.rig.mesh.geometry.index.count/3
   }
   shade.end()
   park()
 }
 update.stats=counts
 return update
}
