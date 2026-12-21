import {distanceLine} from './south-line.js'
import {side,align,navy,night,iron,steel,tin,amber,brass,cream,white,aqua,sea,oxide,coral} from './south-kit.js'
import {path,zips,cable,trolley,swings,pendulum,hurdles,rise} from './south-path.js'
const {PI,cos,sin,abs,min,max}=Math

export function board(k,x,y,z,w,h,id,flip=false){
  k.box(x,y,z,w+.051,h+.051,.052,navy,'metal')
  k.front(x,y,z-.028,w,h,white,id,flip,1,id==='caution'?-.07:-.192)
}
export function lamp(k,x,y,z,tint=amber,phase=0){
  k.rod([x,y,z],[x,y+.084,z],.103,night,'metal',8,.083)
  k.rod([x,y+.079,z],[x,y+.204,z],.08,tint,'metal',8,.059,true,-.83-phase*.134)
}
export function rigs(k,analytic=false){
  const {at,absolute,place,near,front,flat,shade,box,rod,shaft,machine}=k
  const events=[]
  // The lip projects 33 mm in front of the surveyed edge. This is the
  // corner around which the planted fingers rotate in the pull-up pose.
  for(const [s,type] of hurdles){
    if(type!=='climb')continue
    at(s)
    const truck=s===351,wall=s===44?aqua:truck?oxide:0x984b31
    for(const j of side){
      const x=1.454*j
      box(x,-rise*.5,.211,2.902,rise,.306,wall,'metal')
      if(truck){
        box(x,-1.431,.043,2.731,2.312,.058,cream,'metal')
        for(const y of [-.484,-1.411,-2.435]){
          box(2.55*j,y,-.038,.57,.158,.081,steel,'metal')
          box(2.734*j,y,-.092,.071,.215,.062,iron,'metal')
        }
        for(const u of [.346,2.243]){
          rod([u*j,-2.52,-.071],[u*j,-.309,-.071],.036,iron,'metal')
          for(let i=0;i<4;i++)box(u*j,-.351-i*.71,-.078,.119,.081,.088,steel)
        }
        front(x,-1.986,-.002,1.51,.378,white,'rescue')
        box(x,-2.632,-.171,2.724,.207,.164,steel,'metal')
        for(const u of side){
          const X=x+u*1.01
          box(X,-2.594,-.263,.426,.163,.058,night)
          for(const v of side)front(X+.087*v,-2.594,-.296,.147,.098,v===u?coral:amber,'metal',false,1,-.73)
        }
        box(x,-2.582,-.281,.452,.167,.04,cream,'metal')
        lamp(k,x,0,.212,coral,j>0?.46:.73)
      }else if(s===44){
        for(let i=0;i<9;i++){
          const X=j*(.197+i*.308)
          box(X,-1.401,.02,.119,2.536,.084,0x31767a,'metal')
        }
      }else{
        for(let i=0;i<9;i++){
          box(x,-.346-.263*i,.023,2.821,.257,.118,cream,'wood'+i%4)
        }
        rod([j*.124,-.23,-.031],[j*2.72,-2.587,-.031],.067,iron,'metal',4)
      }
      for(const X of [.063,2.79]){
        box(j*X,-1.465,-.069,.102,2.573,.108,iron,'metal')
        for(let i=0;i<5;i++)box(j*X,-.421-i*.546,-.127,.151,.054,.039,steel)
      }
      board(k,j*1.441,-.416,-.156,2.717,.216,'caution')
      board(k,j*1.708,-1.337,-.156,.791,.791,'up')
      lamp(k,2.628*j,0,.559,amber,(j+1)*.5)
      shade(x,-rise+.008,-.217,4.54,1.61)
    }
    box(0,-2.708,-.079,5.75,.203,.171,navy,'metal')
    box(0,-.129,.136,5.854,.224,.334,navy,'metal')
    for(let n=-7;n<7;n++){
      const x=(n+.5)*.417
      box(x,-.057,.069,.414,.119,.204,amber,'metal')
      flat(x,.003,.069,.414,.195,amber,'tread',false,1.34,.53)
      front(x,-.052,-.034,.41,.092,amber,'tread',false,1.26,.31)
      near(()=>{
        rod([x,-.17,-.024],[x,-.17,-.054],.027,steel,'metal',6,.023,true)
      })
    }
    board(k,0,-1.316,-.189,.829,.829,'pull')
  }
  function grip(span){
    // Match the 32.2 mm contact surface deformed into the palms.
    rod([-span,0,0],[span,0,0],.0321,0x374046,'rope',20,.0321,true,.29)
    for(const j of side){
      for(const t of [.062,.348,span-.031]){
        rod([j*(t-.011),0,0],[j*(t+.011),0,0],.0342,t===.348?amber:steel,'metal',14,.0342,true)
      }
      for(let i=0;i<5;i++){
        const x=j*(.282+i*.012)
        rod([x,0,0],[x+j*.006,0,0],.0325,i===0?amber:iron,'metal',14)
      }
      rod([j*(span-.021),0,0],[j*(span+.004),0,0],.04,navy,'metal',12,.037,true)
    }
  }
  for(const [i,z] of zips.entries()){
    const {s,origin,span,deck}=z,end=origin+span
    const base=path(s).y
    const lift=1.343
    const height=r=>cable(z,r).height+lift-base
    const first=s-1.74,last=s+deck+.492
    const paint=i?0xa42d26:aqua
    at(s)
    const knots=Array.from({length:49},(_,j)=>{
      const station=first+(last-first)*j/48
      return [0,height(station),station-s]
    })
    const strand=()=>{
      at(s)
      for(let j=1;j<knots.length;j++)rod(knots[j-1],knots[j],.029,iron,'rope',7)
    }
    if(analytic)events.push(distanceLine(k,s,knots,strand))
    else strand()
    for(const q of [first,last]){
      const d=q-s,y=q===first?0:z.delta
      const h=height(q)
      const top=q===first?h:h+1.12
      const direction=q===first?-1:1
      for(const j of side){
        const x=j*2.834
        box(x,y+.026,d,.455,.327,.621,iron,'metal')
        box(x,(top+y)*.5,d,.248,top-y+.562,.291,paint,'metal')
        rod([x,y+.062,d+direction*1.793],[x,top-1.065,d],.085,iron,'metal')
        box(x,y+.018,d+direction*1.791,.26,.143,.29,steel)
        for(const Y of [y+.31,y+.62,top-.572,top+.182])
          box(x,Y,d,.28,.116,.323,amber,'metal')
        rod([x,top-1.326,d],[j*1.38,top,d],.074,steel,'metal')
        lamp(k,x,top+.293,d,coral,(1+j)*.5)
        board(k,x-j*.077,y+1.57,d-.198,.632,.632,q===first?'ride':'up')
        shade(x,y+.009,d,.871,1.32)
      }
      box(0,top,d,5.922,.336,.291,paint,'metal')
      for(const j of side)box(0,top+.175*j,d,5.988,.051,.38,iron,'metal')
      if(q===first){
        board(k,0,top-.562,d-.196,2.4,1.2,'line'+i)
        box(0,h,d+.241,.336,.391,.242,steel,'metal')
      }else{
        for(const j of side){
          rod([j*.947,top,d],[0,h,d],.054,steel,'metal')
          board(k,j*1.832,top,d-.211,1.682,.263,'caution')
        }
        box(0,h,d,.247,.266,.39,navy,'metal')
      }
    }
    // Compression stop. A helical coil around the bearing line, secured
    // between two flanges beyond the stopping point of the second roller.
    let prior
    for(let n=0;n<=90;n++){
      const r=end+.368+1.367*n/90,phi=n*PI/4
      const u=[.068*cos(phi),height(r)+.068*sin(phi),r-s]
      if(prior)rod(prior,u,.012,brass,'metal',4)
      prior=u
    }
    for(const r of [end+.361,end+1.745]){
      rod([0,height(r),r-s],[0,height(r+.117),r-s+.117],.097,oxide,'metal',9,.1,true)
    }
    const yoke=machine('Línea '+(i+1)+' · empuñadura',()=>{
      grip(.434)
      rod([0,-.001,0],[0,.067,0],.052,amber,'metal',12,.041)
      for(const j of side){
        rod([j*.024,.072,0],[j*.024,.445,0],.012,amber,'rope',7)
        rod([j*.024,.392,0],[j*.024,.469,0],.016,night,'metal')
      }
      box(0,.083,0,.079,.073,.045,navy,'metal')
      box(0,.46,0,.089,.136,.061,navy,'metal')
      rod([0,.47,0],[0,.683,0],.019,steel,'metal',9)
      rod([0,.659,0],[0,.851,0],.034,amber,'metal',9)
      rod([0,.847,0],[0,lift,0],.021,navy,'metal',8)
    })
    const cabin=machine('Línea '+(i+1)+' · carro basculante',()=>{
      for(const j of side){
        box(j*.073,.049,0,.023,.224,.469,paint,'metal')
        rod([j*.072,.06,.206],[j*.072,-.16,0],.024,amber,'metal')
        rod([j*.072,.06,-.206],[j*.072,-.16,0],.024,amber,'metal')
        rod([-.095,.096,j*.151],[.095,.096,j*.151],.023,steel,'metal',8,.024,true)
        rod([-.061,.096,j*.151],[.061,.096,j*.151],.069,navy,'metal',14,.069,true)
      }
      rod([-.088,-.131,0],[.088,-.131,0],.034,steel,'metal',10,.034,true)
      box(0,.209,0,.194,.058,.461,amber,'metal')
    })
    events.push(p=>{
      const start=p.zips[i],b=trolley(z,start<0?0:p.t-start)
      align(yoke,s,0,b.height-base)
      yoke.translateZ(s-b.s)
      cabin.position.copy(yoke.position);cabin.position.y+=lift
      cabin.rotation.set(-b.angle,yoke.rotation.y,0,'YXZ')
    })
  }
  for(const [index,sw] of swings.entries()){
    const {pivot,h,span,s,deck}=sw
    const height=h-path(pivot).y,L=s-pivot-.624,R=L+deck+1.248
    at(pivot)
    for(const j of side){
      const x=j*2.969
      for(const d of [L,R]){
        box(x,height*.5,d,.238,height+.76,.357,aqua,'metal')
        box(x,.064,d,.579,.253,.629,iron,'metal')
        for(const y of [.314,1.927,height-.321])box(x,y,d,.34,.21,.396,amber,'metal')
        lamp(k,x,height+.39,d)
        board(k,x,1.868,d-.203,.724,.724,d===L?'swing':'up')

        rod([x,.086,d+Math.sign(d)*2],[x,height*.56,d],.073,steel,'metal')
      }
      for(const y of [height-.474,height+.36])rod([x,y,L],[x,y,R],.093,iron,'metal',6)
      for(let n=0;n<12;n++){
        const a=L+n*(R-L)/12,b=a+(R-L)/12
        rod([x,height+(n%2?.359:-.474),a],[x,height+(n%2?-.474:.359),b],.068,amber,'metal',4)
      }
      box(x,height,0,.316,1.058,.418,navy,'metal')
      rod([0,height,0],[x,height,0],.148,iron,'metal',8)
      box(j*2.733,height,0,.231,.473,.454,amber,'metal')
    }
    const bar=machine('Trapecio · claustro',()=>{
      for(const j of side){
        const x=j*2.73
        rod([x,0,0],[x,-span,0],.041,iron,'rope',9)
        for(const y of [-.441,-span+.135,-span+.675])rod([x,y,0],[x,y+.131,0],.064,amber,'metal',8)
        box(x,-span,0,.174,.193,.137,oxide,'metal')
      }
      place(0,-span,0,0,0,0,()=>grip(2.795))
    })
    align(bar,pivot,0,height)
    events.push(p=>{
      const start=p.swings[index],b=pendulum(sw,start<0?0:p.t-start)
      bar.rotation.set(b.angle,path(pivot).yaw,0,'YXZ')
    })
  }
  return p=>{for(const update of events)update(p)}
}
