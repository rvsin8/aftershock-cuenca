import {align,side,navy,night,iron,steel,tin,amber,brass,cream,white,aqua,sea,oxide,wood,coral,random} from './south-kit.js'
import {path,quakes,grade,hurdles,pinnacleAt,gapLength,clamp,smooth} from './south-path.js'
import {board,lamp} from './south-rig.js'
const {cos,sin,PI,hypot,exp,atan,abs,max,min,floor}=Math

// Timed fixtures start in their intact states, including when seen far
// ahead from the line. Checkpoint clocks supply settled damage on retry.
export function hazards(k){
  const {at,absolute,place,near,front,flat,shade,box,rod,shaft,machine}=k
  const events=[],rand=random(674)
  function triggered(site,object,apply){
    const index=quakes.findIndex(q=>q.site===site)
    if(index<0)throw Error('Missing impact at '+site)
    events.push(p=>{
      const trigger=p.impacts[index],age=trigger<0?-1:p.t-trigger
      apply(object,age)
    })
  }
  function bounce(t,f=.082){
    return t<0?0:f*abs(sin(15*t))*exp(-6*t)
  }
  function hardware(x,h,d){
    near(()=>{
      rod([x,h,d],[x,h,d-.027],.033,tin,'metal',6,.033,true)
    })
  }
  function rubble(s,count,spread=2.63){
    for(let i=0;i<count;i++){
      const x=(rand()-.5)*5.131,d=(rand()-.5)*spread*2,v=.028+.19*rand()**2
      at(s+d,x)
      place(0,0,0,0,-atan(grade(s+d)),0,()=>{
        shade(0,.008,0,v*2.05,v*1.98)
        box(0,.186*v,0,v,.391*v,v*(.44+rand()*.48),i%3===0?0xd2b99c:i%3===1?0xae604a:0x845346,'plaster',rand()*.21,-rand()*.2,rand()*PI)
      })
    }
    at(s)
  }
  function pinnacle(s){
    rubble(s,55)
    const copper=0x4c7b73,pale=0xf1cfab,sand=0xcb875c
    const cap=machine('Remate · piedra y cobre repujado',()=>{
      shaft(0,0,0,[[0,.384],[.159,.484],[.216,.475,pale],[.281,.361],
        [.36,.316,pale],[.441,.341],[.502,.344,pale],[.59,.289],
        [1.432,.302],[1.527,.361,pale],[1.642,.395],[1.694,.438,pale],[1.748,.414],
        [1.831,.346,brass],[1.932,.364,copper],[2.043,.417,copper],[2.119,.399,brass],
        [2.271,.326,copper],[3.733,.198,copper],[3.845,.251,brass],[4.176,.116,copper],
        [4.214,.123,brass],[4.339,.216,brass],[4.46,.15,brass],[4.601,.057,copper],[5.21,.005,brass]
      ],sand,10,'plaster')
      for(let q=0;q<10;q++){
        const phi=q*PI/5
        place(0,0,0,0,0,phi,()=>{
          box(0,1.023,-.291,.081,.911,.064,pale,'stone')
          rod([0,2.18,-.369],[0,3.741,-.193],.018,brass,'metal',5)
        })
      }
      for(const h of [1.102,3.24]){
        rod([0,h-.03,0],[0,h+.03,0],h>2?.269:.358,brass,'metal',10)
      }
    })
    align(cap,s,-2.645,.472)
    shaft(-2.645,-.019,0,[[0,.451],[.166,.476],[.268,.368],[.386,.291],[.463,.308]],pale,8,'stone')
    for(let j of side){
      shade(1.363*j,.012,0,4.2,1.67)
      board(k,1.395*j,.417,-.623,2.609,.168,'caution')
      for(let u of side){
        const x=1.395*j+1.125*u
        box(x,.227,-.579,.072,.459,.067,iron,'metal')
        box(x,.037,-.545,.186,.071,.337,iron,'metal')
      }
    }
    events.push(({t})=>{
      const u=clamp(1+(t-pinnacleAt)/1.217)
      const slip=u**2*(1.215-.215*u)
      cap.rotation.set(0,PI,-slip*PI*.5+bounce(t-pinnacleAt,.086),'YXZ')
    })
  }
  function jump(s){
    const market=s===293
    rubble(s,22)
    place(0,market?.004:-.05,0,0,-atan(grade(s)),0,()=>{
      shade(0,.009,0,7.64,2.533)
      for(let q=0;q<5;q++){
        const x=(q-2)*1.104
        box(x,.263,0,1.076,.503,.855,market?cream:0x32676a,market?'reed':'metal',0,0,rand()*.046)
        for(const j of side)box(x+j*.358,.254,0,.043,.539,.887,market?wood:iron)
        if(market){
          for(let i=0;i<22;i++){
            const X=x+rand()*.891-.443,D=rand()*.68-.34
            const y=.513+.073*rand()
            rod([X,.427,D],[X,y,D],.048,[0xe43a35,0xf98957,0xffc52a,0xf1779f][i%4],'plain',5,.088,true,0)
          }
        }else{
          box(x,.389,0,.44,.126,.878,cream,'metal')
          box(x,.369,0,.148,.391,.889,cream,'metal')
        }
      }
      for(let j of side){
        board(k,j*1.355,.361,-.51,2.632,.182,'caution')
        if(market)board(k,j*1.542,.152,-.51,.74,.169,'flowers')
      }
    })
    const collapsing=machine('Vallas abatibles · '+s,()=>{
      for(const j of side){
        box(j*2.686,1.228,0,.071,2.57,.104,iron,'metal')
        box(j*2.686,2.433,0,.118,.128,.137,amber,'metal')
        rod([j*1.75,2.18,0],[j*2.686,1.35,0],.035,iron,'metal')
        board(k,j*1.334,2.238,0,2.528,.182,'caution')
      }
      box(0,2.228,.051,5.431,.12,.122,market?wood:aqua,'metal')
    })
    align(collapsing,s-.29,0,.013)
    // The timber barrier pivots out of the lane behind the fallen baskets.
    triggered(s,collapsing,(o,t)=>{
      const a=clamp(t/.79)**2
      o.rotation.set(-1.375*a+bounce(t-.79),path(s).yaw,0,'YXZ')
    })
  }
  function dodge(s,j){
    const water=s===330||s===441,freight=s===384,roof=s===28
    const tint=water?aqua:freight?0xbe3c29:roof?0xc57851:wood
    const pivot=-j*.995
    rubble(s,water?8:22)
    const base=s===330?-.066:s===441?-.05:0
    shade(pivot,base+.014,0,5.834,2.877)
    for(let i=-1;i<=1;i++){
      const x=pivot+i*1.106
      if(water){
        const body=machine('Depósito de agua · '+s+'/'+i,()=>{
          shaft(0,.013,0,[[0,.011],[.024,.448],[.09,.494],[.165,.485],
            [.22,.453],[.59,.456],[.662,.489],[.721,.453],
            [1.081,.456],[1.162,.485],[1.249,.478],[1.285,.407],
            [1.34,.241],[1.36,.219,night],[1.422,.211,iron],[1.438,.006,iron]],i%2?tint:0x4877a3,12,'metal')
          for(const y of [.153,.649,1.147])rod([0,y,0],[0,y+.038,0],.495,steel,'metal',12)
          box(0,.357,-.456,.334,.261,.047,cream,'metal')
          front(0,.357,-.482,.186,.195,white,'rose')
        })
        align(body,s,x)
        triggered(s,body,(o,t)=>{
          const a=t<.483?0:bounce(t-.483-i*.049,.239)
          o.rotation.set(0,path(s).yaw,j*a,'YXZ')
          o.position.y=path(s).y+base+.461*abs(sin(a))
        })
      }else{
        const item=(upper)=>{
          const h=upper?.739:.916,w=.988
          if(roof){
            for(let q=0;q<4;q++){
              const y=h*(q+.5)/4
              box(0,y,0,w,h/4-.011,.993,cream,'stone',0,0,rand()*.045)
            }
          }else{
            box(0,h*.5,0,w,h,.974,freight?0x2b6268:cream,freight?'metal':'wood2')
            box(0,h*.5,-.509,w*1.205,.097,.064,cream,'wood1',j*atan(h/w))
          }
          for(const side of [-1,1]){
            box(side*.395,h/2,0,.066,h+.021,1.097,freight?steel:wood,'metal')
            box(0,h/2+side*(h/2-.061),-.546,1.041,.112,.091,freight?iron:cream,freight?'metal':'wood0')
          }
        }
        place(x,.013,0,0,0,i*.047,()=>item(false))
        if(i*j<1){
          const stack=machine('Carga desprendida · '+s+'/'+i,()=>item(true))
          align(stack,s,x,.938)
          triggered(s,stack,(o,t)=>{
            const u=max(0,t-.055*(i+1))
            const offset=.638*(1-clamp((u/.391)**2))+bounce(u-.391,.225)
            const a=path(s,x+offset*j*.238)
            o.position.set(a.x,a.y+.933+offset,-a.d)
            o.rotation.set(0,a.yaw+.099*j,-.272*j*offset,'YXZ')
          })
        }
      }
    }
    // Leave 1.94 m clear on the requested side. The collision test uses
    // a 30 cm shoulder margin between this edge and the player's centre.
    for(const q of side){
      const x=pivot+q*1.616
      box(x,.828,-.657,.103,1.636,.092,iron,'metal')
      box(x,.054+base*.5,-.685,.257,.106-base,.59,navy)
      lamp(k,x,1.636,-.657,amber,(q+1)*.5)
      board(k,pivot+q*.791,1.209,-.731,.695,.691,'right',j<0)
      box(pivot+q*.801,1.209,-.69,1.585,.169,.069,steel,'metal')
    }
    board(k,pivot,.613,-.713,3.241,.207,'caution')
    if(freight)board(k,pivot,1.189,-.751,.816,.224,'rescue')
  }
  function slide(s){
    const shadeCloth=s===403
    const tint=shadeCloth?coral:s===64?oxide:aqua
    rubble(s,15)
    shade(0,.021,0,7.91,2.39)
    for(const j of side){
      const x=j*2.803
      box(x,.1,0,.46,.296,.638,iron,'metal')
      rod([x,.122,0],[x,3.816,0],.093,steel,'metal',8,.09,true)
      rod([x,.08,1.183],[x,2.112,.019],.059,iron,'metal')
      for(let q=0;q<4;q++)rod([x,.4+q*.192,0],[x,.497+q*.192,0],.103,tint,'metal')
      board(k,x,1.888,-.165,.341,.337,'alert')
      box(x,3.621,0,.352,.27,.322,tint,'metal')
      lamp(k,x,3.756,0,coral,(j+1)*.5)
      k.cable([x,3.613,0],[j*1.371,3.593,0],.204,.021,navy)
    }
    box(0,3.618,0,5.641,.167,.177,iron,'metal')
    const gate=machine(shadeCloth?'Toldo · portal':'Montacargas · '+s,()=>{
      for(const j of side){
        const x=j*2.817
        box(x,.429,.02,.283,.897,.302,navy,'metal')
        for(let q=0;q<2;q++){
          box(x,.148+q*.579,.02,.317,.146,.342,steel,'metal')
          hardware(x,.148+q*.579,-.159)
        }
        box(0,.461+j*.371,0,5.623,.164,.341,tint,'metal')
        board(k,j*1.314,.143,-.223,2.552,.184,'caution')
        board(k,j*1.704,.696,-.228,.666,.666,'down')
      }
      for(let q=0;q<11;q++){
        const x=-2.554+.463*q
        if(shadeCloth){
          box(x+.227,.539,.051,.459,.682,.053,q%2?cream:coral,'cloth')
          box(x+.227,.948,.517,.459,.073,1.06,q%2?cream:coral,'cloth',0,-.19)
        }else rod([x,q%2?.779:.173,0],[x+.463,q%2?.173:.779,0],.056,steel,'metal',6)
      }
      board(k,0,.641,-.239,1.884,.466,s===64?'market':shadeCloth?'flowers':'street')
    })
    align(gate,s)
    triggered(s,gate,(o,t)=>{
      const u=clamp(t/.522)
      o.position.y=path(s).y+1.121+1.37*(1-u*u)+bounce(t-.522,.184)
    })
  }
  function bridge(s){
    const L=gapLength
    for(const j of side){
      const start=j>0?s:s+L,end=s+L/2
      const a=path(start),T=cos(a.yaw),S=sin(a.yaw)
      at(start)
      box(0,-.178,0,5.814,.322,.123,iron,'metal')
      for(const q of side){
        board(k,1.394*q,-.172,-.086,2.661,.227,'caution')
        lamp(k,q*2.638,.038,0,coral,(q+1)*.5)
        box(q*2.638,-.032,0,.275,.172,.262,navy,'metal')
      }
      // Transform actual points on each curved leaf into its hinge frame,
      // so both pieces meet precisely while the span is still intact.
      function local(u,x,y){
        const b=path(start+(end-start)*u,x),dx=b.x-a.x,dd=b.d-a.d
        return [T*dx+S*dd,y,-S*dx+T*dd]
      }
      const leaf=machine('Bisagra · '+start,()=>{
        for(let i=0;i<6;i++){
          const x=i/6+.005,y=(i+1)/6-.005
          for(const q of side){
            const A=local(x,0,0),B=local(x,q*2.862,0),C=local(y,q*2.862,0),D=local(y,0,0)
            k.local([A,B,C,D],cream,'wood'+i%4)
            k.local([A,B,local(x,q*2.862,-.119),local(x,0,-.119)],wood,'wood0')
          }
        }
        for(const q of side){
          for(const x of [.492,2.413])rod(local(0,x*q,-.204),local(1,x*q,-.204),.153,iron,'metal',4)
          rod(local(0,2.777*q,.015),local(1,2.777*q,.015),.057,amber,'metal',4)
        }
        rod(local(1,-2.813,-.176),local(1,2.813,-.176),.148,oxide,'metal',4)
      })
      align(leaf,start)
      triggered(s,leaf,(o,t)=>{
        const v=t-(j>0?.059:.18)
        const u=clamp(v/.568)
        o.rotation.set(-j*(1.378*u*u-bounce(v-.568,.21)),a.yaw,0,'YXZ')
      })
    }
    k.world()
    for(const q of side){
      const a=path(s,q*2.819),b=path(s+L,q*2.819)
      for(const w of [0,1]){
        k.cable([a.x,a.y-.112,a.d],[b.x,b.y-.112,b.d],.818+w*.714,.034,w?navy:amber,11,'rope')
      }
    }
  }
  for(const [s,t] of hurdles){
    if(t==='jump')s===12?pinnacle(s):jump(s)
    if(t==='left'||t==='right')dodge(s,t==='left'?-1:1)
    if(t==='slide')slide(s)
    if(t==='gap')bridge(s)
  }
  return p=>{for(const update of events)update(p)}
}
