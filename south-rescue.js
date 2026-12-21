import {side,navy,night,iron,steel,tin,brass,amber,cream,white,aqua,sea,coral,oxide,wood} from './south-kit.js'
import {path,smooth,clamp,length} from './south-path.js'
import {board,lamp} from './south-rig.js'
import {material} from './life-rig.js'
import {dress} from './life-tailor.js'
import {pose} from './life-poses.js'
import {contactLayer} from './life-shade.js'
const {sin,cos,PI,atan2,hypot}=Math

function team(root){
  // The same wardrobe, facial pigments, planted feet and hand rig as the
  // walking tour. The orange jackets have sewn-in reflective bands; position
  // in bind space keeps the tape in place while the forearm is raised.
  const cloth=material(),sew=cloth.onBeforeCompile
  cloth.customProgramCacheKey=()=> 'rescue-jackets'
  cloth.userData.dust.value=.17
  cloth.onBeforeCompile=(shader,renderer)=>{
    sew(shader,renderer)
    shader.vertexShader='varying vec3 vFit;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vFit=position;')
    shader.fragmentShader='varying vec3 vFit;\n'+shader.fragmentShader.replace('#include <lights_phong_fragment>',`
      if(id<.5 || id>6.5){
        float x=abs(vFit.x);
        float y=vFit.y;
        float seam=x>170.?abs(y-307.):min(abs(y-217.),max(abs(x-97.),max(215.-y,y-481.)));
        if(y<0.)seam=abs(y+621.);
        if(seam<24.){
          vec3 tape=seam<14.?vec3(.85,.93,.82):vec3(.995,.884,.032);
          diffuseColor.rgb=tape;
          totalEmissiveRadiance+=tape*.24;
        }
      }
      #include <lights_phong_fragment>`)
  }
  const actors=[
    [27.14,116.92,-1.711,5,1.03],
    [34.07,114.37,2.634,8,.984],
    [24.946,118.967,-1.956,4,1.018],
  ].map(([x,d,yaw,face,scale],index)=>{
    const s={name:'Rescate · '+(index+1),face,index,feminine:face===8,shirt:index===1?0xd84521:0xf76622,
        pants:0x234056,trim:navy,bulk:1.027,cap:true,scale,short:true,boots:true,watch:true,pack:!index}
    const rig=dress(cloth,s,index===2?1:0)
    return {x,d,yaw,y:.039,s,rig,step:0,speed:0,clock:0,gaze:0,nod:0,look:0,lookUp:0,wave:0}
  })
  const shadow=contactLayer(root,actors.length)
  return p=>{
    shadow.start(p)
    for(const a of actors){
      const {x,d,yaw,rig,s}=a,dx=p.x-x,dd=p.d-d
      a.distance=hypot(dx,dd)
      if(a.distance>(s.index===0?38:27)){
        if(rig.mesh.parent)root.remove(rig.mesh)
        continue
      }
      if(!rig.mesh.parent)root.add(rig.mesh)
      const angle=atan2(-dx,dd)-yaw
      a.clock=p.t+s.index*5.661
      a.gaze=smooth(24,7,a.distance)
      a.look=clamp(atan2(sin(angle),cos(angle)),-.937,.931)
      a.lookUp=clamp(atan2(p.y-1.595*s.scale,a.distance),-.32,.34)
      a.nod=.051*(1+sin(3.8*a.clock))
      const gesture=s.index===1?smooth(17,10,a.distance)*smooth(2,4.7,a.distance):
         s.index===0?smooth(12,5,a.distance):0
      a.wave=gesture*(.89+.107*cos(a.clock*2))
      pose(a)
      shadow.resident(a)
    }
    shadow.end()
  }
}
export function rescue(k){
  const {root,at,absolute,place,near,box,front,flat,rod,shaft,shade,local}=k
  function cone(x,d,r=1){
    shade(x,.013,d,.84*r,.79*r)
    box(x,.048,d,.364*r,.083,.374*r,night,'metal')
    shaft(x,.086,d,[[0,.168],[.204,.131],[.299,.104,cream],[.407,.081],[.493,.069,cream],[.597,.038],[.602,.007,night]],0xfe631c,8,'metal')
  }
  function wheel(x,d,j,r=.448){
    rod([x-j*.274,r,d],[x,r,d],r,night,'plain',12,r,true,0)
    place(x+j*.004,r,d,0,0,j*PI/2,()=>front(0,0,0,r*1.374,r*1.374,white,'wheel'))
  }
  function van(truck){
    const c=truck?0xc43c26:0xffedd3,w=truck?2.591:2.168,R=w*.5
    shade(0,.015,0,w*1.38,truck?16.1:7.37)
    box(0,.691,0,w-.12,.41,truck?12:5.568,navy,'metal')
    box(0,1.023,-1.923,w,.776,1.61,c,'metal')
    box(0,1.809,-1.746,w-.088,1.012,1.301,0x193244,'metal')
    box(0,2.381,-1.747,w,.177,1.42,c,'metal')
    box(0,1.157,-2.771,w,.253,.171,coral,'metal')
    box(0,.638,-2.767,w+.05,.196,.248,iron,'metal')
    box(0,1.019,-2.826,w*.48,.268,.091,night,'metal')
    for(let i=0;i<4;i++)box(0,.93+i*.053,-2.881,w*.472,.017,.029,steel)
    box(0,1.572,truck?5.392:.864,w,truck?2.29:2.218,truck?13.009:3.763,c,'metal')
    if(!truck){
      box(0,2.524,-1.794,1.601,.178,.164,iron,'metal')
      board(k,0,2.515,-1.992,.751,.177,'rescue')
    }
    for(const j of side){
      box(j*(R-.04),1.851,-2.349,.119,.949,.148,c,'metal')
      box(j*(R-.03),1.801,-1.243,.115,1.019,.157,c,'metal')
      box(j*(R-.212),1.076,-2.861,.321,.143,.06,cream,'metal',0,0,0,-.432)
      rod([j*(R-.121),1.611,-2.262],[j*(R+.096),1.618,-2.38],.026,iron)
      box(j*(R+.101),1.746,-2.376,.138,.323,.119,night,'metal')
      wheel(j*(R+.019),-1.85,j)
      wheel(j*(R+.019),truck?9.818:1.891,j)
      if(truck){
        wheel(j*(R+.019),8.748,j)
        for(let q=0;q<15;q++)box(j*R,1.711,-.79+q*.866,.043,1.815,.107,steel,'metal')
        box(j*R,.871,5.42,.057,.184,12.901,amber,'metal')
      }else{
        box(j*.561,2.578,-1.818,.424,.161,.199,j===1?0x399eff:coral,'metal',0,0,0,j===1?-.84:-.94)
        box(j*R,1.287,.864,.032,.419,3.771,coral,'metal')
        place(j*(R+.023),1.716,.84,0,0,j*PI/2,()=>{
          board(k,-.446,.005,0,1.217,.303,'rescue')
          front(.746,.219,0,.164,.634,aqua)
          front(.746,.219,-.003,.634,.164,aqua)
        })
      }
    }
  }
  // Two aid lorries, backed up side by side below the emergency walkway.
  at(362.923)
  for(const j of side){
    place(j*1.418,-2.87,0,0,0,PI,()=>van(true))
    for(let i=0;i<6;i++){
      const z=1.293-i*2.31
      box(j*2.805,.038,z,.178,.159,2.286,oxide,'metal')
      flat(j*2.805,.119,z,.149,2.254,amber,'metal')
    }
    for(let d of [-10.731,-7.217,-2.36,1.733]){
      box(j*2.813,.213,d,.132,.491,.157,iron,'metal')
      lamp(k,j*2.813,.459,d)
    }
  }
  for(const s of [365.4,367.79]){
    at(s)
    for(const j of side){
      box(j*2.627,-1.48,0,.174,2.79,.194,iron,'metal')
      box(j*2.627,-2.811,0,.463,.197,.42,navy,'metal')
    }
  }
  // The muster arch stands one stride before the runner slows and turns.
  at(length-1.65,0,-.051)
  const green=0x07826a
  for(const j of side){
    const x=j*2.957
    box(x,.164,0,.519,.319,.533,navy,'metal')
    box(x,.361,0,.419,.082,.463,steel,'metal')
    rod([x,.347,0],[x,4.244,0],.102,green,'metal',8)
    for(let i=0;i<5;i++)rod([x,.542+i*.371,0],[x,.712+i*.371,0],.11,cream,'metal')
    rod([x,2.148,0],[x-j*.94,3.24,0],.074,green,'metal')
    board(k,x,2.164,-.143,.469,.469,'up')
    lamp(k,x,4.236,0,0x19ff8e)
    shade(x,.012,0,1.087,1.367)
    for(let n=0;n<5;n++)cone(j*(2.592+.046*n),-1.173-2.261*n)
  }
  box(0,3.547,0,6.402,1.631,.193,navy,'metal')
  front(0,3.548,-.099,6.284,1.552,white,'safe',false,1,-.187)
  for(const j of side)box(0,3.546+j*.801,0,6.514,.075,.243,steel,'metal')
  for(let n=0;n<4;n++)for(let i=0;i<6;i++)
    flat((i-2.5)*.846,.014,-.174-n*.273,.808,.234,(n+i)%2?0x07836a:cream,'metal')
  absolute(36.188,.039,113.62,-.031)
  van(false)
  for(let q=0;q<4;q++)cone(-1.422,-3.26+q*1.563)
  // Open canvas canopy and bundled blankets along the park entrance.
  absolute(23.433,.039,117.072,PI/2)
  for(const j of side){
    for(const q of side){
      const x=2.707*j,d=1.637*q
      rod([x,0,d],[x,2.545,d],.041,steel,'metal')
      box(x,.062,d,.291,.119,.287,iron,'metal')
    }
    const z=j*1.835
    local([[-2.94,2.54,z],[2.94,2.54,z],[2.94,3.53,0],[-2.94,3.53,0]],cream,'cloth')
    box(0,2.474,z,5.882,.231,.039,coral,'cloth')
    rod([2.776*j,2.54,-1.829],[2.776*j,2.537,1.835],.042,iron,'metal')
    for(const q of side)rod([j*2.776,2.537,q*1.835],[j*2.776,3.53,0],.042,steel,'metal')
    for(let n=0;n<2;n++){
      const x=j*(1.152+n*.891)
      shade(x,.011,0,1.431,1.021)
      box(x,.242,0,.848,.474,.837,aqua,'metal')
      box(x,.518,0,.878,.081,.856,steel,'metal')
      for(const q of side)box(x+q*.263,.295,0,.04,.568,.911,navy)
      for(let i=0;i<3;i++)box(x,.619+i*.129,0,.679,.126,.676,i===0?sea:i===1?cream:coral,'cloth')
    }
  }
  box(0,1.167,1.611,5.384,2.317,.027,cream,'cloth')
  board(k,0,2.513,-1.917,2.304,.559,'rescue')
  for(const j of side){
    rod([j*2.672,.09,1.598],[-j*2.672,2.343,1.598],.017,wood,'metal',4)
    for(const n of [-1,1])front(.352*j,1.547,1.581-.003*n,n<0?.152:.553,n<0?.553:.152,aqua)
  }
  const aid=team(root)
  return p=>aid(p)
}
