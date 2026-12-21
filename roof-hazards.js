import {white,brass,steel,ink,iron,pale,teal,primer,side,yellow} from './roof-kit.js'
import {random} from './route.js'
import {length,hurdles,grade,path,quakes,pinnacleAt} from './roof-path.js'

export function hazards(root,k){
 const {box,rod,front,at,place,shadow,flat,shaft,finish}=k
 const {sin,cos,PI,atan}=Math
 const r=random(57318)
 const sandstone=0xe8c9a1,umber=0xa06f52,copper=0x749883
 const machinery=[]
 const board=()=>'plank'+Math.floor(r()*6)
 function scatter(s,n=15,l=2.3,m=.25){
    at(s)
    place(0,.02,0,0,-atan(grade(s)),0,()=>{
      shadow(0,0,0,7,l*1.67)
      for(let i=0;i<n;i++){
        const x=(r()-.5)*5.43,y=(r()-.5)*l,size=.036+m*r()**2
        const col=[0xc17757,0xc8af92,0x89523e,0xe6c891,0xa79286][i%5]
        shadow(x,.005,y,size*2.36,size*1.94)
        box(x,.169*size,y,size,size*.431,size*(.49+.45*r()),col,'stone',
            .39*r()-.16,.28*r()-.21,r()*PI)
      }
    })
 }
 function wrap(x,y,z,r,c,delta=.14,n=6){
    rod([x,y-delta/2,z],[x,y+delta/2,z],r,c,'metal',n)
 }
 function bolt(x,y,z,s=.065){front(x,y,z,s,s,white,'rivet')}
 function band(x,y,z,w,b,tile='hazard',flip=false){
   box(x,y,z,w+.068,b+.061,.065,iron)
   front(x,y,z-.034,w,b,white,tile,flip)
   for(let j of side)for(let q of side)bolt(x+q*(w*.5-.039),y+j*(b*.5-.039),z-.037,.045)
 }
 function cone(x,z){
   shadow(x,.009,z,.74,.79)
   box(x,.046,z,.415,.083,.411,ink)
   shaft(x,.079,z,[[0,.191],[.21,.144],[.311,.118,pale],[.424,.095],
                 [.501,.074,pale],[.617,.046],[.623,.006,primer]],0xfa5c26,8)
 }
 function crate(x,y,z,w,H,d,ry=.04){
   place(x,y,z,0,0,ry,()=>{
      box(0,H*.5,0,w,H,d,pale,board())
      for(let j of side){
        box(j*(w*.5-.068),H*.5,-d*.5,.117,H+.047,.119,white,board())
        box(0,H*.5+j*(H*.5-.06),-d*.5-.023,w,.137,.135,white,board())
        box(j*w*.5,H*.5,-.031,.04,H,d-.092,0x674c3c,board())
        box(j*.318*w,H*.5,0,.039,H+.019,d+.018,iron)
      }
      box(0,H*.5,-d*.5-.018,w*.952,.098,.122,white,board(),atan((H-.146)/w))
      for(let j of side)for(let i of side)bolt(j*(w*.5-.06),H*.5+i*(H*.5-.067),-d*.5-.091,.049)
   })
 }
 function fallenFinial(s){
   scatter(s,57,3.746,.276)
   // An octagonal ornamental ridge-cap sheared from the roof. In section
   // the dark green patina wraps around the rolls of a beaten copper finial.
   k.moving()
   at(s)
   place(-2.605,.471,.15,-1.583,0,-.105,()=>{
     shaft(0,0,0,[
       [0,.325],[.07,.49,sandstone],[.222,.493,umber],[.268,.384,sandstone],
       [.316,.362,umber],[.403,.402,sandstone],[.435,.414,pale],[.497,.41,sandstone],
       [.58,.363,umber],[.71,.353,sandstone],[1.64,.335,0xbb7950],
       [1.671,.445,sandstone],[1.749,.449,pale],[1.799,.403,umber],
       [1.854,.393,pale],[1.887,.359,0x895031],[1.94,.382,copper],[2.022,.401,copper],
       [3.759,.153,copper],[3.86,.087,copper],[3.89,.148,brass],[3.948,.15,copper],
       [4.116,.078,copper],[4.223,.133,brass],[4.316,.178,brass],
       [4.417,.139,brass],[4.472,.061,brass],[4.811,.019,copper]
     ],sandstone,8,'stone')
     for(let i=0;i<8;i++){
       const a=i*PI/4
       rod([sin(a)*.404,2.018,cos(a)*.404],[sin(a)*.151,3.781,cos(a)*.15],.021,0x335d5b)
       rod([sin(a)*.353,.727,cos(a)*.353],[sin(a)*.37,1.659,cos(a)*.37],.043,sandstone,'stone')
     }
   })
   finish(root,'Falling pinnacle')
   const cap=root.children.at(-1)
   const base=path(s,-2.605)
   // The roof ornament pivots around its fractured foot at the parapet.
   // The same impulse sends the small pieces over the terrace.
   machinery.push(p=>{
      const u=Math.max(0,Math.min(1,(p.t-pinnacleAt+1.031)/1.031))
      const angle=-1.48*(1-u*u)+Math.min(0,Math.sin(20*(p.t-pinnacleAt)))*.053*Math.exp(-6*Math.max(0,p.t-pinnacleAt))*u**22
      const x=base.x,y=base.y+.471
      cap.rotation.z=angle
      cap.position.set(x-x*cos(angle)+y*sin(angle),y-x*sin(angle)-y*cos(angle),0)
   })
   at(s)
   place(1.52,.057,-.006,0,0,.103,()=>{
      for(let j of [0,1,2])box(.04*(j%2),.123+j*.197,0,2.28,.183,.657,0xb67a50,board(),0,0,r()*.11)
      rod([-1.14,.569,-.214],[1.346,.632,-.291],.076,0x846b56)
      for(let j of side)box(j*.781,.306,0,.044,.62,.767,primer)
   })
   shaft(-2.606,.025,.15,[[0,.32],[.169,.422,umber],[.253,.39,sandstone],[.375,.27,umber]],sandstone,8,'stone')
   for(let j of side){
      place(j*1.339,0,-.71,0,0,-j*.031,()=>{
         for(const mount of side){
            const x=mount*1.062
            box(x,.071,0,.201,.108,.474,iron)
            box(x,.248,0,.094,.359,.109,0x9b6340,board(),.144*mount)
            box(x,.191,-.066,.118,.046,.021,yellow)
            shadow(x,.001,0,.593,.791)
         }
         band(0,.393,-.068,2.577,.193,'hazard')
      })
   }
 }
 function timber(s,id){
   scatter(s,28,2.91,.157)
   place(0,0,0,0,-atan(grade(s)),0,()=>{
      if(id===1){
        // Broken timber rack. Boards and the retaining straps remain below
        // jump height along the entire clear lane, including off-centre runs.
        for(let j=0;j<4;j++){
          const x=(j-1.5)*1.368
          crate(x,.026,r()*.161,1.218,.47+r()*.266,.722,r()*.2-.083)
          box(x,.636,.017,1.149,.148,.584,white,'stone',r()*.053)
        }
        for(let i=0;i<5;i++)box(0,.721+i*.047,.011,4.24+r(),.052,.417,white,board(),r()*.027,0,r()*.057)
      }else{
        for(let i=0;i<7;i++){
          const j=i<4?i:i-3.5
          const y=i<4?.205:.491
          rod([-2.615,y,(j-1.5)*.309],[2.58,y,(j-1.5)*.309],.164,i%2?iron:primer,'metal',8,.164,true)
        }
        for(let j of side){
          box(j*1.81,.331,0,.113,.649,1.304,0x63513d)
          box(j*1.81,.666,0,.163,.052,1.365,white,'grip')
          box(j*2.48,.277,-.23,.212,.568,.542,brass,'metal')
        }
      }
      const z=id===1?-.573:-.663
      for(let j of side)band(j*1.35,.512,z,2.642,.188)
      for(let j of side)flat(j*.665,.019,-1.072,.213,.31,0xeec186,'stone')
   })
 }
 function gate(s,id){
   const color=[primer,teal,0x9c3121][id]
   scatter(s,15,2.41,.122)
   for(let j of side){
     const x=j*2.715
     const top=2.89+j*.29+.11*id
     box(x,.099,0,.396,.198,.465,iron)
     rod([x,.17,0],[x,.223+top,0],.103,color,'metal',8,.083,true)
     box(x,top+.138,0,.204,.193,.21,steel)
     for(let n=0;n<4;n++)wrap(x,.373+n*.339,0,.111,n%2?steel:yellow)
     box(x,1.593,0,.302,.586,.216,color)
     for(let n of [1.34,1.56,1.747])bolt(x,n,-.12,.091)
     box(x,top-.133,-.091,.435,.528,.098,iron)
     front(x,top-.133,-.144,.405,.494,pale,'warning')
     rod([x,.857,.035],[x,.117+grade(s)*1.286,1.286],.055,steel)
     rod([x,top,0],[j*1.41,1.981,.08],.037,ink)
   }
   // Sleeves on the upright posts carry the sliding hoist.
   k.moving()
   at(s)
   const tilt=[.026,-.031,.019][id]
   place(0,1.18,0,tilt,0,0,()=>{
     box(0,.055,.059,5.552,.163,.417,color)
     box(0,-.02,.022,5.5,.046,.469,steel)
     box(0,.669,.031,5.519,.162,.374,color)
     for(let j of side){
       const z=.022+j*.149
       for(let i=0;i<11;i++){
         let x=i*.494-2.715
         rod([x,i%2?.103:.61,z],[x+.494,i%2?.61:.112,z],.053,steel)
       }
       box(0,j>0?.721:.159,.011,5.581,.048,.459,iron)
       band(j*1.379,.125,-.208,2.612,.193)
     }
     for(let j of side)for(let i=0;i<8;i++){
       const x=(i+.64)*.316*j
       bolt(x,.63,-.162)
     }
     if(id===0){
       box(0,.813,-.167,2.482,.923,.11,0x6a5040)
       front(0,.813,-.225,2.424,.869,white,'works')
     }else if(id===1){
       for(let i=0;i<5;i++){
         const c=i%2?0xc88554:0x9d6c45
         box(0,.264+i*.227,.185,4.762+r()*.42,.219,.063,c,board(),.011*i,0)
       }
     }else{
       for(let j of side){
          box(j*.918,.871,.174,1.926,.065,.671,white,'tape',.022*j)
          box(j*2.249,.991,.096,.656,.656,.155,teal)
          front(j*2.249,.99,.008,.615,.615,white,'warning')
       }
     }
   })
   for(let j of side){
      const x=j*1.875
      box(x,1.929,-.242,.682,.714,.035,ink,'solid')
      place(x,1.929,-.269,PI,0,0,()=>{
        for(let n of [-1,1])front(0,n*.143,0,.57,.328,yellow,'arrow',false,1.32)
      })
   }
   finish(root,'Dropping hoist '+id)
   const beam=root.children.at(-1)
   const impact=quakes.findIndex(q=>q.kind==='hoist'&&q.site===s)
   machinery.push(p=>{
      // A struck gantry falls on both pins and rebounds against the stops.
      const stamp=p.impacts?.[impact]??-1
      const t=stamp<0?(p.distance<quakes[impact].s?0:3):p.t-stamp
      const dt=t-.463
      beam.position.y=dt<0?1.052*(1-(t/.463)**2):.114*Math.abs(Math.sin(21*dt))*Math.exp(-8*dt)
   })
   at(s)
   place(0,.013,0,0,-atan(grade(s)),0,()=>{
     shadow(0,.009,0,7.16,2.35)
     for(let j of side)flat(j*1.929,.004,-.309,1.11,.261,white,'hazard')
   })
 }
 function dodge(s,direction,id){
   const dir=direction==='right'?1:-1
   const floor=s>292?.048:0
   at(s)
   place(-dir*.903,floor,0,0,0,0,()=>{
     shadow(0,.014,0,5,2.56)
     if(id===0){
       for(let j of [-1,0,1]){
          for(let n=0;n<(j===1?1:2);n++){
            crate(j*1.184,.048+n*.8,.12,1.113,.779,1.08,j*.047)
          }
       }
       for(let j of side){
         box(-.526+j*.83,1.784,.05,.539,.349,.573,teal,'canvas')
         box(-.526+j*.83,1.831,.05,.031,.456,.681,iron)
       }
     }else if(id===1){
       const hue=0x964430
       for(let j of [-1,0,1]){
         const x=j*1.109
         shaft(x,.04,0,[[0,.459],[.061,.507],[.122,.461],[1.446,.457],[1.492,.5],
                [1.538,.493],[1.56,.013,iron]],hue)
         for(let y of [.316,1.18,1.46])wrap(x,y,0,.493,steel,.056,8)
         box(x,1.614,.011,.1,.084,.126,iron)
       }
     }else{
       for(let j of side){
         const x=1.241*j
         box(x,.074,0,.356,.143,1.413,iron)
         box(x,.773,0,.106,1.454,.116,steel)
         for(let y of [.3,.75,1.175])wrap(x,y,0,.118,0xd6512c,.203)
         rod([x,.613,0],[x,.12,-.586],.056,iron)
         cone(x,-.848)
       }
     }
     const z=id===2?-.047:-.601
     band(0,.435,z,3.574,.252,id===2?'tape':'hazard')
     band(0,1.241,z,3.591,.787,'turn',dir<0)
     for(let j of side){
       box(j*1.664,.949,z,.079,1.742,.113,steel)
       box(j*1.664,1.787,z,.177,.13,.143,white,'grip')
     }
   })
   for(let n=0;n<3;n++){
     const x=-dir*(n*.861-.581)
     if(id===2)cone(x,-1.601)
     else shadow(x,.005,-.72,.99,.79)
   }
 }
 let jump=0,slide=0,dodges=0
 for(let [s,type] of hurdles){
    if(type==='jump'){
       if(!jump)fallenFinial(s)
       else timber(s,jump)
       jump++
    }else if(type==='slide')gate(s,slide++)
    else if(type==='right'||type==='left')dodge(s,type,dodges++)
    else continue
    finish(root,'Obstacle '+type+' '+s)
 }
 // An assembly point just before the monument.
 at(length)
 for(let j of side){
    const x=j*3.21
    shadow(x,0,0,1.74,1.482)
    box(x,.22,0,.618,.43,.609,teal)
    box(x,.42,0,.512,.158,.478,iron)
    rod([x,.42,0],[x,4.493,0],.082,0x29866a)
    for(let i=0;i<6;i++)wrap(x,.634+i*.41,0,.087,pale,.156)
    box(x,4.433,0,.226,.203,.239,0x55cc97)
    rod([x,3.37,0],[j*2.43,2.882,0],.062,0x297669)
    for(let i=0;i<4;i++)cone(x,-1.72-2.036*i)
    for(let i=0;i<3;i++){
       const z=2.71+i*.979
       box(x,.223,z,.859,.379,.914,teal,'canvas')
       box(x,.449,z,.89,.098,.964,steel)
       for(let a of side)box(x+a*.287,.283,z,.067,.482,.97,0x926429)
    }
 }
 box(0,3.823,0,6.74,1.394,.239,teal)
 front(0,3.823,-.127,6.657,1.295,white,'safe')
 for(let j of side){box(0,3.823+j*.71,0,6.832,.068,.291,steel)}
 for(let i=0;i<4;i++)for(let j=0;j<6;j++){
    flat((j-2.5)*.912,.046,-i*.269,.894,.187,(i+j)%2?0x248b71:0xf8fff7,'metal')
 }
 finish(root,'Parque Calderón · rally point')
 return p=>{for(const update of machinery)update(p)}
}
